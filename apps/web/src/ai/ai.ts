import {
  APPROACH_COST,
  BURST_COST,
  Btn,
  COMBOS,
  KNOCKDOWN_FRAMES,
  LENIENCY_FRAMES,
  METER_BAR,
  PX,
  STAGE_LEFT,
  STAGE_RIGHT,
  arenaOf,
  costOf,
  restOf,
  defFor,
  defOf,
  findBehavior,
  hazardsAt,
  hurtRect,
  isAirMove,
  isActionable,
  landedAll,
  runOf,
  stepKeys,
  stepReady,
  strikes,
} from '@meme/sim';
import type { CharacterDef, Combo, ComboStep, FighterState, GameState, InputFrame, MoveId, PlayerIndex } from '@meme/sim';
import type { InputSource } from '../input/keyboard.ts';
import { contactFrame, framesToLand, framesToRise, lastActive } from './frameData.ts';
import type { Spot } from './frameData.ts';
import { Memory, predict } from './memory.ts';
import type { Seen } from './memory.ts';
import { CHARS, LEVELS } from './params.ts';
import type { AiLevel, View } from './params.ts';
export type { AiLevel } from './params.ts';

const KEYS: Record<MoveId, InputFrame> = {
  j1: Btn.ATTACK,
  j2: Btn.ATTACK,
  j3: Btn.ATTACK,
  j4: Btn.ATTACK,
  j5: Btn.ATTACK,
  launch: Btn.UP | Btn.ATTACK,
  sweep: Btn.DOWN | Btn.ATTACK,
  dashJ: Btn.ATTACK,
  airJ: Btn.ATTACK,
  airJ2: Btn.ATTACK,
  neutralS: Btn.SKILL,
  forwardS: Btn.SKILL,
  upS: Btn.UP | Btn.SKILL,
  downS: Btn.DOWN | Btn.SKILL,
  airS: Btn.SKILL,
  throwJ: Btn.ATTACK,
  burst: Btn.BURST,
  ult: Btn.SUPER,
  airUlt: Btn.SUPER,
  super: Btn.DOWN | Btn.SUPER,
  extra: Btn.SKILL,
  extra2: Btn.SKILL,
  support: Btn.UP | Btn.SUPER,
  transform: Btn.ATTACK | Btn.JUMP,
};
const BUTTONS = Btn.ATTACK | Btn.JUMP | Btn.SKILL | Btn.DASH | Btn.SUPER | Btn.BURST;
const GROUND: readonly MoveId[] = ['j1', 'launch', 'sweep', 'neutralS', 'forwardS', 'upS', 'downS'];
const LOOK = 70; // đoán trước tối đa 70 khung
const CLOSE = 70 * PX; // đang gồng mà đối thủ gần chừng này thì tung luôn
const HOLD = 10; // giữ một hướng ít nhất 10 khung, không thì rung ở mép tầm đòn
const CORNER = 80 * PX; // không tự lùi vào 80 px sát tường
const PATIENCE = 90; // đứng hoặc ngồi yên tối đa 90 khung
const LAST_CALL = 200; // biến hình còn chừng này khung thì tung cú chốt S + I
const FINISHER = 300; // đối thủ còn chừng này máu thì cú chốt kết liễu được
const REPEAT = 3; // không mở màn quá 3 lần liền bằng cùng một đòn
const BLAST = 72 * PX; // Doge giả nổ tới chừng này kể từ tâm nó tới tâm đối thủ
const HAZARD = 58 * PX; // tâm mình vào gần hơn chừng này là chạm phải Doge giả hoặc két
const BLINK = 20; // từ lúc bấm hiện ra sau lưng tới lúc đòn thứ hai chạm
/** Bộ đòn tính theo trọng lực của sân, để máy đoán đúng chỗ rơi. */
const floaty = (c: CharacterDef, pct?: number): CharacterDef => (pct === undefined ? c : { ...c, gravity: Math.trunc((c.gravity * pct) / 100) });
/** % số lần máy để ý lời báo trước của sân và tránh */
const DODGE: Record<AiLevel, number> = { easy: 35, normal: 75, hard: 98 };
const GUARD_EARLY = 45; // thứ của sân còn chừng này khung thì thôi ra đòn mới, giữ sẵn thế đỡ (đòn dài nhất cũng cỡ đó)
const HELPLESS: readonly string[] = ['hitstun', 'blockstun', 'dizzy', 'falling', 'knockdown', 'grabbed', 'ko'];

/** Đang ở đúng bước này của combo mẫu. Áp sát xong rồi bấm J thì ra dashJ hoặc j1 tuỳ khoảng cách, coi như một. */
const doing = (f: FighterState, step: ComboStep): boolean =>
  step === 'jump'
    ? f.action === 'prejump' || f.action === 'jump'
    : step === 'rush' || step === 'dash'
      ? f.action === 'dash'
      : f.action === 'move' && (f.move === step || (step === 'dashJ' && f.move === 'j1'));
/** Cử động được ngay trong khung sắp chạy, kể cả khi đòn, khựng hoặc nằm vừa hết. */
const ready = (f: FighterState): boolean =>
  isActionable(f) ||
  (f.y === 0 &&
    f.holdLeft === 0 &&
    ((f.action === 'move' && f.actionFrame >= f.moveEnd) ||
      ((f.action === 'hitstun' || f.action === 'blockstun' || f.action === 'dizzy') && f.stun === 0) ||
      (f.action === 'knockdown' && f.actionFrame >= KNOCKDOWN_FRAMES)));

export function createAi(o: { level: AiLevel; seed: number; me: PlayerIndex }): InputSource {
  const p = LEVELS[o.level],
    me = o.me,
    foe = me === 0 ? 1 : 0,
    memory = new Memory(me, p.delay);
  let r = (Math.imul(o.seed ^ 0x9e3779b9, 0x85ebca6b) ^ (me + 1)) >>> 0 || 1; // xorshift32
  const random = (n: number): number => {
    r ^= r << 13;
    r >>>= 0;
    r ^= r >>> 17;
    r ^= r << 5;
    r >>>= 0;
    return r % n;
  };
  const chance = (percent: number): boolean => random(100) < percent;

  let lastPhase: GameState['phase'] = 'intro',
    lastFrame = -1,
    lastOut: InputFrame = 0,
    before: Seen | null = null;
  let guardNext = chance(p.guard),
    guardNow = false,
    hopNow = false,
    punishNow = false,
    antiAirNow = false,
    ultNow = false,
    airSkill = false,
    burstNow = false,
    riseNow = false,
    wasHit = false,
    shotId = 0,
    guardShot = false,
    hopShot = false,
    blinkShot = false,
    blinkNow = false,
    blowNow = false,
    inBlast = false;
  let holding = false; // đòn gồng được thì giữ nút, không thì bấm nhả
  let running: MoveId | null = null,
    length = 0,
    sure = false,
    touchedAt = -1; // chuỗi đòn đang đánh
  const strung = new Set<MoveId>(); // các đòn đã dùng trong chuỗi: đòn nặng hay chiêu dùng lại là đối thủ ngã luôn
  let route: Combo | null = null,
    stage = 0; // combo mẫu đang theo, và đang ở bước thứ mấy
  let last: MoveId | null = null,
    repeats = 0,
    still = 0,
    thinkAt = 0,
    stepIn = false,
    sway = 0,
    giveGround = true,
    jumpKeys: InputFrame = 0,
    walk: InputFrame = 0,
    walkUntil = 0;
  let guess: InputFrame = 0,
    guessUntil = 0; // đối thủ tàng hình: đoán mò
  let saving = chance(p.tricks); // hiệp này để dành nộ mà biến hình, không tiêu lẻ

  /** Một lần tung cho mỗi đòn, mỗi cú nhảy, mỗi viên đạn của đối thủ, vào lúc nhìn thấy nó. */
  function roll(seen: Seen): void {
    if (
      seen.action === 'move' &&
      (before?.action !== 'move' || before.move !== seen.move || seen.actionFrame < before.actionFrame)
    ) {
      guardNow = guardNext;
      guardNext = chance(p.guard);
      punishNow = chance(p.punish);
      hopNow = chance(p.hop);
      blinkNow = chance(p.tricks / 2);
    }
    const shot = seen.shots[0];
    if (shot && shot.id !== shotId) {
      shotId = shot.id;
      guardShot = guardNow;
      hopShot = hopNow;
      blinkShot = blinkNow;
    }
    if (seen.action === 'prejump' && before?.action !== 'prejump') antiAirNow = chance(p.antiAir);
    before = seen;
  }

  let spotted = -1,
    heeds = false; // lần báo trước nào đã tung, và có tránh không
  /** Sân có thứ gây đòn (xe, lửa): đỡ hoặc bước ra khi sắp tới, và không đi vào lửa. Lịch của sân ai cũng thấy, nhưng vẫn phải đủ giờ phản ứng. */
  function heed(s: Readonly<GameState>, keys: InputFrame): InputFrame {
    const h = arenaOf(s).hazard,
      self = s.fighters[me];
    if (!h) return keys;
    const body = hurtRect(self);
    let out = keys;
    for (const spot of hazardsAt(s)) {
      if (spot.age < p.delay || s.arenaStruck[me] === spot.n) continue;
      const id = s.round * 1000 + spot.n;
      if (id !== spotted) {
        spotted = id;
        heeds = chance(DODGE[o.level]);
      }
      if (!heeds || keys & Btn.BURST) continue;
      const left = spot.x - h.half,
        right = spot.x + h.half,
        soon = spot.live ? 0 : h.warn - spot.age;
      const guard = (spot.x > self.x ? Btn.RIGHT : Btn.LEFT) | Btn.DOWN;
      if (spot.kind === 'bike') {
        const ahead = spot.dir === 1 ? body.left - right : left - body.right,
          passed = spot.dir === 1 ? left > body.right : right < body.left;
        const eta = soon + Math.max(0, Math.trunc((ahead * h.life) / (STAGE_RIGHT + STAGE_LEFT + 18_000)));
        if (!passed && eta <= GUARD_EARLY) return guard;
        continue;
      }
      const inside = body.right > left && body.left < right;
      const away = self.x >= spot.x ? Btn.RIGHT : Btn.LEFT;
      if (inside) {
        const need = away === Btn.RIGHT ? right - body.left : body.right - left,
          pace = Math.trunc((runOf(self) * (arenaOf(s).speed ?? 100)) / 100);
        // kịp thì bước ra, không kịp thì đỡ
        if (ready(self) && self.y === 0 && need / pace + 8 < soon) return away;
        if (soon <= GUARD_EARLY) return guard;
        if (ready(self)) out = away;
        continue;
      }
      // đứng ngoài: đừng đi, lướt hay nhảy về phía lửa
      const towards = self.x >= spot.x ? Btn.LEFT : Btn.RIGHT,
        gap = towards === Btn.RIGHT ? left - body.right : body.left - right;
      if ((out & towards && gap < 4000) || (out & Btn.DASH && gap < 12_000)) out = 0;
    }
    return out;
  }

  function decide(s: Readonly<GameState>, seen: Seen, dt: number): InputFrame {
    const self = s.fighters[me],
      { gravity } = arenaOf(s),
      mine = defOf(self),
      their = defFor(s.fighters[foe].char, seen.form),
      aloft = floaty(mine, gravity), // sân nhẹ trọng lực chỉ áp dụng lúc nhảy và đánh trên không (xem `weighted` trong arena.ts)
      foeFloats = seen.action === 'jump' || (seen.action === 'move' && isAirMove(seen.move)),
      plan = (self.form === 1 && CHARS[self.char].form) || CHARS[self.char];
    const foeNow = foeFloats ? floaty(their, gravity) : their,
      path = predict(seen, foeNow, dt + LOOK),
      at = (n: number) => path[Math.min(dt + n, dt + LOOK)]!,
      here = at(0);
    const side = here.x > self.x || (here.x === self.x && self.facing === 1) ? 1 : -1,
      gap = Math.abs(here.x - self.x);
    const toward = side === 1 ? Btn.RIGHT : Btn.LEFT,
      back = side === 1 ? Btn.LEFT : Btn.RIGHT,
      guard = toward | Btn.DOWN; // đỡ thì phải quay mặt về đối thủ
    const foeAt = (n: number): Spot => ({
      gap: (at(n).x - self.x) * side,
      y: at(n).y,
    });
    const theirMove = seen.action === 'move' && seen.move ? their.moves[seen.move] : null,
      theirFrame = seen.actionFrame + dt;
    const jumping = (seen.y > 0 || seen.action === 'prejump') && (!theirMove || seen.move === 'airJ' || seen.move === 'airJ2');
    const attacking =
      theirMove !== null && (strikes(theirMove) || !!findBehavior(theirMove, 'counter')) && theirFrame <= lastActive(theirMove);
    const inForm = self.form === 1,
      own = s.objects.find((o) => o.owner === me);
    /** Bẫy hoặc Doge giả của họ chắn giữa hai người, tính từ chỗ mình; vô cực = đường trống. */
    const block = seen.objects.reduce((min, o) => {
      const d = (o.x - self.x) * side;
      return !o.busy && d > 0 && d < Math.max(gap, HAZARD) + HAZARD ? Math.min(min, d) : min;
    }, Infinity);

    const tired = (id: MoveId): boolean => id === last && repeats >= REPEAT;
    const chasing = !!mine.moves.forwardS.whenBuffed && self[mine.moves.forwardS.whenBuffed] > 0; // Zoomies: hướng + U ra luôn đòn thứ hai
    // để dành cho đủ ba vạch; sắp hết máu thì có gì xài nấy
    const thrifty = saving && !inForm && self.hp * 100 > mine.maxHp * 30;
    const usable = (id: MoveId): boolean => {
      const m = mine.moves[id];
      if (self.meter < costOf(id, self.form) || self.stamina < (m.stamina ?? 0) || restOf(s, self, id)) return false;
      if ((id === 'ult' || id === 'airUlt') && (!ultNow || thrifty)) return false;
      if ((id === 'super' || (id === 'support' && self.hp * 2 > mine.maxHp)) && thrifty) return false;
      // cú chốt làm hết biến hình: để dành tới lúc sắp hết giờ, hoặc khi nó kết liễu được
      if (id === 'super' && inForm && self.formLeft > LAST_CALL && s.fighters[foe].hp > FINISHER) return false;
      if (id === 'extra') return chasing || (self.move !== null && stepReady(s, me, self.move, 'extra'));
      if (id === 'forwardS' && chasing) return false;
      // Doge giả còn đó thì S + U là cho nổ, không phải ra chiêu
      if (id === 'downS' && own && (own.kind === 'decoy' || findBehavior(m, 'object'))) return false;
      return !findBehavior(m, 'projectile') || !s.projectiles.some((q) => q.owner === me);
    };
    /** Lao người một đoạn dài: có bẫy giữa đường thì tự chui vào. */
    const charges = (id: MoveId): boolean => id === 'extra' || (findBehavior(mine.moves[id], 'dash')?.dx ?? 0) >= HAZARD;
    const fresh = (keys: InputFrame): InputFrame => (keys & BUTTONS & self.input ? keys & ~BUTTONS : keys); // nút còn đang giữ thì nhả ra trước đã
    const press = (id: MoveId): InputFrame => {
      const followUp = id === 'extra' && self.move !== null && stepReady(s, me, self.move, 'extra');
      const keys = KEYS[id] | (id === 'forwardS' || id === 'throwJ' || (id === 'extra' && !followUp) ? toward : 0);
      return fresh(keys);
    };
    const start = (id: MoveId, certain: boolean): InputFrame => {
      holding = !certain && findBehavior(mine.moves[id], 'charge') !== undefined && chance(p.tricks);
      if (id !== last) {
        last = id;
        repeats = 0;
      }
      repeats++;
      running = id;
      length = 1;
      ultNow = chance(50);
      sure = certain;
      touchedAt = -1;
      thinkAt = 0;
      stage = 0;
      route = null;
      strung.clear();
      strung.add(id);
      if (chance(p.route)) {
        const cornered = Math.min(here.x - STAGE_LEFT, STAGE_RIGHT - here.x) < 60 * PX;
        const known = COMBOS[self.char].filter(
          (c) =>
            c.steps[0] === id &&
            self.meter >= c.bars * METER_BAR &&
            !(thrifty && c.bars > 0) &&
            (!c.corner || cornered) &&
            (!c.form || inForm) &&
            !(chasing && c.steps.includes('forwardS')) && // đang Zoomies thì hướng + U không ra Zoomies nữa
            !(own && c.steps.includes('downS')),
        );
        const special = inForm ? known.filter((c) => c.form) : []; // đang biến hình thì ưu tiên combo của dạng đó
        const list = special.length && chance(65) ? special : known;
        route = list[random(Math.max(1, list.length))] ?? null;
      }
      return press(id);
    };
    /** Bấm bước kế của combo mẫu; null = không theo combo nào, hoặc đã đứt. */
    const follow = (): InputFrame | null => {
      const now = route?.steps[stage],
        next = route?.steps[stage + 1];
      if (!route || !now || !next) return null;
      if (next !== now && doing(self, next)) {
        stage++;
        return follow();
      }
      const waiting = doing(self, now) || ready(self);
      if (!waiting || self.contact === 'block' || (next !== 'jump' && next !== 'rush' && next !== 'dash' && charges(next) && block < Infinity)) {
        route = null;
        return null;
      }
      if (!stepReady(s, me, now, next)) {
        const queued = self.bufButton !== 0 && !self.bufHeld && self.action !== 'move'; // nút đã bấm, còn chờ hết khựng
        if (!doing(self, now) && !queued) route = null; // đòn vừa rồi trượt
        return route ? 0 : null;
      }
      if (ready(self) && seen.action !== 'hitstun' && seen.action !== 'grabbed') {
        route = null; // nhìn lại thì đối thủ đã thoát
        return null;
      }
      const { keys, sided } = stepKeys(next);
      return fresh(keys | (sided ? toward : 0));
    };
    const jump = (direction: InputFrame): InputFrame => {
      jumpKeys = direction | Btn.JUMP;
      airSkill = chance(35);
      return fresh(jumpKeys);
    };

    const down =
      seen.action === 'falling' ||
      seen.action === 'grabbed' ||
      (seen.action === 'hitstun' && here.y > 0) ||
      (seen.action === 'knockdown' && theirFrame < KNOCKDOWN_FRAMES - 6);
    const teleports = !!findBehavior(mine.moves.forwardS, 'teleport'),
      run = Math.trunc((runOf(self) * (arenaOf(s).speed ?? 100)) / 100); // lội nước thì chậm
    /** Đối thủ tàng hình: chỉ biết chỗ thấy họ lần cuối, nên đoán là họ đang tới, thủ, nhảy, hay vung bừa. */
    const grope = (): InputFrame => {
      if (s.frame < guessUntil) return guess;
      const k = random(100);
      guessUntil = s.frame + 14 + random(20);
      guess = k < 45 ? guard : k < 58 ? toward : k < 70 ? back : 0;
      if (k >= 70 && k < 80) return jump(chance(50) ? toward : back);
      if (k >= 80 && k < 90) return start(chance(50) ? 'sweep' : 'j1', false);
      if (k >= 90 && usable('neutralS')) return start('neutralS', false);
      return guess;
    };
    /** Đường tới đối thủ có bẫy: bắn cho vỡ, nhảy qua, không được thì đứng ngoài. */
    const around = (keys: InputFrame): InputFrame => {
      if (keys !== toward || block > HAZARD + 14 * PX) return keys;
      if (findBehavior(mine.moves.neutralS, 'projectile') && usable('neutralS') && ready(self)) return start('neutralS', false);
      return block + HAZARD < mine.jumpVx * 34 && !attacking ? jump(toward) : block < HAZARD ? back : 0;
    };

    // 1. đang làm dở
    const hurt = self.action === 'hitstun' || self.action === 'falling';
    if (hurt && !wasHit) {
      burstNow = chance(p.burst);
      riseNow = chance(p.burst * 2);
    }
    wasHit = hurt;
    if (self.action === 'hitstun' && burstNow && self.comboHits >= 3 && self.meter >= METER_BAR && self.stamina >= BURST_COST)
      return press('burst');
    if (self.action === 'knockdown' && riseNow && self.actionFrame > p.delay) return fresh(Btn.DASH);
    if (hurt) route = null;
    // Doge giả của mình: đối thủ đứng cạnh mà chưa chạm thì tự cho nổ
    const beside = own?.kind === 'decoy' && !own.fuse && !seen.hidden && Math.abs(here.x - own.x) < BLAST && here.y < 90 * PX;
    if (beside && !inBlast) blowNow = chance(Math.min(100, p.tricks + 30));
    inBlast = beside;
    if (beside && blowNow && !down && !HELPLESS.includes(self.action) && !route) return fresh(Btn.DOWN | Btn.SKILL);
    const planned = follow();
    if (planned !== null) return planned;
    if (self.action === 'prejump') return jumpKeys;
    if (self.y > 0 && (self.action === 'jump' || self.action === 'move')) {
      // đang rơi xuống một cái két: lái ra khỏi miệng nó
      const below = self.vy < 0 && seen.objects.find((q) => q.kind === 'trap' && !q.busy && Math.abs(q.x - self.x) < HAZARD);
      const hold = below ? (below.x > self.x ? Btn.LEFT : Btn.RIGHT) : gap > 20 * PX ? jumpKeys & (Btn.LEFT | Btn.RIGHT) : 0;
      // tuyệt chiêu trên không: nối sau đòn đá trúng, hoặc bổ xuống người đang dở tay; không ném vào người đang rảnh vì sẽ bị đỡ
      const caught = seen.action === 'hitstun' || seen.action === 'dizzy',
        busy = caught || (theirMove !== null && !findBehavior(theirMove, 'counter') && seen.moveEnd - theirFrame >= 14);
      const linked =
        self.action === 'jump'
          ? busy
          : caught && p.combo > 1 && self.move === 'airJ2' && self.contact === 'hit' && landedAll(self, mine.moves.airJ2);
      const above = here.y - self.y > 30 * PX; // họ bay cao hơn hẳn thì đòn bổ xuống sẽ hụt
      // họ đang vung đòn ngay bên dưới: tuyệt chiêu chưa kịp ra đã bị đánh rớt
      const swinging =
        seen.action === 'move' && !!seen.move && self.y < 70 * PX && seen.actionFrame + dt <= lastActive(their.moves[seen.move]) && contactFrame(their, seen.move, mine, gap, self.y) > 0;
      if (linked && !above && !swinging && !self.airUltUsed && usable('airUlt') && contactFrame(aloft, 'airUlt', their, foeAt, self.y) > 0) {
        ultNow = chance(50);
        return press('airUlt');
      }
      if (self.action === 'move') return self.contact !== 'none' && self.move === 'airJ' && p.combo > 1 ? press('airJ2') : hold;
      if (airSkill && !self.airAttackUsed && self.vy < 0 && here.y === 0 && self.y < 80 * PX && gap < 60 * PX)
        return press('airS');
      const juggle = here.y > 0 && Math.abs(here.y - self.y) < 50 * PX;
      return !self.airAttackUsed &&
        gap < 60 * PX &&
        (juggle || framesToLand(self.y, self.vy, aloft.gravity) <= mine.moves.airJ.startup + 6)
        ? press('airJ')
        : hold;
    }
    if (self.action === 'dash') return gap < 62 * PX && !seen.hidden ? press('dashJ') : 0;
    if (!ready(self)) {
      // đang gồng: giữ nút tới khi đối thủ vào tầm thì thả
      const gather = self.action === 'move' && self.move ? findBehavior(mine.moves[self.move], 'charge') : undefined;
      if (holding && gather && self.actionFrame <= gather.at && gap > CLOSE) return KEYS[self.move!];
      if (self.action !== 'move' || self.y > 0) return guardNext || (attacking && guardNow) ? guard : 0;
      if (self.move !== running) {
        running = self.move;
        if (running) strung.add(running);
        length++;
        touchedAt = -1;
      }
      // đòn thứ hai của chiêu không gây đau. Hiện ra sau lưng thì đánh luôn; Zoomies thì chỉ lao khi họ không đỡ được
      if (self.contact === 'none' && !strikes(mine.moves[self.move!]) && usable('extra')) {
        const exposed = teleports || seen.action === 'hitstun' || (theirMove !== null && !attacking);
        return exposed && !down && p.combo > 1 && contactFrame(mine, 'extra', their, foeAt) > 0 ? press('extra') : 0;
      }
      if (self.contact !== 'none' && length < p.combo) {
        if (touchedAt < 0) touchedAt = s.frame;
        const landed = s.frame - p.delay >= touchedAt && seen.action === 'hitstun',
          pull = mine.moves[running!].pullTo,
          apart = pull === undefined ? gap + (mine.moves[running!].pushHit + 4) * PX : Math.min(gap, (pull + 8) * PX);
        const next =
          sure || landed
            ? plan.follow[running!]?.find(
                (id) =>
                  usable(id) &&
                  (!strung.has(id) || mine.moves[id].kind === 'light') &&
                  !(charges(id) && block < Infinity) && // trúng từ xa mà giữa đường có bẫy thì thôi, đừng bay qua
                  contactFrame(mine, id, their, apart, 0, landed) > 0,
              )
            : undefined;
        if (next) return press(next);
        if (running === 'launch' && landed) return jump(toward);
      }
      return guardNext && self.actionFrame > LENIENCY_FRAMES + 1 ? guard : 0;
    }
    if (seen.hidden) return grope();
    // 2. đòn đang tới
    let open = false;
    if (attacking && findBehavior(theirMove, 'counter')) return 0;
    if (
      attacking &&
      !jumping &&
      !findBehavior(theirMove, 'projectile') &&
      contactFrame(foeNow, seen.move!, mine, Math.max(0, gap - 6 * PX), here.y) > 0
    ) {
      if (guardNow) return theirMove.guard === 'unblockable' ? jump(back) : guard;
      open = true;
    }
    const flights = seen.shots.map((q) => ({
      ...q,
      flown: dt,
      guard: guardShot,
      hop: hopShot,
      blink: blinkShot,
    }));
    const thrown = findBehavior(theirMove, 'projectile');
    if (thrown && flights.length === 0)
      flights.push({
        id: 0,
        move: seen.move!,
        form: seen.form,
        x: seen.x,
        dir: seen.facing,
        left: thrown.range ?? Infinity,
        flown: theirFrame - thrown.frame,
        guard: guardNow,
        hop: hopNow,
        blink: blinkNow,
      });
    let incoming = false;
    for (const q of flights) {
      const shot = findBehavior(defFor(s.fighters[foe].char, q.form).moves[q.move], 'projectile');
      if (!shot) continue; // chiêu của viên đạn này không còn là đạn
      const flown = Math.max(0, q.flown) * shot.speed;
      const distance = (self.x - q.x) * q.dir - flown - (shot.box.x + shot.box.w) * PX - (mine.stand.w * PX) / 2;
      const arrives = Math.trunc(distance / shot.speed) + Math.max(0, -q.flown);
      if (arrives < -8 || distance > q.left - flown) continue;
      incoming = true;
      if (q.blink && teleports && usable('forwardS') && gap > 110 * PX && arrives > 9) return start('forwardS', true); // hiện ra sau lưng người vừa ném
      const lead = framesToRise(aloft, (shot.box.y + shot.box.h) * PX);
      if (q.hop && arrives >= lead && arrives <= lead + 8) return jump(toward);
      if (arrives > 6) continue;
      if (q.guard) return guard;
      open = true;
    }
    // két đặt ngay dưới chân: bước ra trước khi nó há miệng xong
    const under = seen.objects.find((q) => q.kind === 'trap' && !q.busy && Math.abs(q.x - self.x) < HAZARD);
    if (under && !open) {
      const out = under.x === self.x ? back : under.x > self.x ? Btn.LEFT : Btn.RIGHT;
      const walled = out === Btn.LEFT ? self.x - STAGE_LEFT < HAZARD : STAGE_RIGHT - self.x < HAZARD;
      return walled ? jump(out === Btn.LEFT ? Btn.RIGHT : Btn.LEFT) : out;
    }
    // 3. đối thủ nhảy vào
    if (jumping) {
      let end = 0;
      while (end < 60 && at(end).y > 0) end++;
      const onMe = seen.y > 0 ? Math.abs(at(end).x - self.x) < 80 * PX || gap < 60 * PX : gap < 160 * PX;
      if (onMe && antiAirNow)
        return seen.y > 0 && here.y > 0 && usable('upS') && contactFrame(mine, 'upS', their, foeAt) > 0 ? start('upS', true) : 0;
      if (onMe && guardNext) return guard;
    }
    // 4. đối thủ không đỡ được
    const free =
      seen.action === 'hitstun'
        ? seen.stun - dt
        : theirMove && !attacking && seen.move !== 'transform' // đang biến hình thì không đánh trúng được
          ? seen.moveEnd - theirFrame
          : 0;
    if (free > 0 && !incoming && (punishNow || (seen.action === 'hitstun' && p.combo > 1))) {
      const touching = (mine.push.w + their.push.w) * (PX / 2);
      const ahead = (w: number, n: number): Spot => {
        const f = foeAt(w + n);
        return { gap: Math.max(Math.min(touching, f.gap), f.gap - w * run), y: f.y };
      };
      for (const grounded of here.y > 0 ? [true, false] : [true])
        for (const id of plan.punish)
          if (usable(id) && !(id === 'neutralS' && tired(id)) && (block > gap || findBehavior(mine.moves[id], 'projectile')))
            for (let w = 0; w < free; w++) {
              const shot = findBehavior(mine.moves[id], 'projectile');
              const hit = shot ? shot.frame : contactFrame(mine, id, their, (n) => ahead(w, n), 0, seen.action === 'hitstun');
              if (hit > 0 && w + hit <= free && (!grounded || at(w + hit).y === 0))
                return w === 0 ? start(id, true) : gap > touching + run ? toward : 0;
            }
      // xa quá không với tới: hiện ra sau lưng họ
      if (teleports && blinkNow && usable('forwardS') && gap > 100 * PX && here.y === 0 && free > BLINK)
        return start('forwardS', true);
    }
    // 5. tự quyết định
    const shell = seen.action === 'guard' && gap <= 42 * PX && !jumping; // đối thủ thủ lì thì vật
    const room = side === 1 ? self.x - STAGE_LEFT : STAGE_RIGHT - self.x;
    const bored = still >= PATIENCE;
    if (s.frame >= thinkAt || bored) {
      thinkAt = s.frame + p.think[0] + random(p.think[1] - p.think[0] + 1);
      stepIn = chance(p.step);
      sway = random(3);
      giveGround = chance(60) && !inForm && self.stealth === 0;
      if (room < CORNER && !jumping && gap < mine.jumpVx * 36 && chance(down ? 60 : 30)) return jump(toward);
      if (!incoming && !(jumping && gap < 200 * PX) && chance(p.tricks)) {
        const v: View = {
          gap: gap / PX,
          hp: (100 * self.hp) / mine.maxHp,
          bars: Math.trunc(self.meter / METER_BAR),
          down,
          coming: seen.vx * side < 0,
          form: inForm,
          haste: self.haste > 0,
          power: self.power > 0,
          stealth: self.stealth > 0,
          placed: own !== undefined,
        };
        const trick = plan.tricks.find(([id, percent, when]) => when(v) && usable(id) && chance(percent));
        if (trick) {
          if (trick[0] === 'transform') saving = chance(p.tricks);
          return start(trick[0], false);
        }
      }
      if (!down && !jumping) {
        if (shell && chance(p.punish)) return start('throwJ', true);
        if (usable('ult') && contactFrame(mine, 'ult', their, foeAt) > 0 && gap > 60 * PX && chance(p.super))
          return start('ult', false);
        if (usable('super') && contactFrame(mine, 'super', their, foeAt) > 0 && chance(p.super)) return start('super', true);
        const eager = inForm || self.stealth > 0 || self.haste > 0 || self.power > 0 ? 160 : 100; // tác dụng sắp hết: tranh thủ
        if (bored || chance((p.attack * (CHARS[self.char].zeal?.[o.level] ?? 100) * eager) / 10_000)) {
          const list = plan.openers.filter(
            ([id, from, to]) =>
              gap >= from * PX &&
              gap <= to * PX &&
              (id === 'jump'
                ? block > gap || block + HAZARD < mine.jumpVx * 34
                : id === 'dash'
                  ? self.stamina >= 2 * APPROACH_COST && block > gap
                  : id === 'wait'
                    ? !bored && !inForm
                    : usable(id) && !tired(id) && (block > gap || !charges(id))) &&
              (!incoming || id === 'wait' || (id !== 'jump' && id !== 'dash' && !!findBehavior(mine.moves[id], 'projectile'))),
          );
          let pick = random(
            Math.max(
              1,
              list.reduce((sum, x) => sum + x[3], 0),
            ),
          );
          const id = list.find((x) => (pick -= x[3]) < 0)?.[0];
          if (id === 'jump') return jump(toward);
          if (id === 'dash') {
            thinkAt = 0;
            return fresh(Btn.DOWN | Btn.DASH);
          }
          if (id && id !== 'wait') return start(id, false);
        }
      }
    }
    // 6. giữ khoảng cách và thế thủ
    if (bored) return around(toward);
    const close = tired('neutralS') || inForm || self.stealth > 0, // đang mạnh thì ép sát
      lure = own?.kind === 'trap' && !own.fuse && own.left > 200 && !inForm; // két đang há miệng: đứng sau nó mà dụ
    const near = close ? 0 : lure ? 150 * PX : plan.near * PX,
      far = close ? Math.min(80, plan.far) * PX : lure ? Math.max(300, plan.far) * PX : plan.far * PX;
    const want = gap > far || (room < CORNER && gap > near) ? toward : gap < near && room > CORNER && giveGround ? back : 0;
    const unseen =
      !down &&
      free <= 6 &&
      GROUND.some((id) => {
        const m = their.moves[id];
        // chiêu hút với quá xa, tính vào thì đứng thủ cả trận
        const c =
          m.guard === 'unblockable' || m.pullTo !== undefined || !strikes(m)
            ? 0
            : contactFrame(their, id, mine, Math.max(0, gap - 4 * PX));
        return c > 0 && c < p.delay + 2;
      });
    const face = self.facing === side ? 0 : toward;
    const go = around(
      unseen && guardNext && !open && self.stamina > 150
        ? want === toward && stepIn
          ? toward
          : guard
        : want !== 0
          ? want
          : sway === 0
            ? toward
            : sway === 1 && !unseen && room > CORNER
              ? back
              : face,
    );
    if (go !== walk && go !== guard && s.frame < walkUntil) return walk === back && unseen ? face : walk;
    if (go !== walk) {
      walk = go;
      walkUntil = s.frame + HOLD;
    }
    return go;
  }

  return {
    read(s) {
      if (s.frame === lastFrame) return lastOut;
      const { seen, dt } = memory.look(s),
        self = s.fighters[me];
      roll(seen);
      still = s.phase === 'fight' && (self.action === 'idle' || self.action === 'guard') ? still + 1 : 0;
      if (s.phase !== 'fight') {
        thinkAt = s.frame + 1 + random(p.think[1]);
        if (lastPhase === 'fight') saving = chance(p.tricks);
      }
      lastPhase = s.phase;
      lastFrame = s.frame;
      lastOut = s.phase === 'fight' ? heed(s, decide(s, seen, dt)) : 0;
      return lastOut;
    },
    dispose() {},
  };
}

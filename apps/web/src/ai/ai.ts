import {
  Btn,
  KNOCKDOWN_FRAMES,
  LENIENCY_FRAMES,
  METER_MAX,
  PX,
  STAGE_LEFT,
  STAGE_RIGHT,
  characters,
  findBehavior,
  isActionable,
} from '@meme/sim';
import type { FighterState, GameState, InputFrame, MoveId, PlayerIndex } from '@meme/sim';
import type { InputSource } from '../input/keyboard.ts';
import { contactFrame, framesToLand, framesToRise, lastActive } from './frameData.ts';
import type { Spot } from './frameData.ts';
import { Memory, predict } from './memory.ts';
import type { Seen } from './memory.ts';
import { CHARS, LEVELS } from './params.ts';
import type { AiLevel } from './params.ts';
export type { AiLevel } from './params.ts';

const KEYS: Record<MoveId, InputFrame> = {
  standL: Btn.LIGHT,
  standL2: Btn.LIGHT,
  standL3: Btn.LIGHT,
  standH: Btn.HEAVY,
  standH2: Btn.HEAVY,
  crouchL: Btn.DOWN | Btn.LIGHT,
  crouchH: Btn.DOWN | Btn.HEAVY,
  jumpL: Btn.LIGHT,
  jumpH: Btn.HEAVY,
  neutralS: Btn.SPECIAL,
  forwardS: Btn.SPECIAL,
  upS: Btn.UP | Btn.SPECIAL,
  downS: Btn.DOWN | Btn.SPECIAL,
  super: Btn.HEAVY | Btn.SPECIAL,
};
const BUTTONS = Btn.LIGHT | Btn.HEAVY | Btn.SPECIAL;
const GROUND: readonly MoveId[] = ['standL', 'standH', 'crouchL', 'crouchH', 'neutralS', 'forwardS', 'upS', 'downS'];
const LOOK = 70; // đoán trước tối đa 70 khung
const HOLD = 10; // giữ một hướng ít nhất 10 khung, không thì rung ở mép tầm đòn
const CORNER = 80 * PX; // không tự lùi vào 80 px sát tường
const PATIENCE = 90; // đứng hoặc ngồi yên tối đa 90 khung
const REPEAT = 3; // không mở màn quá 3 lần liền bằng cùng một đòn

/** Cử động được ngay trong khung sắp chạy, kể cả khi đòn, khựng hoặc nằm vừa hết. */
const ready = (f: FighterState): boolean =>
  isActionable(f) ||
  (f.y === 0 &&
    f.holdLeft === 0 &&
    ((f.action === 'move' && f.actionFrame >= f.moveEnd) ||
      ((f.action === 'hitstun' || f.action === 'blockstun') && f.stun === 0) ||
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

  let lastFrame = -1,
    lastOut: InputFrame = 0,
    before: Seen | null = null;
  let guardNext = chance(p.guard),
    guardNow = false,
    hopNow = false,
    punishNow = false,
    antiAirNow = false,
    shotId = 0,
    guardShot = false,
    hopShot = false;
  let running: MoveId | null = null,
    length = 0,
    sure = false,
    touchedAt = -1; // chuỗi đòn đang đánh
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
    }
    const shot = seen.shots[0];
    if (shot && shot.id !== shotId) {
      shotId = shot.id;
      guardShot = guardNow;
      hopShot = hopNow;
    }
    if (seen.action === 'prejump' && before?.action !== 'prejump') antiAirNow = chance(p.antiAir);
    before = seen;
  }

  function decide(s: Readonly<GameState>, seen: Seen, dt: number): InputFrame {
    const self = s.fighters[me],
      mine = characters[self.char],
      their = characters[s.fighters[foe].char],
      plan = CHARS[self.char];
    const path = predict(seen, their, dt + LOOK),
      at = (n: number) => path[Math.min(dt + n, dt + LOOK)]!,
      here = at(0);
    const side = here.x > self.x || (here.x === self.x && self.facing === 1) ? 1 : -1,
      gap = Math.abs(here.x - self.x);
    const toward = side === 1 ? Btn.RIGHT : Btn.LEFT,
      back = side === 1 ? Btn.LEFT : Btn.RIGHT,
      low = back | Btn.DOWN;
    const foeAt = (n: number): Spot => ({ gap: (at(n).x - self.x) * side, y: at(n).y });
    const theirMove = seen.action === 'move' && seen.move ? their.moves[seen.move] : null,
      theirFrame = seen.actionFrame + dt;
    const jumping = (seen.y > 0 || seen.action === 'prejump') && (!theirMove || seen.move === 'jumpL' || seen.move === 'jumpH');
    const attacking = theirMove !== null && theirFrame <= lastActive(theirMove);

    const tired = (id: MoveId): boolean => id === last && repeats >= REPEAT;
    const usable = (id: MoveId): boolean =>
      id === 'super'
        ? self.meter >= METER_MAX
        : !findBehavior(mine.moves[id], 'projectile') || !s.projectiles.some((q) => q.owner === me);
    const press = (id: MoveId): InputFrame => {
      const keys = KEYS[id] | (id === 'forwardS' ? (self.facing === 1 ? Btn.RIGHT : Btn.LEFT) : 0);
      return keys & BUTTONS & self.input ? keys & ~BUTTONS : keys; // nút còn đang giữ thì nhả ra trước đã
    };
    const start = (id: MoveId, certain: boolean): InputFrame => {
      if (id !== last) {
        last = id;
        repeats = 0;
      }
      repeats++;
      running = id;
      length = 1;
      sure = certain;
      touchedAt = -1;
      thinkAt = 0;
      return press(id);
    };
    const jump = (direction: InputFrame): InputFrame => {
      jumpKeys = direction | Btn.UP;
      return jumpKeys;
    };

    // 1. đang làm dở
    const upright = jumping || (attacking && theirMove?.guard === 'overhead');
    if (self.action === 'prejump') return jumpKeys;
    if (self.action === 'jump')
      return !self.airAttackUsed && gap < 90 * PX && framesToLand(self.y, self.vy, mine.gravity) <= mine.moves.jumpH.startup + 3
        ? press('jumpH')
        : 0;
    if (!ready(self)) {
      if (self.action !== 'move' || self.y > 0) return guardNext || (attacking && guardNow) ? (upright ? back : low) : 0;
      if (self.move !== running) {
        running = self.move;
        length++;
        touchedAt = -1;
      }
      if (self.contact !== 'none' && length < p.combo) {
        if (touchedAt < 0) touchedAt = s.frame;
        const landed = s.frame - p.delay >= touchedAt && seen.action === 'hitstun',
          apart = gap + (mine.moves[running!].pushHit + 4) * PX;
        const next =
          sure || landed
            ? plan.follow[running!]?.find((id) => usable(id) && contactFrame(mine, id, their, apart) > 0)
            : undefined;
        if (next) return press(next);
      }
      return guardNext && self.actionFrame > LENIENCY_FRAMES + 1 ? low : 0;
    }
    // 2. đòn đang tới
    let open = false;
    if (attacking && findBehavior(theirMove, 'counter')) return 0;
    if (
      attacking &&
      !jumping &&
      !findBehavior(theirMove, 'projectile') &&
      contactFrame(their, seen.move!, mine, Math.max(0, gap - 6 * PX)) > 0
    ) {
      if (guardNow) return theirMove.guard === 'unblockable' ? jump(back) : upright ? back : low;
      open = true;
    }
    const flights = seen.shots.map((q) => ({ ...q, flown: dt, guard: guardShot, hop: hopShot }));
    const thrown = findBehavior(theirMove, 'projectile');
    if (thrown && flights.length === 0)
      flights.push({
        id: 0,
        move: seen.move!,
        x: seen.x,
        dir: seen.facing,
        left: thrown.range ?? Infinity,
        flown: theirFrame - thrown.frame,
        guard: guardNow,
        hop: hopNow,
      });
    let incoming = false;
    for (const q of flights) {
      const shot = findBehavior(their.moves[q.move], 'projectile')!,
        flown = Math.max(0, q.flown) * shot.speed;
      const distance = (self.x - q.x) * q.dir - flown - (shot.box.x + shot.box.w) * PX - (mine.stand.w * PX) / 2;
      const arrives = Math.trunc(distance / shot.speed) + Math.max(0, -q.flown);
      if (arrives < -8 || distance > q.left - flown) continue;
      incoming = true;
      const lead = framesToRise(mine, (shot.box.y + shot.box.h) * PX);
      if (q.hop && arrives >= lead && arrives <= lead + 8) return jump(toward);
      if (arrives > 6) continue;
      if (q.guard) return low;
      open = true;
    }
    // 3. đối thủ nhảy vào
    if (jumping) {
      let end = 0;
      while (end < 60 && at(end).y > 0) end++;
      const onMe = seen.y > 0 ? Math.abs(at(end).x - self.x) < 80 * PX || gap < 60 * PX : gap < 160 * PX;
      if (onMe && antiAirNow)
        return seen.y > 0 && here.y > 0 && usable('upS') && contactFrame(mine, 'upS', their, foeAt) > 0 ? start('upS', true) : 0;
      if (onMe && guardNext) return back;
    }
    // 4. đối thủ không đỡ được
    const free = seen.action === 'hitstun' ? seen.stun - dt : theirMove && !attacking ? seen.moveEnd - theirFrame : 0;
    if (free > 0 && !incoming && (punishNow || (seen.action === 'hitstun' && p.combo > 1))) {
      const touching = (mine.push.w + their.push.w) * (PX / 2);
      for (const grounded of here.y > 0 ? [true, false] : [true])
        for (const id of plan.punish)
          if (usable(id) && !(id === 'neutralS' && tired(id)))
            for (let w = 0; w < free; w++) {
              const shot = findBehavior(mine.moves[id], 'projectile');
              const hit = shot
                ? shot.frame
                : contactFrame(mine, id, their, (n) => {
                    const f = foeAt(w + n);
                    return { gap: Math.max(Math.min(touching, f.gap), f.gap - w * mine.walkF), y: f.y };
                  });
              if (hit > 0 && w + hit <= free && (!grounded || at(w + hit).y === 0))
                return w === 0 ? start(id, true) : gap > touching + mine.walkF ? toward : 0;
            }
    }
    // 5. tự quyết định
    const down =
      seen.action === 'falling' ||
      seen.action === 'grabbed' ||
      (seen.action === 'knockdown' && theirFrame < KNOCKDOWN_FRAMES - 6);
    const room = side === 1 ? self.x - STAGE_LEFT : STAGE_RIGHT - self.x;
    const bored = still >= PATIENCE;
    if (s.frame >= thinkAt || bored) {
      thinkAt = s.frame + p.think[0] + random(p.think[1] - p.think[0] + 1);
      stepIn = chance(p.step);
      sway = random(3);
      giveGround = chance(60);
      if (room < CORNER && !jumping && gap < mine.jumpVx * 36 && chance(down ? 60 : 30)) return jump(toward);
      if (!down && !jumping) {
        if (usable('super') && contactFrame(mine, 'super', their, foeAt) > 0 && chance(p.super)) return start('super', true);
        if (bored || chance(p.attack)) {
          const list = plan.openers.filter(
            ([id, from, to]) =>
              gap >= from * PX &&
              gap <= to * PX &&
              (id === 'jump' || (id === 'wait' ? !bored : usable(id) && !tired(id))) &&
              (!incoming || id === 'neutralS' || id === 'wait'),
          );
          let pick = random(
            Math.max(
              1,
              list.reduce((sum, x) => sum + x[3], 0),
            ),
          );
          const id = list.find((x) => (pick -= x[3]) < 0)?.[0];
          if (id === 'jump') return jump(toward);
          if (id && id !== 'wait') return start(id, false);
        }
      }
    }
    // 6. giữ khoảng cách và thế thủ
    if (bored) return toward;
    const near = tired('neutralS') ? 0 : plan.near * PX,
      far = tired('neutralS') ? Math.min(80, plan.far) * PX : plan.far * PX;
    const want = gap > far || (room < CORNER && gap > near) ? toward : gap < near && room > CORNER && giveGround ? back : 0;
    const unseen =
      !down &&
      free <= 6 &&
      GROUND.some((id) => {
        const c = their.moves[id].guard === 'unblockable' ? 0 : contactFrame(their, id, mine, Math.max(0, gap - 4 * PX));
        return c > 0 && c < p.delay + 2;
      });
    const mayGuard = !open && (guardNext || !unseen);
    const go =
      unseen && guardNext && !open
        ? want === toward && stepIn
          ? toward
          : want === back
            ? back
            : low
        : want === toward || (want === back && mayGuard)
          ? want
          : sway === 0
            ? toward
            : sway === 1 && mayGuard && room > CORNER
              ? back
              : 0;
    if (go !== walk && go !== low && s.frame < walkUntil && (mayGuard || !(walk & back))) return walk;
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
      still = s.phase === 'fight' && (self.action === 'idle' || self.action === 'crouch') ? still + 1 : 0;
      if (s.phase !== 'fight') thinkAt = s.frame + 1 + random(p.think[1]);
      lastFrame = s.frame;
      lastOut = s.phase === 'fight' ? decide(s, seen, dt) : 0;
      return lastOut;
    },
    dispose() {},
  };
}

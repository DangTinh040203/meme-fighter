import { afterEach, describe, expect, test } from 'vitest';
import { Btn, characters, cloneState, hashState, step } from '../src/index.ts';
import type { Behavior, GameEvent, GameState, InputFrame, MoveDef, MoveId, PlayerIndex } from '../src/index.ts';
import { fight, run } from './helpers.ts';

/** Chưa nhân vật nào dùng các khối này, nên thay tạm một đòn của Doge rồi trả lại sau mỗi test. */
const moves = characters.doge.moves as Record<MoveId, MoveDef>,
  original = { ...moves };
afterEach(() => void Object.assign(moves, original));
const plain: MoveDef = {
  ...original.neutralS,
  startup: 4,
  active: 2,
  recovery: 10,
  damage: 20,
  stamina: 0,
  hitstun: 30,
  blockstun: 20,
  pushHit: 0,
  pushBlock: 0,
  hitstop: 0,
  knockdown: false,
  launch: 0,
  hitboxes: [],
};
const make = (id: MoveId, behaviors: Behavior[], more: Partial<MoveDef> = {}): void => void (moves[id] = { ...plain, ...more, behaviors });
type Shot = Extract<Behavior, { type: 'projectile' }>;
const shot = (o: Partial<Shot>): Shot => ({ type: 'projectile', frame: 5, box: { x: -10, y: 0, w: 20, h: 60 }, speed: 500, range: null, ...o });
/** hai Doge đứng cách nhau; `me` là người ra đòn */
const duel = (me: PlayerIndex, gap: number) => {
  const s = fight('doge', 'doge', { gap, meter: [1200, 1200] });
  const foe: PlayerIndex = me === 0 ? 1 : 0;
  const go = (n: number, a: InputFrame = 0, b: InputFrame = 0): GameEvent[] => run(s, n, me === 0 ? a : b, me === 0 ? b : a);
  return { s, go, foe, a: s.fighters[me], d: s.fighters[foe] };
};
/** hướng về phía `foe` */
const TO = (foe: PlayerIndex) => (foe === 1 ? Btn.RIGHT : Btn.LEFT);
const count = (ev: GameEvent[], type: string, who?: PlayerIndex) => ev.filter((e) => e.type === type && (who === undefined || e.fighter === who)).length;
/** chờ tới khi `done`, quá 100 khung thì báo hỏng chứ không treo */
const until = (done: () => unknown, tick: () => void): void => {
  for (let i = 0; !done(); i++) {
    if (i > 100) throw new Error('chờ quá 100 khung');
    tick();
  }
};
const lift = (s: GameState, i: PlayerIndex, y: number) => Object.assign(s.fighters[i], { action: 'jump', y, vy: 0 });
const sides = [0, 1] as const;

describe.each(sides)('đạn kiểu mới, người chơi %i ra đòn', (me) => {
  test('x, y dời chỗ hiện ra, tính bằng px về phía trước mặt', () => {
    make('neutralS', [shot({ x: 40, y: 30, speed: 0, life: 10 })]);
    const { s, go, a } = duel(me, 400);
    go(1, Btn.SKILL);
    go(5);
    expect(s.projectiles[0]).toMatchObject({ x: a.x + 4000 * a.facing, y: 3000 });
  });
  test('vy âm: chạm sàn thì nằm lại đó, hết life mới mất', () => {
    make('neutralS', [shot({ y: 30, vy: -1000, speed: 300, life: 20 })]);
    const { s, go } = duel(me, 400);
    go(1, Btn.SKILL);
    go(10);
    const x = s.projectiles[0]!.x;
    expect(s.projectiles[0]!.y).toBe(0);
    go(5);
    expect(s.projectiles[0]!.x).toBe(x);
    go(12);
    expect(s.projectiles).toEqual([]);
  });
  test('hits: đứng lại đánh đủ nhịp, chỉ nhịp cuối hất lên, tính là một đòn', () => {
    make('neutralS', [shot({ hits: 4, interval: 6 })], { launch: 900 });
    const { s, go, d } = duel(me, 150);
    go(1, Btn.SKILL);
    const hits: number[] = [];
    for (let i = 0; i < 80; i++) {
      if (count(go(1), 'hit')) hits.push(s.frame);
      if (hits.length === 3) expect(d.y).toBe(0);
    }
    expect(hits).toHaveLength(4);
    expect(hits.map((h, i) => (i ? h - hits[i - 1]! : 6))).toEqual([6, 6, 6, 6]);
    expect(d.comboMoves).toBeLessThanOrEqual(1);
    expect(s.projectiles).toEqual([]);
  });
  test('hits: đỡ được từng nhịp; đối thủ thoát ra thì đạn bay tiếp chứ không kẹt lại', () => {
    make('neutralS', [shot({ hits: 3, interval: 6 })]);
    const one = duel(me, 150);
    one.go(1, Btn.SKILL, Btn.DOWN);
    const ev = one.go(70, 0, Btn.DOWN);
    expect([count(ev, 'block'), count(ev, 'hit')]).toEqual([3, 0]);
    const two = duel(me, 150);
    two.go(1, Btn.SKILL);
    until(() => two.s.projectiles[0]?.struck === 1, () => void two.go(1));
    two.d.x = two.a.x - 9000 * two.a.facing;
    two.go(200);
    expect(two.s.projectiles).toEqual([]);
  });
  test('returns: trúng một lần lúc đi, một lần lúc về, về tới tay thì mất', () => {
    make('neutralS', [shot({ returns: true, range: 20000 })]);
    const { s, go } = duel(me, 100);
    go(1, Btn.SKILL);
    expect(count(go(120), 'hit')).toBe(2);
    expect(s.projectiles).toEqual([]);
  });
  test('returns: lượt đi hụt thì lượt về vẫn chỉ trúng một lần, từ sau lưng nên không đỡ được', () => {
    make('neutralS', [shot({ returns: true, range: 20000 })]);
    const { s, go, a, d, foe } = duel(me, 100);
    lift(s, foe, 20000);
    go(1, Btn.SKILL);
    until(
      () => s.projectiles[0]?.back,
      () => {
        d.y = 20000;
        go(1);
      },
    );
    Object.assign(d, { action: 'guard', y: 0, vy: 0, x: a.x + 10000 * a.facing });
    const ev = go(120, 0, Btn.DOWN);
    expect([count(ev, 'hit'), count(ev, 'block')]).toEqual([1, 0]);
  });
  test('returns: người ném bị đánh giữa chừng thì đạn vẫn về, không ném tiếp được khi chưa về', () => {
    make('neutralS', [shot({ returns: true, range: 20000 })]);
    const { s, go, a } = duel(me, 400);
    go(1, Btn.SKILL);
    go(30);
    expect(count(go(2, Btn.SKILL), 'moveStart')).toBe(0);
    Object.assign(a, { action: 'hitstun', stun: 20, move: null });
    go(120);
    expect(s.projectiles).toEqual([]);
  });
  test('blocksSkill false: ném được chiêu khác, viên cũ còn nguyên, nhưng không ném lại chính nó', () => {
    make('neutralS', [shot({ speed: 0, life: 200, blocksSkill: false })]);
    make('forwardS', [shot({ speed: 100 })]);
    const { s, go, foe } = duel(me, 500);
    go(1, Btn.SKILL);
    go(30);
    go(3, Btn.SKILL);
    go(15);
    expect(s.projectiles.map((p) => p.move)).toEqual(['neutralS']);
    go(3, Btn.SKILL | TO(foe));
    go(8);
    expect(s.projectiles.map((p) => p.move)).toEqual(['neutralS', 'forwardS']);
  });
});

describe.each(sides)('bắt trên không, người chơi %i ra đòn', (me) => {
  const grab: Behavior = { type: 'commandGrab', range: 8000, lock: 20, recovery: 10, grabsHitstun: false, air: true };
  test('bắt người đang bay, treo tại chỗ rồi mới buông; không bắt người đứng đất', () => {
    make('neutralS', [grab]);
    const { s, go, a, d, foe } = duel(me, 60);
    go(1, Btn.SKILL);
    expect(count(go(100), 'grab')).toBe(0);
    lift(s, foe, 6000);
    go(1, Btn.SKILL);
    until(
      () => a.holdLeft,
      () => {
        d.y = 6000;
        d.vy = 0;
        go(1);
      },
    );
    const y = d.y;
    go(10);
    expect([d.action, d.y]).toEqual(['grabbed', y]);
    expect(count(go(20), 'hit')).toBe(1);
    expect(d.action).toBe('falling');
  });
  test('bắt được người đang bị tung, nhưng mỗi combo một lần', () => {
    make('neutralS', [grab], { launch: 900 });
    const { s, go, a, d } = duel(me, 60);
    const juggled = () => Object.assign(d, { action: 'hitstun', stun: 60, y: 6000, vy: 300, vx: 0, x: a.x + 5000 * a.facing });
    juggled();
    go(1, Btn.SKILL);
    expect(count(go(8), 'grab')).toBe(1);
    go(45);
    expect(d.action).toBe('hitstun');
    juggled();
    go(1, Btn.SKILL);
    expect(count(go(8), 'grab')).toBe(0);
    expect(s.fighters.some((f) => f.action === 'grabbed')).toBe(false);
  });
  test('bay quá cao thì hụt; bị đánh lúc đang với tay thì không bắt được', () => {
    make('neutralS', [grab]);
    const { s, go, a, d, foe } = duel(me, 60);
    lift(s, foe, 20000);
    go(1, Btn.SKILL);
    expect(count(go(8), 'grab')).toBe(0);
    go(60);
    lift(s, foe, 6000);
    go(2, Btn.SKILL);
    Object.assign(a, { action: 'hitstun', stun: 20, move: null });
    d.y = 6000;
    expect(count(go(8), 'grab')).toBe(0);
  });
});

describe.each(sides)('khoá nút U và phá đỡ, người chơi %i ra đòn', (me) => {
  const box = [{ from: 5, to: 6, box: { x: 0, y: 0, w: 90, h: 80 } }];
  test('trúng thì đối thủ không ra được chiêu U nào, đòn thường vẫn ra; hết giờ thì ra lại được', () => {
    make('j1', [], { kind: 'light', seal: 90, hitboxes: box, hitstun: 10 });
    const { go, foe, d } = duel(me, 60);
    go(1, Btn.ATTACK);
    expect(count(go(8), 'sealed', foe)).toBe(1);
    go(20);
    for (const dir of [0, TO(me), Btn.UP, Btn.DOWN]) {
      expect(count(go(2, 0, Btn.SKILL | dir), 'moveStart', foe)).toBe(0);
      go(3);
    }
    const left = d.sealed;
    expect(left).toBeGreaterThan(0);
    go(left + 12);
    expect(d.sealed).toBe(0);
    expect(count(go(3, 0, Btn.SKILL), 'moveStart', foe)).toBe(1);
  });
  test('trên không cũng khoá; đang khoá mà trúng nữa thì không cộng giờ', () => {
    make('j1', [], { kind: 'light', seal: 90, hitboxes: box });
    const { s, go, foe, d } = duel(me, 60);
    d.sealed = 40;
    go(1, Btn.ATTACK);
    expect(count(go(8), 'sealed')).toBe(0);
    expect(d.sealed).toBeLessThan(40);
    Object.assign(d, { stun: 0, move: null, airAttackUsed: false });
    lift(s, foe, 9000);
    expect(count(go(2, 0, Btn.SKILL), 'moveStart', foe)).toBe(0);
  });
  test('đỡ được thì không bị khoá; đòn phá đỡ thì vỡ đỡ ngay dù còn đầy sức', () => {
    make('j1', [], { kind: 'light', seal: 90, hitboxes: box });
    const one = duel(me, 60);
    one.go(1, Btn.ATTACK, Btn.DOWN);
    const ev = one.go(8, 0, Btn.DOWN);
    expect([count(ev, 'block'), one.d.sealed, count(ev, 'guardBreak')]).toEqual([1, 0, 0]);
    make('j1', [], { kind: 'light', guardBreak: true, hitboxes: box });
    const two = duel(me, 60);
    two.go(1, Btn.ATTACK, Btn.DOWN);
    expect(count(two.go(8, 0, Btn.DOWN), 'guardBreak', two.foe)).toBe(1);
    expect(two.d.action).toBe('dizzy');
  });
});

test('hai bên cùng dùng thì trận vẫn đối xứng, tua lại vẫn ra như cũ', () => {
  make('neutralS', [shot({ returns: true, range: 20000, y: 10 })], { seal: 60 });
  make('forwardS', [shot({ hits: 4, interval: 6, blocksSkill: false })], { guardBreak: true });
  make('upS', [{ type: 'commandGrab', range: 8000, lock: 20, recovery: 10, grabsHitstun: false, air: true }]);
  const s = fight('doge', 'doge', { gap: 200, rules: { infiniteTime: true, autoRefill: true } });
  const keys = [0, Btn.SKILL, Btn.SKILL | Btn.RIGHT, Btn.SKILL | Btn.UP, Btn.JUMP, Btn.RIGHT, Btn.LEFT, Btn.ATTACK];
  const flip = (a: number) => (a & Btn.RIGHT ? (a & ~Btn.RIGHT) | Btn.LEFT : a & Btn.LEFT ? (a & ~Btn.LEFT) | Btn.RIGHT : a);
  let old = cloneState(s);
  const inputs: number[] = [];
  for (let i = 0; i < 4000; i++) {
    const a = keys[(Math.trunc(i / 7) * 5 + Math.trunc(i / 91)) % keys.length]!;
    if (i % 40 === 0) {
      old = cloneState(s);
      inputs.length = 0;
    }
    inputs.push(a);
    step(s, a, flip(a));
    const [p, q] = s.fighters.map((f, k) => [k ? 64000 - f.x : f.x, f.y, f.hp, f.sealed, f.action]);
    expect(p, `khung ${i}`).toEqual(q);
    if (i % 40 === 39) {
      for (const x of inputs) step(old, x, flip(x));
      expect(hashState(old)).toBe(hashState(s));
    }
  }
});

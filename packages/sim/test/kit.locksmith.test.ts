import { describe, expect, test } from 'vitest';
import { Btn, METER_BAR, METER_MAX, characters, forms, isActionable } from '../src/index.ts';
import type { GameEvent, GameState, InputFrame, MoveId, PlayerIndex } from '../src/index.ts';
import { HP, fight, run, runUntil } from './helpers.ts';

const { LEFT, RIGHT, UP, DOWN, ATTACK, SKILL, SUPER } = Btn;
const day = forms.locksmith!;

interface Side {
  s: GameState;
  me: PlayerIndex;
  /** hướng về phía đối thủ */
  to: number;
  away: number;
  dir: 1 | -1;
  go: (n: number, mine?: InputFrame, theirs?: InputFrame) => GameEvent[];
  until: (done: (s: GameState) => boolean, mine?: InputFrame, theirs?: InputFrame) => number;
}
/** Safecracker đứng bên trái (người chơi 0) hoặc bên phải (người chơi 1). */
function side(me: PlayerIndex, gap: number, form = false, meter = METER_MAX): Side {
  const s = me
    ? fight('gigachad', 'locksmith', { gap, meter: [0, meter] })
    : fight('locksmith', 'gigachad', { gap, meter: [meter, 0] });
  if (form) Object.assign(s.fighters[me], { form: 1, formLeft: 720 });
  const pair = (a: InputFrame, b: InputFrame): [InputFrame, InputFrame] => (me ? [b, a] : [a, b]);
  return {
    s,
    me,
    to: me ? LEFT : RIGHT,
    away: me ? RIGHT : LEFT,
    dir: me ? -1 : 1,
    go: (n, mine = 0, theirs = 0) => run(s, n, ...pair(mine, theirs)),
    until: (done, mine = 0, theirs = 0) => runUntil(s, done, ...pair(mine, theirs)),
  };
}
const self = (k: Side) => k.s.fighters[k.me];
const foe = (k: Side) => k.s.fighters[k.me ? 0 : 1];
const lost = (k: Side) => HP.gigachad - foe(k).hp;
const gapPx = (k: Side) => Math.abs(foe(k).x - self(k).x) / 100;
const mine = (k: Side, events: GameEvent[], type: string, move?: MoveId) =>
  events.filter((e) => e.type === type && e.fighter === k.me && (!move || e.move === move)).length;
/** Đối thủ giữ đỡ, quay mặt vào. */
const block = (k: Side) => DOWN | k.away;

describe.each([0, 1] as const)('Safecracker ở phía người chơi %i', (me) => {
  test('J4: giữ J thì gồng, đầy thì đau hơn; bấm nhả ngay thì như thường', () => {
    const hit = (hold: boolean) => {
      const k = side(me, 40);
      Object.assign(self(k), { chainFrom: 'j3', chainLeft: 10 });
      k.go(1, ATTACK);
      k.go(80, hold ? ATTACK : 0);
      return lost(k);
    };
    expect(hit(true)).toBeGreaterThan(hit(false) + 25);
  });
  test('giữ J từ J1: chuỗi đi tới J4 mà J4 không gồng', () => {
    const k = side(me, 40);
    const events = k.go(120, ATTACK);
    expect(events.some((e) => e.type === 'moveStart' && e.fighter === me && e.move === 'j4')).toBe(true);
    expect(self(k).charge).toBe(0);
  });
  test('W + J: xà beng dài, với được người cách 80 px', () => {
    const k = side(me, 80);
    expect(mine(k, [...k.go(1, UP | ATTACK), ...k.go(30)], 'hit', 'launch')).toBe(1);
  });
  test('S + J: móc chân kéo lại sát người, không làm ngã', () => {
    const k = side(me, 80);
    k.go(1, DOWN | ATTACK);
    k.until((s) => s.events.some((e) => e.type === 'hit'));
    k.go(24);
    expect(gapPx(k)).toBeLessThan(45);
    expect(['falling', 'knockdown']).not.toContain(foe(k).action);
  });
  test('Child Lock: khoá U ba giây, đau ít; đỡ được thì không khoá', () => {
    const k = side(me, 200);
    k.go(1, SKILL);
    const e = k.go(50);
    expect([mine(k, e, 'hit'), lost(k), foe(k).sealed > 120]).toEqual([1, 60, true]);
    k.until(() => isActionable(foe(k)));
    k.go(1, 0, SKILL);
    expect(foe(k).move).toBeNull();
    k.go(180);
    expect(foe(k).sealed).toBe(0);
    k.go(1, 0, SKILL);
    expect(foe(k).move).toBe('neutralS');
    const b = side(me, 200);
    b.go(1, SKILL, block(b));
    expect(mine(b, b.go(60, 0, block(b)), 'block')).toBe(1);
    expect(foe(b).sealed).toBe(0);
  });
  test('Grappling Key: bay tới trước 170 px, lên 120 px, không đánh ai, 10 khung đầu bất tử, còn trên không thì đánh tiếp được', () => {
    const k = side(me, 400);
    const from = self(k).x;
    let top = 0;
    k.go(1, UP | SKILL);
    expect(self(k).stamina).toBe(850);
    for (let n = 0; n < 32; n++) {
      k.go(1);
      top = Math.max(top, self(k).y);
    }
    expect([((self(k).x - from) * k.dir) / 100, top / 100, self(k).action]).toEqual([170, 120, 'jump']);
    k.go(1, ATTACK);
    expect(self(k).move).toBe('airJ');
    const t = side(me, 40);
    t.go(1, 0, ATTACK);
    t.go(1, UP | SKILL);
    expect(t.go(20).filter((e) => e.type === 'hit')).toHaveLength(0);
  });
  test('Key Drop: lơ lửng, chìa khoá rơi thẳng xuống trúng người đứng dưới; đỡ được, đứng xa thì hụt', () => {
    const drop = (gap: number, guard = false) => {
      const k = side(me, gap);
      Object.assign(self(k), { y: 9000, action: 'jump', airAttackUsed: false });
      k.go(1, SKILL, guard ? block(k) : 0);
      const e = k.go(60, 0, guard ? block(k) : 0);
      return [mine(k, e, 'hit', 'airS'), mine(k, e, 'block', 'airS'), lost(k)];
    };
    expect([drop(34), drop(34, true), drop(200)]).toEqual([
      [1, 0, 70],
      [0, 1, 7],
      [0, 0, 0],
    ]);
  });
  test('Triple Lock: ba ổ khoá, trúng thì khoá U; đứng ngoài 230 px thì hụt; đỡ thì chỉ mòn máu', () => {
    const cast = (gap: number, guard = false) => {
      const k = side(me, gap, false, METER_BAR);
      k.go(1, SUPER, guard ? block(k) : 0);
      const e = k.go(200, 0, guard ? block(k) : 0);
      return [mine(k, e, 'hit'), mine(k, e, 'block'), lost(k), e.filter((x) => x.type === 'sealed').length];
    };
    expect([cast(200), cast(300)]).toEqual([
      [3, 0, 198, 1],
      [0, 0, 0, 0],
    ]);
    const [hits, blocks, hp] = cast(200, true);
    expect([hits, blocks, hp! <= 25]).toEqual([0, 3, true]);
  });
});

describe.each([0, 1] as const)('Day Job ở phía người chơi %i', (me) => {
  test('chuỗi ba đòn thước: với tới 130 px, nhưng áp sát thì thua đòn tay ra nhanh hơn', () => {
    const j3 = side(me, 130, true);
    Object.assign(self(j3), { chainFrom: 'j2', chainLeft: 10 });
    expect(mine(j3, [...j3.go(1, ATTACK), ...j3.go(30)], 'hit', 'j3')).toBe(1);
    const near = side(me, 34, true);
    expect(mine(near, [...near.go(1, ATTACK, ATTACK), ...near.go(30)], 'hit')).toBe(0);
    expect(self(near).hp).toBeLessThan(HP.locksmith);
    const chain = side(me, 70, true);
    const e: GameEvent[] = [];
    for (let n = 0; n < 60; n++) e.push(...chain.go(1, n % 8 ? 0 : ATTACK));
    expect(
      e
        .filter((x) => x.type === 'moveStart' && x.fighter === me)
        .map((x) => x.move)
        .slice(0, 3),
    ).toEqual(['j1', 'j2', 'j3']);
  });
  test('Three Revisions: ba bản vẽ bay ra, trúng cả ba, không làm ngã', () => {
    const k = side(me, 240, true);
    k.go(1, SKILL);
    const e = k.go(120);
    expect([mine(k, e, 'projectileSpawn'), mine(k, e, 'hit'), mine(k, e, 'knockdown')]).toEqual([3, 3, 0]);
  });
  test('Three Revisions: trúng sát người, viên đầu biến mất sớm, hai viên sau không đóng ngã', () => {
    const k = side(me, 50, true);
    k.go(1, SKILL);
    expect(mine(k, k.go(40), 'hit')).toBe(3);
    expect(foe(k).action).toBe('hitstun');
  });
  test('Rejected: U lần nữa thì đóng dấu; đỡ thì vỡ thủ; đứng ngoài tầm ngắn thì hụt', () => {
    const stamp = (gap: number, guard = false) => {
      const k = side(me, gap, true);
      const g = guard ? block(k) : 0;
      k.go(1, SKILL, g);
      k.until(() => self(k).actionFrame >= 29, 0, g);
      k.go(1, SKILL, g);
      expect(self(k).move).toBe('extra');
      const e = k.go(60, 0, g);
      return [mine(k, e, 'hit', 'extra'), mine(k, e, 'block', 'extra'), e.filter((x) => x.type === 'guardBreak').length];
    };
    expect([stamp(90), stamp(90, true), stamp(320)]).toEqual([
      [1, 0, 0],
      [0, 1, 1],
      [0, 0, 0],
    ]);
  });
  test('Tape Measure: trúng người cách 220 px và cuộn về; đỡ thì chỉ kéo nửa đường và hở; hụt cũng hở', () => {
    const k = side(me, 220, true);
    k.go(1, k.to | SKILL);
    k.until((s) => s.events.some((e) => e.type === 'hit'));
    k.go(30);
    expect([lost(k), gapPx(k) <= 80]).toEqual([70, true]);
    const b = side(me, 200, true);
    b.go(1, b.to | SKILL, block(b));
    b.until((s) => s.events.some((e) => e.type === 'block'), 0, block(b));
    b.until(() => isActionable(foe(b)), 0, block(b));
    expect(isActionable(self(b))).toBe(false);
    const miss = side(me, 320, true);
    miss.go(1, miss.to | SKILL);
    expect(miss.until(() => isActionable(self(miss)))).toBe(49);
  });
  test('Scaffold: đội thẳng lên 100 px, đập hai phát; đỡ được; đứng xa thì hụt', () => {
    const cast = (gap: number, guard = false) => {
      const k = side(me, gap, true);
      const x = self(k).x;
      let top = 0;
      const e = [...k.go(1, UP | SKILL, guard ? block(k) : 0)];
      for (let n = 0; n < 60; n++) {
        e.push(...k.go(1, 0, guard ? block(k) : 0));
        top = Math.max(top, self(k).y);
      }
      if (gap > 100) expect(self(k).x).toBe(x);
      return [mine(k, e, 'hit'), mine(k, e, 'block'), top / 100];
    };
    expect([cast(40), cast(40, true)[1], cast(200)]).toEqual([[2, 0, 100], 2, [0, 0, 100]]);
  });
  test('Express Install: két bập gần như ngay khi đối thủ đang đứng đó; đang nhảy thì không dính', () => {
    const k = side(me, 60, true);
    k.go(1, DOWN | SKILL);
    const n = k.until((s) => s.events.some((e) => e.type === 'trapShut'));
    expect([n < 40, lost(k)]).toEqual([true, 45]);
    const j = side(me, 200, true);
    j.go(1, DOWN | SKILL);
    j.go(12);
    foe(j).x = j.s.objects[0]!.x;
    Object.assign(foe(j), { y: 9000, action: 'jump' });
    expect(j.go(5).some((e) => e.type === 'trapShut')).toBe(false);
  });
  test('Paper Planes: hai máy bay bay chéo xuống; đỡ được; đứng xa thì hụt', () => {
    const cast = (gap: number, guard = false) => {
      const k = side(me, gap, true);
      Object.assign(self(k), { y: 6000, action: 'jump', airAttackUsed: false });
      k.go(1, SKILL, guard ? block(k) : 0);
      const e = k.go(70, 0, guard ? block(k) : 0);
      return [mine(k, e, 'projectileSpawn'), mine(k, e, 'hit'), mine(k, e, 'block')];
    };
    expect([cast(90), cast(90, true), cast(400)]).toEqual([
      [2, 2, 0],
      [2, 0, 2],
      [2, 0, 0],
    ]);
  });
  test('Deadline: chồng hồ sơ chậm dính vào người đập tám phát; đỡ thì chỉ mòn máu', () => {
    const cast = (guard = false) => {
      const k = side(me, 200, true, METER_BAR);
      k.go(1, SUPER, guard ? block(k) : 0);
      const e = k.go(240, 0, guard ? block(k) : 0);
      return [mine(k, e, 'hit'), mine(k, e, 'block'), lost(k)] as const;
    };
    const [hits, , hp] = cast();
    expect([hits, hp >= 150 && hp <= 230]).toEqual([8, true]);
    const [h2, b2, chip] = cast(true);
    expect([h2, b2, chip <= 30]).toEqual([0, 8, true]);
  });
  test('Falling Prices (trên không) và Load-Bearing Wall (cả sàn, đỡ được)', () => {
    const air = side(me, 150, true, METER_BAR);
    Object.assign(self(air), { y: 3000, action: 'jump' });
    air.go(1, SUPER);
    expect(mine(air, air.go(200), 'hit', 'airUlt')).toBe(5);
    const far = side(me, 400, true, METER_BAR);
    Object.assign(self(far), { y: 3000, action: 'jump' });
    far.go(1, SUPER);
    expect(mine(far, far.go(200), 'hit')).toBe(0);
    const wall = side(me, 500, true);
    wall.go(1, DOWN | SUPER);
    const e = wall.go(250);
    expect([mine(wall, e, 'hit', 'super'), lost(wall) >= 300, lost(wall) <= 380]).toEqual([6, true, true]);
    const b = side(me, 500, true);
    b.go(1, DOWN | SUPER, block(b));
    expect(mine(b, b.go(250, 0, block(b)), 'block')).toBe(6);
  });
  test('Coffee Break: chạy nhanh bảy giây; không đánh ai', () => {
    const k = side(me, 300, true, METER_BAR);
    k.go(1, UP | SUPER);
    k.go(60);
    expect(self(k).haste).toBeGreaterThan(300);
    expect(lost(k)).toBe(0);
  });
  test('Performance Review: vật xuống sàn; đang đỡ vẫn bị', () => {
    const k = side(me, 36, true);
    k.go(1, k.to | ATTACK, block(k));
    k.go(60, 0, block(k));
    expect(lost(k)).toBe(68);
  });
});

test('Day Job không dịch chuyển, không khoá, không tàng hình; tên đòn khác hẳn', () => {
  const old = Object.values(characters.locksmith.moves).map((x) => x.name);
  for (const [id, m] of Object.entries(day.moves)) {
    const sneaky = m.behaviors.some((b) => b.type === 'teleport' || (b.type === 'buff' && b.buff === 'stealth'));
    expect([id, sneaky, m.seal]).toEqual([id, false, undefined]);
    if (id !== 'transform') expect(old).not.toContain(m.name);
  }
});

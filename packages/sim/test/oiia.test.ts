import { describe, expect, test } from 'vitest';
import { Btn, METER_MAX, characters, forms, step } from '../src/index.ts';
import type { FighterState, GameEvent, GameState } from '../src/index.ts';
import { fight, run, runUntil } from './helpers.ts';
const { RIGHT, UP, DOWN, ATTACK, JUMP, SKILL, SUPER } = Btn;
const flip = (k: number) => (k & ~3) | ((k & 1) << 1) | ((k & 2) >> 1);
/** Mèo đứng bên trái (`side` 0) hoặc bên phải, bấm phím tính theo hướng về phía đối thủ (RIGHT = tới). */
function ring(side: 0 | 1, gap: number, gold = false) {
  const s = side ? fight('gigachad', 'oiia', { gap }) : fight('oiia', 'gigachad', { gap });
  const me = s.fighters[side], foe = s.fighters[side ? 0 : 1];
  Object.assign(me, { meter: METER_MAX, ...(gold ? { form: 1, formLeft: 720 } : {}) });
  const go = (n: number, key = 0, other = 0): GameEvent[] => run(s, n, side ? other : flipFor(side, key), side ? flipFor(side, key) : other);
  const hits = (list: GameEvent[], move: string) => list.filter((e) => e.type === 'hit' && e.move === move).length;
  return { s, me, foe, go, hits, ahead: () => (foe.x - me.x) * (side ? -1 : 1) };
}
const flipFor = (side: 0 | 1, k: number) => (side ? flip(k) : k);
const peak = (go: (n: number) => unknown, f: FighterState, n: number) => Math.max(...Array.from({ length: n }, () => (go(1), f.y)));

describe.each([0, 1] as const)('Spin Cat đứng bên %i', (side) => {
  test('J3 trượt tới, J4 không làm ngã mà khựng rất lâu', () => {
    const r = ring(side, 46);
    const x = r.me.x;
    for (let i = 0; i < 4; i++) {
      r.go(1, ATTACK);
      r.go(i < 3 ? 19 : 1);
    }
    runUntil(r.s, (s) => s.events.some((e) => e.type === 'hit' && e.move === 'j4'));
    expect([r.foe.action, r.foe.y, r.foe.stun]).toEqual(['hitstun', 0, 36]);
    expect(Math.abs(r.me.x - x)).toBeGreaterThan(300);
  });
  test('W + J: phân thân hất đối thủ lên, mình rảnh tay lúc họ còn đang bay', () => {
    const r = ring(side, 50);
    const list = r.go(1, UP | ATTACK);
    const n = runUntil(r.s, () => r.me.action !== 'move');
    expect(n).toBeLessThan(40);
    expect([r.foe.action, r.foe.y > 3000]).toEqual(['hitstun', true]);
    expect(list.length + n).toBeGreaterThan(0);
    expect(peak(r.go, r.foe, 40)).toBeGreaterThan(14000); // hất tung loại cao
  });
  test('S + J: hiện ra trên đầu từ xa 300 px, sáu nhịp, đối thủ vẫn đứng và J J nối được', () => {
    const r = ring(side, 300);
    const list = r.go(1, DOWN | ATTACK);
    for (let i = 0; i < 90 && r.me.action === 'move'; i++) list.push(...r.go(1));
    expect(r.hits(list, 'sweep')).toBe(6);
    expect([r.foe.action, r.foe.y, r.me.y]).toEqual(['hitstun', 0, 0]);
    expect(r.hits(r.go(20, ATTACK), 'j1')).toBe(1);
  });
  test('S + J trên không cũng ra chiêu đó, dí người đang bay xuống mà họ vẫn đứng', () => {
    const r = ring(side, 120);
    r.go(12, JUMP);
    expect(r.me.y).toBeGreaterThan(0);
    Object.assign(r.foe, { action: 'hitstun', y: 6000, vy: 400, stun: 20 });
    const list = r.go(1, DOWN | ATTACK);
    expect(r.me.move).toBe('sweep');
    for (let i = 0; i < 90 && r.me.action === 'move'; i++) list.push(...r.go(1));
    expect(r.hits(list, 'sweep')).toBeGreaterThanOrEqual(5);
    expect(list.some((e) => e.type === 'knockdown')).toBe(false);
    expect([r.foe.action, r.foe.y]).toEqual(['hitstun', 0]);
  });
  test('U lao tới dừng ngay khi chạm, nảy thấp, bấm W + J nối được; D + U cũng là nó', () => {
    for (const key of [SKILL, RIGHT | SKILL]) {
      const r = ring(side, 150);
      const list = r.go(1, key);
      for (let i = 0; i < 60 && !r.hits(list, key === SKILL ? 'neutralS' : 'forwardS'); i++) list.push(...r.go(1));
      expect(r.ahead()).toBeGreaterThan(0);
      expect(r.foe.y).toBeGreaterThan(0);
      const more = r.go(30, UP | ATTACK);
      expect(r.hits(more, 'launch')).toBe(1);
    }
  });
  test('S + U hai nhịp, S + U lần nữa thì luồng tiếng hét bay xa và đẩy văng', () => {
    const r = ring(side, 90);
    const list = r.go(1, DOWN | SKILL);
    for (let i = 0; i < 90 && r.hits(list, 'extra') === 0; i++) list.push(...r.go(1, i % 10 < 3 ? DOWN | SKILL : 0));
    expect([r.hits(list, 'downS'), r.hits(list, 'extra')]).toEqual([2, 1]);
    const x = r.foe.x;
    r.go(45);
    expect(Math.abs(r.foe.x - x)).toBeGreaterThan(8000);
  });
  test('W + U mang đối thủ bay lên cùng, W + U lần nữa trên không thì quả cầu to', () => {
    const r = ring(side, 40);
    const list = r.go(1, UP | SKILL);
    for (let i = 0; i < 90 && r.hits(list, 'extra2') === 0; i++) list.push(...r.go(1, i % 10 < 3 ? UP | SKILL : 0));
    expect([r.hits(list, 'upS'), r.hits(list, 'extra2')]).toEqual([4, 1]);
    expect(r.foe.y).toBeGreaterThan(5000);
  });
  test('I mang đối thủ đi bảy nhịp; W + I nện hai nhịp; nhảy rồi I phá đỡ', () => {
    const a = ring(side, 60);
    const x = a.foe.x;
    expect(a.hits(a.go(110, SUPER), 'ult')).toBe(7);
    expect(Math.abs(a.foe.x - x)).toBeGreaterThan(12000);
    const b = ring(side, 110);
    expect(b.hits(b.go(110, UP | SUPER), 'support')).toBe(2);
    const c = ring(side, 130);
    c.go(10, JUMP);
    const list = c.go(1, SUPER, DOWN);
    list.push(...c.go(80, 0, DOWN));
    expect(list.some((e) => e.type === 'guardBreak')).toBe(true);
  });
  test('S + I: tóm trong 90 px rồi vào cảnh phim, không đỡ được, đứng xa thì hụt', () => {
    const near = ring(side, 80), far = ring(side, 120), held = ring(side, 80);
    const total = (list: readonly GameEvent[]) => list.filter((e) => e.type === 'cinematicHit').length;
    expect(total(near.go(600, DOWN | SUPER))).toBe(6);
    expect(total(far.go(600, DOWN | SUPER))).toBe(0);
    expect(total(held.go(600, DOWN | SUPER, DOWN))).toBe(6);
  });
  test('dạng vàng: W + U chớp qua chớp lại ba lần, mỗi lần đổi bên', () => {
    const r = ring(side, 200, true);
    const sides: number[] = [];
    const list = r.go(1, UP | SKILL);
    for (let i = 0; i < 160; i++) {
      const now = r.go(1, i % 8 < 3 ? UP | SKILL : 0);
      list.push(...now);
      if (now.some((e) => e.type === 'teleport')) sides.push(Math.sign(r.ahead()));
      if (sides.length >= 3 && r.hits(list, 'extra2') === 3) break;
    }
    expect([...new Set(sides.slice(0, 3))].length).toBe(2);
    expect(['upS', 'extra', 'extra2'].map((m) => r.hits(list, m))).toEqual([3, 3, 3]);
  });
  test('dạng vàng: I đứng yên mở mặt trời, hút đối thủ vào giữa rồi nổ; lúc thường I là lao tới', () => {
    const gold = ring(side, 200, true),
      calm = ring(side, 200),
      from = [gold.me.x, calm.me.x];
    expect(gold.hits(gold.go(140, SUPER), 'ult')).toBe(9);
    calm.go(110, SUPER);
    expect(gold.me.x).toBe(from[0]);
    expect(Math.abs(calm.me.x - from[1]!)).toBeGreaterThan(12000);
    expect(gold.foe.action).toMatch(/falling|knockdown/);
  });
  test('dạng vàng: giữ J ra đủ năm đòn, đòn hai đánh từ sau lưng, đòn năm hất đối thủ nảy khỏi sàn', () => {
    const r = ring(side, 50, true);
    const list: GameEvent[] = [];
    let behind = false, high = 0;
    for (let i = 0; i < 150; i++) {
      const now = r.go(1, ATTACK);
      list.push(...now);
      if (now.some((e) => e.type === 'hit' && e.move === 'j2')) behind = r.ahead() < 0;
      high = Math.max(high, r.foe.y);
    }
    expect(['j1', 'j2', 'j3', 'j4', 'j5'].map((m) => r.hits(list, m))).toEqual([1, 1, 2, 3, 1]);
    expect(behind).toBe(true);
    expect(high).toBeGreaterThan(3000);
  });
  test('dạng vàng: con quay bay xa rồi khoan sáu nhịp; hai phân thân lao tới hai nhịp', () => {
    const a = ring(side, 260, true);
    expect(a.hits(a.go(90, SKILL), 'neutralS')).toBe(6);
    const b = ring(side, 260, true);
    expect(b.hits(b.go(90, DOWN | SKILL), 'downS')).toBe(2);
  });
});
test('dạng vàng chạy và lướt nhanh hơn hẳn, có chiêu khác dạng thường', () => {
  const a = characters.oiia, b = forms.oiia!;
  expect([b.run > a.run * 1.3, b.dash > a.dash * 1.3]).toEqual([true, true]);
  const changed = (Object.keys(a.moves) as (keyof typeof a.moves)[]).filter((id) => a.moves[id].name !== b.moves[id].name);
  // chỉ hai chiêu giống lúc thường: thoát thân (ai cũng vậy) và biến hình (đang biến hình thì không dùng được)
  expect(Object.keys(a.moves).filter((id) => !(changed as string[]).includes(id)).sort()).toEqual(['burst', 'transform']);
});
test('mang đối thủ sát tường: W + U và I vẫn đủ nhịp, không ai ra khỏi sàn', () => {
  for (const [key, move, n] of [[UP | SKILL, 'upS', 4], [SUPER, 'ult', 7]] as const) {
    const s: GameState = fight('oiia', 'gigachad', { gap: 36, at: 600, meter: [METER_MAX, 0] });
    s.fighters[1].x = 62000;
    s.fighters[0].x = 58400;
    let hits = 0;
    for (let i = 0; i < 110; i++) {
      step(s, i ? 0 : key, 0);
      hits += s.events.filter((e) => e.type === 'hit' && e.move === move).length;
      for (const f of s.fighters) expect(f.x).toBeLessThanOrEqual(62000);
    }
    expect(hits, move).toBe(n);
  }
});

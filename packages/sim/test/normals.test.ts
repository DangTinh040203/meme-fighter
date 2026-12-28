import { describe, expect, test } from 'vitest';
import { Btn, isActionable } from '../src/index.ts';
import type { GameState } from '../src/index.ts';
import { advantage, fight, run, runUntil } from './helpers.ts';
const { RIGHT, UP, DOWN, LIGHT, HEAVY } = Btn;
const touched = (type: 'hit' | 'block') => (s: GameState) => s.events.some((e) => e.type === type);
const firstTouch = (events: { type: string }[]) => events.find((e) => e.type === 'hit' || e.type === 'block')?.type;

// phím, khung chạm, tổng số khung, sát thương, lời khi trúng (null = ngã), lời khi bị đỡ
describe.each([
  ['doge', 'standL', LIGHT, 5, 14, 30, 4, 1],
  ['doge', 'standH', HEAVY, 9, 27, 70, 2, -4],
  ['doge', 'crouchL', DOWN | LIGHT, 6, 16, 25, 4, 0],
  ['doge', 'crouchH', DOWN | HEAVY, 10, 32, 60, null, -10],
  ['gigachad', 'standL', LIGHT, 7, 16, 36, 4, 1],
  ['gigachad', 'standH', HEAVY, 11, 29, 84, 2, -4],
  ['gigachad', 'crouchL', DOWN | LIGHT, 8, 18, 30, 4, 0],
  ['gigachad', 'crouchH', DOWN | HEAVY, 12, 34, 72, null, -10],
] as const)('%s %s', (who, id, key, contactFrame, total, damage, onHit, onBlock) => {
  test('tổng số khung khi đánh trượt', () => {
    const s = fight(who, 'gigachad', { gap: 400 });
    run(s, 1, key);
    expect(s.fighters[0].move).toBe(id);
    expect(runUntil(s, (q) => isActionable(q.fighters[0]))).toBe(total);
  });
  test('khung chạm, sát thương, lời khi trúng', () => {
    const s = fight(who, 'gigachad', { gap: 40 });
    run(s, 1, key);
    expect(1 + runUntil(s, touched('hit'))).toBe(contactFrame);
    expect(1100 - s.fighters[1].hp).toBe(damage);
    if (onHit === null) expect(s.fighters[1].action).toBe('falling');
    else expect(advantage(s, 0)).toBe(onHit);
  });
  test('bị đỡ: không mất máu, đúng lời/thiệt', () => {
    const s = fight(who, 'gigachad', { gap: 40 });
    run(s, 1, key);
    runUntil(s, touched('block'), 0, RIGHT | DOWN);
    expect(s.fighters[1].hp).toBe(1100);
    expect(advantage(s, 0, RIGHT | DOWN)).toBe(onBlock);
  });
});

test.each([
  ['Mạnh, đỡ đứng', HEAVY, RIGHT, 'block'],
  ['Mạnh, đỡ ngồi', HEAVY, RIGHT | DOWN, 'block'],
  ['Mạnh, không đỡ', HEAVY, 0, 'hit'],
  ['đòn thấp, đỡ đứng', DOWN | LIGHT, RIGHT, 'hit'],
  ['đòn thấp, đỡ ngồi', DOWN | LIGHT, RIGHT | DOWN, 'block'],
] as const)('%s', (_name, key, guard, expected) => {
  const s = fight('doge', 'gigachad', { gap: 40 });
  run(s, 1, key, guard);
  expect(firstTouch(run(s, 40, 0, guard))).toBe(expected);
});

test.each([
  ['đỡ đứng', RIGHT, 'block'],
  ['đỡ ngồi', RIGHT | DOWN, 'hit'],
] as const)('đòn nhảy là overhead: %s', (_name, guard, expected) => {
  const s = fight('doge', 'gigachad', { gap: 120 });
  run(s, 5, UP | RIGHT);
  run(s, 20, RIGHT);
  expect(firstTouch([...run(s, 1, HEAVY, guard), ...run(s, 25, 0, guard)])).toBe(expected);
});

test('mỗi lần nhảy chỉ ra một đòn', () => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 5, UP);
  const events = Array.from({ length: 18 }, (_, i) => run(s, 1, i % 2 ? LIGHT : 0)).flat();
  expect(events.filter((e) => e.type === 'moveStart')).toHaveLength(1);
});

test('Nhẹ nối sang Mạnh thành combo 2 đòn', () => {
  const s = fight('doge', 'gigachad', { gap: 40 });
  run(s, 1, LIGHT);
  runUntil(s, touched('hit'));
  run(s, 1, HEAVY);
  runUntil(s, touched('hit'));
  expect(s.events.find((e) => e.type === 'hit')?.value).toBe(2);
  expect(1100 - s.fighters[1].hp).toBe(100);
});

test.each([
  [1, 70],
  [2, 63],
  [3, 56],
  [8, 21],
  [20, 21],
])('combo đã có %i đòn thì đòn Mạnh kế tiếp gây %i', (already, damage) => {
  const s = fight('doge', 'gigachad', { gap: 40 });
  run(s, 1, LIGHT);
  runUntil(s, touched('hit'));
  s.fighters[1].comboMoves = already;
  const before = s.fighters[1].hp;
  run(s, 1, HEAVY);
  runUntil(s, touched('hit'));
  expect(before - s.fighters[1].hp).toBe(damage);
});

test('hitstop: Nhẹ 6 khung, Mạnh 8 khung, cả hai cùng đứng hình', () => {
  for (const [key, frames] of [
    [LIGHT, 6],
    [HEAVY, 8],
  ] as const) {
    const s = fight('doge', 'gigachad', { gap: 40 });
    run(s, 1, key);
    runUntil(s, touched('hit'));
    const at = s.fighters[0].actionFrame;
    run(s, frames);
    expect(s.fighters[0].actionFrame).toBe(at);
    run(s, 1);
    expect(s.fighters[0].actionFrame).toBe(at + 1);
  }
});

test('hai đòn chạm cùng khung thì cả hai cùng trúng', () => {
  const s = fight('doge', 'doge', { gap: 40 });
  run(s, 1, LIGHT, LIGHT);
  run(s, 10);
  expect(s.fighters.map((f) => f.hp)).toEqual([870, 870]);
});

test('đối thủ sát tường thì người đánh bị đẩy ra 10 px', () => {
  const s = fight('doge', 'gigachad', { gap: 34, at: 603 });
  const x = s.fighters[0].x;
  run(s, 1, LIGHT);
  run(s, 40);
  expect([s.fighters[0].x - x, s.fighters[1].x]).toEqual([-1000, 62000]);
});

test('ngã thì nằm 40 khung và bất tử', () => {
  const s = fight('doge', 'gigachad', { gap: 40 });
  run(s, 1, DOWN | HEAVY);
  runUntil(s, (q) => q.fighters[1].action === 'knockdown');
  const hp = s.fighters[1].hp;
  for (let i = 0; i < 39; i++) run(s, 1, i % 2 ? LIGHT : 0);
  expect([s.fighters[1].action, s.fighters[1].hp]).toEqual(['knockdown', hp]);
  run(s, 1);
  expect(isActionable(s.fighters[1]) || s.fighters[1].hp < hp).toBe(true);
});

test('nộ: đánh trúng +70, bị trúng +35, đỡ +17', () => {
  const s = fight('doge', 'gigachad', { gap: 40 });
  run(s, 1, HEAVY);
  run(s, 20);
  expect(s.fighters.map((f) => f.meter)).toEqual([70, 35]);
  const b = fight('doge', 'gigachad', { gap: 40 });
  run(b, 1, HEAVY, RIGHT);
  run(b, 20, 0, RIGHT);
  expect(b.fighters.map((f) => f.meter)).toEqual([0, 17]);
});

test('bấm sớm tối đa 4 khung vẫn ra đòn, 5 khung thì không', () => {
  const pressedEarly = (frames: number) => {
    const s = fight('doge', 'gigachad', { gap: 400 });
    run(s, 1, LIGHT);
    run(s, 14 - frames);
    run(s, 1, HEAVY);
    run(s, frames);
    return s.fighters[0].move;
  };
  expect([1, 4, 5].map(pressedEarly)).toEqual(['standH', 'standH', null]);
});

test('đánh hết máu thì KO', () => {
  const s = fight('doge', 'gigachad', { gap: 40, hp: [900, 1] });
  run(s, 1, LIGHT);
  expect(run(s, 10).map((e) => e.type)).toContain('ko');
  expect([s.phase, s.wins]).toEqual(['roundEnd', [1, 0]]);
});

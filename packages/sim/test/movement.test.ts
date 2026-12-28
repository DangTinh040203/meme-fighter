import { expect, test } from 'vitest';
import { Btn, STAGE_LEFT, STAGE_RIGHT, hurtRect, pushRect } from '../src/index.ts';
import { fight, run, runUntil } from './helpers.ts';
const { LEFT, RIGHT, UP, DOWN } = Btn;

test.each([
  ['doge', 3000, -2500],
  ['gigachad', 2000, -1600],
] as const)('%s đi tới rồi lùi 10 khung', (c, forward, back) => {
  const s = fight(c, 'doge');
  run(s, 10, RIGHT);
  expect(s.fighters[0].x).toBe(22000 + forward);
  run(s, 10, LEFT);
  expect(s.fighters[0].x).toBe(22000 + forward + back);
});

test.each([
  ['doge', 11004, 41, 14280],
  ['gigachad', 9006, 37, 9120],
] as const)('%s nhảy cao %i, bay %i khung, xa %i', (c, apex, frames, distance) => {
  const s = fight(c, 'doge', { gap: 500 });
  const start = s.fighters[0].x;
  let top = 0,
    airborne = 0;
  for (let i = 0; i < 60; i++) {
    run(s, 1, i < 5 ? UP | RIGHT : 0);
    top = Math.max(top, s.fighters[0].y);
    if (s.fighters[0].y > 0) airborne++;
  }
  expect([top, airborne, s.fighters[0].x - start]).toEqual([apex, frames, distance]);
});

test('nhún 4 khung rồi mới rời đất, và không đổi hướng giữa không', () => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 4, UP | RIGHT);
  expect([s.fighters[0].action, s.fighters[0].y]).toEqual(['prejump', 0]);
  run(s, 1, UP | RIGHT);
  expect(s.fighters[0].action).toBe('jump');
  run(s, 10, LEFT);
  expect(s.fighters[0].vx).toBe(340);
});

test('ngồi thì hurtbox thấp xuống', () => {
  const s = fight('doge', 'gigachad');
  expect(hurtRect(s.fighters[0]).top).toBe(7200);
  run(s, 1, DOWN);
  expect(hurtRect(s.fighters[0]).top).toBe(4800);
});

test('nhảy qua đầu đối thủ thì quay mặt lại sau khi chạm đất', () => {
  const s = fight('doge', 'gigachad', { gap: 60 });
  run(s, 5, UP | RIGHT);
  runUntil(s, (q) => q.fighters[0].y === 0);
  run(s, 1);
  expect(s.fighters[0].x).toBeGreaterThan(s.fighters[1].x);
  expect(s.fighters.map((f) => f.facing)).toEqual([-1, 1]);
});

test('không vượt tường, không chồng lên nhau', () => {
  const s = fight('doge', 'gigachad');
  run(s, 200, LEFT, LEFT);
  expect(s.fighters[0].x).toBe(STAGE_LEFT);
  expect(pushRect(s.fighters[0]).right).toBeLessThanOrEqual(pushRect(s.fighters[1]).left);
  run(s, 400, RIGHT, RIGHT);
  expect(s.fighters[1].x).toBe(STAGE_RIGHT);
  expect(pushRect(s.fighters[0]).right).toBeLessThanOrEqual(pushRect(s.fighters[1]).left);
});

test('giữ trái + phải thì đứng yên', () => {
  const s = fight('doge', 'gigachad');
  run(s, 10, LEFT | RIGHT);
  expect([s.fighters[0].x, s.fighters[0].action]).toEqual([22000, 'idle']);
});

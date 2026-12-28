import { expect, test } from 'vitest';
import { Btn, STAGE_LEFT, STAGE_RIGHT, step } from '../src/index.ts';
import { advantage, fight, rng, runUntil, run } from './helpers.ts';
const { RIGHT, UP, DOWN, LIGHT, HEAVY, SPECIAL } = Btn;

// lời khi trúng, lời khi bị đỡ, chạm ở khoảng cách 40 px
test.each([
  ['doge', SPECIAL, -3, -9],
  ['doge', RIGHT | SPECIAL, 2, -10],
  ['doge', UP | SPECIAL, null, -23],
  ['doge', DOWN | SPECIAL, 8, 2],
  ['gigachad', SPECIAL, 0, -6],
  ['gigachad', UP | SPECIAL, null, -24],
] as const)('%s, phím %i: đúng lời/thiệt', (who, key, onHit, onBlock) => {
  const low = who === 'gigachad' && key === SPECIAL ? DOWN : 0;
  const s = fight(who, 'gigachad', { gap: 40 });
  run(s, 1, key);
  runUntil(s, (q) => q.events.some((e) => e.type === 'hit'));
  if (onHit === null) expect(s.fighters[1].action).toBe('falling');
  else expect(advantage(s, 0)).toBe(onHit);
  const b = fight(who, 'gigachad', { gap: 40 });
  run(b, 1, key, RIGHT | low);
  runUntil(b, (q) => q.events.some((e) => e.type === 'block'), 0, RIGHT | low);
  expect(advantage(b, 0, RIGHT | low)).toBe(onBlock);
});

test('bấm loạn 14 phút vẫn không có combo quá 6 đòn', { timeout: 30_000 }, () => {
  const keys = [
    LIGHT,
    HEAVY,
    SPECIAL,
    RIGHT | SPECIAL,
    UP | SPECIAL,
    DOWN | SPECIAL,
    DOWN | LIGHT,
    DOWN | HEAVY,
    RIGHT,
    UP | RIGHT,
    HEAVY | SPECIAL,
    LIGHT,
    HEAVY,
    0,
    RIGHT,
    RIGHT,
  ];
  let longest = 0;
  for (const who of ['doge', 'gigachad'] as const)
    for (const at of [320, 590])
      for (let seed = 1; seed <= 2; seed++) {
        const r = rng(seed * 31 + at),
          s = fight(who, 'gigachad', { gap: 34, at, rules: { infiniteTime: true, autoRefill: true } });
        for (let i = 0, input = 0; i < 6300; i++) {
          if (r() % 3 === 0) input = keys[r() % 16]!;
          step(s, input, 0);
          longest = Math.max(longest, s.fighters[1].comboMoves);
        }
      }
  expect(longest).toBeLessThanOrEqual(6);
  expect(longest).toBeGreaterThanOrEqual(3);
});

test('bấm loạn không ai ra khỏi sàn, máu và nộ luôn trong khoảng', () => {
  const r = rng(99),
    s = fight('doge', 'gigachad', { rules: { infiniteTime: true, autoRefill: true } });
  for (let i = 0, a = 0, b = 0; i < 8000; i++) {
    if (r() % 9 === 0) a = r() & 127;
    if (r() % 9 === 0) b = r() & 127;
    step(s, a, b);
    for (const f of s.fighters)
      expect(f.x >= STAGE_LEFT && f.x <= STAGE_RIGHT && f.y >= 0 && f.hp >= 1 && f.meter >= 0 && f.meter <= 1000).toBe(true);
  }
});

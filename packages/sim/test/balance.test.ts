import { expect, test } from 'vitest';
import { Btn, METER_MAX, STAMINA_MAX, STAGE_LEFT, STAGE_RIGHT, characters, step } from '../src/index.ts';
import type { CharacterId, GameState } from '../src/index.ts';
import { advantage, fight, rng, runUntil, run } from './helpers.ts';
const { LEFT, RIGHT, UP, DOWN, ATTACK, JUMP, SKILL, DASH, SUPER } = Btn;

/** nhịp cuối của đòn đã chạm (đòn nhiều nhịp thì chờ đủ nhịp) */
const lastTouch = (type: 'hit' | 'block', who: CharacterId, key: number) => {
  const id = key & UP ? 'upS' : key & DOWN ? 'downS' : key & RIGHT ? 'forwardS' : 'neutralS';
  let left = Math.max(1, characters[who].moves[id].hitboxes.length);
  return (s: GameState) => s.events.some((e) => e.type === type) && --left === 0;
};
// lời khi trúng, lời khi bị đỡ, chạm ở khoảng cách 40 px
test.each([
  ['doge', SKILL, -3, -9],
  ['doge', RIGHT | SKILL, 2, -10],
  ['doge', UP | SKILL, null, -17],
  ['doge', DOWN | SKILL, 8, -2],
  ['gigachad', SKILL, 0, -6],
  ['gigachad', UP | SKILL, null, -32],
  ['locksmith', SKILL, -2, -8],
  ['locksmith', RIGHT | SKILL, 2, -11],
  ['locksmith', UP | SKILL, null, -21],
  ['locksmith', DOWN | SKILL, 6, -4],
] as const)('%s, phím %i: đúng lời/thiệt', (who, key, onHit, onBlock) => {
  const s = fight(who, 'gigachad', { gap: 40 });
  run(s, 1, key);
  runUntil(s, lastTouch('hit', who, key));
  if (onHit === null) runUntil(s, (q) => q.fighters[1].action === 'falling');
  else expect(advantage(s, 0)).toBe(onHit);
  const b = fight(who, 'gigachad', { gap: 40 });
  run(b, 1, key, DOWN);
  runUntil(b, lastTouch('block', who, key), 0, DOWN);
  expect(advantage(b, 0, DOWN)).toBe(onBlock);
});

test('bấm loạn 14 phút vẫn không có combo vô hạn', { timeout: 30_000 }, () => {
  const keys = [
    ATTACK,
    JUMP,
    SKILL,
    RIGHT | SKILL,
    UP | SKILL,
    DOWN | SKILL,
    DOWN | ATTACK,
    UP | ATTACK,
    DOWN | DASH,
    JUMP | RIGHT,
    SUPER,
    ATTACK,
    ATTACK,
    0,
    LEFT,
    DASH,
  ];
  let longest = 0;
  for (const who of ['doge', 'gigachad', 'locksmith'] as const)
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
  expect(longest).toBeLessThanOrEqual(16);
  expect(longest).toBeGreaterThanOrEqual(3);
});

test('bấm loạn không ai ra khỏi sàn, máu và nộ luôn trong khoảng', () => {
  const r = rng(99),
    s = fight('doge', 'gigachad', { rules: { infiniteTime: true, autoRefill: true } });
  for (let i = 0, a = 0, b = 0; i < 8000; i++) {
    if (r() % 9 === 0) a = r() & 511;
    if (r() % 9 === 0) b = r() & 511;
    step(s, a, b);
    for (const f of s.fighters)
      expect(
        f.x >= STAGE_LEFT &&
          f.x <= STAGE_RIGHT &&
          f.y >= 0 &&
          f.hp >= 1 &&
          f.meter >= 0 &&
          f.meter <= METER_MAX &&
          f.stamina >= 0 &&
          f.stamina <= STAMINA_MAX,
      ).toBe(true);
  }
});

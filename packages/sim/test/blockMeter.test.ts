import { expect, test } from 'vitest';
import { BLOCK_METER, Btn, characters } from '../src/index.ts';
import { fight, run } from './helpers.ts';
const { ATTACK, DOWN, SKILL } = Btn;

test('đỡ đòn thường, chiêu và đạn đều được nộ: nửa sát thương + 10', () => {
  const { j1, downS, neutralS } = characters.doge.moves;
  for (const [key, move, gap] of [
    [ATTACK, j1, 40],
    [DOWN | SKILL, downS, 40],
    [SKILL, neutralS, 200],
  ] as const) {
    const s = fight('doge', 'gigachad', { gap });
    run(s, 1, key, DOWN);
    const events = run(s, 80, 0, DOWN);
    expect(events.map((e) => e.type)).toContain('block');
    expect(s.fighters[1].meter).toBe(Math.trunc(move.damage / 2) + BLOCK_METER);
  }
});

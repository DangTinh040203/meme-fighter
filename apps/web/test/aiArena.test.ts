import { arenaIds } from '@meme/sim';
import { expect, test } from 'vitest';
import { tally } from './arenaPlay.ts';

test('sân nào cũng đánh hết trận, máy không đi tới đi lui', { timeout: 110_000 }, () => {
  const plain = tally(null, 'hard', 2);
  for (const arena of arenaIds) {
    const t = tally(arena, 'hard', 2);
    expect(t.unfinished, arena).toBe(0);
    expect(t.turns, arena).toBeLessThanOrEqual(plain.turns * 1.5 + 2);
  }
});
test('máy Khó hiếm khi dính xe hay lửa, máy Dễ thì dính nhiều hơn', { timeout: 110_000 }, () => {
  for (const arena of ['alley', 'fine'] as const) {
    const hard = tally(arena, 'hard', 4).hit,
      easy = tally(arena, 'easy', 1).hit;
    expect(hard, arena).toBeLessThanOrEqual(10);
    expect(easy, arena).toBeGreaterThan(hard + 5);
  }
});

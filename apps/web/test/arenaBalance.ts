import type { ArenaId } from '@meme/sim';
import { expect, test } from 'vitest';
import { tally } from './arenaPlay.ts';
import type { Tally } from './arenaPlay.ts';

/**
 * Tỉ lệ thắng của từng nhân vật trên sân so với sân phẳng, máy Khó đấu nhau, cùng hạt giống.
 * Đo với 24 hạt giống thì sân nào cũng lệch dưới 15 điểm; ở đây chỉ chạy 12 cho nhanh (sai số chừng ±8) nên nới tới 20.
 */
export function arenaBalance(arenas: readonly ArenaId[]): void {
  let plain: Tally | undefined;
  test.each(arenas)('%s: tỉ lệ thắng không lệch nhiều so với sân phẳng', { timeout: 110_000 }, (arena) => {
    plain ??= tally(null, 'hard', 12);
    const here = tally(arena, 'hard', 12);
    for (const [who, win] of Object.entries(here.win)) expect(Math.abs(win - plain.win[who]!), who).toBeLessThanOrEqual(20);
  });
}

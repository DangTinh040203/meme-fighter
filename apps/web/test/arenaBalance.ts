import type { ArenaId } from '@meme/sim';
import { expect, test } from 'vitest';
import { tally } from './arenaPlay.ts';
import type { Tally } from './arenaPlay.ts';

/**
 * Tỉ lệ thắng của từng nhân vật trên sân so với sân phẳng, máy Khó đấu nhau, cùng hạt giống.
 * Thường chạy 9 hạt giống cho nhanh: năm người thì mỗi người 72 trận, sai số chừng ±8. Sân nào lệch gần mức 20 thì chạy nhiều hơn để khỏi đỏ vì may rủi:
 * mặt trăng lệch tới 14 điểm khi đo với 30 hạt giống.
 */
export function arenaBalance(arenas: readonly ArenaId[], seeds = 9): void {
  let plain: Tally | undefined;
  test.each(arenas)('%s: tỉ lệ thắng không lệch nhiều so với sân phẳng', { timeout: 180_000 }, (arena) => {
    plain ??= tally(null, 'hard', seeds);
    const here = tally(arena, 'hard', seeds);
    for (const [who, win] of Object.entries(here.win)) expect(Math.abs(win - plain.win[who]!), who).toBeLessThanOrEqual(20);
  });
}

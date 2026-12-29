import { characters } from '@meme/sim';
import { expect, test } from 'vitest';
import { ai, play } from './bots.ts';
import type { AiLevel } from '../src/ai/params.ts';

/**
 * Safecracker đấu hai người kia ở một mức. Mỗi mức một file để chạy song song.
 * 48 trận thì sai số đã chừng ±14%, nên ở đây chỉ bắt lệch lớn; đo riêng 200-400 trận mỗi cặp thì mọi mức đều trong 43-58%.
 */
export function balance(level: AiLevel): void {
  const used = new Set<string>();
  test.each(['doge', 'gigachad'] as const)(`${level}: Safecracker ngang sức với %s`, { timeout: 60_000 }, (foe) => {
    let won = 0;
    for (let i = 0; i < 24; i++)
      for (const side of [0, 1] as const) {
        const pair = side ? ([foe, 'locksmith'] as const) : (['locksmith', foe] as const);
        const end = play(pair, ai(level), ai(level), 1 + i * 7919 + side * 104729, (s) => {
          for (const e of s.events) if (e.type === 'moveStart' && e.fighter === side) used.add(e.move!);
        });
        if (end.winner === side) won++;
      }
    expect((100 * won) / 48).toBeGreaterThanOrEqual(30);
    expect((100 * won) / 48).toBeLessThanOrEqual(70);
  });
  test(`${level}: Safecracker dùng đủ bộ đòn`, () => {
    // Dễ hiếm khi để dành được nộ và gần như không biết thoát combo, nên không bắt phải thấy ba đòn này
    const unused = ['j5', 'extra2']; // Safecracker chưa dùng tới
    const rare = level === 'easy' ? ['transform', 'support', 'burst'] : [];
    expect(Object.keys(characters.locksmith.moves).filter((m) => !used.has(m) && !rare.includes(m) && !unused.includes(m))).toEqual([]);
  });
}

// apps/web/test/aiWins.test.ts: ai thắng ai. Tách khỏi ai.test.ts để chạy song song.
import { expect, test } from 'vitest';
import { COMBOS, characters } from '@meme/sim';
import type { Combo } from '@meme/sim';
import { ai, beginner, masher, play, spam, winRate } from './bots.ts';
const LEVELS = ['easy', 'normal', 'hard'] as const;

test('mức cao thắng mức thấp', { timeout: 30_000 }, () => {
  expect(winRate(ai('hard'), ai('normal'), 3)).toBeGreaterThanOrEqual(85);
  expect(winRate(ai('normal'), ai('easy'), 5)).toBeGreaterThanOrEqual(70);
});
test('người mới thắng được Dễ, thua Khó', { timeout: 30_000 }, () => {
  for (const human of [beginner, masher]) {
    expect(winRate(human, ai('easy'), 5)).toBeGreaterThanOrEqual(60);
    expect(winRate(human, ai('hard'), 2)).toBeLessThanOrEqual(10);
  }
});
test.each([
  ['doge', 'j1', 60],
  ['doge', 'neutralS', 600],
  ['doge', 'upS', 60],
  ['doge', 'airJ', 170],
  ['gigachad', 'forwardS', 56],
  ['gigachad', 'neutralS', 220],
  ['gigachad', 'upS', 60],
  ['gigachad', 'airJ', 120],
  ['locksmith', 'forwardS', 170],
  ['locksmith', 'neutralS', 600],
  ['locksmith', 'upS', 60],
  ['locksmith', 'airJ', 150],
] as const)('lặp một đòn không thắng được Khó: %s %s', (who, id, range) => {
  let won = 0;
  for (const me of ['doge', 'gigachad'] as const)
    for (let i = 0; i < 6; i++) if (play([who, me], spam(id, range, 20), ai('hard'), i * 17 + 1).winner === 0) won++;
  expect(won).toBeLessThanOrEqual(4); // trên 12 trận
});
test('hai nhân vật ngang sức ở mọi mức; Dễ hiếm khi ra combo mẫu, Vừa và Khó hay ra hơn nhiều', { timeout: 150_000 }, () => {
  const rate: number[] = [];
  for (const level of LEVELS) {
    let doge = 0,
      openings = 0,
      full = 0;
    for (let i = 0; i < 32; i++)
      for (const side of [0, 1] as const) {
        const path: [string[], string[]] = [[], []];
        const pair = side ? (['gigachad', 'doge'] as const) : (['doge', 'gigachad'] as const);
        const end = play(pair, ai(level), ai(level), 1 + i * 7919 + side * 104729, (s) => {
          for (const k of [0, 1] as const) {
            for (const e of s.events)
              if (e.type === 'hit' && e.fighter === k) {
                if (e.value === 1) {
                  path[k] = [];
                  openings++;
                }
                if (path[k].at(-1) !== e.move) path[k].push(e.move!);
              }
            if (s.fighters[k ? 0 : 1].comboHits > 0 || path[k].length === 0) continue;
            const done = path[k].join();
            const { moves } = characters[s.fighters[k].char];
            const hits = (c: Combo) => c.steps.filter((x) => x !== 'jump' && x !== 'rush' && x !== 'dash' && moves[x].damage > 0); // bước không gây đau thì không có trong `path`
            if (COMBOS[s.fighters[k].char].some((c) => hits(c).join() === done)) full++;
            path[k] = [];
          }
        });
        if (end.winner === side) doge++;
      }
    // 64 trận thì sai số đã chừng ±12%, nên ở đây chỉ bắt lệch lớn; đo riêng 160 trận mỗi cặp thì mọi mức đều trong 40-60%
    expect((100 * doge) / 64, `${level}: % trận Doge thắng`).toBeGreaterThanOrEqual(34);
    expect((100 * doge) / 64, `${level}: % trận Doge thắng`).toBeLessThanOrEqual(66);
    rate.push((100 * full) / openings);
  }
  expect(rate[0]).toBeGreaterThan(0);
  expect(Math.min(rate[1]!, rate[2]!)).toBeGreaterThan(2 * rate[0]!); // Khó gặp đối thủ đỡ giỏi hơn nên không cần hơn Vừa
});

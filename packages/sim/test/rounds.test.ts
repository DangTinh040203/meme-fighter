import { expect, test } from 'vitest';
import type { GameState } from '../src/index.ts';
import { HP, fight, run } from './helpers.ts';

/** Cho người chơi hết máu, chờ hết roundEnd (120) và intro hiệp sau (150). */
function finishRound(s: GameState, loser: 0 | 1 | 'both') {
  if (loser !== 1) s.fighters[0].hp = 0;
  if (loser !== 0) s.fighters[1].hp = 0;
  const events = run(s, 121);
  if (s.phase === 'intro') run(s, 150);
  return events.map((e) => e.type);
}

test('thắng 2 hiệp là thắng trận', () => {
  const s = fight('doge', 'gigachad');
  expect(finishRound(s, 1)).toEqual(expect.arrayContaining(['ko', 'roundEnd', 'roundStart']));
  expect([s.phase, s.round, s.wins]).toEqual(['fight', 2, [1, 0]]);
  expect(finishRound(s, 1)).toContain('matchEnd');
  expect([s.phase, s.winner, s.wins]).toEqual(['matchEnd', 0, [2, 0]]);
});

test('cả hai cùng KO: 2-2 thì đánh hiệp quyết định', () => {
  const s = fight('doge', 'gigachad');
  finishRound(s, 'both');
  finishRound(s, 'both');
  expect([s.phase, s.round, s.wins]).toEqual(['fight', 3, [2, 2]]);
  finishRound(s, 0);
  expect([s.winner, s.wins]).toEqual([1, [2, 3]]);
});

test('hiệp quyết định cũng hoà thì trận hoà', () => {
  const s = fight('doge', 'gigachad');
  finishRound(s, 'both');
  finishRound(s, 'both');
  finishRound(s, 'both');
  expect([s.phase, s.winner]).toEqual(['matchEnd', 'draw']);
});

test('hết 99 giây thì so phần trăm máu', () => {
  const s = fight('doge', 'gigachad', { hp: [HP.doge / 2, HP.gigachad / 2 - 10] }); // 50% và 49%
  run(s, 5940);
  expect([s.phase, s.roundWinner, s.wins]).toEqual(['roundEnd', 0, [1, 0]]);
  const even = fight('doge', 'gigachad', { hp: [HP.doge / 2, HP.gigachad / 2] });
  run(even, 5940);
  expect([even.roundWinner, even.wins]).toEqual(['draw', [1, 1]]);
});

test('hiệp mới đầy máu, về chỗ cũ, giữ nguyên nộ', () => {
  const s = fight('doge', 'gigachad');
  [s.fighters[0].meter, s.fighters[1].meter] = [300, 700];
  finishRound(s, 1);
  expect(s.fighters.map((f) => [f.x, f.hp, f.meter])).toEqual([
    [22000, 940, 300],
    [42000, HP.gigachad, 700],
  ]);
  expect(s.timer).toBe(5940);
});

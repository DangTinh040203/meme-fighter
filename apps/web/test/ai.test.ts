// apps/web/test/ai.test.ts
import { expect, test } from 'vitest';
import { Btn, cloneState, createMatch, hashState, step } from '@meme/sim';
import { fight } from '../../../packages/sim/test/helpers.ts';
import { createAi } from '../src/ai/ai.ts';
import { PAIRS, ai, beginner, drill, masher, play, spam, winRate } from './bots.ts';
import type { Player } from './bots.ts';
const LEVELS = ['easy', 'normal', 'hard'] as const;

test.each(LEVELS)('%s: chỉ đọc state, cùng seed bấm y hệt, khác seed thì khác', (level) => {
  const record = (seed: number) => {
    const s = createMatch('doge', 'gigachad'),
      a = createAi({ level, seed, me: 0 }),
      b = createAi({ level, seed: seed + 1, me: 1 }),
      keys: number[] = [];
    while (s.phase !== 'matchEnd') {
      const before = hashState(s),
        x = a.read(s),
        y = b.read(s);
      expect(a.read(s)).toBe(x);
      expect(hashState(s)).toBe(before);
      keys.push(x, y);
      step(s, x, y);
    }
    return keys;
  };
  const first = record(5);
  expect(record(5)).toEqual(first);
  expect(record(6)).not.toEqual(first);
});
test.each([
  ['easy', 30],
  ['normal', 15],
  ['hard', 8],
] as const)('%s không phản ứng trước %i khung', (level, delay) => {
  let earliest = 999; // hai thế giới giống hệt, một bên đối thủ bấm nút ở khung T
  for (const [foe, me] of PAIRS)
    for (const key of [Btn.SPECIAL, Btn.UP | Btn.SPECIAL, Btn.RIGHT | Btn.SPECIAL, Btn.RIGHT])
      for (let seed = 1; seed <= 10; seed++) {
        const a = fight(foe, me, { gap: 380 }),
          b = cloneState(a),
          x = createAi({ level, seed, me: 1 }),
          y = createAi({ level, seed, me: 1 }),
          T = 60 + (seed % 7);
        for (let i = 0; i < T + 90; i++) {
          const p = x.read(a),
            q = y.read(b);
          if (p !== q) {
            earliest = Math.min(earliest, i - T);
            break;
          }
          step(a, 0, p);
          step(b, i === T ? key : 0, q);
          if (
            [...a.events, ...b.events].some(
              (e) => i >= T && ['hit', 'block', 'grab', 'armor', 'counter', 'projectileClash'].includes(e.type),
            )
          )
            break; // chạm vào mình hay đạn của mình thì được biết ngay
        }
      }
  expect(earliest).toBeGreaterThan(delay);
  expect(earliest).toBeLessThan(200);
});
test.each([
  ['easy', 6, 29, 0, 20],
  ['normal', 30, 60, 12, 50],
  ['hard', 58, 95, 48, 95],
] as const)('%s: đỡ %i đến %i%, chống nhảy vào %i đến %i%', (level, g0, g1, a0, a1) => {
  const { guard, antiAir } = drill(level, 4000);
  expect(guard).toBeGreaterThanOrEqual(g0);
  expect(guard).toBeLessThanOrEqual(g1);
  expect(antiAir).toBeGreaterThanOrEqual(a0);
  expect(antiAir).toBeLessThanOrEqual(a1);
});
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
test('không đứng đơ, không nép tường, không lặp một đòn', { timeout: 30_000 }, () => {
  const nobody: Player = () => () => 0;
  for (const level of LEVELS)
    for (const foe of [nobody, beginner, masher])
      for (const pair of PAIRS) {
        let still = 0,
          wall = 0,
          stillMax = 0,
          wallMax = 0;
        const used: Record<string, number> = {};
        play(pair, ai(level), foe, 3, (s) => {
          const [f, o] = s.fighters,
            on = s.phase === 'fight' && !s.freeze && !s.cinematic;
          still = on && (f.action === 'idle' || f.action === 'crouch') ? still + 1 : 0;
          stillMax = Math.max(stillMax, still);
          wall = on && Math.min(f.x - 2000, 62000 - f.x) < 4000 && Math.abs(f.x - o.x) > 15000 ? wall + 1 : 0;
          wallMax = Math.max(wallMax, wall);
          for (const e of s.events) if (e.type === 'moveStart' && e.fighter === 0) used[e.move!] = (used[e.move!] ?? 0) + 1;
        });
        const counts = Object.values(used),
          share = Math.max(...counts) / counts.reduce((x, y) => x + y, 0);
        expect(stillMax, `${level} đứng yên`).toBeLessThanOrEqual(150);
        expect(wallMax, `${level} nép tường`).toBeLessThanOrEqual(240);
        if (foe !== nobody) expect(share, `${level} ${pair[0]} lặp đòn`).toBeLessThanOrEqual(0.75);
      }
});
test.each([
  ['doge', 'standL', 60],
  ['doge', 'neutralS', 600],
  ['doge', 'upS', 60],
  ['doge', 'jumpH', 170],
  ['gigachad', 'forwardS', 56],
  ['gigachad', 'neutralS', 220],
  ['gigachad', 'upS', 60],
  ['gigachad', 'jumpH', 120],
] as const)('lặp một đòn không thắng được Khó: %s %s', (who, id, range) => {
  let won = 0;
  for (const me of ['doge', 'gigachad'] as const)
    for (let i = 0; i < 6; i++) if (play([who, me], spam(id, range, 20), ai('hard'), i * 17 + 1).winner === 0) won++;
  expect(won).toBeLessThanOrEqual(4); // trên 12 trận
});

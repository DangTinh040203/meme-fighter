// apps/web/test/ai.test.ts
import { expect, test } from 'vitest';
import { characterIds, Btn, COMBOS, cloneState, createMatch, hashState, step } from '@meme/sim';
import { fight } from '../../../packages/sim/test/helpers.ts';
import { createAi } from '../src/ai/ai.ts';
import { PAIRS, ai, beginner, drill, masher, play, spam, winRate } from './bots.ts';
import type { Player } from './bots.ts';
const LEVELS = ['easy', 'normal', 'hard'] as const;
const LOCK_PAIRS = [
  ['locksmith', 'doge'],
  ['gigachad', 'locksmith'],
  ['locksmith', 'locksmith'],
] as const;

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
    for (const key of [Btn.SKILL, Btn.UP | Btn.SKILL, Btn.RIGHT | Btn.SKILL, Btn.RIGHT])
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
      for (const pair of [...PAIRS, ...LOCK_PAIRS]) {
        let still = 0,
          wall = 0,
          stillMax = 0,
          wallMax = 0;
        const used: Record<string, number> = {};
        play(pair, ai(level), foe, 3, (s) => {
          const [f, o] = s.fighters,
            on = s.phase === 'fight' && !s.freeze && !s.cinematic;
          still = on && (f.action === 'idle' || f.action === 'guard') ? still + 1 : 0;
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
test('hai nhân vật ngang sức ở mọi mức; Dễ hiếm khi ra combo mẫu, Vừa và Khó hay ra hơn nhiều', { timeout: 60_000 }, () => {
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
            if (COMBOS[s.fighters[k].char].some((c) => c.steps.filter((x) => x !== 'jump' && x !== 'rush').join() === done))
              full++;
            path[k] = [];
          }
        });
        if (end.winner === side) doge++;
      }
    expect((100 * doge) / 64, `${level}: % trận Doge thắng`).toBeGreaterThanOrEqual(40);
    expect((100 * doge) / 64, `${level}: % trận Doge thắng`).toBeLessThanOrEqual(60);
    rate.push((100 * full) / openings);
  }
  expect(rate[0]).toBeGreaterThan(0);
  expect(Math.min(rate[1]!, rate[2]!)).toBeGreaterThan(2 * rate[0]!); // Khó gặp đối thủ đỡ giỏi hơn nên không cần hơn Vừa
});
test('Vừa và Khó có dùng tuyệt chiêu trên không, và phần lớn là trúng', { timeout: 30_000 }, () => {
  for (const level of ['normal', 'hard'] as const)
    for (const me of characterIds) {
      let used = 0,
        landed = 0;
      for (let seed = 1; seed <= 10; seed++) {
        let open = false;
        play([me, 'gigachad'], ai(level), ai(level), seed * 7919, (s) => {
          for (const e of s.events) {
            if (e.fighter !== 0 || e.move !== 'airUlt') continue;
            if (e.type === 'moveStart') {
              used++;
              open = true;
            } else if (e.type === 'hit' && open) {
              landed++;
              open = false;
            }
          }
        });
      }
      expect(used, `${level} ${me}`).toBeGreaterThanOrEqual(3);
      expect(landed / used, `${level} ${me}`).toBeGreaterThanOrEqual(0.6);
    }
});
// 48 trận thì sai số đã chừng ±14%, nên ở đây chỉ bắt lệch lớn; đo riêng 200-400 trận mỗi cặp thì mọi mức đều trong 43-58%
test('Safecracker ngang sức với cả hai người kia ở mọi mức, và có dùng đủ bộ đòn', { timeout: 60_000 }, () => {
  for (const level of LEVELS) {
    const used = new Set<string>();
    for (const foe of ['doge', 'gigachad'] as const) {
      let won = 0;
      for (let i = 0; i < 24; i++)
        for (const side of [0, 1] as const) {
          const pair = side ? ([foe, 'locksmith'] as const) : (['locksmith', foe] as const);
          const end = play(pair, ai(level), ai(level), 1 + i * 7919 + side * 104729, (s) => {
            for (const e of s.events) if (e.type === 'moveStart' && e.fighter === side) used.add(e.move!);
          });
          if (end.winner === side) won++;
        }
      expect((100 * won) / 48, `${level}: % thắng ${foe}`).toBeGreaterThanOrEqual(30);
      expect((100 * won) / 48, `${level}: % thắng ${foe}`).toBeLessThanOrEqual(70);
    }
    expect(used.size, level).toBe(19);
  }
});

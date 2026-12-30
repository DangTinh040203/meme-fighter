import { expect, test } from 'vitest';
import { cloneState, createMatch, hashState, step } from '../src/index.ts';
import type { GameState } from '../src/index.ts';
import { rng } from './helpers.ts';

/** Hai người bấm loạn, mỗi phím giữ vài khung. */
function mash(seed: number) {
  const r = rng(seed);
  let a = 0,
    b = 0;
  return () => {
    if (r() % 6 === 0) a = r() & 511;
    if (r() % 6 === 0) b = r() & 511;
    return [a, b] as const;
  };
}

test.each([
  ['doge', 'gigachad'],
  ['doge', 'doge'],
  ['gigachad', 'gigachad'],
  ['locksmith', 'doge'],
  ['locksmith', 'locksmith'],
] as const)('%s gặp %s: chạy 2 lần 10.000 khung cho cùng hash', (p1, p2) => {
  const m1 = mash(7),
    m2 = mash(7);
  let one = createMatch(p1, p2),
    two = createMatch(p1, p2);
  for (let i = 1; i <= 10_000; i++) {
    step(one, ...m1());
    step(two, ...m2());
    if (i % 500 === 0) expect(hashState(one), `khung ${i}`).toBe(hashState(two));
    if (one.phase === 'matchEnd') {
      one = createMatch(p1, p2);
      two = createMatch(p1, p2);
    } // hết trận thì đánh trận mới, không chạy không
  }
});

test('chạy tiếp từ bản sao giống hệt chạy thẳng', () => {
  const s = createMatch('doge', 'gigachad'),
    next = mash(3);
  for (let i = 0; i < 1200; i++) step(s, ...next());
  const copy = cloneState(s);
  for (let i = 0; i < 1800; i++) {
    const input = next();
    step(s, ...input);
    step(copy, ...input);
    expect(hashState(copy)).toBe(hashState(s));
  }
});

test('state chỉ chứa số nguyên, không có -0', () => {
  const s = createMatch('doge', 'gigachad'),
    next = mash(11),
    bad = new Set<string>();
  const visit = (v: unknown, path: string): void => {
    if (typeof v === 'number') {
      if (!Number.isSafeInteger(v) || Object.is(v, -0)) bad.add(path);
    } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) visit(x, `${path}.${k}`);
  };
  for (let i = 0; i < 6000; i++) {
    step(s, ...next());
    visit(s, 's');
  }
  expect([...bad]).toEqual([]);
});

test('input đối xứng cho trận đấu đối xứng, không thiên vị P1', { timeout: 30_000 }, () => {
  const flip = (i: number) => (i & ~3) | ((i & 1) << 1) | ((i & 2) >> 1);
  const view = (s: GameState) => s.fighters.map((f, i) => [i === 0 ? f.x : 64000 - f.x, f.y, f.hp, f.action]);
  for (const c of ['doge', 'gigachad', 'locksmith', 'oiia', 'cocky'] as const)
    for (let seed = 1; seed <= 6; seed++) {
      const s = createMatch(c, c),
        r = rng(seed * 977);
      let a = 0;
      for (let i = 0; i < 4000; i++) {
        if (r() % 6 === 0) a = r() & 511;
        step(s, a, flip(a));
        const [p, q] = view(s);
        expect(p, `${c}, seed ${seed}, khung ${i}`).toEqual(q);
      }
    }
});

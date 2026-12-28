import { expect, test } from 'vitest';
import { FixedTicker } from '../src/loop/fixedTicker.ts';
test('alpha đi từ 0 tới 1 giữa hai nhịp trên màn hình 144 Hz', () => {
  const t = new FixedTicker(),
    seen: number[] = [];
  let ticks = 0;
  for (let i = 0; i <= 144; i++) {
    t.pump((i * 1000) / 144, () => ticks++);
    seen.push(t.alpha);
  }
  expect(ticks).toBeGreaterThanOrEqual(59);
  expect(Math.min(...seen)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...seen)).toBeLessThanOrEqual(1);
  expect(new Set(seen.map((x) => Math.round(x * 10))).size).toBeGreaterThan(3);
});

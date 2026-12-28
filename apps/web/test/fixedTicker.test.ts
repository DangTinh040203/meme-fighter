import { expect, test } from 'vitest';
import { FixedTicker } from '../src/loop/fixedTicker.ts';

const count = (times: number[]) => {
  const t = new FixedTicker();
  let n = 0;
  const per = times.map((ms) => t.pump(ms, () => n++));
  return { n, per };
};

test('màn 144 Hz vẫn đúng 60 tick mỗi giây', () => {
  const { n } = count(Array.from({ length: 1441 }, (_, i) => (i * 1000) / 144));
  expect(n).toBeGreaterThanOrEqual(599);
  expect(n).toBeLessThanOrEqual(600);
});
test('màn 60 Hz lệch nhịp 0,3 ms vẫn đúng 1 tick mỗi khung', () => {
  const { per } = count(Array.from({ length: 600 }, (_, i) => (i * 1000) / 60 + (i % 2 ? 0.3 : -0.3)));
  expect(new Set(per.slice(1))).toEqual(new Set([1]));
});
test('khựng 10 giây thì không tua nhanh bù', () => {
  expect(count([0, 16.7, 10_016.7, 10_033.4]).per).toEqual([0, 1, 5, 1]);
});

import { expect, test } from 'vitest';
import { Btn, createMatch, step } from '@meme/sim';
import { DoubleTapDash, TAP_TICKS } from '../src/input/doubleTap.ts';
const { LEFT, RIGHT, DOWN, ATTACK, DASH } = Btn;
const s = createMatch('oiia', 'gigachad');
/** Đưa từng tick vào, trả về các tick có thêm phím lướt. */
const dashes = (keys: readonly number[]): number[] => {
  let i = 0;
  const source = new DoubleTapDash({ read: () => keys[i] ?? 0, dispose: () => {} });
  const out: number[] = [];
  for (; i < keys.length; i++) if (source.read(s) & DASH) out.push(i);
  return out;
};
test('D D hoặc A A là lướt, chỉ một tick; giữ luôn thì chạy tiếp', () => {
  expect(dashes([RIGHT, RIGHT, 0, 0, RIGHT, RIGHT, RIGHT, RIGHT])).toEqual([4]);
  expect(dashes([LEFT, 0, LEFT])).toEqual([2]);
});
test('chậm quá, đổi bên, hoặc chỉ giữ một lần thì không lướt', () => {
  expect(dashes([RIGHT, ...Array<number>(TAP_TICKS).fill(0), RIGHT])).toEqual([]);
  expect(dashes([RIGHT, 0, LEFT, 0, RIGHT])).toEqual([]);
  expect(dashes(Array<number>(60).fill(RIGHT))).toEqual([]);
});
test('bấm ba lần chỉ lướt một lần, bốn lần thì hai', () => {
  expect(dashes([RIGHT, 0, RIGHT, 0, RIGHT])).toEqual([2]);
  expect(dashes([RIGHT, 0, RIGHT, 0, RIGHT, 0, RIGHT])).toEqual([2, 6]);
});
test('đang đỡ hay đang đánh mà gõ hướng thì không lướt', () => {
  expect(dashes([DOWN | RIGHT, DOWN, DOWN | RIGHT])).toEqual([]);
  expect(dashes([RIGHT, ATTACK, RIGHT])).toEqual([]);
});
test('trong trận: lướt thật, đúng phía', () => {
  const m = createMatch('oiia', 'gigachad');
  for (let i = 0; i < 150; i++) step(m, 0, 0);
  const keys = [LEFT, 0, LEFT, LEFT];
  let i = 0;
  const source = new DoubleTapDash({ read: () => keys[i] ?? 0, dispose: () => {} });
  for (; i < 4; i++) step(m, source.read(m), 0);
  expect([m.fighters[0].action, m.fighters[0].facing]).toEqual(['dash', -1]);
});

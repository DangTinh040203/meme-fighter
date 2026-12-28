import { expect, test } from 'vitest';
import { Btn, createMatch } from '@meme/sim';
import { AnySource, GamepadSource, padsForVersus } from '../src/input/gamepad.ts';
import type { PadLike, ReadPads } from '../src/input/gamepad.ts';
import type { InputSource } from '../src/input/keyboard.ts';

const s = createMatch('doge', 'gigachad');
const first = (pads: ReadPads): InputSource => new GamepadSource(0, pads);
const pad = (pressed: number[], axes: number[] = [0, 0]): PadLike => ({
  connected: true,
  axes,
  buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: pressed.includes(i) })),
});

test('D-pad, cần trái và năm nút X, A, B, Y, RB', () => {
  const read = (p: PadLike) => first(() => [p]).read(s);
  expect([14, 15, 12, 13, 2, 0, 1, 3, 5].map((b) => read(pad([b])))).toEqual([
    Btn.LEFT,
    Btn.RIGHT,
    Btn.UP,
    Btn.DOWN,
    Btn.ATTACK,
    Btn.JUMP,
    Btn.DASH,
    Btn.SKILL,
    Btn.SUPER,
  ]);
  expect([read(pad([], [0.9, 0])), read(pad([], [-0.9, 0.9])), read(pad([], [0.4, -0.4]))]).toEqual([
    Btn.RIGHT,
    Btn.LEFT | Btn.DOWN,
    0,
  ]);
});
test('tay cầm rút ra thì nhả hết nút, cắm lại dùng tiếp', () => {
  let pads: (PadLike | null)[] = [null, pad([2])];
  const g = first(() => pads);
  expect(g.read(s)).toBe(Btn.ATTACK);
  pads = [null, null];
  expect(g.read(s)).toBe(0);
  pads = [pad([0])];
  expect(g.read(s)).toBe(Btn.JUMP);
});
test('bàn phím và tay cầm dùng cùng lúc', () => {
  const any = new AnySource(
    { read: () => Btn.LEFT, dispose() {} },
    first(() => [pad([0])]),
  );
  expect(any.read(s)).toBe(Btn.LEFT | Btn.JUMP);
});
test('2 người 1 máy: một tay cầm thì của P2, hai thì mỗi người một', () => {
  expect([[], [pad([])], [pad([]), null, pad([])]].map((p) => padsForVersus(() => p))).toEqual([
    [null, null],
    [null, 0],
    [0, 1],
  ]);
});

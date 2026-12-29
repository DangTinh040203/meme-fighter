import { expect, test } from 'vitest';
import { keyLabel } from '../src/settings/keyLabel.ts';
test('tên phím dễ đọc', () => {
  expect(['KeyA', 'Digit5', 'Numpad1', 'ArrowLeft', 'Comma', 'ShiftLeft', 'Space'].map(keyLabel)).toEqual([
    'A',
    '5',
    'Num 1',
    '←',
    ',',
    'Left Shift',
    'Space',
  ]);
});

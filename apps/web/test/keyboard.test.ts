import { expect, test, vi } from 'vitest';
import { Btn, createMatch } from '@meme/sim';
import { KeyboardSource, P1_KEYS, P2_KEYS } from '../src/input/keyboard.ts';
import type { Bindings, InputSource } from '../src/input/keyboard.ts';
import { watchVietnameseIme } from '../src/input/imeWarning.ts';

const s = createMatch('doge', 'gigachad');
const open = (keys: Bindings): [EventTarget, InputSource] => {
  const t = new EventTarget();
  return [t, new KeyboardSource(t, keys)];
};
const fire = (t: EventTarget, type: string, props: Record<string, unknown> = {}) =>
  t.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), props));

test('giữ phím, nhả phím', () => {
  const [t, k] = open(P1_KEYS);
  fire(t, 'keydown', { code: 'KeyD' });
  fire(t, 'keydown', { code: 'KeyJ' });
  expect([k.read(s), k.read(s)]).toEqual([Btn.RIGHT | Btn.LIGHT, Btn.RIGHT | Btn.LIGHT]);
  fire(t, 'keyup', { code: 'KeyD' });
  expect(k.read(s)).toBe(Btn.LIGHT);
});
test('bấm và nhả giữa hai tick vẫn được tính đúng một lần', () => {
  const [t, k] = open(P1_KEYS);
  fire(t, 'keydown', { code: 'KeyK' });
  fire(t, 'keyup', { code: 'KeyK' });
  expect([k.read(s), k.read(s)]).toEqual([Btn.HEAVY, 0]);
});
test('mất focus thì nhả hết phím', () => {
  const [t, k] = open(P1_KEYS);
  fire(t, 'keydown', { code: 'KeyA' });
  fire(t, 'blur');
  expect(k.read(s)).toBe(0);
});
test('P2 đánh được bằng cả cụm phím số lẫn dấu câu', () => {
  for (const code of ['Numpad3', 'Slash']) {
    const [t, k] = open(P2_KEYS);
    fire(t, 'keydown', { code });
    expect(k.read(s)).toBe(Btn.SPECIAL);
  }
});
test('phát hiện Unikey, không báo nhầm phím thường', () => {
  const t = new EventTarget();
  const warn = vi.fn();
  const stop = watchVietnameseIme(t, warn);
  fire(t, 'keydown', { code: 'KeyW', key: 'w' });
  expect(warn).not.toHaveBeenCalled();
  fire(t, 'keydown', { code: '', key: 'ư' });
  expect(warn).toHaveBeenCalledTimes(1);
  stop();
  fire(t, 'keydown', { code: '', key: 'ư' });
  expect(warn).toHaveBeenCalledTimes(1);
});

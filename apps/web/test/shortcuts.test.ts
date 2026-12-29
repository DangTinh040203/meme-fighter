import { expect, test } from 'vitest';
import { isBrowserShortcut } from '../src/input/shortcuts.ts';
const key = (code: string, mods: Partial<Record<'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey', boolean>> = {}) => ({
  code,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  ...mods,
});
test('chặn phím tắt dễ bấm nhầm, chừa phím tải lại, toàn màn hình và phím chơi', () => {
  for (const c of ['KeyS', 'KeyD', 'KeyF', 'KeyP', 'KeyO', 'KeyU', 'KeyJ', 'KeyL', 'KeyR'])
    expect(isBrowserShortcut(key(c, { ctrlKey: true }), true), c).toBe(true);
  expect(isBrowserShortcut(key('ArrowLeft', { altKey: true }), true)).toBe(true); // lùi trang
  for (const c of ['F1', 'F3', 'F7', 'Tab', 'Space', 'Slash', 'Quote']) expect(isBrowserShortcut(key(c), true), c).toBe(true);
  for (const c of ['F5', 'F11', 'F12', 'KeyS', 'KeyJ', 'Escape']) expect(isBrowserShortcut(key(c), true), c).toBe(false);
  expect(isBrowserShortcut(key('F5', { ctrlKey: true }), true)).toBe(false);
  for (const c of ['Tab', 'Space', 'ArrowLeft']) expect(isBrowserShortcut(key(c), false), c).toBe(false); // menu dùng được bằng phím
});

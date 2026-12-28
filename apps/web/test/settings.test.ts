import { describe, expect, test, vi } from 'vitest';
import { P1_KEYS, P2_KEYS } from '../src/input/keyboard.ts';
import { DEFAULTS, SettingsStore, parseSettings, rebind } from '../src/settings/settings.ts';

const memory = (start: string | null = null) => {
  let v = start;
  return {
    getItem: () => v,
    setItem: (_k: string, x: string) => {
      v = x;
    },
  };
};

test('lưu rồi mở lại vẫn còn, người nghe được báo ngay', () => {
  const disk = memory(),
    a = new SettingsStore(disk),
    heard = vi.fn(),
    stop = a.onChange(heard);
  a.update({ inputDelay: 4, volume: { master: 10, music: 0, sfx: 100 } });
  expect(heard).toHaveBeenCalledTimes(1);
  stop();
  a.update({ muted: true });
  expect(heard).toHaveBeenCalledTimes(1);
  expect(new SettingsStore(disk).value).toEqual({
    ...DEFAULTS,
    inputDelay: 4,
    muted: true,
    volume: { master: 10, music: 0, sfx: 100 },
  });
});
test.each([
  null,
  '',
  '{hỏng',
  '[]',
  '7',
  '{"volume":{"master":999,"sfx":"to"},"inputDelay":2.5,"muted":"có","keys":[{"left":[]}]}',
])('dữ liệu hỏng %s thì dùng mặc định', (text) => {
  expect(parseSettings(text)).toEqual(DEFAULTS);
});
test('chỉ sai một mục thì giữ các mục còn lại', () => {
  expect(parseSettings('{"volume":{"master":-1,"music":7},"inputDelay":3}')).toEqual({
    ...DEFAULTS,
    inputDelay: 3,
    volume: { ...DEFAULTS.volume, music: 7 },
  });
});
test('trình duyệt cấm lưu trữ thì vẫn đổi được trong phiên', () => {
  const no = () => {
      throw new Error('bị chặn');
    },
    s = new SettingsStore({ getItem: no, setItem: no });
  s.update({ muted: true });
  expect(s.value.muted).toBe(true);
});
describe('đổi phím', () => {
  const keys = [P1_KEYS, P2_KEYS] as const;
  test('phím trống thì gán thẳng', () => {
    expect(rebind(keys, 0, 'attack', 'KeyP')).toEqual([{ ...P1_KEYS, attack: ['KeyP'] }, P2_KEYS]);
  });
  test('phím đang dùng thì hai hành động đổi chỗ, không ai mất phím', () => {
    expect(rebind(keys, 0, 'attack', 'KeyK')[0]).toMatchObject({ attack: ['KeyK'], jump: ['KeyJ'] });
    const [p1, p2] = rebind(keys, 0, 'attack', 'Numpad1'); // P2 còn phím dấu phẩy nên chỉ mất Numpad1
    expect([p1.attack, p2.attack]).toEqual([['Numpad1'], ['Comma']]);
  });
  test('không gán được phím hệ thống và phím Unikey nuốt', () => {
    for (const code of ['Escape', 'Enter', 'F1', 'F5', 'Tab', '']) expect(rebind(keys, 0, 'attack', code)).toEqual(keys);
  });
});

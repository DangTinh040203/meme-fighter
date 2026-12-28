import { expect, test, vi } from 'vitest';
import { Btn, characters } from '@meme/sim';
import { LocalMatch } from '../src/match/match.ts';
import { toScreen } from '../src/render/coords.ts';

const hold = (input: number) => ({ read: () => input, dispose: vi.fn<() => void>() });

test('LocalMatch đưa input của hai người vào đúng bên', () => {
  const m = new LocalMatch({ characters: ['doge', 'gigachad'], sources: [hold(Btn.RIGHT), hold(0)] });
  for (let i = 0; i < 160; i++) m.tick();
  expect(m.state.fighters.map((f) => f.x)).toEqual([22000 + 10 * characters.doge.run, 42000]);
  expect(m.status).toBe('running');
});
test('drainEvents trả mỗi sự kiện đúng một lần', () => {
  const m = new LocalMatch({ characters: ['doge', 'gigachad'], sources: [hold(0), hold(0)] });
  for (let i = 0; i < 150; i++) m.tick();
  expect(m.drainEvents().map((e) => e.type)).toEqual(['fight']);
  expect(m.drainEvents()).toEqual([]);
});
test('dispose gỡ cả hai nguồn input', () => {
  const sources = [hold(0), hold(0)] as const;
  new LocalMatch({ characters: ['doge', 'gigachad'], sources }).dispose();
  expect(sources.map((x) => x.dispose.mock.calls.length)).toEqual([1, 1]);
});
test('đổi toạ độ: sàn ở y = 300, cao lên là đi lên', () => {
  expect(toScreen(32000, 0)).toEqual({ x: 320, y: 300 });
  expect(toScreen(0, 11000)).toEqual({ x: 0, y: 190 });
});

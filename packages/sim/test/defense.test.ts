import { expect, test } from 'vitest';
import { Btn } from '../src/index.ts';
import { isInvulnerable } from '../src/behaviors/defense.ts';
import { fight, run } from './helpers.ts';
const { LEFT, UP, DOWN, HEAVY, SPECIAL } = Btn;
const types = (events: { type: string }[]) => events.map((e) => e.type);

test.each([
  ['doge', 5],
  ['gigachad', 6],
] as const)('%s: chiêu lên bất tử từ khung 1 đến khung %i', (who, last) => {
  const s = fight(who, 'doge', { gap: 400 });
  run(s, 1, UP | SPECIAL);
  const frames: number[] = [];
  for (let f = 1; f <= 12; f++) {
    if (isInvulnerable(s.fighters[0])) frames.push(f);
    run(s, 1);
  }
  expect(frames).toEqual(Array.from({ length: last }, (_, i) => i + 1));
});

test('Phonk Flex chịu một chữ WOW, mất 60 máu nhưng sóng vẫn ra', () => {
  const s = fight('gigachad', 'doge', { gap: 120 });
  run(s, 1, 0, SPECIAL);
  run(s, 14);
  run(s, 1, SPECIAL);
  const events = types(run(s, 60));
  expect(events).toEqual(expect.arrayContaining(['armor', 'projectileSpawn']));
  expect(s.fighters[0].hp).toBe(1040);
});

test('giáp chỉ chịu được một đòn', () => {
  const s = fight('gigachad', 'doge', { gap: 45 });
  run(s, 1, 0, HEAVY);
  run(s, 3);
  run(s, 1, SPECIAL);
  s.fighters[0].armorUsed = 1;
  expect(types(run(s, 10))).toContain('hit');
  expect(s.fighters[0].action).toBe('hitstun');
});

test('Sigma Stance bắt đòn cận chiến: không mất máu, trả 100 và làm ngã', () => {
  const s = fight('gigachad', 'doge', { gap: 45 });
  run(s, 1, 0, HEAVY);
  run(s, 3);
  run(s, 1, DOWN | SPECIAL);
  expect(types(run(s, 40))).toContain('counter');
  expect(s.fighters.map((f) => f.hp)).toEqual([1100, 800]);
});

test('Sigma Stance bắt được cả đòn nhảy', () => {
  const s = fight('gigachad', 'doge', { gap: 110 });
  run(s, 5, 0, UP | LEFT);
  run(s, 16, 0, LEFT);
  run(s, 1, DOWN | SPECIAL, HEAVY);
  expect(types(run(s, 40))).toContain('counter');
});

test('Sigma Stance không bắt được chữ WOW', () => {
  const s = fight('gigachad', 'doge', { gap: 150 });
  run(s, 1, 0, SPECIAL);
  run(s, 18);
  run(s, 1, DOWN | SPECIAL);
  expect(types(run(s, 40))).toContain('hit');
  expect(s.fighters.map((f) => f.hp)).toEqual([1040, 900]);
});

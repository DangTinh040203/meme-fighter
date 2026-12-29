import { afterAll, beforeAll, expect, test } from 'vitest';
import { Btn, characters } from '../src/index.ts';
import type { MoveDef } from '../src/index.ts';
import { isInvulnerable } from '../src/behaviors/defense.ts';
import { fight, run } from './helpers.ts';
const { LEFT, UP, DOWN, ATTACK, JUMP, SKILL } = Btn;

// đạn mẫu bay thẳng (chữ WOW cũ của Doge), để thử phần đạn của engine
const sample = characters.doge.moves as Record<'neutralS', MoveDef>;
const boomerbone = sample.neutralS;
beforeAll(() => {
  sample.neutralS = {
    ...boomerbone,
    damage: 60,
    pushHit: 20,
    pushBlock: 20,
    hitstop: 10,
    behaviors: [{ type: 'projectile', frame: 13, box: { x: 8, y: 22, w: 44, h: 24 }, speed: 600, range: null }],
  };
});
afterAll(() => {
  sample.neutralS = boomerbone;
});
const types = (events: { type: string }[]) => events.map((e) => e.type);

test.each([
  ['doge', 5],
  ['gigachad', 6],
  ['locksmith', 10],
] as const)('%s: chiêu lên bất tử từ khung 1 đến khung %i', (who, last) => {
  const s = fight(who, 'doge', { gap: 400 });
  run(s, 1, UP | SKILL);
  const frames: number[] = [];
  for (let f = 1; f <= 12; f++) {
    if (isInvulnerable(s.fighters[0])) frames.push(f);
    run(s, 1);
  }
  expect(frames).toEqual(Array.from({ length: last }, (_, i) => i + 1));
});

test('Phonk Flex chịu một chữ WOW, mất 60 máu nhưng sóng vẫn ra', () => {
  const s = fight('gigachad', 'doge', { gap: 120 });
  run(s, 1, 0, SKILL);
  run(s, 14);
  run(s, 1, SKILL);
  const events = types(run(s, 60));
  expect(events).toEqual(expect.arrayContaining(['armor', 'projectileSpawn']));
  expect(s.fighters[0].hp).toBe(1040);
});

test('giáp chỉ chịu được một đòn', () => {
  const s = fight('gigachad', 'doge', { gap: 45 });
  run(s, 1, 0, UP | ATTACK);
  run(s, 3);
  run(s, 1, SKILL);
  s.fighters[0].armorUsed = 1;
  expect(types(run(s, 10))).toContain('hit');
  expect(s.fighters[0].action).toBe('hitstun');
});

test('Sigma Stance bắt đòn cận chiến: không mất máu, trả 100 và làm ngã', () => {
  const s = fight('gigachad', 'doge', { gap: 45 });
  run(s, 1, 0, UP | ATTACK);
  run(s, 3);
  run(s, 1, DOWN | SKILL);
  expect(types(run(s, 40))).toContain('counter');
  expect(s.fighters.map((f) => f.hp)).toEqual([1100, 840]);
});

test('Sigma Stance bắt được cả đòn nhảy', () => {
  const s = fight('gigachad', 'doge', { gap: 110 });
  run(s, 5, 0, JUMP | LEFT);
  run(s, 24, 0, LEFT);
  run(s, 1, DOWN | SKILL, ATTACK);
  expect(types(run(s, 40))).toContain('counter');
});

test('Sigma Stance không bắt được chữ WOW', () => {
  const s = fight('gigachad', 'doge', { gap: 150 });
  run(s, 1, 0, SKILL);
  run(s, 18);
  run(s, 1, DOWN | SKILL);
  expect(types(run(s, 40))).toContain('hit');
  expect(s.fighters.map((f) => f.hp)).toEqual([1040, 940]);
});

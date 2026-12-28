// apps/web/test/aiEyes.test.ts
import { expect, test } from 'vitest';
import { Btn, characters, cloneState, step } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import { fight } from '../../../packages/sim/test/helpers.ts';
import { contactFrame } from '../src/ai/frameData.ts';
import { Memory, predict } from '../src/ai/memory.ts';
const { RIGHT, UP, DOWN, LIGHT, HEAVY, SPECIAL } = Btn;
const KEYS: [MoveId, number][] = [
  ['standL', LIGHT],
  ['standH', HEAVY],
  ['crouchL', DOWN | LIGHT],
  ['crouchH', DOWN | HEAVY],
  ['neutralS', SPECIAL],
  ['forwardS', RIGHT | SPECIAL],
  ['upS', UP | SPECIAL],
  ['downS', DOWN | SPECIAL],
];

test('contactFrame khớp với luật đánh thật ở mọi khoảng cách', () => {
  const wrong: string[] = [];
  for (const a of ['doge', 'gigachad'] as const)
    for (const d of ['doge', 'gigachad'] as const)
      for (const [id, key] of KEYS)
        for (let gap = 36; gap <= 300; gap += 4) {
          const s = fight(a, d, { gap });
          let real = 0;
          for (let i = 1; i <= 90 && !real; i++) {
            step(s, i === 1 ? key : 0, 0);
            if (s.events.some((e) => e.fighter === 0 && (e.type === 'hit' || e.type === 'grab'))) real = i;
          }
          if (contactFrame(characters[a], id, characters[d], gap * 100) !== real) wrong.push(`${a} ${id} ${gap}`);
        }
  expect(wrong).toEqual([]);
});
test.each([
  ['doge', UP | RIGHT, 5],
  ['gigachad', UP | RIGHT, 5],
  ['doge', RIGHT | SPECIAL, 1],
  ['doge', UP | SPECIAL, 1],
  ['gigachad', UP | SPECIAL, 1],
] as const)('predict: %s, phím %i, đoán đúng đường bay', (who, key, hold) => {
  const s = fight(who, 'doge', { gap: 500 });
  for (let i = 0; i < hold; i++) step(s, key, 0);
  const path = predict(new Memory(1, 0).look(s).seen, characters[who], 25),
    c = cloneState(s);
  for (let k = 1; k <= 25; k++) {
    step(c, 0, 0);
    expect(Math.abs(path[k]!.x - c.fighters[0].x) + Math.abs(path[k]!.y - c.fighters[0].y)).toBeLessThanOrEqual(3);
  }
});
test('Memory chỉ đưa ra hình ảnh cũ đúng delay khung', () => {
  const s = fight('doge', 'gigachad'),
    m = new Memory(1, 15),
    xs: number[] = [];
  for (let i = 0; i < 40; i++) {
    xs.push(s.fighters[0].x);
    const { seen, dt } = m.look(s);
    if (i >= 15) expect([seen.x, dt]).toEqual([xs[i - 15], 15]);
    step(s, RIGHT, 0);
  }
});

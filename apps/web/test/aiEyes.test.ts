// apps/web/test/aiEyes.test.ts
import { expect, test } from 'vitest';
import { Btn, METER_BAR, characters, cloneState, step } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import { fight } from '../../../packages/sim/test/helpers.ts';
import { contactFrame } from '../src/ai/frameData.ts';
import { Memory, predict } from '../src/ai/memory.ts';
const { RIGHT, UP, DOWN, ATTACK, JUMP, SKILL, SUPER } = Btn;
const KEYS: [MoveId, number][] = [
  ['j1', ATTACK],
  ['launch', UP | ATTACK],
  ['sweep', DOWN | ATTACK],
  ['neutralS', SKILL],
  ['forwardS', RIGHT | SKILL],
  ['upS', UP | SKILL],
  ['downS', DOWN | SKILL],
];

test('contactFrame khớp với luật đánh thật ở mọi khoảng cách', () => {
  const wrong: string[] = [];
  for (const a of ['doge', 'gigachad', 'locksmith'] as const)
    for (const d of ['doge', 'gigachad', 'locksmith'] as const)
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
  ['doge', JUMP | RIGHT, 5],
  ['gigachad', JUMP | RIGHT, 5],
  ['doge', DOWN | SKILL, 1],
  ['doge', UP | SKILL, 1],
  ['gigachad', UP | SKILL, 1],
  ['locksmith', JUMP | RIGHT, 5],
  ['locksmith', UP | SKILL, 1],
] as const)('predict: %s, phím %i, đoán đúng đường bay', (who, key, hold) => {
  const s = fight(who, 'doge', { gap: 500 });
  for (let i = 0; i < hold; i++) step(s, key, 0);
  const path = predict(new Memory(1, 0).look(s).seen, characters[who], 25),
    c = cloneState(s);
  for (let k = 1; k <= 25; k++) {
    step(c, key & RIGHT, 0); // trên không phải giữ hướng mới bay tiếp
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
test('người tàng hình: Memory chỉ còn nhớ chỗ thấy họ lần cuối, hiện ra thì lại thấy', () => {
  const s = fight('locksmith', 'doge', { gap: 300, meter: [METER_BAR, 0] }),
    m = new Memory(1, 0);
  const x = s.fighters[0].x;
  for (let i = 0; i < 80 && !s.fighters[0].stealth; i++) {
    step(s, i === 0 ? UP | SUPER : 0, 0);
    m.look(s);
  }
  expect(s.fighters[0].stealth).toBeGreaterThan(0);
  for (let i = 0; i < 60; i++) {
    step(s, RIGHT, 0);
    expect(m.look(s).seen).toMatchObject({ hidden: true, x, vx: 0, action: 'idle', move: null });
  }
  expect(s.fighters[0].x).toBeGreaterThan(x + 10000);
  step(s, 0, 0);
  step(s, ATTACK, 0);
  expect(m.look(s).seen).toMatchObject({ hidden: false, x: s.fighters[0].x, action: 'move' });
});
test('Memory thấy vật của đối thủ, không kể vật của mình', () => {
  const s = fight('locksmith', 'doge', { gap: 300 }),
    foe = new Memory(1, 0),
    owner = new Memory(0, 0);
  for (let i = 0; i < 12; i++) step(s, i === 0 ? DOWN | SKILL : 0, 0);
  expect(foe.look(s).seen.objects).toEqual([{ kind: 'trap', x: s.objects[0]!.x, busy: false }]);
  expect(owner.look(s).seen.objects).toEqual([]);
});
test('contactFrame của tuyệt chiêu trên không khớp với luật thật ở mọi độ cao và khoảng cách', () => {
  const wrong: string[] = [];
  for (const a of ['doge', 'gigachad'] as const)
    for (const d of ['doge', 'gigachad'] as const)
      for (const at of [6, 10, 16, 24, 32])
        for (let gap = 0; gap <= 300; gap += 12) {
          const s = fight(a, d, { gap: 400, meter: [METER_BAR, 0] });
          for (let i = 0; i < at; i++) step(s, JUMP, 0);
          s.fighters[1].x = s.fighters[0].x + gap * 100;
          const height = s.fighters[0].y;
          let real = 0;
          for (let i = 1; i <= 160 && !real; i++) {
            step(s, i === 1 ? SUPER : 0, 0);
            if (i === 1) s.freeze = 0;
            if (s.events.some((e) => e.type === 'hit' && e.move === 'airUlt')) real = i;
          }
          if (contactFrame(characters[a], 'airUlt', characters[d], gap * 100, height) !== real)
            wrong.push(`${a} ${d} ${at} ${gap}`);
        }
  expect(wrong).toEqual([]);
});
test.each(['doge', 'gigachad'] as const)(
  'predict: %s đang ra tuyệt chiêu trên không, đoán đúng chỗ lơ lửng và chỗ rơi',
  (who) => {
    for (const wait of [2, 30, 58]) {
      const s = fight(who, 'doge', { gap: 500, meter: [METER_BAR, 0] });
      for (let i = 0; i < 16; i++) step(s, JUMP, 0);
      step(s, SUPER, 0);
      s.freeze = 0;
      for (let i = 0; i < wait; i++) step(s, 0, 0);
      const path = predict(new Memory(1, 0).look(s).seen, characters[who], 40),
        c = cloneState(s);
      for (let k = 1; k <= 40 && c.fighters[0].action === 'move'; k++) {
        step(c, 0, 0);
        expect(Math.abs(path[k]!.x - c.fighters[0].x) + Math.abs(path[k]!.y - c.fighters[0].y)).toBeLessThanOrEqual(30);
      }
    }
  },
);

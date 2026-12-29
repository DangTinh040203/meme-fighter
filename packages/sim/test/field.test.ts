import { afterAll, beforeAll, expect, test } from 'vitest';
import { Btn, METER_MAX, characters } from '../src/index.ts';
import type { MoveDef } from '../src/index.ts';
import { HP, fight, run } from './helpers.ts';
import { withWave } from './wave.ts';
const { DOWN, JUMP, SKILL } = Btn;
const SUPER = Btn.DOWN | Btn.SUPER; // đại chiêu 3 vạch
// Không nhân vật nào còn dùng multiHitField, nên test luật này bằng một chiêu mượn tạm.
const moves = characters.doge.moves as { super: MoveDef };
const real = moves.super;
beforeAll(() => {
  moves.super = {
    ...real,
    startup: 5,
    active: 90,
    recovery: 20,
    guard: 'mid',
    hitstun: 12,
    blockstun: 12,
    hitstop: 2,
    behaviors: [{ type: 'multiHitField', from: 6, duration: 90, hits: 12, interval: 7, damage: 25 }],
  };
});
afterAll(() => {
  moves.super = real;
});
const hits = (events: { type: string }[]) => events.filter((e) => e.type === 'hit').length;

test('đánh trần đúng 12 đòn, 300 máu, đòn cuối làm ngã', () => {
  const s = fight('doge', 'gigachad', { gap: 500, meter: [METER_MAX, 0] });
  run(s, 1, SUPER);
  const events = runUntilDown();
  function runUntilDown() {
    const all = [];
    while (s.fighters[1].action !== 'falling') all.push(...run(s, 1));
    return all;
  }
  expect([hits(events), s.fighters[1].hp]).toEqual([12, HP.gigachad - 300]);
});

test('đỡ hết thì mất 24 máu', () => {
  const s = fight('doge', 'gigachad', { gap: 500, meter: [METER_MAX, 0] });
  run(s, 1, SUPER, DOWN);
  run(s, 200, 0, DOWN);
  expect(s.fighters[1].hp).toBe(HP.gigachad - 24);
});

test('đang nhảy vẫn ăn đủ 12 đòn', () => {
  const s = fight('doge', 'gigachad', { gap: 500, meter: [METER_MAX, 0] });
  run(s, 10, 0, JUMP);
  run(s, 1, SUPER);
  run(s, 200);
  expect(s.fighters[1].hp).toBe(HP.gigachad - 300);
});

test('Doge bị sóng của đối thủ đánh trúng thì mưa tắt', () =>
  withWave(() => {
  const s = fight('doge', 'gigachad', { gap: 150, meter: [METER_MAX, 0] });
  run(s, 1, 0, SKILL);
  run(s, 18);
  run(s, 1, SUPER);
  const hitBy = run(s, 200)
    .filter((e) => e.type === 'hit')
    .map((e) => e.fighter);
  expect(hitBy.at(-1)).toBe(1); // sau khi Doge trúng đòn thì không còn đồng xu nào rơi trúng nữa
  expect(hitBy.length).toBeLessThan(12);
  expect(s.fighters[0].hp).toBe(900);
  }));

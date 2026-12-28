import { expect, test } from 'vitest';
import { Btn, METER_MAX } from '../src/index.ts';
import { fight, run, runUntil } from './helpers.ts';
const { RIGHT, DOWN, ATTACK, JUMP, SKILL } = Btn;
const SUPER = Btn.DOWN | Btn.SUPER; // đại chiêu 3 vạch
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
  expect([hits(events), s.fighters[1].hp]).toEqual([12, 800]);
});

test('đỡ hết thì mất 24 máu', () => {
  const s = fight('doge', 'gigachad', { gap: 500, meter: [METER_MAX, 0] });
  run(s, 1, SUPER, DOWN);
  run(s, 200, 0, DOWN);
  expect(s.fighters[1].hp).toBe(1076);
});

test('đang nhảy vẫn ăn đủ 12 đòn', () => {
  const s = fight('doge', 'gigachad', { gap: 500, meter: [METER_MAX, 0] });
  run(s, 10, 0, JUMP);
  run(s, 1, SUPER);
  run(s, 200);
  expect(s.fighters[1].hp).toBe(800);
});

test('Doge bị sóng Phonk đánh trúng thì mưa tắt', () => {
  const s = fight('doge', 'gigachad', { gap: 150, meter: [METER_MAX, 0] });
  run(s, 1, 0, SKILL);
  run(s, 18);
  run(s, 1, SUPER);
  const hitBy = run(s, 200)
    .filter((e) => e.type === 'hit')
    .map((e) => e.fighter);
  expect(hitBy.at(-1)).toBe(1); // sau khi Doge trúng đòn thì không còn đồng xu nào rơi trúng nữa
  expect(hitBy.length).toBeLessThan(12);
  expect(s.fighters[0].hp).toBe(830);
});

test('combo J, J, J, Much Zoom, Dogecoin Rain: 16 đòn, 358 máu', () => {
  const s = fight('doge', 'gigachad', { gap: 40, meter: [METER_MAX, 0] });
  const hit = () => runUntil(s, (q) => q.events.some((e) => e.type === 'hit'));
  run(s, 1, ATTACK);
  hit();
  run(s, 1);
  run(s, 1, ATTACK);
  hit();
  run(s, 1);
  run(s, 1, ATTACK);
  hit();
  run(s, 1, RIGHT | SKILL);
  hit();
  run(s, 1, SUPER);
  const last = run(s, 260)
    .filter((e) => e.type === 'hit')
    .at(-1);
  expect([last?.value, 1100 - s.fighters[1].hp]).toEqual([16, 358]);
});

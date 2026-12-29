import { expect, test } from 'vitest';
import { Btn, METER_BAR, METER_MAX, characters } from '../src/index.ts';
import { fight, run } from './helpers.ts';
const { RIGHT, UP, DOWN, SKILL, SUPER } = Btn;
const count = (events: { type: string }[], type: string) => events.filter((e) => e.type === type).length;

test('GỒNG: tám cú đấm rồi BONK, đủ 180 máu, hất bay cao', () => {
  for (const gap of [40, 80, 120]) {
    const s = fight('doge', 'gigachad', { gap, meter: [METER_BAR, 0] });
    run(s, 1, SUPER);
    let top = 0,
      hits = 0;
    for (let i = 0; i < 220; i++) {
      hits += count(run(s, 1), 'hit');
      top = Math.max(top, s.fighters[1].y);
    }
    expect([gap, hits, 1100 - s.fighters[1].hp, top > 8000]).toEqual([gap, 9, 180, true]);
  }
});
test('GỒNG bị đỡ thì chỉ mòn chút máu', () => {
  const s = fight('doge', 'gigachad', { gap: 60, meter: [METER_BAR, 0] });
  run(s, 1, SUPER, DOWN);
  const events = run(s, 200, 0, DOWN);
  expect(count(events, 'hit')).toBe(0);
  expect(1100 - s.fighters[1].hp).toBeLessThanOrEqual(20);
});
test('BAY LÊN TRĂNG: túm trúng thì đủ 6 nhịp, 340 máu; đứng xa thì trượt', () => {
  const s = fight('doge', 'gigachad', { gap: 88, meter: [METER_MAX, 0] });
  run(s, 1, DOWN | SUPER, DOWN);
  const events = run(s, 550, 0, DOWN);
  expect([count(events, 'cinematicHit'), 1100 - s.fighters[1].hp]).toEqual([6, 340]);
  const far = fight('doge', 'gigachad', { gap: 95, meter: [METER_MAX, 0] });
  run(far, 1, DOWN | SUPER);
  run(far, 100);
  expect([far.cinematic, far.fighters[1].hp]).toEqual([null, 1100]);
});
test('các mốc đánh của cảnh tăng dần và nằm trong cảnh', () => {
  const c = characters.doge.moves.super.behaviors.find((b) => b.type === 'cinematic')!;
  const at = c.hits.map((h) => h.at);
  expect(at).toEqual([...at].sort((a, b) => a - b));
  expect(at.at(-1)).toBeLessThan(c.duration);
});
test('Much Zoom và tên lửa: trúng gần thì đủ ba nhịp', () => {
  for (const [key, damage] of [
    [RIGHT | SKILL, 80],
    [UP | SKILL, 110],
  ] as const) {
    const s = fight('doge', 'gigachad', { gap: 40 });
    s.fighters[0].haste = 200;
    run(s, 1, key);
    const events = run(s, 90);
    expect([count(events, 'hit'), 1100 - s.fighters[1].hp]).toEqual([3, damage]);
  }
});

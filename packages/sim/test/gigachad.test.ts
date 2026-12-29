import { expect, test } from 'vitest';
import { Btn, METER_BAR, characters } from '../src/index.ts';
import type { GameEvent, MoveId } from '../src/index.ts';
import { fight, run, runUntil } from './helpers.ts';
const { DOWN, UP, ATTACK, SKILL, SUPER } = Btn;
const hits = (events: GameEvent[]) => events.filter((e) => e.type === 'hit' && e.fighter === 0).map((e) => [e.move, e.value]);
const { doge, gigachad } = characters;
const reach = (c: typeof doge, id: MoveId) => Math.max(...c.moves[id].hitboxes.map((h) => h.box.x + h.box.w));

test('Phonk Drop đứng gần: sóng rồi hai nấc cột nhạc, đứng xa thì chỉ ăn sóng', () => {
  const near = fight('gigachad', 'doge', { gap: 50 });
  run(near, 1, SKILL);
  expect(hits(run(near, 80)).map(([, n]) => n)).toEqual([1, 2, 3]);
  const far = fight('gigachad', 'doge', { gap: 180 });
  run(far, 1, SKILL);
  expect(hits(run(far, 80))).toHaveLength(1);
});
test('Jawline Slash: đứng sát ăn đủ bốn nhát 180 máu, càng xa càng ít nhát, đỡ được hết', () => {
  const slash = (gap: number, guard = 0) => {
    const s = fight('gigachad', 'gigachad', { gap, meter: [METER_BAR, 0] });
    run(s, 1, SUPER, guard);
    return { n: hits(run(s, 160, 0, guard)).length, lost: 1100 - s.fighters[1].hp };
  };
  expect(slash(60)).toEqual({ n: 4, lost: 180 });
  expect(slash(140)).toEqual({ n: 3, lost: 150 });
  expect(slash(235).n).toBe(1);
  expect(slash(60, DOWN).n).toBe(0);
  expect(slash(60, DOWN).lost).toBeLessThan(30);
});
test('Jawline Uppercut hai nhịp, nhịp sau mới ngã', () => {
  const s = fight('gigachad', 'doge', { gap: 45 });
  run(s, 1, UP | SKILL);
  runUntil(s, (q) => q.fighters[0].actionFrame === 18);
  const events = [...run(s, 1, SKILL), ...run(s, 40)];
  expect(hits(events)).toEqual([
    ['extra', 2],
    ['extra', 3],
  ]);
  expect(s.fighters[1].hp).toBe(790);
});
test('Búa Kép: búa đầu giữ chân, búa sau mới ngã', () => {
  const s = fight('gigachad', 'doge', { gap: 45 });
  s.fighters[0].chainFrom = 'j3';
  s.fighters[0].chainLeft = 10;
  run(s, 1, ATTACK);
  expect(s.fighters[0].move).toBe('j4');
  runUntil(s, (q) => q.events.some((e) => e.type === 'hit'));
  expect(s.fighters[1].action).toBe('hitstun');
  runUntil(s, (q) => q.fighters[1].comboHits === 2);
  expect(s.fighters[1].y).toBeGreaterThan(0); // bị hất lên: còn ăn thêm được một chiêu
  runUntil(s, (q) => q.fighters[1].action === 'knockdown');
});
test('chậm hơn Doge nhưng với xa hơn', () => {
  expect([gigachad.run < doge.run, gigachad.dash < doge.dash]).toEqual([true, true]);
  for (const id of ['j1', 'j2', 'j3', 'j4', 'launch', 'sweep', 'dashJ'] as const) {
    expect(gigachad.moves[id].startup, id).toBeGreaterThan(doge.moves[id].startup);
    expect(reach(gigachad, id), id).toBeGreaterThan(reach(doge, id));
  }
});

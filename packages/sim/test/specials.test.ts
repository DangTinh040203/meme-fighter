import { describe, expect, test } from 'vitest';
import { Btn, characters, isActionable } from '../src/index.ts';
import type { GameState, MoveId } from '../src/index.ts';
import { fight, run, runUntil } from './helpers.ts';
const { LEFT, RIGHT, UP, DOWN, LIGHT, HEAVY, SPECIAL } = Btn;
const touched = (type: 'hit' | 'block') => (s: GameState) => s.events.some((e) => e.type === type);

test.each([
  ['đứng yên', 0, 'neutralS'],
  ['tới', RIGHT, 'forwardS'],
  ['lùi', LEFT, 'neutralS'],
  ['lên', UP, 'upS'],
  ['xuống', DOWN, 'downS'],
  ['xuống + lùi', DOWN | LEFT, 'downS'],
  ['lên + tới', UP | RIGHT, 'upS'],
] as const)('hướng %s + Chiêu', (_name, direction, id) => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 1, direction | SPECIAL);
  expect(s.fighters[0].move).toBe(id);
});

test('người đứng bên phải thì "tới" là phím trái', () => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 1, 0, LEFT | SPECIAL);
  expect(s.fighters[1].move).toBe('forwardS');
});

test.each([
  [RIGHT, 'forwardS'],
  [UP, 'upS'],
  [DOWN, 'downS'],
] as const)('bấm hướng trễ 2 khung vẫn ra chiêu theo hướng', (direction, id) => {
  const late = (frames: number) => {
    const s = fight('doge', 'gigachad', { gap: 400 });
    run(s, frames, SPECIAL);
    run(s, 1, SPECIAL | direction);
    return s.fighters[0].move;
  };
  expect([late(1), late(2), late(3)]).toEqual([id, id, 'neutralS']);
});

test('bấm W trước rồi mới bấm Chiêu vẫn ra chiêu lên; trên không thì không', () => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 3, UP);
  run(s, 1, SPECIAL);
  expect(s.fighters[0].move).toBe('upS');
  const air = fight('doge', 'gigachad', { gap: 400 });
  run(air, 10, UP);
  run(air, 1, UP | SPECIAL);
  expect([air.fighters[0].action, air.fighters[0].move]).toEqual(['jump', null]);
});

describe('tuyệt chiêu', () => {
  const ready = () => fight('doge', 'gigachad', { gap: 400, meter: [1000, 0] });
  test('Mạnh và Chiêu lệch nhau 2 khung vẫn ra, 3 khung thì không', () => {
    const order = (first: number, wait: number) => {
      const s = ready();
      run(s, wait, first);
      run(s, 1, HEAVY | SPECIAL);
      run(s, 1);
      return s.fighters[0].move;
    };
    expect([order(HEAVY, 0), order(HEAVY, 2), order(SPECIAL, 2), order(HEAVY, 3)]).toEqual(['super', 'super', 'super', 'standH']);
  });
  test('tiêu hết nộ, dừng hình 30 khung, đồng hồ đứng yên', () => {
    const s = ready();
    const events = run(s, 1, HEAVY | SPECIAL);
    expect(events.map((e) => e.type)).toEqual(['moveStart', 'superFreeze']);
    const { timer, x } = { timer: s.timer, x: s.fighters[1].x };
    run(s, 30, 0, LEFT);
    expect([s.timer, s.fighters[1].x, s.fighters[0].actionFrame, s.fighters[0].meter]).toEqual([timer, x, 1, 0]);
    run(s, 1, 0, LEFT);
    expect([s.fighters[1].x, s.fighters[0].actionFrame]).toEqual([x - 200, 2]);
  });
  test('thiếu nộ thì ra chiêu thường', () => {
    const s = fight('doge', 'gigachad', { gap: 400, meter: [999, 0] });
    run(s, 1, HEAVY | SPECIAL);
    expect(s.fighters[0].move).toBe('neutralS');
  });
});

describe('huỷ đòn', () => {
  const after = (first: number, then: number, type: 'hit' | 'block', meter = 0) => {
    const s = fight('gigachad', 'gigachad', { gap: 40, meter: [meter, 0] });
    const guard = type === 'block' ? RIGHT : 0;
    run(s, 1, first, guard);
    runUntil(s, touched(type), 0, guard);
    run(s, 1, then, guard);
    run(s, 12, 0, guard);
    return s.fighters[0].move;
  };
  test('đòn thường trúng hoặc bị đỡ đều huỷ được sang chiêu', () => {
    expect([after(HEAVY, UP | SPECIAL, 'hit'), after(HEAVY, UP | SPECIAL, 'block'), after(LIGHT, UP | SPECIAL, 'hit')]).toEqual([
      'upS',
      'upS',
      'upS',
    ]);
  });
  test('đánh trượt thì không huỷ được', () => {
    const s = fight('gigachad', 'gigachad', { gap: 400 });
    run(s, 12, HEAVY);
    run(s, 1, UP | SPECIAL);
    run(s, 2);
    expect(s.fighters[0].move).toBe('standH');
  });
  test('chiêu trúng thì nối được tuyệt chiêu, bị đỡ thì không', () => {
    expect([after(UP | SPECIAL, HEAVY | SPECIAL, 'hit', 1000), after(UP | SPECIAL, HEAVY | SPECIAL, 'block', 1000)]).toEqual([
      'super',
      'upS',
    ]);
  });
});

test('đỡ chiêu mất 10% sát thương và có thể bị hạ gục', () => {
  const blockBonk = (hp: number) => {
    const s = fight('doge', 'gigachad', { gap: 40, hp: [900, hp] });
    run(s, 1, DOWN | SPECIAL, RIGHT);
    run(s, 40, 0, RIGHT);
    return s;
  };
  expect(blockBonk(1100).fighters[1].hp).toBe(1091);
  expect(blockBonk(9).phase).toBe('roundEnd');
});

test.each([
  ['doge', 'neutralS', 0, 38],
  ['doge', 'forwardS', RIGHT, 42],
  ['doge', 'upS', UP, 43],
  ['doge', 'downS', DOWN, 37],
  ['gigachad', 'neutralS', 0, 41],
  ['gigachad', 'forwardS', RIGHT, 48],
  ['gigachad', 'upS', UP, 46],
  ['gigachad', 'downS', DOWN, 45],
] as const)('%s %s đánh trượt dài đúng tổng số khung', (who, id, direction, total) => {
  const s = fight(who, 'doge', { gap: 500 });
  run(s, 1, direction | SPECIAL);
  expect(s.fighters[0].move).toBe(id);
  expect(runUntil(s, (q) => isActionable(q.fighters[0]))).toBe(total);
});

test('hai nhân vật đủ 14 đòn, hitbox nằm đúng trong khung active', () => {
  for (const c of Object.values(characters)) {
    expect(Object.keys(c.moves)).toHaveLength(14);
    for (const id of Object.keys(c.moves) as MoveId[])
      for (const w of c.moves[id].hitboxes)
        expect([id, w.from > c.moves[id].startup, w.to <= c.moves[id].startup + c.moves[id].active]).toEqual([id, true, true]);
  }
});

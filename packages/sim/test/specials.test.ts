import { describe, expect, test } from 'vitest';
import { Btn, METER_BAR, METER_MAX, SUPER_COST, characters, forms, isActionable } from '../src/index.ts';
import type { GameState, MoveId } from '../src/index.ts';
import { fight, run, runUntil } from './helpers.ts';
const { LEFT, RIGHT, UP, DOWN, ATTACK, JUMP, SKILL } = Btn;
const SUPER = Btn.DOWN | Btn.SUPER; // đại chiêu 3 vạch
const touched = (type: 'hit' | 'block') => (s: GameState) => s.events.some((e) => e.type === type);

test.each([
  ['đứng yên', 0, 'neutralS'],
  ['tới', RIGHT, 'forwardS'],
  ['lùi', LEFT, 'forwardS'],
  ['lên', UP, 'upS'],
  ['xuống', DOWN, 'downS'],
  ['xuống + lùi', DOWN | LEFT, 'downS'],
  ['lên + tới', UP | RIGHT, 'upS'],
] as const)('hướng %s + Chiêu', (_name, direction, id) => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 1, direction | SKILL);
  expect(s.fighters[0].move).toBe(id);
});

test('người đứng bên phải cũng vậy', () => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 1, 0, LEFT | SKILL);
  expect(s.fighters[1].move).toBe('forwardS');
});

test.each([
  [RIGHT, 'forwardS'],
  [UP, 'upS'],
  [DOWN, 'downS'],
] as const)('bấm hướng trễ 2 khung vẫn ra chiêu theo hướng', (direction, id) => {
  const late = (frames: number) => {
    const s = fight('doge', 'gigachad', { gap: 400 });
    run(s, frames, SKILL);
    run(s, 1, SKILL | direction);
    return s.fighters[0].move;
  };
  expect([late(1), late(2), late(3)]).toEqual([id, id, 'neutralS']);
});

test('giữ W trước rồi mới bấm Chiêu vẫn ra chiêu lên; trên không thì ra chiêu trên không', () => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 3, UP);
  run(s, 1, UP | SKILL);
  expect(s.fighters[0].move).toBe('upS');
  const air = fight('doge', 'gigachad', { gap: 400 });
  run(air, 10, JUMP);
  run(air, 1, UP | SKILL);
  expect([air.fighters[0].action, air.fighters[0].move]).toEqual(['move', 'airS']);
});

describe('tuyệt chiêu', () => {
  const ready = () => fight('doge', 'gigachad', { gap: 400, meter: [METER_MAX, 0] });
  test('tiêu ba trong bốn vạch nộ, dừng hình 44 khung, đồng hồ đứng yên', () => {
    const s = ready();
    const events = run(s, 1, SUPER);
    expect(events.map((e) => e.type)).toEqual(['moveStart', 'superFreeze']);
    const { timer, x } = { timer: s.timer, x: s.fighters[1].x };
    run(s, 44, 0, LEFT);
    expect([s.timer, s.fighters[1].x, s.fighters[0].actionFrame, s.fighters[0].meter]).toEqual([timer, x, 1, METER_BAR]);
    run(s, 1, 0, LEFT);
    expect([s.fighters[1].x, s.fighters[0].actionFrame]).toEqual([x - characters.gigachad.run, 2]);
  });
  test('chưa đủ 3 vạch thì S + I ra tuyệt chiêu một vạch, dưới một vạch thì không ra gì', () => {
    const s = fight('doge', 'gigachad', { gap: 400, meter: [SUPER_COST - 1, 0] });
    run(s, 1, SUPER);
    expect([s.fighters[0].move, s.fighters[0].meter]).toEqual(['ult', SUPER_COST - 1 - METER_BAR]);
    const none = fight('doge', 'gigachad', { gap: 400, meter: [METER_BAR - 1, 0] });
    run(none, 1, SUPER);
    expect(none.fighters[0].move).toBeNull();
  });
  test.each(['doge', 'locksmith', 'oiia'] as const)('%s đang biến hình: S + I chỉ tốn một vạch, đánh xong thì hết biến hình', (who) => {
    const s = fight(who, 'gigachad', { gap: 60, meter: [METER_BAR, 0] }),
      f = s.fighters[0];
    Object.assign(f, { form: 1, formLeft: 600 });
    run(s, 1, SUPER);
    expect([f.move, f.meter, f.form]).toEqual(['super', 0, 1]);
    for (let i = 0; i < 900 && f.move === 'super'; i++) {
      expect(f.form).toBe(1); // còn đang đánh thì vẫn là dạng biến hình
      run(s, 1);
    }
    run(s, 2);
    expect([f.move, f.form]).toEqual([null, 0]);
  });
});

describe('huỷ đòn', () => {
  const after = (first: number, then: number, type: 'hit' | 'block', meter = 0) => {
    const s = fight('gigachad', 'gigachad', { gap: 40, meter: [meter, 0] });
    const guard = type === 'block' ? DOWN : 0;
    run(s, 1, first, guard);
    runUntil(s, touched(type), 0, guard);
    run(s, 1, then, guard);
    run(s, 12, 0, guard);
    return s.fighters[0].move;
  };
  test('đòn thường trúng hoặc bị đỡ đều huỷ được sang chiêu', () => {
    expect([
      after(DOWN | ATTACK, UP | SKILL, 'hit'),
      after(DOWN | ATTACK, UP | SKILL, 'block'),
      after(ATTACK, UP | SKILL, 'hit'),
    ]).toEqual(['upS', 'upS', 'upS']);
  });
  test('đánh trượt thì không huỷ được', () => {
    const s = fight('gigachad', 'gigachad', { gap: 400 });
    run(s, 9, UP | ATTACK);
    run(s, 1, UP | SKILL);
    run(s, 2);
    expect(s.fighters[0].move).toBe('launch');
  });
  test('chiêu trúng thì nối được tuyệt chiêu, bị đỡ thì không', () => {
    expect([after(SKILL, SUPER, 'hit', METER_MAX), after(SKILL, SUPER, 'block', METER_MAX)]).toEqual(['super', 'neutralS']);
  });
});

test('đỡ chiêu mất 10% sát thương và có thể bị hạ gục', () => {
  const blockBoom = (hp: number) => {
    const s = fight('doge', 'gigachad', { gap: 40, hp: [900, hp] });
    run(s, 1, DOWN | SKILL, DOWN);
    run(s, 40, 0, DOWN);
    return s;
  };
  expect(blockBoom(1100).fighters[1].hp).toBe(1095);
  expect(blockBoom(5).phase).toBe('roundEnd');
});

test.each([
  ['doge', 'neutralS', 0, 33],
  ['doge', 'forwardS', RIGHT, 55],
  ['doge', 'upS', UP, 53],
  ['doge', 'downS', DOWN, 22],
  ['gigachad', 'neutralS', 0, 40],
  ['gigachad', 'forwardS', RIGHT, 51],
  ['gigachad', 'upS', UP, 44],
  ['gigachad', 'downS', DOWN, 45],
  ['locksmith', 'neutralS', 0, 38],
  ['locksmith', 'forwardS', RIGHT, 18],
  ['locksmith', 'upS', UP, 46],
  ['locksmith', 'downS', DOWN, 28],
] as const)('%s %s đánh trượt dài đúng tổng số khung', (who, id, direction, total) => {
  const s = fight(who, 'doge', { gap: 500 });
  run(s, 1, direction | SKILL);
  expect(s.fighters[0].move).toBe(id);
  expect(runUntil(s, (q) => isActionable(q.fighters[0]))).toBe(total);
});

test('nhân vật nào cũng đủ 24 đòn, hitbox nằm đúng trong khung active', () => {
  for (const c of [...Object.values(characters), ...Object.values(forms)]) {
    expect(Object.keys(c.moves)).toHaveLength(24);
    for (const id of Object.keys(c.moves) as MoveId[])
      for (const w of c.moves[id].hitboxes)
        expect([id, w.from > c.moves[id].startup, w.to <= c.moves[id].startup + c.moves[id].active]).toEqual([id, true, true]);
  }
});

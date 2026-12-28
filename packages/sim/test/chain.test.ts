import { describe, expect, test } from 'vitest';
import { Btn, characters } from '../src/index.ts';
import type { GameState, InputFrame } from '../src/index.ts';
import { fight, run } from './helpers.ts';
const { LEFT, RIGHT, UP, DOWN, LIGHT, HEAVY } = Btn;
const moves = (events: ReturnType<typeof run>) =>
  events.filter((e) => e.type === 'moveStart' && e.fighter === 0).map((e) => e.move);
/** bấm nhả một nút liên tục như người thật: 3 khung giữ, 5 khung nhả */
const mash = (s: GameState, key: InputFrame, times: number, foe: InputFrame = 0) =>
  Array.from({ length: times }, () => [...run(s, 3, key, foe), ...run(s, 5, 0, foe)]).flat();

describe.each(['doge', 'gigachad'] as const)('%s', (who) => {
  test('bấm J liên tục: ba đòn khác nhau rồi quay lại đòn đầu, kể cả đánh hụt', () => {
    for (const gap of [45, 400]) {
      const list = moves(mash(fight(who, 'gigachad', { gap }), LIGHT, 14));
      expect(list.slice(0, 4), `cách ${gap}`).toEqual(['standL', 'standL2', 'standL3', 'standL']);
    }
  });
  test('J J J đứng gần là combo 3 đòn thật', () => {
    const hits = mash(fight(who, 'gigachad', { gap: 45 }), LIGHT, 7).filter((e) => e.type === 'hit');
    expect(hits.slice(0, 3).map((e) => [e.move, e.value])).toEqual([
      ['standL', 1],
      ['standL2', 2],
      ['standL3', 3],
    ]);
  });
  test('K K: đòn thứ hai nối được và làm ngã', () => {
    const s = fight(who, 'gigachad', { gap: 45 });
    const events = [...mash(s, HEAVY, 6), ...run(s, 40)];
    expect(
      events
        .filter((e) => e.type === 'hit')
        .slice(0, 2)
        .map((e) => [e.move, e.value]),
    ).toEqual([
      ['standH', 1],
      ['standH2', 2],
    ]);
    expect(events.some((e) => e.type === 'knockdown')).toBe(true);
  });
  test('đỡ được cả chuỗi J J J', () => {
    const s = fight(who, 'gigachad', { gap: 45 });
    const events = mash(s, LIGHT, 7, RIGHT);
    expect(events.filter((e) => e.type === 'hit')).toEqual([]);
    expect(events.filter((e) => e.type === 'block').length).toBeGreaterThanOrEqual(2);
  });
  test('nghỉ tay một lúc thì chuỗi bắt đầu lại từ đầu', () => {
    const s = fight(who, 'gigachad', { gap: 400 });
    run(s, 1, LIGHT);
    expect(moves([...run(s, 60), ...run(s, 1, LIGHT)])).toEqual(['standL']);
  });
  test('bấm đúp rồi giữ thì chạy nhanh, nhả ra là thôi', () => {
    const d = characters[who];
    for (const [key, action, speed] of [
      [RIGHT, 'runF', d.runF],
      [LEFT, 'runB', -d.runB],
    ] as const) {
      const s = fight(who, 'doge', { gap: 300 });
      run(s, 3, key);
      run(s, 4);
      const x = s.fighters[0].x;
      run(s, 20, key);
      expect([s.fighters[0].action, s.fighters[0].x - x]).toEqual([action, 20 * speed]);
      run(s, 1);
      expect(s.fighters[0].action).toBe('idle');
      run(s, 20);
      run(s, 1, key);
      expect(s.fighters[0].action).toBe(key === RIGHT ? 'walkF' : 'walkB');
    }
  });
});
test('hai lần bấm cách xa nhau, hoặc hai hướng khác nhau, thì chỉ đi thường', () => {
  const s = fight('doge', 'gigachad', { gap: 300 });
  run(s, 2, LEFT);
  run(s, 20);
  run(s, 2, LEFT);
  expect(s.fighters[0].action).toBe('walkB');
  run(s, 2);
  run(s, 2, RIGHT);
  expect(s.fighters[0].action).toBe('walkF');
});
test('chạy lùi thì không đỡ được, lùi thường thì đỡ được', () => {
  for (const [first, type] of [
    [LEFT, 'hit'],
    [0, 'block'],
  ] as const) {
    const s = fight('doge', 'gigachad', { gap: 60, at: 60 });
    run(s, 2, first);
    run(s, 2);
    const events = [...run(s, 1, LEFT, HEAVY), ...run(s, 20, LEFT)];
    expect(events.find((e) => e.type === 'hit' || e.type === 'block')?.type).toBe(type);
  }
});
test('từ chạy ra đòn, nhảy, ngồi được ngay', () => {
  for (const [key, action] of [
    [LIGHT, 'move'],
    [UP, 'prejump'],
    [DOWN, 'crouch'],
  ] as const) {
    const s = fight('doge', 'gigachad', { gap: 400 });
    run(s, 2, RIGHT);
    run(s, 2);
    run(s, 10, RIGHT);
    run(s, 1, RIGHT | key);
    expect(s.fighters[0].action).toBe(action);
  }
});

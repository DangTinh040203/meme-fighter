import { describe, expect, test } from 'vitest';
import { Btn, STAMINA_MAX, isActionable } from '../src/index.ts';
import type { GameState } from '../src/index.ts';
import { HP, advantage, fight, run, runUntil } from './helpers.ts';
const { LEFT, RIGHT, UP, DOWN, ATTACK, JUMP, DASH } = Btn;
const touched = (type: 'hit' | 'block') => (s: GameState) => s.events.some((e) => e.type === type);
const firstTouch = (events: { type: string }[]) => events.find((e) => e.type === 'hit' || e.type === 'block')?.type;

// phím, khung chạm, tổng số khung, sát thương, lời khi trúng (null = ngã hoặc bay), lời khi bị đỡ
describe.each([
  ['doge', 'j1', ATTACK, 4, 21, 24, 9, -3],
  ['doge', 'launch', UP | ATTACK, 8, 33, 36, null, -12],
  ['doge', 'sweep', DOWN | ATTACK, 8, 31, 36, null, -6],
  ['gigachad', 'j1', ATTACK, 7, 19, 30, 6, 1],
  ['gigachad', 'launch', UP | ATTACK, 10, 35, 46, null, -12],
  ['gigachad', 'sweep', DOWN | ATTACK, 10, 30, 49, null, -8],
  ['locksmith', 'j1', ATTACK, 6, 21, 20, 8, 1],
  ['locksmith', 'launch', UP | ATTACK, 9, 34, 32, null, -12],
  ['locksmith', 'sweep', DOWN | ATTACK, 9, 29, 32, 8, -8],
] as const)('%s %s', (who, id, key, contactFrame, total, damage, onHit, onBlock) => {
  test('tổng số khung khi đánh trượt', () => {
    const s = fight(who, 'gigachad', { gap: 400 });
    run(s, 1, key);
    expect(s.fighters[0].move).toBe(id);
    expect(runUntil(s, (q) => isActionable(q.fighters[0]))).toBe(total);
  });
  test('khung chạm, sát thương, lời khi trúng', () => {
    const s = fight(who, 'gigachad', { gap: 40 });
    run(s, 1, key);
    expect(1 + runUntil(s, touched('hit'))).toBe(contactFrame);
    expect(HP.gigachad - s.fighters[1].hp).toBe(damage);
    if (onHit === null) expect(s.fighters[1].y).toBeGreaterThan(0);
    else expect(advantage(s, 0)).toBe(onHit);
  });
  test('bị đỡ: không mất máu, mất thể lực, đúng lời/thiệt', () => {
    const s = fight(who, 'gigachad', { gap: 40 });
    run(s, 1, key, DOWN);
    runUntil(s, touched('block'), 0, DOWN);
    expect([s.fighters[1].hp, s.fighters[1].stamina]).toEqual([HP.gigachad, STAMINA_MAX - damage * 3]);
    expect(advantage(s, 0, DOWN)).toBe(onBlock);
  });
});

describe('đỡ đòn bằng S', () => {
  test.each([
    ['không giữ gì', 0, 'hit'],
    ['giữ S', DOWN, 'block'],
    ['lùi thường không phải là đỡ', RIGHT, 'hit'],
    ['giữ S nhưng quay lưng', DOWN | RIGHT, 'hit'],
    ['giữ S và quay mặt vào', DOWN | LEFT, 'block'],
  ] as const)('%s', (_name, guard, expected) => {
    const s = fight('doge', 'gigachad', { gap: 40 });
    run(s, 2, 0, guard);
    s.fighters[1].x = s.fighters[0].x + 4000;
    expect(firstTouch([...run(s, 1, ATTACK, guard), ...run(s, 20, 0, guard)])).toBe(expected);
  });
  test('đỡ tới hết thể lực thì vỡ thủ, choáng và ăn đòn', () => {
    const s = fight('doge', 'gigachad', { gap: 40 });
    s.fighters[1].stamina = 50;
    run(s, 1, ATTACK, DOWN);
    const events = run(s, 20, 0, DOWN);
    expect(events.map((e) => e.type)).toContain('guardBreak');
    expect([s.fighters[1].action, s.fighters[1].stamina]).toEqual(['dizzy', STAMINA_MAX / 2]);
    s.fighters[1].x = s.fighters[0].x + 4000;
    expect(firstTouch([...run(s, 1, ATTACK, DOWN), ...run(s, 15, 0, DOWN)])).toBe('hit');
  });
  test('choáng rồi cũng tỉnh', () => {
    const s = fight('doge', 'gigachad', { gap: 40 });
    s.fighters[1].stamina = 50;
    run(s, 1, ATTACK, DOWN);
    expect(runUntil(s, (q) => q.fighters[1].action === 'idle')).toBeLessThan(120);
  });
});

test('đánh trên không chỉ ra hai đòn rồi thôi, nhảy lần hai thì đánh được tiếp', () => {
  const mash = (second: boolean) => {
    const s = fight('doge', 'gigachad', { gap: 400 });
    run(s, 6, JUMP);
    const events = [];
    for (let i = 0; s.fighters[0].y > 0; i++)
      events.push(...run(s, 1, second && i === 20 ? JUMP : i % 2 && (!second || i < 2 || i > 20) ? ATTACK : 0));
    return events.filter((e) => e.type === 'moveStart').map((e) => e.move);
  };
  expect(mash(false)).toEqual(['airJ', 'airJ2']);
  expect(mash(true).length).toBeGreaterThan(2);
});
test('không giữ hướng thì đòn tự quay về phía đối thủ, giữ hướng thì đánh hướng đó', () => {
  for (const [key, facing] of [
    [ATTACK, -1],
    [ATTACK | RIGHT, 1],
  ] as const) {
    const s = fight('doge', 'gigachad', { gap: 200 });
    s.fighters[0].x = 40000;
    s.fighters[1].x = 30000;
    run(s, 1, key);
    expect(s.fighters[0].facing).toBe(facing);
  }
});
test('lướt rồi J ra đòn lướt', () => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 1, DASH);
  run(s, 4);
  run(s, 1, ATTACK);
  expect(s.fighters[0].move).toBe('dashJ');
});

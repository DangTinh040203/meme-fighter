import { describe, expect, test } from 'vitest';
import {
  APPROACH_COST,
  APPROACH_GAP,
  Btn,
  DASH_COST,
  DASH_FRAMES,
  STAGE_LEFT,
  STAGE_RIGHT,
  STAMINA_MAX,
  characters,
  pushRect,
} from '../src/index.ts';
import { fight, run, runUntil } from './helpers.ts';
const { LEFT, RIGHT, UP, DOWN, ATTACK, JUMP, DASH } = Btn;

test.each(['doge', 'gigachad', 'locksmith', 'oiia', 'cocky'] as const)('%s chạy hai phía nhanh như nhau và quay mặt theo hướng chạy', (c) => {
  const s = fight(c, 'doge'),
    v = characters[c].run;
  run(s, 10, RIGHT);
  expect([s.fighters[0].x, s.fighters[0].facing, s.fighters[0].action]).toEqual([22000 + 10 * v, 1, 'run']);
  run(s, 10, LEFT);
  expect([s.fighters[0].x, s.fighters[0].facing]).toEqual([22000, -1]);
  run(s, 1);
  expect([s.fighters[0].action, s.fighters[0].facing]).toEqual(['idle', -1]);
});
test('giữ trái + phải thì đứng yên', () => {
  const s = fight('doge', 'gigachad');
  run(s, 10, LEFT | RIGHT);
  expect([s.fighters[0].x, s.fighters[0].action]).toEqual([22000, 'idle']);
});

describe('nhảy', () => {
  test('nhún 4 khung rồi mới rời đất, trên không đổi hướng được', () => {
    const s = fight('doge', 'gigachad', { gap: 400 });
    run(s, 4, JUMP | RIGHT);
    expect([s.fighters[0].action, s.fighters[0].y]).toEqual(['prejump', 0]);
    run(s, 1, JUMP | RIGHT);
    expect([s.fighters[0].action, s.fighters[0].vx]).toEqual(['jump', 340]);
    run(s, 5, LEFT);
    expect(s.fighters[0].vx).toBe(-340);
    run(s, 5);
    expect(s.fighters[0].vx).toBe(0);
  });
  test('K lần hai trên không nhảy cao hơn, lần ba thì không', () => {
    const top = (presses: number) => {
      const s = fight('doge', 'gigachad', { gap: 400 });
      let y = 0,
        jumps = 0;
      for (let i = 0; i < 160; i++) {
        const e = run(s, 1, i % 24 < 3 && i < presses * 24 ? JUMP : 0);
        jumps += e.filter((x) => x.type === 'airJump').length;
        y = Math.max(y, s.fighters[0].y);
      }
      return [y, jumps];
    };
    const [one, two, three] = [top(1), top(2), top(3)];
    expect(one).toEqual([11004, 0]);
    expect(two[0]).toBeGreaterThan(18000);
    expect([two[1], three[1]]).toEqual([1, 1]);
  });
  test('W không còn là nhảy', () => {
    const s = fight('doge', 'gigachad');
    run(s, 10, UP);
    expect(s.fighters[0].action).toBe('idle');
  });
});

describe('lướt', () => {
  test('L lướt về phía trước mặt, nhanh hơn chạy, tốn thể lực rồi hồi lại', () => {
    const s = fight('doge', 'gigachad', { gap: 500 }),
      x = s.fighters[0].x;
    run(s, 1, DASH);
    expect([s.fighters[0].action, s.fighters[0].stamina]).toEqual(['dash', STAMINA_MAX - DASH_COST]);
    run(s, 20);
    expect(s.fighters[0].x - x).toBe(DASH_FRAMES * characters.doge.dash);
    run(s, 60);
    expect(s.fighters[0].stamina).toBe(STAMINA_MAX);
  });
  test('giữ hướng lùi + L thì lướt lùi', () => {
    const s = fight('doge', 'gigachad', { gap: 200 }),
      x = s.fighters[0].x;
    run(s, 1, LEFT | DASH);
    run(s, 10);
    expect(s.fighters[0].x).toBeLessThan(x - 7000);
  });
  test('hết thể lực thì không lướt được', () => {
    const s = fight('doge', 'gigachad');
    s.fighters[0].stamina = DASH_COST - 50;
    run(s, 1, DASH);
    expect(s.fighters[0].action).toBe('idle');
  });
  test('lướt xuyên qua đối thủ', () => {
    const s = fight('doge', 'gigachad', { gap: 60 });
    run(s, 1, DASH);
    run(s, 20);
    expect(s.fighters[0].x).toBeGreaterThan(s.fighters[1].x);
  });
  test.each([150, 300])('S + L áp sát đối thủ từ %i px và quay mặt vào', (gap) => {
    const s = fight('doge', 'gigachad', { gap });
    s.fighters[0].facing = -1;
    run(s, 1, DOWN | DASH);
    expect(s.fighters[0].stamina).toBe(STAMINA_MAX - APPROACH_COST);
    expect(runUntil(s, (q) => q.fighters[0].action === 'idle')).toBeLessThanOrEqual(28);
    expect([s.fighters[1].x - s.fighters[0].x, s.fighters[0].facing]).toEqual([APPROACH_GAP, 1]);
  });
  test('W + L bay chéo lên', () => {
    const s = fight('doge', 'gigachad', { gap: 400 }),
      x = s.fighters[0].x;
    run(s, 1, UP | DASH);
    run(s, 12);
    expect(s.fighters[0].y).toBeGreaterThan(6000);
    expect(s.fighters[0].x).toBeGreaterThan(x + 5000);
  });
  test('trên không: L lướt ngang một lần, S + L lao thẳng xuống', () => {
    const s = fight('doge', 'gigachad', { gap: 400 });
    run(s, 15, JUMP);
    const y = s.fighters[0].y;
    run(s, 1, DASH);
    run(s, 5);
    expect([s.fighters[0].action, s.fighters[0].y]).toEqual(['dash', y]);
    run(s, 9);
    run(s, 1, DASH);
    expect(s.fighters[0].action).toBe('jump');
    const d = fight('doge', 'gigachad', { gap: 400 });
    run(d, 20, JUMP);
    run(d, 1, DOWN | DASH);
    expect(runUntil(d, (q) => q.fighters[0].y === 0)).toBeLessThan(8);
    expect(d.fighters[0].action).toBe('idle');
  });
});
test('từ chạy ra đòn, nhảy, đỡ được ngay', () => {
  for (const [key, action] of [
    [ATTACK, 'move'],
    [JUMP, 'prejump'],
    [DOWN, 'guard'],
  ] as const) {
    const s = fight('doge', 'gigachad', { gap: 400 });
    run(s, 10, RIGHT);
    run(s, 1, RIGHT | key);
    expect(s.fighters[0].action).toBe(action);
  }
});
test('không vượt tường, không chồng lên nhau', () => {
  const s = fight('doge', 'gigachad');
  run(s, 200, LEFT, LEFT);
  expect(s.fighters[0].x).toBe(STAGE_LEFT);
  expect(pushRect(s.fighters[0]).right).toBeLessThanOrEqual(pushRect(s.fighters[1]).left);
  run(s, 400, RIGHT, RIGHT);
  expect(s.fighters[1].x).toBe(STAGE_RIGHT);
  expect(pushRect(s.fighters[0]).right).toBeLessThanOrEqual(pushRect(s.fighters[1]).left);
});

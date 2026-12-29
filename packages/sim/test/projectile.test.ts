import { expect, test } from 'vitest';
import { Btn, projectileRect } from '../src/index.ts';
import type { GameState } from '../src/index.ts';
import { advantage, fight, run, runUntil } from './helpers.ts';
const { LEFT, RIGHT, UP, DOWN, JUMP, SKILL } = Btn;
const types = (events: { type: string }[]) => events.map((e) => e.type);
const touched = (type: string) => (s: GameState) => s.events.some((e) => e.type === type);

test('Such Wow: ra ở khung 13, bay 6 px mỗi khung, gây 60', () => {
  const s = fight('doge', 'gigachad', { gap: 300 });
  run(s, 1, SKILL);
  expect(1 + runUntil(s, touched('projectileSpawn'))).toBe(13);
  const before = projectileRect(s, s.projectiles[0]!);
  run(s, 10);
  const after = projectileRect(s, s.projectiles[0]!);
  expect([after.left - before.left, before.bottom, before.top]).toEqual([6000, 2200, 4600]);
  run(s, 60);
  expect([s.fighters[1].hp, s.projectiles.length]).toEqual([1040, 0]);
});

test('còn chữ WOW trên màn hình thì không bắn thêm được', () => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 1, SKILL);
  run(s, 39);
  run(s, 1, SKILL);
  expect([s.projectiles.length, s.fighters[0].move]).toEqual([1, null]);
});

test('hai viên đạn chạm nhau thì cùng biến mất', () => {
  for (const foe of ['doge', 'gigachad'] as const) {
    const s = fight('doge', foe, { gap: 200 });
    run(s, 1, SKILL, SKILL);
    expect(types(run(s, 40))).toContain('projectileClash');
    expect([s.projectiles.length, s.fighters[0].hp]).toEqual([0, 940]);
  }
});

test('nhảy qua được đạn', () => {
  const s = fight('doge', 'gigachad', { gap: 200 });
  run(s, 1, SKILL);
  run(s, 14);
  run(s, 5, 0, JUMP);
  run(s, 60);
  expect(s.fighters[1].hp).toBe(1100);
});

test('Phonk Flex: S đỡ được, tan sau 200 px', () => {
  const guard = (held: number) => {
    const s = fight('gigachad', 'doge', { gap: 120 });
    run(s, 1, SKILL, held);
    return types(run(s, 40, 0, held)).find((t) => t === 'hit' || t === 'block');
  };
  expect([guard(0), guard(DOWN)]).toEqual(['hit', 'block']);
  const s = fight('gigachad', 'doge', { gap: 400 });
  run(s, 1, SKILL);
  runUntil(s, touched('projectileSpawn'));
  expect(runUntil(s, (q) => q.projectiles.length === 0)).toBe(26); // 25 khung x 8 px
  expect(s.fighters[1].hp).toBe(940);
});

test('Much Zoom: đi đúng 160 px; trúng đủ 3 nhịp thì lời, bị đỡ thì hớ', () => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  const x = s.fighters[0].x;
  s.fighters[0].haste = 200;
  run(s, 1, RIGHT | SKILL);
  run(s, 60);
  expect(s.fighters[0].x - x).toBe(16000);
  for (const [type, held, expected] of [
    ['hit', 0, 2],
    ['block', DOWN, -10],
  ] as const) {
    const g = fight('doge', 'gigachad', { gap: 40 });
    g.fighters[0].haste = 200;
    run(g, 1, RIGHT | SKILL, held);
    let left = 3;
    runUntil(g, (q) => touched(type)(q) && --left === 0, 0, held);
    expect(advantage(g, 0, held)).toBe(expected);
  }
});

test('To The Moon: bay cao 90 px, trúng thì đối thủ ngã', () => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 1, UP | SKILL);
  let top = 0;
  for (let i = 0; i < 42; i++) {
    run(s, 1);
    top = Math.max(top, s.fighters[0].y);
  }
  expect(top).toBe(9000);
  const g = fight('doge', 'gigachad', { gap: 40 });
  run(g, 1, UP | SKILL);
  runUntil(g, (q) => q.fighters[1].action === 'falling');
  expect([g.fighters[1].hp, g.fighters[1].action]).toEqual([990, 'falling']);
});

test('To The Moon đánh bật đối thủ nhảy vào mà không mất máu', () => {
  const s = fight('doge', 'gigachad', { gap: 110 });
  run(s, 5, 0, JUMP | LEFT);
  run(s, 18, 0, LEFT);
  run(s, 1, UP | SKILL, Btn.ATTACK);
  run(s, 25);
  expect([s.fighters[0].hp, s.fighters[1].hp]).toEqual([940, 990]);
});

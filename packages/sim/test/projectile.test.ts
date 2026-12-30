import { afterAll, beforeAll, expect, test } from 'vitest';
import { Btn, characters, projectileRect } from '../src/index.ts';
import type { GameState, MoveDef } from '../src/index.ts';
import { HP, fight, run, runUntil } from './helpers.ts';
import { withWave } from './wave.ts';
const { LEFT, UP, JUMP, SKILL } = Btn;
const types = (events: { type: string }[]) => events.map((e) => e.type);
const touched = (type: string) => (s: GameState) => s.events.some((e) => e.type === type);

// đạn mẫu bay thẳng (chữ WOW cũ của Doge), để thử phần đạn của engine
const sample = characters.doge.moves as Record<'neutralS', MoveDef>;
const boomerbone = sample.neutralS;
beforeAll(() => {
  sample.neutralS = {
    ...boomerbone,
    damage: 60,
    pushHit: 20,
    pushBlock: 20,
    hitstop: 10,
    behaviors: [{ type: 'projectile', frame: 13, box: { x: 8, y: 22, w: 44, h: 24 }, speed: 600, range: null }],
  };
});
afterAll(() => {
  sample.neutralS = boomerbone;
});

test('Such Wow: ra ở khung 13, bay 6 px mỗi khung, gây 60', () => {
  const s = fight('doge', 'gigachad', { gap: 300 });
  run(s, 1, SKILL);
  expect(1 + runUntil(s, touched('projectileSpawn'))).toBe(13);
  const before = projectileRect(s, s.projectiles[0]!);
  run(s, 10);
  const after = projectileRect(s, s.projectiles[0]!);
  expect([after.left - before.left, before.bottom, before.top]).toEqual([6000, 2200, 4600]);
  run(s, 60);
  expect([s.fighters[1].hp, s.projectiles.length]).toEqual([HP.gigachad - 60, 0]);
});

test('còn chữ WOW trên màn hình thì không bắn thêm được', () => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 1, SKILL);
  run(s, 39);
  run(s, 1, SKILL);
  expect([s.projectiles.length, s.fighters[0].move]).toEqual([1, null]);
});

test('hai viên đạn chạm nhau thì cùng biến mất', () => {
  withWave(() => {
    for (const foe of ['doge', 'gigachad'] as const) {
      const s = fight('doge', foe, { gap: 200 });
      run(s, 1, SKILL, SKILL);
      expect(types(run(s, 40))).toContain('projectileClash');
      expect([s.projectiles.length, s.fighters[0].hp]).toEqual([0, 940]);
    }
  });
});

test('nhảy qua được đạn', () => {
  const s = fight('doge', 'gigachad', { gap: 200 });
  run(s, 1, SKILL);
  run(s, 14);
  run(s, 5, 0, JUMP);
  run(s, 60);
  expect(s.fighters[1].hp).toBe(HP.gigachad);
});

test('To The Moon: bay cao 115 px, trúng thì đối thủ bay theo rồi ngã', () => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 1, UP | SKILL);
  let top = 0;
  for (let i = 0; i < 42; i++) {
    run(s, 1);
    top = Math.max(top, s.fighters[0].y);
  }
  expect(top).toBe(11500);
  const g = fight('doge', 'gigachad', { gap: 40 });
  run(g, 1, UP | SKILL);
  runUntil(g, (q) => q.fighters[1].action === 'knockdown');
  expect([g.fighters[1].hp, g.fighters[1].action]).toEqual([HP.gigachad - 80, 'knockdown']);
});

test('To The Moon đánh bật đối thủ nhảy vào mà không mất máu', () => {
  const s = fight('doge', 'gigachad', { gap: 110 });
  run(s, 5, 0, JUMP | LEFT);
  run(s, 18, 0, LEFT);
  run(s, 1, UP | SKILL, Btn.ATTACK);
  run(s, 25);
  expect([s.fighters[0].hp, s.fighters[1].hp]).toEqual([940, HP.gigachad - 52]);
});

import { expect, test } from 'vitest';
import { Btn } from '../src/index.ts';
import type { GameState } from '../src/index.ts';
import { fight, run, runUntil } from './helpers.ts';
const { LEFT, RIGHT, UP, DOWN, LIGHT, HEAVY, SPECIAL } = Btn;
const types = (events: { type: string }[]) => events.map((e) => e.type);
const SUPLEX = RIGHT | SPECIAL;

test.each([
  [60, 750],
  [61, 900],
])('Suplex ở khoảng cách %i px: Doge còn %i máu', (gap, hp) => {
  const s = fight('gigachad', 'doge', { gap });
  run(s, 1, SUPLEX, DOWN | RIGHT);
  run(s, 60, 0, DOWN | RIGHT); // đỡ ngồi cũng không cản được túm
  expect(s.fighters[1].hp).toBe(hp);
});

test('giữ 30 khung rồi mới quật, đối thủ ngã', () => {
  const s = fight('gigachad', 'doge', { gap: 50 });
  run(s, 1, SUPLEX);
  runUntil(s, (q) => q.events.some((e) => e.type === 'grab'));
  run(s, 29);
  expect([s.fighters[1].action, s.fighters[1].hp]).toEqual(['grabbed', 900]);
  run(s, 1);
  expect([s.fighters[1].action, s.fighters[1].hp]).toEqual(['falling', 750]);
});

test('giữ phím nhảy thì không bị túm', () => {
  const s = fight('gigachad', 'doge', { gap: 50 });
  run(s, 1, SUPLEX, UP);
  run(s, 60, 0, UP);
  expect(s.fighters[1].hp).toBe(900);
});

test('không túm được người đang khựng vì đỡ', () => {
  const s = fight('gigachad', 'doge', { gap: 40 });
  run(s, 1, LIGHT, RIGHT);
  runUntil(s, (q) => q.events.some((e) => e.type === 'block'), 0, RIGHT);
  run(s, 1, SUPLEX, RIGHT);
  expect(types(run(s, 14, 0, RIGHT))).not.toContain('grab');
});

test('túm phá được Sigma Stance', () => {
  const s = fight('gigachad', 'gigachad', { gap: 50 });
  run(s, 1, SUPLEX, DOWN | SPECIAL);
  expect(types(run(s, 60))).toContain('grab');
  expect(s.fighters[1].hp).toBe(950);
});

test('cùng khung: đòn đánh thắng túm, hai cú túm thì cùng trượt', () => {
  const s = fight('gigachad', 'doge', { gap: 45 });
  run(s, 1, SUPLEX);
  run(s, 1, 0);
  run(s, 1, 0, LIGHT);
  run(s, 30);
  expect(s.fighters.map((f) => f.hp)).toEqual([1070, 900]);
  const both = fight('gigachad', 'gigachad', { gap: 50 });
  run(both, 1, SUPLEX, LEFT | SPECIAL);
  expect(types(run(both, 60))).not.toContain('grab');
  expect(both.fighters.map((f) => f.hp)).toEqual([1100, 1100]);
});

const mode = (hp = 900, foeInput = 0): GameState => {
  const s = fight('gigachad', 'doge', { gap: 60, meter: [1000, 0], hp: [1100, hp] });
  run(s, 1, HEAVY | SPECIAL);
  run(s, 35, 0, foeInput); // khung 36: vừa túm được
  return s;
};
test('Gigachad Mode: đúng 400 máu trong 120 khung, đồng hồ đứng yên', () => {
  const s = mode();
  expect(s.cinematic).not.toBeNull();
  const timer = s.timer;
  const events = run(s, 120);
  expect(events.filter((e) => e.type === 'cinematicHit')).toHaveLength(4);
  expect([s.cinematic, s.timer, s.fighters[1].hp, s.fighters[1].action]).toEqual([null, timer, 500, 'falling']);
});
test('nhảy trong lúc dừng hình thì thoát Gigachad Mode', () => {
  const s = mode(900, UP);
  run(s, 60, 0, UP);
  expect(s.fighters[1].hp).toBe(900);
});
test('hết máu giữa cảnh: chạy hết rồi mới KO', () => {
  const s = mode(150);
  run(s, 118);
  expect([s.phase, s.fighters[1].hp]).toEqual(['fight', 0]);
  expect(types(run(s, 3))).toContain('ko');
});
test('Gigachad Mode nối được từ Phonk Flex trúng', () => {
  const s = fight('gigachad', 'doge', { gap: 50, meter: [1000, 0] });
  run(s, 1, HEAVY);
  runUntil(s, (q) => q.events.some((e) => e.type === 'hit'));
  run(s, 1, HEAVY | SPECIAL);
  expect(types(run(s, 60))).toContain('cinematicStart');
});

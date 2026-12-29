import { expect, test } from 'vitest';
import { Btn, METER_MAX } from '../src/index.ts';
import type { GameState } from '../src/index.ts';
import { HP, fight, run, runUntil } from './helpers.ts';
const { LEFT, RIGHT, DOWN, ATTACK, JUMP, SKILL } = Btn;
const SUPER = Btn.DOWN | Btn.SUPER; // đại chiêu 3 vạch
const types = (events: { type: string }[]) => events.map((e) => e.type);
const SUPLEX = RIGHT | SKILL;

test.each([
  [62, 860],
  [63, 940],
])('Wall Delivery ở khoảng cách %i px: Doge còn %i máu', (gap, hp) => {
  const s = fight('gigachad', 'doge', { gap });
  run(s, 1, SUPLEX, DOWN);
  run(s, 80, 0, DOWN); // đỡ cũng không cản được túm
  expect(s.fighters[1].hp).toBe(hp);
});

test('bế chạy 28 khung rồi mới quật, đối thủ nảy lên', () => {
  const s = fight('gigachad', 'doge', { gap: 50 });
  run(s, 1, SUPLEX);
  runUntil(s, (q) => q.events.some((e) => e.type === 'grab'));
  run(s, 27);
  expect([s.fighters[1].action, s.fighters[1].hp]).toEqual(['grabbed', 940]);
  run(s, 1);
  expect([s.fighters[1].action, s.fighters[1].hp]).toEqual(['hitstun', 860]);
});

test('giữ phím nhảy thì không bị túm', () => {
  const s = fight('gigachad', 'doge', { gap: 50 });
  run(s, 1, SUPLEX, JUMP);
  run(s, 60, 0, JUMP);
  expect(s.fighters[1].hp).toBe(940);
});

test('không túm được người đang khựng vì đỡ', () => {
  const s = fight('gigachad', 'doge', { gap: 40 });
  run(s, 1, ATTACK, DOWN);
  runUntil(s, (q) => q.events.some((e) => e.type === 'block'), 0, DOWN);
  run(s, 1, SUPLEX, DOWN);
  expect(types(run(s, 14, 0, DOWN))).not.toContain('grab');
});

test('túm phá được Sigma Stance: khí nổ xong rồi thì thế đứng không cản được tay vật', () => {
  const s = fight('gigachad', 'gigachad', { gap: 130 });
  run(s, 1, 0, DOWN | SKILL);
  run(s, 9);
  s.fighters[0].x = s.fighters[1].x - 5000;
  run(s, 1, SUPLEX);
  expect(types(run(s, 80))).toContain('grab');
  expect(s.fighters[1].hp).toBe(HP.gigachad - 80);
});

test('cùng khung: đòn đánh thắng túm, hai cú túm thì cùng trượt', () => {
  const s = fight('gigachad', 'doge', { gap: 45 });
  run(s, 1, SUPLEX);
  run(s, 1, 0);
  run(s, 1, 0, ATTACK);
  run(s, 30);
  expect(s.fighters.map((f) => f.hp)).toEqual([HP.gigachad - 24, 940]);
  const both = fight('gigachad', 'gigachad', { gap: 50 });
  run(both, 1, SUPLEX, LEFT | SKILL);
  expect(types(run(both, 60))).not.toContain('grab');
  expect(both.fighters.map((f) => f.hp)).toEqual([HP.gigachad, HP.gigachad]);
});

const mode = (hp = 940, foeInput = 0): GameState => {
  const s = fight('gigachad', 'doge', { gap: 60, meter: [METER_MAX, 0], hp: [HP.gigachad, hp] });
  run(s, 1, SUPER);
  run(s, 49, 0, foeInput); // khung 50: vừa túm được
  return s;
};
test('Gigachad Mode: đúng 360 máu trong 600 khung, đồng hồ đứng yên', () => {
  const s = mode();
  expect(s.cinematic).not.toBeNull();
  const timer = s.timer;
  const events = run(s, 600);
  expect(events.filter((e) => e.type === 'cinematicHit')).toHaveLength(3);
  expect([s.cinematic, s.timer, s.fighters[1].hp, s.fighters[1].action]).toEqual([null, timer, 580, 'falling']);
});
test('nhảy trong lúc dừng hình thì thoát Gigachad Mode', () => {
  const s = mode(940, JUMP);
  run(s, 60, 0, JUMP);
  expect(s.fighters[1].hp).toBe(940);
});
test('hết máu giữa cảnh: chạy hết rồi mới KO', () => {
  const s = mode(150);
  run(s, 598);
  expect([s.phase, s.fighters[1].hp]).toEqual(['fight', 0]);
  expect(types(run(s, 3))).toContain('ko');
});
test('Gigachad Mode nối được từ hất tung thì không: phải đang đứng trên đất', () => {
  const s = fight('gigachad', 'doge', { gap: 50, meter: [METER_MAX, 0] });
  run(s, 1, Btn.UP | ATTACK);
  runUntil(s, (q) => q.events.some((e) => e.type === 'hit'));
  run(s, 1, SUPER);
  expect(types(run(s, 60))).not.toContain('cinematicStart');
});

test('đang ôm mà bị mồi nhử của đối thủ nổ trúng thì phải buông, người bị ôm cử động lại được', () => {
  let broken = 0;
  for (let wait = 0; wait <= 14; wait++) {
    const s = fight('gigachad', 'doge', { gap: 50 });
    run(s, 1, SUPLEX, wait ? 0 : DOWN | SKILL);
    let held = false;
    for (let i = 1; i <= 150; i++) {
      run(s, 1, 0, i === wait ? DOWN | SKILL : 0);
      const [a, d] = s.fighters;
      if (d.action === 'grabbed' && a.holdLeft > 0) held = true;
      if (held && a.action === 'hitstun') {
        broken++;
        expect(d.action).not.toBe('grabbed');
        break;
      }
    }
  }
  expect(broken).toBeGreaterThan(0);
});

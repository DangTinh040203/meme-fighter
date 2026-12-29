import { describe, expect, test } from 'vitest';
import { Btn, BURST_COST, characters, KNOCKDOWN_FRAMES, METER_BAR, STAMINA_MAX } from '../src/index.ts';
import type { GameState } from '../src/index.ts';
import { fight, run, runUntil } from './helpers.ts';
const { RIGHT, DOWN, UP, ATTACK, JUMP, SKILL, DASH, SUPER, BURST } = Btn;
const types = (events: { type: string }[]) => events.map((e) => e.type);
const landed = (move: string) => (s: GameState) => s.events.some((e) => e.type === 'hit' && e.move === move);

describe.each(['doge', 'gigachad', 'locksmith', 'oiia'] as const)('%s', (who) => {
  test('I: tuyệt chiêu một vạch, trúng thì đau và ngã', () => {
    const s = fight(who, 'gigachad', { gap: 120, meter: [METER_BAR, 0] });
    run(s, 1, SUPER);
    expect([s.fighters[0].move, s.fighters[0].meter]).toEqual(['ult', 0]);
    // GỒNG đấm nhiều nhịp rồi mới hất bay, nên chờ tới lúc nằm sàn
    runUntil(s, (q) => q.fighters[1].action === 'falling' || q.fighters[1].action === 'knockdown');
    expect(1100 - s.fighters[1].hp).toBeGreaterThanOrEqual(150);
  });
  test('vật: giữ hướng + J khi đứng sát, phá được thế đỡ rồi đánh tiếp được', () => {
    const s = fight(who, 'gigachad', { gap: 36 });
    run(s, 1, RIGHT | ATTACK, DOWN);
    expect(s.fighters[0].move).toBe('throwJ');
    runUntil(s, landed('throwJ'), 0, DOWN);
    expect([s.fighters[1].action, s.fighters[1].vy > 0]).toEqual(['hitstun', true]);
    runUntil(s, (q) => q.fighters[0].action === 'idle');
    expect(s.fighters[1].y).toBeGreaterThan(0);
  });
  test('đứng xa thì hướng + J chỉ là đánh thường', () => {
    const s = fight(who, 'gigachad', { gap: 80 });
    run(s, 1, RIGHT | ATTACK);
    expect(s.fighters[0].move).toBe('j1');
  });
  test('chiêu trên không làm ngã, mỗi lần nhảy một lần, chạm đất thì hết', () => {
    const s = fight(who, 'gigachad', { gap: 50 });
    run(s, 24, JUMP);
    const events = [...run(s, 1, SKILL), ...run(s, 60)];
    expect(events.filter((e) => e.type === 'moveStart').map((e) => e.move)).toEqual(['airS']);
    expect(events.some((e) => e.type === 'hit' && e.move === 'airS')).toBe(true);
    expect([s.fighters[0].y, s.fighters[0].action]).toEqual([0, 'idle']);
  });
  test('O: đang bị đánh thì thoát, hất đối thủ ra; thiếu nộ thì không', () => {
    const go = (meter: number) => {
      const s = fight('doge', who, { gap: 45, meter: [0, meter] });
      run(s, 1, ATTACK);
      runUntil(s, landed('j1'));
      run(s, 1, 0, BURST);
      run(s, 14);
      return s;
    };
    const s = go(METER_BAR);
    expect([s.fighters[1].move, s.fighters[0].action]).toEqual(['burst', 'falling']);
    expect(s.fighters[1].stamina).toBeLessThanOrEqual(STAMINA_MAX - BURST_COST + 100);
    expect(go(METER_BAR - 100).fighters[1].move).toBeNull();
  });
});
test('O không thoát được đại chiêu, và đứng yên bấm thì không tốn gì', () => {
  const s = fight('doge', 'gigachad', { gap: 80, meter: [1200, METER_BAR] });
  run(s, 1, DOWN | SUPER);
  runUntil(s, (q) => q.cinematic !== null);
  for (let i = 0; i < 10; i++) run(s, 1, 0, i % 2 ? BURST : 0);
  expect(s.fighters[1].move).toBeNull();
  const idle = fight('doge', 'gigachad', { meter: [METER_BAR, 0] });
  run(idle, 3, BURST);
  expect([idle.fighters[0].action, idle.fighters[0].meter]).toEqual(['idle', METER_BAR]);
});
test('L khi nằm sàn: dậy nhanh hơn hẳn', () => {
  const wait = (key: number) => {
    const s = fight('doge', 'gigachad', { gap: 45 });
    run(s, 1, DOWN | ATTACK);
    runUntil(s, (q) => q.fighters[1].action === 'knockdown');
    run(s, 1, 0, key);
    return runUntil(s, (q) => q.fighters[1].action === 'idle');
  };
  expect(wait(0)).toBeGreaterThanOrEqual(KNOCKDOWN_FRAMES - 3);
  expect(wait(DASH)).toBeLessThanOrEqual(8);
});
test('GỒNG xuyên qua được chữ WOW rồi đấm tới', () => {
  const s = fight('doge', 'doge', { gap: 130, meter: [METER_BAR, 0] });
  run(s, 1, 0, SKILL);
  run(s, 6);
  run(s, 1, SUPER);
  const events = run(s, 160);
  expect(types(events)).toContain('armor');
  expect(events.some((e) => e.type === 'hit' && e.move === 'ult')).toBe(true);
});
test('Jawline Slash chịu được đòn nhỏ khi đang chém', () => {
  const s = fight('gigachad', 'doge', { gap: 110, meter: [METER_BAR, 0] });
  run(s, 1, SUPER);
  runUntil(s, (q) => q.freeze === 0);
  run(s, 1, 0, UP | ATTACK);
  expect(types(run(s, 52))).toEqual(expect.arrayContaining(['hit']));
  expect(s.fighters[1].hp).toBeLessThan(900);
});
test('đòn nhiều nhịp: mỗi cửa sổ trúng một lần, chỉ nhịp cuối làm ngã', () => {
  const m = characters.doge.moves.dashJ,
    box = m.hitboxes[0]!.box;
  const multi = {
    ...m,
    active: 20,
    knockdown: true,
    hitboxes: [7, 13, 19].map((from) => ({ from, to: from + 2, box: { ...box, w: 200 }, damage: 20 })),
  };
  const moves = characters.doge.moves as { dashJ: typeof m };
  moves.dashJ = multi;
  try {
    const s = fight('doge', 'gigachad', { gap: 80 });
    run(s, 1, DASH);
    run(s, 1, ATTACK);
    const hits = run(s, 60).filter((e) => e.type === 'hit');
    expect(hits.map((e) => e.value)).toEqual([1, 2, 3]);
    expect([1100 - s.fighters[1].hp, s.fighters[1].comboMoves <= 1]).toEqual([60, true]);
  } finally {
    moves.dashJ = m;
  }
});

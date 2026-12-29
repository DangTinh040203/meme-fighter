import { describe, expect, test } from 'vitest';
import { Btn, METER_BAR, METER_MAX, ULT_FREEZE_FRAMES, characters, findBehavior, isActionable, step } from '../src/index.ts';
import type { CharacterId, GameEvent, GameState } from '../src/index.ts';
import { HP, fight, run, runUntil } from './helpers.ts';
const { UP, DOWN, ATTACK, JUMP, SKILL, DASH, SUPER } = Btn;
const WHO = ['doge', 'gigachad'] as const;
const started = (events: GameEvent[], who = 0) =>
  events.filter((e) => e.type === 'moveStart' && e.fighter === who).map((e) => e.move);
const hitsOf = (events: GameEvent[]) => events.filter((e) => e.type === 'hit' && e.move === 'airUlt').length;
/** Nhảy, tới khung thứ `at` thì bấm I. */
const inAir = (who: CharacterId, at: number, o: Parameters<typeof fight>[2] = {}, foeKeys = 0): GameState => {
  const s = fight(who, 'gigachad', { gap: 70, meter: [METER_BAR, 0], ...o });
  run(s, at, JUMP, foeKeys);
  run(s, 1, SUPER, foeKeys);
  return s;
};

describe.each(WHO)('%s: bấm phím', (who) => {
  test.each([
    ['I', SUPER],
    ['S + I', DOWN | SUPER],
    ['W + I', UP | SUPER],
  ])('trên không %s ra tuyệt chiêu trên không, tốn đúng một vạch, dừng hình như ult', (_name, keys) => {
    const s = fight(who, 'gigachad', { gap: 300, meter: [METER_MAX, 0] });
    run(s, 16, JUMP);
    const events = run(s, 1, keys);
    expect(started(events)).toEqual(['airUlt']);
    expect([s.fighters[0].meter, s.freeze]).toEqual([METER_MAX - METER_BAR, ULT_FREEZE_FRAMES]);
  });
  test('dưới một vạch thì không ra gì', () => {
    const s = fight(who, 'gigachad', { gap: 300, meter: [METER_BAR - 1, 0] });
    run(s, 16, JUMP);
    expect(started([...run(s, 1, SUPER), ...run(s, 60)])).toEqual([]);
    expect(s.fighters[0].meter).toBe(METER_BAR - 1);
  });
  test.each([0, 1, 2, 3, 4, 5, 6, 8, 12])('K rồi I sau %i khung: luôn ra trên không', (wait) => {
    for (const down of [0, DOWN]) {
      const s = fight(who, 'gigachad', { gap: 300, meter: [METER_MAX, 0] }),
        events: GameEvent[] = [];
      for (let i = 0; i < 40; i++) events.push(...run(s, 1, down | (i < 3 ? JUMP : 0) | (i >= wait && i < wait + 3 ? SUPER : 0)));
      expect(started(events)).toEqual(['airUlt']);
      expect(s.fighters[0].meter).toBe(METER_MAX - METER_BAR);
    }
  });
  test('I sớm hơn K 1 hoặc 2 khung vẫn tính là cùng lúc và chỉ tốn một vạch; sớm 3 khung là ult mặt đất', () => {
    const go = (wait: number) => {
      const s = fight(who, 'gigachad', { gap: 300, meter: [METER_BAR, 0] });
      for (let i = 0; i < 100; i++) run(s, 1, SUPER | (i >= wait ? JUMP : 0));
      return [s.fighters[0].move, s.fighters[0].meter];
    };
    expect([go(1), go(2), go(3)]).toEqual([
      ['airUlt', 0],
      ['airUlt', 0],
      ['ult', 0],
    ]);
  });
  test('I một mình dưới đất vẫn là ult; K + I mà thiếu nộ thì vẫn nhảy', () => {
    const s = fight(who, 'gigachad', { gap: 300, meter: [METER_BAR, 0] });
    expect(started(run(s, 1, SUPER))).toEqual(['ult']);
    const poor = fight(who, 'gigachad', { gap: 300 });
    run(poor, 8, JUMP | SUPER);
    expect([poor.fighters[0].action, poor.fighters[0].move]).toEqual(['jump', null]);
  });
  test('K rồi I bấm trong lúc còn đang làm dở đòn: chờ xong rồi nhảy, không thành ult mặt đất', () => {
    const s = fight(who, 'gigachad', { gap: 300, meter: [METER_BAR, 0] });
    run(s, 1, ATTACK);
    runUntil(s, (q) => q.fighters[0].actionFrame >= q.fighters[0].moveEnd - 5);
    run(s, 1, JUMP);
    run(s, 1, SUPER);
    expect(started(run(s, 40))).toEqual(['airUlt']);
  });
  test('hất tung trúng rồi K, I liền tay: nhảy theo và ra trên không', () => {
    for (const wait of [0, 1, 4]) {
      const s = fight(who, 'gigachad', { gap: 40, meter: [METER_BAR, 0] });
      run(s, 1, UP | ATTACK);
      runUntil(s, (q) => q.fighters[0].contact === 'hit');
      const events: GameEvent[] = [];
      for (let i = 0; i < 100; i++) events.push(...run(s, 1, (i < 3 ? JUMP : 0) | (i >= wait && i < wait + 3 ? SUPER : 0)));
      expect(started(events)).toEqual(['airUlt']);
      expect(hitsOf(events)).toBeGreaterThan(0);
    }
  });
  test('mỗi lần nhảy chỉ một lần, chạm đất xong mới có lại', () => {
    const s = inAir(who, 16, { gap: 400, meter: [METER_MAX, 0] });
    const events: GameEvent[] = [];
    for (let i = 0; s.fighters[0].action === 'move' && i < 300; i++) events.push(...run(s, 1, s.fighters[0].y > 0 && i % 6 < 3 ? SUPER | JUMP : 0));
    expect(started(events)).toEqual([]);
    expect([isActionable(s.fighters[0]), s.fighters[0].airUltUsed]).toEqual([true, false]);
  });
  test('đòn trên không bị đỡ hay trúng đều nối được; đánh hụt thì không', () => {
    const go = (gap: number, foe: number) => {
      const s = fight(who, 'gigachad', { gap, meter: [METER_BAR, 0] });
      run(s, characters[who].jumpVy > 1000 ? 36 : 33, JUMP, foe);
      run(s, 1, ATTACK, foe);
      for (let i = 0; i < 9 && s.fighters[0].contact === 'none'; i++) run(s, 1, 0, foe);
      const contact = s.fighters[0].contact;
      const events = [...run(s, 1, SUPER, foe), ...run(s, 7, 0, foe)];
      return [contact, started(events)[0]];
    };
    expect(go(30, 0)).toEqual(['hit', 'airUlt']);
    expect(go(30, DOWN)).toEqual(['block', 'airUlt']);
  });
});

describe.each(WHO)('%s: đòn', (who) => {
  // vừa rời đất, đang lên, đỉnh, đang rơi
  test.each([1, 8, 16, 24, 32])('nhảy rồi bấm ở khung %i vẫn trúng đủ nhịp người đứng dưới đất, và làm ngã', (at) => {
    for (const gap of [40, 70, 110]) {
      const s = inAir(who, at, { gap }),
        events = run(s, 200),
        lost = HP.gigachad - s.fighters[1].hp;
      expect(events.some((e) => e.type === 'knockdown' && e.fighter === 1), `cách ${gap}`).toBe(true);
      expect(lost).toBeGreaterThanOrEqual(110);
      expect(lost).toBeLessThan(180);
    }
  });
  test('trúng hết thì đau kém ult một chút', () => {
    const lost = (keys: (s: GameState) => void) => {
      const s = fight(who, 'gigachad', { gap: 50, meter: [METER_BAR, 0] });
      keys(s);
      run(s, 220);
      return HP.gigachad - s.fighters[1].hp;
    };
    const ground = lost((s) => run(s, 1, SUPER)),
      air = lost((s) => (run(s, 16, JUMP), run(s, 1, SUPER)));
    expect(air).toBeLessThan(ground);
    expect(air).toBeGreaterThan(ground * 0.85);
  });
  test('đỡ từ nhịp đầu thì đỡ được hết, và người đỡ rảnh tay trước hẳn', () => {
    const s = inAir(who, 16, { gap: 60 }, DOWN);
    const events: GameEvent[] = [];
    let me = 0,
      foe = 0;
    for (let i = 1; i < 300 && !me; i++) {
      events.push(...run(s, 1, 0, DOWN));
      if (isActionable(s.fighters[0])) me = i;
      if (!foe && s.fighters[0].actionFrame > characters[who].moves.airUlt.hitboxes.at(-1)!.to && isActionable(s.fighters[1])) foe = i;
    }
    expect(hitsOf(events)).toBe(0);
    expect(me - foe).toBeGreaterThanOrEqual(12);
  });
  test('đánh hụt thì đứng hở dưới đất ít nhất 18 khung', () => {
    const s = inAir(who, 16, { gap: 500 });
    runUntil(s, (q) => q.fighters[0].y === 0);
    expect(runUntil(s, (q) => isActionable(q.fighters[0]))).toBeGreaterThanOrEqual(18);
  });
  test('bay cao cỡ nào cũng xuống tới đất rồi mới hết đòn', () => {
    const s = fight(who, 'gigachad', { gap: 200, meter: [METER_BAR, 0] });
    run(s, 14, JUMP);
    run(s, 1);
    run(s, 12, JUMP);
    run(s, 1, UP | DASH);
    run(s, 12);
    expect(s.fighters[0].y).toBeGreaterThan(20000);
    run(s, 1, SUPER);
    expect(s.fighters[0].move).toBe('airUlt');
    runUntil(s, (q) => q.fighters[0].y === 0);
    expect(s.fighters[0].actionFrame).toBe(findBehavior(characters[who].moves.airUlt, 'landing')!.frame);
  });
  test('lơ lửng thì không rơi, dữ liệu khớp nhau', () => {
    const m = characters[who].moves.airUlt,
      hover = findBehavior(m, 'hover')!,
      land = findBehavior(m, 'landing')!,
      dash = findBehavior(m, 'dash');
    expect(land.frame).toBeLessThan(m.startup + m.active + m.recovery);
    if (dash) expect(land.frame).toBe(dash.to + 1);
    const s = inAir(who, 16, { gap: 400 });
    runUntil(s, (q) => q.freeze === 0);
    const y = Math.max(s.fighters[0].y, hover.minY);
    runUntil(s, (q) => q.fighters[0].actionFrame === hover.to);
    expect(s.fighters[0].y).toBe(y);
  });
  test('đang bay mà trúng thì không ai kẹt trên trời', () => {
    for (let at = 6; at < 40; at += 3) {
      const s = fight(who, 'doge', { gap: 60, meter: [METER_BAR, 0] });
      for (let i = 0; i < 16; i++) step(s, i < 12 ? JUMP : 0, i >= 16 - Math.min(at, 16) ? JUMP : 0);
      run(s, 1, SUPER);
      run(s, 260);
      expect([s.fighters[0].y, s.fighters[1].y, isActionable(s.fighters[0]), isActionable(s.fighters[1])]).toEqual([0, 0, true, true]);
    }
  });
});
test('Sigma Meteor lao xuyên qua đòn nhỏ', () => {
  const s = fight('gigachad', 'doge', { gap: 60, meter: [METER_BAR, 0] });
  run(s, 16, JUMP);
  run(s, 1, SUPER);
  runUntil(s, (q) => q.freeze === 0);
  run(s, 14);
  run(s, 1, 0, UP | SKILL);
  const events = run(s, 60);
  expect(events.some((e) => e.type === 'armor' && e.fighter === 0)).toBe(true);
  expect(hitsOf(events)).toBeGreaterThan(0);
});

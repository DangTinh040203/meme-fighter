import { describe, expect, test } from 'vitest';
import { Btn, HOLD_FRAMES, LAUNCH_HIGH, LAUNCH_LOW, METER_MAX, SAME_MOVE_GAP, characterIds, characters, forms, restOf } from '../src/index.ts';
import type { GameEvent, MoveId } from '../src/index.ts';
import { fight, run } from './helpers.ts';
const { UP, DOWN, RIGHT, ATTACK, JUMP, SKILL, SUPER } = Btn;
const started = (list: GameEvent[], who = 0) => list.filter((e) => e.type === 'moveStart' && e.fighter === who).map((e) => e.move);

describe('giữ nút', () => {
  test.each(characterIds)('%s: giữ J là đánh hết chuỗi thường, bấm nhấp một cái thì chỉ một đòn', (id) => {
    const chain = characters[id].chain ?? ['j1', 'j2', 'j3', 'j4'];
    const s = fight(id, 'gigachad', { gap: 40 });
    expect(started(run(s, 130, ATTACK)).slice(0, chain.length)).toEqual(chain);
    const once = fight(id, 'gigachad', { gap: 40 });
    expect(started([...run(once, HOLD_FRAMES - 3, ATTACK), ...run(once, 60)])).toEqual(['j1']);
  });
  test('W + U rồi giữ luôn: tự ra đòn thứ hai; thả ra sớm thì không', () => {
    const held = fight('oiia', 'gigachad', { gap: 60 });
    expect(started(run(held, 70, UP | SKILL))).toEqual(['upS', 'extra2']);
    const tap = fight('oiia', 'gigachad', { gap: 60 });
    expect(started([...run(tap, 8, UP | SKILL), ...run(tap, 60)])).toEqual(['upS']);
  });
  test('giữ sẵn chiêu lúc còn đang đánh J: nối ngay khi nối được, theo hướng đang giữ', () => {
    const s = fight('oiia', 'gigachad', { gap: 40 });
    const list = [...run(s, 1, ATTACK), ...run(s, 60, UP | SKILL)];
    expect(started(list).slice(0, 2)).toEqual(['j1', 'upS']);
  });
  test('giữ cả J lẫn U: chiêu đang phải nghỉ thì đánh thường tiếp', () => {
    const s = fight('oiia', 'gigachad', { gap: 300 });
    const moves = started([...run(s, 20, SKILL), ...run(s, 90, SKILL | ATTACK)]);
    expect(moves[0]).toBe('neutralS');
    expect(moves).toContain('j1');
  });
  test('bấm K giữa đòn hất rồi giữ: trúng là nhảy theo', () => {
    const s = fight('oiia', 'gigachad', { gap: 40 });
    run(s, 1, UP | ATTACK);
    run(s, 40, JUMP);
    expect(s.fighters[0].y).toBeGreaterThan(0);
  });
  test('giữ S + U không làm Doge giả nổ ngay: phải bấm lại', () => {
    const s = fight('doge', 'gigachad', { gap: 400 });
    run(s, 60, DOWN | SKILL);
    expect(s.objects.map((o) => [o.kind, o.fuse])).toEqual([['decoy', 0]]);
  });
});

describe('cùng một chiêu không ra sát nhau được', () => {
  const keys: readonly (readonly [MoveId, number])[] = [
    ['launch', UP | ATTACK],
    ['sweep', DOWN | ATTACK],
    ['neutralS', SKILL],
    ['upS', UP | SKILL],
    ['ult', SUPER],
  ];
  test.each(characterIds.flatMap((id) => keys.map(([move, key]) => [id, move, key] as const)))('%s bấm %s liên tục', (id, move, key) => {
    const s = fight(id, 'gigachad', { gap: 500, meter: [METER_MAX, 0] });
    const times: number[] = [];
    let ended = 0;
    const gaps: number[] = [];
    for (let i = 0; i < 400; i++) {
      const was = s.fighters[0].move === move;
      const ev = run(s, 1, i % 2 ? 0 : key);
      if (was && s.fighters[0].move !== move) ended = i;
      if (ev.some((e) => e.type === 'moveStart' && e.fighter === 0 && e.move === move)) {
        if (times.length) gaps.push(i - ended);
        times.push(i);
      }
    }
    expect(times.length).toBeGreaterThan(0);
    for (const g of gaps) expect(g).toBeGreaterThanOrEqual(SAME_MOVE_GAP);
  });
  test('chiêu khác thì ra được ngay; D + U của mèo là U nên chờ chung', () => {
    const s = fight('oiia', 'gigachad', { gap: 500 });
    run(s, 1, SKILL);
    run(s, 45);
    const me = s.fighters[0];
    expect([restOf(s, me, 'neutralS') > 0, restOf(s, me, 'forwardS') > 0, restOf(s, me, 'upS')]).toEqual([true, true, 0]);
    expect(started(run(s, 3, RIGHT | SKILL))).toEqual([]);
    run(s, 2);
    expect(started(run(s, 3, UP | SKILL))).toEqual(['upS']);
  });
  test('bấm U rồi mới tới W: ra W + U, chiêu U chưa bị tính là đã dùng', () => {
    const s = fight('oiia', 'gigachad', { gap: 300 });
    run(s, 1, SKILL);
    run(s, 2, SKILL | UP);
    expect([s.fighters[0].move, restOf(s, s.fighters[0], 'neutralS')]).toEqual(['upS', 0]);
  });
});

describe('hất tung có loại thấp và loại cao', () => {
  const peak = (id: (typeof characterIds)[number], gold = false) => {
    const s = fight(id, 'gigachad', { gap: 44 });
    if (gold) Object.assign(s.fighters[0], { form: 1, formLeft: 720 });
    let top = 0;
    for (let i = 0; i < 60; i++) {
      run(s, 1, i ? 0 : UP | ATTACK);
      top = Math.max(top, s.fighters[1].y);
    }
    return top;
  };
  test('Spin Cat là loại cao, cả lúc hoá vàng: cao hơn hẳn loại thấp', () => {
    expect([characters.oiia.moves.launch.launch, forms.oiia!.moves.launch.launch]).toEqual([LAUNCH_HIGH, LAUNCH_HIGH]);
    expect(LAUNCH_HIGH).toBeGreaterThan(LAUNCH_LOW * 1.4);
    expect(peak('oiia')).toBeGreaterThan(13000);
    expect(peak('oiia', true)).toBeGreaterThan(13000);
  });
  test.each([0, 1] as const)('đứng bên %i: hất cao rồi K, J, J đuổi kịp trên trời', (side) => {
    const s = side ? fight('gigachad', 'oiia', { gap: 40 }) : fight('oiia', 'gigachad', { gap: 40 });
    const go = (n: number, key = 0) => (side ? run(s, n, 0, key) : run(s, n, key));
    const list = [...go(1, UP | ATTACK), ...go(30, JUMP), ...go(40, ATTACK)];
    expect(list.filter((e) => e.type === 'hit' && e.fighter === side).map((e) => e.move)).toEqual(['launch', 'airJ', 'airJ2']);
  });
  test('mèo vàng chỉ giữ phím: W + U ra sau lưng, W + J đá lên trời, W + U khoan trên trời', () => {
    const s = fight('oiia', 'gigachad', { gap: 200, meter: [METER_MAX, 0] });
    const list = [...run(s, 3, ATTACK | JUMP), ...run(s, 80, UP | SKILL)];
    let i = 0;
    for (; i < 60 && s.fighters[0].move !== 'upS'; i++) list.push(...run(s, 1, UP | SKILL));
    for (i = 0; i < 90 && s.fighters[0].move !== 'launch'; i++) list.push(...run(s, 1, UP | ATTACK));
    list.push(...run(s, 110, UP | SKILL));
    expect(started(list).slice(0, 4)).toEqual(['transform', 'upS', 'launch', 'airS']);
    expect(list.filter((e) => e.type === 'hit' && e.move === 'airS').length).toBe(6);
  });
});

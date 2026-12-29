import { describe, expect, test } from 'vitest';
import {
  BUFFER_FRAMES,
  Btn,
  COMBOS,
  COMBO_MOVES_MAX,
  METER_BAR,
  STAGE_RIGHT,
  characterIds,
  characters,
  cloneState,
  isActionable,
  step,
  stepKeys,
  stepReady,
} from '../src/index.ts';
import type { CharacterId, Combo, ComboStep, GameState, InputFrame } from '../src/index.ts';
import { fight, run, runUntil } from './helpers.ts';
const { LEFT, RIGHT, UP, DOWN, ATTACK, SKILL, DASH, BURST } = Btn;
const landed = (move: string) => (s: GameState) => s.events.some((e) => e.type === 'hit' && e.move === move);
/** Người bị đánh luôn giữ thế đỡ và quay mặt vào, rảnh tay khung nào là đỡ được khung đó. */
const guard = (s: GameState): InputFrame => DOWN | (s.fighters[0].x < s.fighters[1].x ? LEFT : RIGHT);
const open = (who: CharacterId, foe: CharacterId, c: Combo): GameState =>
  fight(who, foe, { gap: c.steps[0] === 'throwJ' ? 36 : 40, at: c.corner ? 600 : 300, meter: [c.bars * METER_BAR, 0] });
const keysOf = (x: ComboStep): InputFrame => stepKeys(x).keys | (stepKeys(x).sided ? RIGHT : 0);
interface Result {
  hits: number;
  moves: string[];
  missed: number;
  escaped: boolean;
  percent: number;
}
/** Chạy tới khi đối thủ nằm sàn hoặc thoát. Đòn mở màn trúng người đứng yên, sau đó họ giữ đỡ suốt. */
function perform(s: GameState, input: (n: number) => InputFrame, escape = 0): Result {
  const v = s.fighters[1],
    hp = v.hp,
    moves: string[] = [],
    touched = new Set<number>();
  let hits = 0,
    escaped = false;
  for (let n = 0; n < 700; n++) {
    step(s, input(n), hits === 0 ? 0 : guard(s) | (escape && hits >= escape && n % 2 ? BURST : 0));
    for (const e of s.events) {
      if (e.type === 'moveStart' && e.fighter === 0) moves.push(e.move!);
      if ((e.type === 'hit' || e.type === 'cinematicHit') && e.fighter === 0) {
        hits++;
        touched.add(moves.lastIndexOf(e.move!));
      }
      if (e.type === 'block' || (e.type === 'moveStart' && e.fighter === 1)) escaped = true;
    }
    if (hits > 0 && isActionable(v)) escaped = true;
    if (escaped || v.action === 'knockdown') break;
  }
  return { hits, moves, missed: moves.length - touched.size, escaped, percent: (100 * (hp - v.hp)) / characters[v.char].maxHp };
}
const doing = (s: GameState, x: ComboStep): boolean => {
  const f = s.fighters[0];
  if (x === 'jump') return f.action === 'jump';
  return x === 'rush' ? f.action === 'dash' : f.move === x || (x === 'dashJ' && f.move === 'j1');
};
/** Bấm từng bước vào khung sớm nhất nối được, trả về lịch bấm và khung mà từng bước bắt đầu ra. */
function ideal(who: CharacterId, foe: CharacterId, c: Combo): Result & { at: number[]; began: number[] } {
  const s = open(who, foe, c),
    at = [0],
    began: number[] = [];
  const result = perform(s, (n) => {
    if (n === 0) return keysOf(c.steps[0]!);
    const next = c.steps[at.length];
    if (began.length < at.length && doing(s, c.steps[at.length - 1]!)) began.push(n);
    if (!next || !stepReady(s, 0, c.steps[at.length - 1]!, next)) return 0;
    at.push(n);
    return keysOf(next);
  });
  return { ...result, at, began };
}
const replay = (who: CharacterId, foe: CharacterId, c: Combo, at: readonly number[]): Result =>
  perform(open(who, foe, c), (n) => (at.includes(n) ? keysOf(c.steps[at.indexOf(n)]!) : 0));
/** Tên đòn, coi dashJ và j1 là một: áp sát xong bấm J thì ra đòn nào tuỳ khoảng cách. */
const same = (list: readonly string[]) => list.filter((x) => x !== 'jump' && x !== 'rush').map((x) => (x === 'dashJ' ? 'j1' : x));

// số nhịp trúng, rồi % máu khi đánh Doge, Gigachad và Safecracker
const EXPECTED: Record<string, [hits: number, doge: number, gigachad: number, locksmith: number]> = {
  'Bad Dog': [6, 19, 16.3, 17.9],
  'Air Bud': [6, 22.1, 18.9, 20.8],
  'Dig Site': [7, 29.9, 25.5, 28.1],
  'Gym Membership': [17, 36.8, 31.5, 34.6],
  'Moon Mission': [10, 42.4, 36.3, 39.9],
  'Bone Appetit': [11, 29.4, 25.1, 27.6],
  'Sigma Landing': [6, 31, 26.5, 29.1],
  'Make It Rain': [11, 30.6, 26.2, 28.8],
  'Fetch!': [10, 27.2, 23.3, 25.6],
  'Lick, Yeet, Rocket': [6, 21.1, 18, 19.8],
  'Bounce House': [10, 24.4, 20.8, 22.9],
  'Leg Day': [7, 26.3, 22.5, 24.7],
  'Three Sets': [3, 21.7, 18.5, 20.4],
  'Alley-Oop': [5, 25, 21.4, 23.5],
  'Jawline Tax': [10, 32.9, 28.1, 30.9],
  'Final Form': [8, 45.4, 38.8, 42.7],
  'Drop and Give Me One': [7, 29.7, 25.4, 27.9],
  'Free Spotter': [5, 24, 20.5, 22.6],
  'Wall Sit': [9, 28.4, 24.3, 26.7],
  'Wrong Password': [6, 20.4, 17.5, 19.2],
  'Upstairs Neighbor': [6, 23.7, 20.3, 22.3],
  'Lost and Found': [6, 29.4, 25.1, 27.6],
  'Breaking and Entering': [13, 34.4, 29.4, 32.3],
  'Jackpot': [9, 44, 37.6, 41.4],
  'Express Shipping': [9, 27.9, 23.8, 26.2],
  'No Refunds': [5, 21.1, 18, 19.8],
  'Locked In': [9, 25.2, 21.5, 23.7],
};
const ALL = characterIds.flatMap((who) =>
  COMBOS[who].flatMap((combo) => characterIds.map((foe) => ({ who, foe, combo, name: combo.name }))),
);
describe.each(ALL)('$who đánh $foe: $name', ({ who, foe, combo }) => {
  const best = ideal(who, foe, combo);
  test('đủ đòn, đúng số nhịp, đúng sát thương, giữ đỡ suốt cũng không đỡ được', () => {
    const { hits, moves, missed, escaped } = best;
    expect({ hits, moves, missed, escaped, percent: Math.round(best.percent * 10) / 10 }).toEqual({
      hits: EXPECTED[combo.name]![0],
      moves: best.moves,
      missed: 0,
      escaped: false,
      percent: EXPECTED[combo.name]![foe === 'doge' ? 1 : foe === 'gigachad' ? 2 : 3],
    });
    expect(same(best.moves)).toEqual(same(combo.steps));
  });
  test('tay người: một bước bấm trễ 6 khung, hoặc sớm tới 8 khung, vẫn ra đủ combo', () => {
    for (let i = 1; i < combo.steps.length; i++) {
      const late = best.at.map((n, k) => (k >= i ? n + 6 : n));
      // nút nhớ được một lần bấm, nên sớm nhất là ngay sau khi bước trước đã ra
      const early = best.at.map((n, k) => (k === i ? Math.max(n - 8, (best.began[i - 1] ?? n) + 1) : n));
      for (const at of [late, ...(combo.steps[i - 1] === 'rush' ? [] : [early])]) {
        const r = replay(who, foe, combo, at);
        expect([same(r.moves), r.missed, r.escaped], `bước ${i} (${combo.steps[i]})`).toEqual([same(combo.steps), 0, false]);
      }
    }
  });
  test('O vẫn thoát được giữa chừng', () => {
    const s = open(who, foe, combo);
    s.fighters[1].meter = METER_BAR;
    const r = perform(s, (n) => (best.at.includes(n) ? keysOf(combo.steps[best.at.indexOf(n)]!) : 0), 2);
    expect([r.escaped, s.fighters[1].move]).toEqual([true, 'burst']);
  });
});
test('mỗi nhân vật có 6 combo trong bảng hướng dẫn, có cả loại không tốn nộ, một vạch và ba vạch', () => {
  for (const who of characterIds) {
    const shown = COMBOS[who].filter((c) => c.guide);
    expect(shown).toHaveLength(6);
    expect(new Set(shown.map((c) => c.bars))).toEqual(new Set([0, 1, 3]));
  }
});

describe('không có combo vô hạn', () => {
  const STEPS: readonly ComboStep[] = [
    ...(['j1', 'j2', 'j3', 'j4', 'dashJ', 'launch', 'sweep', 'throwJ', 'airJ', 'airJ2'] as const),
    ...(['neutralS', 'forwardS', 'upS', 'downS', 'airS', 'ult', 'airUlt', 'jump', 'rush'] as const),
  ];
  const caught = (s: GameState) => ['hitstun', 'grabbed'].includes(s.fighters[1].action);
  /** Nối thêm `next` sau `prev`; null = không nối được mà không cho đối thủ thoát. */
  function extend(from: GameState, prev: ComboStep | undefined, next: ComboStep): GameState | null {
    const s = cloneState(from),
      [a, v] = s.fighters;
    if (prev)
      for (let n = 0; !stepReady(s, 0, prev, next); n++) {
        step(s, 0, guard(s));
        if (n > 60 || !caught(s)) return null;
      }
    const { keys, sided } = stepKeys(next),
      before = v.comboMoves;
    const flying = a.action === 'jump';
    let started = false;
    for (let i = 0; i < 110; i++) {
      step(s, i ? 0 : keys | (sided ? (v.x > a.x ? RIGHT : LEFT) : 0), prev ? guard(s) : 0);
      if (next === 'jump' && (flying ? s.events.some((e) => e.type === 'airJump') : a.action === 'jump')) return s;
      if (next === 'jump' && flying) return null;
      if (next === 'rush' && a.action === 'dash') return s;
      started ||= a.move === next;
      if (i > 11 && !started && next !== 'jump') return null;
      if (started && v.comboMoves > before) {
        const last = characters[a.char].moves[next as 'j1'].hitboxes.at(-1)?.to ?? 0;
        while (a.move === next && a.actionFrame < last && caught(s)) step(s, 0, guard(s));
        return s;
      }
      if (prev && !caught(s)) return null;
    }
    return null;
  }
  test.each(ALL.filter((x) => x.combo === COMBOS[x.who][0]).flatMap((x) => [false, true].map((wall) => ({ ...x, wall }))))(
    '$who đánh $foe, sát tường: $wall: máy tìm mọi cách nối, combo nào cũng tự đứt và không quá nửa cây máu',
    ({ who, foe, wall }) => {
      const s = fight(who, foe, { gap: 36, meter: [3 * METER_BAR - 1, 0] });
      if (wall) [s.fighters[0].x, s.fighters[1].x] = [STAGE_RIGHT - 3600, STAGE_RIGHT];
      s.fighters[1].hp = 100_000;
      let beam: { s: GameState; path: ComboStep[] }[] = [{ s, path: [] }],
        most = 0,
        moves = 0,
        path = '',
        depth = 0;
      for (; beam.length && depth < 40; depth++) {
        const found = new Map<string, (typeof beam)[number]>();
        for (const b of beam)
          for (const next of STEPS) {
            const t = extend(b.s, b.path.at(-1), next);
            if (!t) continue;
            const [a, v] = t.fighters,
              lost = 100_000 - v.hp;
            moves = Math.max(moves, v.comboMoves);
            if (lost > most) [most, path] = [lost, [...b.path, next].join(' ')];
            if (caught(t))
              found.set([next, v.hp, v.comboMoves, a.stamina >> 6, v.y >> 9].join(), { s: t, path: [...b.path, next] });
          }
        const kept: Partial<Record<ComboStep, number>> = {};
        beam = [...found.values()]
          .sort((p, q) => p.s.fighters[1].hp - q.s.fighters[1].hp)
          .filter((x) => (kept[x.path.at(-1)!] = (kept[x.path.at(-1)!] ?? 0) + 1) <= 5);
      }
      expect(depth, path).toBeLessThan(40);
      expect(moves).toBeLessThanOrEqual(COMBO_MOVES_MAX + 1);
      expect((100 * most) / characters[foe].maxHp, path).toBeLessThanOrEqual(54);
      expect((100 * most) / characters[foe].maxHp).toBeGreaterThan(25);
    },
  );
  test('dùng lại cùng một chiêu trong một combo thì đối thủ ngã luôn', () => {
    const s = fight('doge', 'gigachad', { gap: 40 });
    for (const last of [false, true]) {
      run(s, 1, DOWN | SKILL);
      runUntil(s, landed('downS'));
      expect(s.fighters[1].action).toBe(last ? 'falling' : 'hitstun');
      Object.assign(s.fighters[0], { action: 'idle', move: null }); // coi như đã huỷ được động tác
      run(s, 1, 0, DOWN);
    }
  });
});

describe('bấm sớm và thế đỡ', () => {
  const early = (frames: number) => {
    const s = fight('doge', 'gigachad', { gap: 400 });
    run(s, 1, ATTACK);
    run(s, 14 - frames); // j1 của Doge dài 14 khung
    run(s, 1, UP | ATTACK);
    run(s, frames);
    return s.fighters[0].move;
  };
  test('nút bấm sớm được nhớ đúng BUFFER_FRAMES khung', () => {
    expect([early(6), early(BUFFER_FRAMES - 1), early(BUFFER_FRAMES + 2)]).toEqual(['launch', 'launch', null]);
  });
  test('đang khựng vì đỡ mà lỡ bấm J quá sớm thì không tự bỏ thế đỡ', () => {
    const s = fight('doge', 'gigachad', { gap: 40 });
    run(s, 1, ATTACK, DOWN);
    runUntil(s, (q) => q.events.some((e) => e.type === 'block'), 0, DOWN);
    runUntil(s, (q) => q.hitstop === 0, 0, DOWN);
    run(s, 1, 0, DOWN | ATTACK);
    run(s, 14, 0, DOWN);
    expect([s.fighters[1].action, s.fighters[1].move]).toEqual(['guard', null]);
  });
  test('chiêu bị đỡ thì không S + L ra được, trúng thì được', () => {
    const after = (foe: InputFrame) => {
      const s = fight('doge', 'gigachad', { gap: 40 });
      run(s, 1, DOWN | SKILL, foe);
      runUntil(s, (q) => q.fighters[0].contact !== 'none', 0, foe);
      run(s, 1, DOWN | DASH, foe);
      runUntil(s, (q) => q.hitstop === 0, 0, foe);
      return run(s, 2, 0, foe).some((e) => e.type === 'dash') || s.fighters[0].action === 'dash' || s.fighters[0].move === null;
    };
    expect([after(0), after(DOWN)]).toEqual([true, false]);
  });
});
test('đập J J J J, U nhịp đều như người thật vẫn ra Bad Dog', () => {
  for (const period of [6, 8, 10, 12]) {
    const s = fight('doge', 'gigachad', { gap: 40 }),
      seen: string[] = [];
    for (let n = 0; n < 160; n++) {
      const had4 = seen.includes('j4');
      const events = run(s, 1, n % period < 3 ? (had4 ? SKILL : ATTACK) : 0, seen.length ? guard(s) : 0);
      for (const e of events) if (e.type === 'hit' && seen.at(-1) !== e.move) seen.push(e.move!);
    }
    expect(seen.slice(0, 5), `mỗi ${period} khung một lần`).toEqual(['j1', 'j2', 'j3', 'j4', 'neutralS']);
  }
});
test('J4 ở góc sàn làm đối thủ bật tường, giữa sàn thì văng ra', () => {
  const after = (at: number) => {
    const s = fight('doge', 'gigachad', { gap: 40, at });
    s.fighters[0].chainFrom = 'j3';
    s.fighters[0].chainLeft = 10;
    run(s, 1, ATTACK);
    let air = 0;
    runUntil(s, (q) => q.fighters[1].action === 'knockdown' || (q.fighters[1].y > 0 && ++air < 0));
    return { air, gap: s.fighters[1].x - s.fighters[0].x };
  };
  const [mid, wall] = [after(300), after(600)];
  expect(wall.air).toBeGreaterThan(mid.air);
  expect(wall.gap).toBeLessThan(mid.gap);
});

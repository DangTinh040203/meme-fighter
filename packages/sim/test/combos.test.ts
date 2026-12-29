import { describe, expect, test } from 'vitest';
import { BUFFER_FRAMES, Btn, COMBOS, METER_BAR, characterIds, characters, forms } from '../src/index.ts';
import type { InputFrame, MoveDef } from '../src/index.ts';
import { guard, ideal, landed, open, play, replay, same } from './comboLab.ts';
import { fight, run, runUntil } from './helpers.ts';
const { UP, DOWN, ATTACK, SKILL, DASH } = Btn;
// số nhịp trúng / % máu khi đánh Doge, Gigachad, Safecracker và Spin Cat
const EXPECTED: Readonly<Record<string, readonly [doge: string, gigachad: string, locksmith: string, oiia: string]>> = {
  'Bad Dog': ['6/13.6', '6/11.6', '6/13.5', '6/14.2'],
  'Air Bud': ['6/18.3', '6/15.6', '6/18.1', '6/19.1'],
  'Fetch!': ['9/23.1', '9/19.7', '9/22.8', '9/24.1'],
  'Such Rocket': ['8/22.1', '8/18.9', '8/21.9', '8/23.1'],
  'Dig Site': ['6/21.7', '6/18.5', '6/21.5', '6/22.7'],
  'Gym Membership': ['13/22.9', '13/19.5', '13/22.6', '13/23.9'],
  'Bone Appetit': ['11/26.2', '11/22.4', '11/25.9', '11/27.3'],
  'Moon Mission': ['10/35.3', '10/30.2', '10/34.9', '10/36.9'],
  'Swole Patrol': ['9/22.9', '9/19.5', '9/22.6', '9/23.9'],
  'Walkies': ['9/25.5', '10/23.5', '9/25.3', '9/26.7'],
  'Fake Doge News': ['7/21.8', '7/18.6', '7/21.6', '7/22.8'],
  'Zoomie Overload': ['8/19.5', '8/16.6', '8/19.3', '8/20.3'],
  'Bone Breaker': ['9/20.6', '9/17.6', '9/20.4', '9/21.6'],
  'Stick, Not Ball': ['8/19.8', '8/16.9', '8/19.6', '8/20.7'],
  'Head Pats': ['6/17.2', '6/14.7', '6/17.1', '6/18.0'],
  'Sky Walkies': ['4/16.4', '4/14.0', '4/16.2', '4/17.1'],
  'Lick, Yeet, Rocket': ['6/23.7', '6/20.3', '6/23.5', '6/24.8'],
  'Go Long': ['12/24.0', '12/20.5', '12/23.8', '12/25.1'],
  'Leg Day Earthquake': ['7/24.0', '7/20.5', '7/23.8', '7/25.1'],
  'Wave Goodbye': ['5/19.8', '5/16.9', '5/19.6', '5/20.7'],
  'Moon Slam': ['3/19.9', '3/17.0', '3/19.7', '3/20.8'],
  'Protein Snack': ['13/29.3', '13/25.0', '13/28.9', '13/30.6'],
  'Three Sets': ['3/21.7', '3/18.5', '3/21.5', '3/22.7'],
  'Leg Day': ['8/27.2', '8/23.3', '8/26.9', '8/28.4'],
  'Alley-Oop': ['5/25.0', '5/21.4', '5/24.7', '5/26.1'],
  'Come Here, Bro': ['4/23.0', '4/19.6', '4/22.7', '4/24.0'],
  'Drop and Give Me One': ['8/31.0', '8/26.5', '8/30.6', '8/32.3'],
  'Pre-Workout': ['8/29.5', '8/25.2', '8/29.2', '8/30.8'],
  'Jawline Tax': ['10/32.9', '10/28.1', '10/32.5', '10/34.3'],
  'Final Form': ['11/46.8', '11/40.0', '11/46.3', '11/48.9'],
  'Full Body Day': ['7/28.2', '7/24.1', '7/27.9', '7/29.4'],
  'Black Hole Chin': ['7/26.8', '7/22.9', '7/26.5', '7/28.0'],
  'Free Spotter': ['6/26.0', '6/22.2', '6/25.7', '6/27.1'],
  'Elevator Music': ['6/22.6', '6/19.3', '6/22.3', '6/23.6'],
  'Chin Reaction': ['3/16.0', '3/13.6', '3/15.8', '3/16.7'],
  'Sigma Landing': ['6/31.0', '6/26.5', '6/30.6', '6/32.3'],
  'Chin Check': ['10/32.9', '10/28.1', '10/32.5', '10/34.3'],
  'Gains Goblin': ['7/29.5', '7/25.2', '7/29.2', '7/30.8'],
  'Wall Sit': ['10/28.7', '10/24.5', '10/28.4', '10/30.0'],
  'Wrong Password': ['6/20.4', '6/17.5', '6/20.2', '6/21.3'],
  'Upstairs Neighbor': ['6/23.7', '6/20.3', '6/23.5', '6/24.8'],
  'Behind You': ['6/24.9', '6/21.3', '6/24.6', '6/26.0'],
  'Lost and Found': ['8/24.9', '8/21.3', '8/24.6', '8/26.0'],
  'Breaking and Entering': ['8/28.7', '8/24.5', '8/28.4', '8/30.0'],
  'Inside Job': ['11/32.8', '11/28.0', '11/32.4', '11/34.2'],
  'Make It Rain': ['11/30.6', '11/26.2', '11/30.3', '11/32.0'],
  'Jackpot': ['10/47.0', '10/40.2', '10/46.5', '10/49.1'],
  'Overtime': ['9/28.6', '9/24.5', '9/28.3', '9/29.9'],
  'Full Heist': ['9/29.8', '9/25.5', '9/29.5', '9/31.1'],
  'Express Shipping': ['7/26.1', '7/22.3', '7/25.8', '7/27.2'],
  'Penthouse Safe': ['8/26.0', '8/22.2', '8/25.7', '8/27.1'],
  'Return to Sender': ['5/28.6', '5/24.5', '5/28.3', '5/29.9'],
  'No Refunds': ['5/21.1', '5/18.0', '5/20.8', '5/22.0'],
  'Storage Wars': ['4/25.0', '4/21.4', '4/24.7', '4/26.1'],
  'Smash and Grab': ['11/32.6', '11/27.8', '11/32.2', '11/34.0'],
  'Vanishing Act': ['8/26.1', '8/22.3', '8/25.8', '8/27.2'],
  'Perfect Crime': ['12/33.6', '12/28.7', '12/33.3', '12/35.1'],
  'Locked In': ['9/25.2', '9/21.5', '9/24.9', '9/26.3'],
  'Deadline': ['7/23.4', '7/20.0', '7/23.2', '7/24.4'],
  'Final Final v3': ['7/23.9', '7/20.5', '7/23.7', '7/25.0'],
  'Use Your Inside Voice': ['5/15.6', '5/13.4', '5/15.5', '5/16.3'],
  'Spin Cycle': ['9/21.7', '9/18.5', '9/21.5', '9/22.7'],
  'Copy, Paste, Spin': ['9/20.6', '9/17.6', '9/20.4', '9/21.6'],
  'Sandwich to Go': ['10/22.7', '10/19.4', '10/22.4', '10/23.7'],
  'Nine Lives': ['18/23.9', '18/20.5', '18/23.7', '18/25.0'],
  'Infinite Cat Glitch': ['19/25.7', '19/22.0', '19/25.5', '19/26.9'],
  'Loud and Fast': ['11/24.5', '11/20.9', '11/24.2', '11/25.6'],
  'Meowtiplayer': ['19/31.4', '19/26.8', '19/31.1', '19/32.8'],
  'Moon Landing': ['6/27.0', '6/23.1', '6/26.7', '6/28.2'],
  'Cat-astrophe': ['7/29.0', '7/24.8', '7/28.7', '7/30.3'],
  'Ceiling Fan': ['10/23.6', '10/20.2', '10/23.4', '10/24.7'],
  'Herding Cats': ['14/39.1', '14/33.5', '14/38.7', '14/40.9'],
  'Whole Shelter': ['14/37.3', '14/31.9', '14/36.9', '14/39.0'],
  'Adopt Them All': ['23/44.3', '23/37.8', '23/43.8', '23/46.2'],
  'Golden Retriever': ['12/21.1', '12/18.0', '12/20.8', '12/22.0'],
  'Here, There, Everywhere': ['13/22.0', '13/18.8', '13/21.8', '13/23.0'],
  'Gold Rush': ['17/29.1', '17/24.9', '17/28.8', '17/30.4'],
};
const ALL = characterIds.flatMap((who) =>
  COMBOS[who].flatMap((combo) => characterIds.map((foe) => ({ who, foe, combo, name: combo.name }))),
);
describe.each(ALL)('$who đánh $foe: $name', ({ who, foe, combo }) => {
  const best = ideal(who, foe, combo);
  test('đủ đòn, đúng số nhịp, đúng sát thương, giữ đỡ suốt cũng không đỡ được', () => {
    const { hits, missed, escaped, percent } = best;
    expect([missed, escaped]).toEqual([0, false]);
    expect(`${hits}/${percent.toFixed(1)}`).toBe(EXPECTED[combo.name]![characterIds.indexOf(foe)]);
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
    const r = play(s, combo, best.at, 2);
    expect([r.escaped, s.fighters[1].move]).toEqual([true, 'burst']);
  });
});
test('mỗi nhân vật có 9 combo trong bảng hướng dẫn, đủ loại: không tốn nộ, một vạch, ba vạch, lúc biến hình', () => {
  for (const who of characterIds) {
    const shown = COMBOS[who].filter((c) => c.guide);
    expect(shown).toHaveLength(9);
    expect(new Set(shown.map((c) => c.bars))).toEqual(new Set([0, 1, 3]));
    expect(COMBOS[who].some((c) => c.form)).toBe(!!forms[who]);
    expect(shown.filter((c) => c.form)).toHaveLength(forms[who] ? 1 : 0);
    expect(COMBOS[who].length).toBeGreaterThanOrEqual(17);
    expect(new Set(COMBOS[who].map((c) => c.steps.join())).size).toBe(COMBOS[who].length);
  }
});

describe('không có combo vô hạn, xem thêm endless.*.test.ts', () => {
  test('dùng lại cùng một chiêu trong một combo thì đối thủ ngã luôn', () => {
    const s = fight('doge', 'gigachad', { gap: 40 });
    // một đòn mẫu: trúng thì khựng, không làm ngã
    const moves = characters.doge.moves as Record<'downS', MoveDef>;
    const real = moves.downS;
    moves.downS = {
      ...real,
      startup: 4,
      active: 2,
      recovery: 10,
      damage: 50,
      hitstun: 24,
      launch: 0,
      hitboxes: [{ from: 5, to: 6, box: { x: 0, y: 10, w: 60, h: 50 } }],
      behaviors: [],
    };
    try {
      for (const last of [false, true]) {
        run(s, 1, DOWN | SKILL);
        runUntil(s, landed('downS'));
        expect(s.fighters[1].action).toBe(last ? 'falling' : 'hitstun');
        Object.assign(s.fighters[0], { action: 'idle', move: null }); // coi như đã huỷ được động tác
        run(s, 1, 0, DOWN);
      }
    } finally {
      moves.downS = real;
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
test('đập J J J J J nhịp đều như người thật vẫn ra Bad Dog', () => {
  for (const period of [6, 8, 10, 12]) {
    const s = fight('doge', 'gigachad', { gap: 40 }),
      seen: string[] = [];
    for (let n = 0; n < 160; n++) {
      const events = run(s, 1, n % period < 3 ? ATTACK : 0, seen.length ? guard(s) : 0);
      for (const e of events) if (e.type === 'hit' && seen.at(-1) !== e.move) seen.push(e.move!);
    }
    expect(seen.slice(0, 5), `mỗi ${period} khung một lần`).toEqual(['j1', 'j2', 'j3', 'j4', 'j5']);
  }
});
test('J5 ở góc sàn làm đối thủ bật tường, giữa sàn thì văng ra', () => {
  const after = (at: number) => {
    const s = fight('doge', 'gigachad', { gap: 40, at });
    s.fighters[0].chainFrom = 'j4';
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

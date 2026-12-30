import { describe, expect, test } from 'vitest';
import { BUFFER_FRAMES, Btn, COMBOS, METER_BAR, characterIds, characters, forms } from '../src/index.ts';
import type { InputFrame, MoveDef } from '../src/index.ts';
import { guard, ideal, landed, open, play, replay, same } from './comboLab.ts';
import { fight, run, runUntil } from './helpers.ts';
const { UP, DOWN, ATTACK, SKILL, DASH } = Btn;
// số nhịp trúng / % máu khi đánh Doge, Gigachad, Safecracker và Spin Cat
const EXPECTED: Readonly<Record<string, readonly [doge: string, gigachad: string, locksmith: string, oiia: string]>> = {
  'Bad Dog': ['6/13.6', '6/12.5', '6/12.0', '6/14.2'],
  'Air Bud': ['6/17.4', '6/16.1', '6/15.3', '6/18.2'],
  'Fetch!': ['13/19.5', '13/17.9', '13/17.1', '13/20.3'],
  'Zoomie Overload': ['12/22.2', '12/20.5', '12/19.5', '12/23.2'],
  'Fake Doge News': ['12/21.1', '12/19.4', '12/18.5', '12/22.0'],
  'Gym Membership': ['24/25.3', '24/23.3', '24/22.2', '24/26.4'],
  'Bone Appetit': ['18/31.0', '18/28.5', '18/27.2', '18/32.3'],
  'Moon Mission': ['11/37.3', '11/34.4', '11/32.8', '11/39.0'],
  'Swole Patrol': ['18/36.4', '18/33.5', '18/32.0', '18/38.0'],
  'Good Boy Marathon': ['19/27.9', '19/25.7', '19/24.5', '19/29.1'],
  'Whole Dog Park': ['16/24.5', '16/22.5', '16/21.5', '16/25.6'],
  'Such Rocket': ['10/17.8', '10/16.4', '10/15.6', '10/18.6'],
  'Dig Site': ['14/25.3', '14/23.3', '14/22.2', '14/26.4'],
  'Walkies': ['12/22.4', '12/20.7', '12/19.7', '12/23.4'],
  'Bone Breaker': ['13/20.6', '13/19.0', '13/18.1', '13/21.6'],
  'Stick, Not Ball': ['9/19.0', '9/17.5', '9/16.7', '9/19.9'],
  'Head Pats': ['6/16.9', '6/15.6', '6/14.9', '6/17.7'],
  'Lick, Yeet, Rocket': ['8/17.4', '8/16.1', '8/15.3', '8/18.2'],
  'Two Sticks': ['16/22.1', '16/20.4', '16/19.4', '16/23.1'],
  'Go Long': ['14/26.8', '14/24.7', '14/23.6', '14/28.0'],
  'Leg Day Earthquake': ['15/34.9', '15/32.2', '15/30.7', '15/36.4'],
  'Wave Goodbye': ['15/33.2', '15/30.6', '15/29.2', '15/34.7'],
  'Moon Slam': ['14/32.2', '14/29.7', '14/28.3', '14/33.7'],
  'Protein Snack': ['29/47.1', '29/43.4', '29/41.4', '29/49.2'],
  'Cardio Day': ['10/30.4', '10/28.0', '10/26.7', '10/31.8'],
  'Extinction Event': ['9/44.4', '9/40.9', '9/39.0', '9/46.3'],
  'Three Sets': ['3/16.9', '3/15.6', '3/14.9', '3/17.7'],
  'Leg Day': ['5/22.3', '5/20.6', '5/19.6', '5/23.3'],
  'Alley-Oop': ['6/26.8', '6/24.7', '6/23.6', '6/28.0'],
  'Loading Complete': ['4/21.6', '4/19.9', '4/19.0', '4/22.6'],
  'Drop and Give Me One': ['4/24.3', '4/22.4', '4/21.3', '4/25.3'],
  'Pre-Workout': ['3/21.4', '3/19.7', '3/18.8', '3/22.3'],
  'Jawline Tax': ['6/31.0', '6/28.5', '6/27.2', '6/32.3'],
  'Gains Goblin': ['3/25.1', '3/23.1', '3/22.1', '3/26.2'],
  'Final Form': ['9/48.0', '9/44.2', '9/42.1', '9/50.1'],
  'Come Here, Bro': ['3/22.2', '3/20.5', '3/19.5', '3/23.2'],
  'Full Body Day': ['6/26.3', '6/24.2', '6/23.1', '6/27.4'],
  'Black Hole Chin': ['3/19.3', '3/17.7', '3/16.9', '3/20.1'],
  'Chin Reaction': ['3/19.3', '3/17.7', '3/16.9', '3/20.1'],
  'Elevator Music': ['5/23.2', '5/21.4', '5/20.4', '5/24.2'],
  'Chin Check': ['4/16.7', '4/15.4', '4/14.7', '4/17.4'],
  'Free Spotter': ['2/18.1', '2/16.7', '2/15.9', '2/18.9'],
  'Spot Me': ['5/26.1', '5/24.0', '5/22.9', '5/27.2'],
  'Slam Dunk Contest': ['7/27.8', '7/25.6', '7/24.4', '7/29.0'],
  'Sigma Landing': ['7/33.0', '7/30.4', '7/29.0', '7/34.4'],
  'Wall Sit': ['3/24.3', '3/22.4', '3/21.3', '3/25.3'],
  'Wrong Password': ['6/20.1', '6/18.5', '6/17.7', '6/21.0'],
  'Upstairs Neighbor': ['6/23.1', '6/21.3', '6/20.3', '6/24.1'],
  'Behind You': ['4/17.4', '4/16.1', '4/15.3', '4/18.2'],
  'Lost and Found': ['9/24.3', '9/22.4', '9/21.3', '9/25.3'],
  'Breaking and Entering': ['8/29.4', '8/27.1', '8/25.8', '8/30.7'],
  'Inside Job': ['8/34.6', '8/31.9', '8/30.4', '8/36.1'],
  'Make It Rain': ['11/30.6', '11/28.2', '11/26.9', '11/32.0'],
  'Jackpot': ['9/40.2', '9/37.1', '9/35.3', '9/42.0'],
  'Overtime': ['8/27.8', '8/25.6', '8/24.4', '8/29.0'],
  'Full Heist': ['8/25.5', '8/23.5', '8/22.4', '8/26.7'],
  'Express Shipping': ['8/25.0', '8/23.0', '8/22.0', '8/26.1'],
  'Penthouse Safe': ['4/17.1', '4/15.8', '4/15.0', '4/17.9'],
  'Return to Sender': ['3/19.6', '3/18.0', '3/17.2', '3/20.4'],
  'No Refunds': ['4/17.7', '4/16.3', '4/15.5', '4/18.4'],
  'Storage Wars': ['4/20.6', '4/19.0', '4/18.1', '4/21.6'],
  'Smash and Grab': ['8/33.9', '8/31.3', '8/29.8', '8/35.4'],
  'Vanishing Act': ['9/25.4', '9/23.4', '9/22.3', '9/26.6'],
  'Perfect Crime': ['10/37.4', '10/34.5', '10/32.9', '10/39.1'],
  'Locked In': ['7/19.9', '7/18.3', '7/17.5', '7/20.8'],
  'Final Final v3': ['9/29.3', '9/27.0', '9/25.7', '9/30.6'],
  'Scope Creep': ['13/29.5', '13/27.2', '13/25.9', '13/30.8'],
  'Client Sign-Off': ['10/42.4', '10/39.1', '10/37.3', '10/44.3'],
  'Use Your Inside Voice': ['5/15.0', '5/13.8', '5/13.2', '5/15.7'],
  'Spin Cycle': ['9/20.7', '9/19.1', '9/18.2', '9/21.7'],
  'Copy, Paste, Spin': ['9/19.7', '9/18.1', '9/17.3', '9/20.6'],
  'Sandwich to Go': ['9/20.9', '9/19.2', '9/18.3', '9/21.8'],
  'Nine Lives': ['18/23.3', '18/21.5', '18/20.5', '18/24.3'],
  'Infinite Cat Glitch': ['19/25.1', '19/23.1', '19/22.1', '19/26.2'],
  'Loud and Fast': ['11/24.5', '11/22.5', '11/21.5', '11/25.6'],
  'Meowtiplayer': ['19/31.4', '19/28.9', '19/27.6', '19/32.8'],
  'Moon Landing': ['6/27.0', '6/24.9', '6/23.7', '6/28.2'],
  'Cat Tower': ['6/17.2', '6/15.9', '6/15.1', '6/18.0'],
  'Cat-astrophe': ['13/31.0', '13/28.5', '13/27.2', '13/32.3'],
  'Ceiling Fan': ['10/23.6', '10/21.8', '10/20.7', '10/24.7'],
  'Herding Cats': ['10/39.4', '10/36.3', '10/34.6', '10/41.1'],
  'Whole Shelter': ['10/38.1', '10/35.1', '10/33.5', '10/39.8'],
  'Adopt Them All': ['19/45.0', '19/41.5', '19/39.5', '19/47.0'],
  'Golden Retriever': ['13/19.8', '13/18.2', '13/17.4', '13/20.7'],
  'Here, There, Everywhere': ['14/20.7', '14/19.1', '14/18.2', '14/21.7'],
  'Cat in Orbit': ['10/20.0', '10/18.4', '10/17.6', '10/20.9'],
  'Ninth Life in Space': ['17/24.5', '17/22.5', '17/21.5', '17/25.6'],
  'Satellite Dish': ['14/28.7', '14/26.5', '14/25.2', '14/30.0'],
  'Five Star Scratch': ['17/22.7', '17/20.9', '17/19.9', '17/23.7'],
  'Alarm Clock': ['16/22.3', '16/20.6', '16/19.6', '16/23.3'],
  'Up, Down, Around': ['12/23.8', '12/22.0', '12/20.9', '12/24.9'],
  'Sunset Boulevard': ['16/29.7', '16/27.4', '16/26.1', '16/31.0'],
  'Sunrise Service': ['25/41.3', '25/38.0', '25/36.3', '25/43.1'],
  'Halo Effect': ['16/21.4', '16/19.7', '16/18.8', '16/22.3'],
  'Gold Rush': ['20/27.1', '20/25.0', '20/23.8', '20/28.3'],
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
        Object.assign(s.fighters[0], { action: 'idle', move: null, readyAt: {} }); // coi như đã huỷ được động tác và nghỉ xong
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

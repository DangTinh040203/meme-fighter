import { describe, expect, test } from 'vitest';
import { BUFFER_FRAMES, Btn, COMBOS, METER_BAR, characterIds, characters, forms } from '../src/index.ts';
import type { InputFrame, MoveDef } from '../src/index.ts';
import { guard, ideal, landed, open, play, replay, same } from './comboLab.ts';
import { fight, run, runUntil } from './helpers.ts';
const { UP, DOWN, ATTACK, SKILL, DASH } = Btn;
// số nhịp trúng / % máu khi đánh Doge, Gigachad, Safecracker, Spin Cat và Cocky
const EXPECTED: Readonly<Record<string, readonly [doge: string, gigachad: string, locksmith: string, oiia: string, cocky: string]>> = {
  'Bad Dog': ['6/13.6', '6/12.5', '6/12.0', '6/14.2', '6/13.9'],
  'Air Bud': ['6/17.4', '6/16.1', '6/15.3', '6/18.2', '6/17.8'],
  'Fetch!': ['13/19.5', '13/17.9', '13/17.1', '13/20.3', '13/19.9'],
  'Zoomie Overload': ['12/22.2', '12/20.5', '12/19.5', '12/23.2', '12/22.7'],
  'Fake Doge News': ['12/21.1', '12/19.4', '12/18.5', '12/22.0', '12/21.5'],
  'Gym Membership': ['24/25.3', '24/23.3', '24/22.2', '24/26.4', '24/25.9'],
  'Bone Appetit': ['18/31.0', '18/28.5', '18/27.2', '18/32.3', '18/31.6'],
  'Moon Mission': ['11/37.3', '11/34.4', '11/32.8', '11/39.0', '11/38.2'],
  'Swole Patrol': ['18/36.4', '18/33.5', '18/32.0', '18/38.0', '18/37.2'],
  'Good Boy Marathon': ['19/27.9', '19/25.7', '19/24.5', '19/29.1', '19/28.5'],
  'Whole Dog Park': ['16/24.5', '16/22.5', '16/21.5', '16/25.6', '16/25.0'],
  'Such Rocket': ['10/17.8', '10/16.4', '10/15.6', '10/18.6', '10/18.2'],
  'Dig Site': ['14/25.3', '14/23.3', '14/22.2', '14/26.4', '14/25.9'],
  'Walkies': ['12/22.4', '12/20.7', '12/19.7', '12/23.4', '12/22.9'],
  'Bone Breaker': ['13/20.6', '13/19.0', '13/18.1', '13/21.6', '13/21.1'],
  'Stick, Not Ball': ['9/19.0', '9/17.5', '9/16.7', '9/19.9', '9/19.5'],
  'Head Pats': ['6/16.9', '6/15.6', '6/14.9', '6/17.7', '6/17.3'],
  'Lick, Yeet, Rocket': ['8/17.4', '8/16.1', '8/15.3', '8/18.2', '8/17.8'],
  'Two Sticks': ['16/22.1', '16/20.4', '16/19.4', '16/23.1', '16/22.6'],
  'Go Long': ['14/26.8', '14/24.7', '14/23.6', '14/28.0', '14/27.4'],
  'Leg Day Earthquake': ['15/34.9', '15/32.2', '15/30.7', '15/36.4', '15/35.7'],
  'Wave Goodbye': ['15/33.2', '15/30.6', '15/29.2', '15/34.7', '15/33.9'],
  'Moon Slam': ['14/32.2', '14/29.7', '14/28.3', '14/33.7', '14/32.9'],
  'Protein Snack': ['29/47.1', '29/43.4', '29/41.4', '29/49.2', '29/48.2'],
  'Cardio Day': ['10/30.4', '10/28.0', '10/26.7', '10/31.8', '10/31.1'],
  'Extinction Event': ['9/44.4', '9/40.9', '9/39.0', '9/46.3', '9/45.3'],
  'Three Sets': ['10/30.7', '10/28.3', '10/27.0', '10/32.1', '10/31.4'],
  'Leg Day': ['10/26.9', '10/24.8', '10/23.6', '10/28.1', '10/27.5'],
  'Loading Complete': ['9/25.6', '9/23.6', '9/22.5', '9/26.8', '9/26.2'],
  'Drop and Give Me One': ['10/33.4', '10/30.8', '10/29.3', '10/34.9', '10/34.1'],
  'Pre-Workout': ['9/28.4', '9/26.2', '9/25.0', '9/29.7', '9/29.0'],
  'Slow Walk Home': ['7/34.4', '7/31.7', '7/30.2', '7/35.9', '7/35.1'],
  'Jawline Tax': ['8/31.5', '8/29.0', '8/27.7', '8/32.9', '8/32.2'],
  'Gains Goblin': ['8/33.4', '8/30.8', '8/29.3', '8/34.9', '8/34.1'],
  'Final Form': ['9/47.0', '9/43.3', '9/41.3', '9/49.1', '9/48.0'],
  'Alley-Oop': ['7/24.6', '7/22.6', '7/21.6', '7/25.7', '7/25.1'],
  'Full Body Day': ['10/28.4', '10/26.2', '10/25.0', '10/29.7', '10/29.0'],
  'Elevator Music': ['9/27.1', '9/25.0', '9/23.8', '9/28.3', '9/27.7'],
  'Come Here, Bro': ['7/28.8', '7/26.6', '7/25.3', '7/30.1', '7/29.5'],
  'Spot Me': ['7/27.2', '7/25.1', '7/23.9', '7/28.4', '7/27.8'],
  'Slam Dunk Contest': ['9/27.7', '9/25.5', '9/24.3', '9/28.9', '9/28.3'],
  'Sigma Landing': ['9/34.8', '9/32.1', '9/30.6', '9/36.3', '9/35.5'],
  'Emotional Damage': ['6/27.9', '6/25.7', '6/24.5', '6/29.1', '6/28.5'],
  'Rest in Pieces': ['6/41.3', '6/38.0', '6/36.3', '6/43.1', '6/42.2'],
  'Wall Sit': ['7/29.9', '7/27.5', '7/26.3', '7/31.2', '7/30.5'],
  'Wrong Password': ['9/15.4', '9/14.2', '9/13.6', '9/16.1', '9/15.8'],
  'Behind You': ['5/11.7', '5/10.8', '5/10.3', '5/12.2', '5/12.0'],
  'Upstairs Neighbor': ['15/19.8', '15/18.2', '15/17.4', '15/20.7', '15/20.2'],
  'Lost and Found': ['7/14.8', '7/13.6', '7/13.0', '7/15.4', '7/15.1'],
  'Breaking and Entering': ['13/18.8', '13/17.4', '13/16.5', '13/19.7', '13/19.2'],
  'Inside Job': ['10/25.9', '10/23.8', '10/22.7', '10/27.0', '10/26.4'],
  'Make It Rain': ['15/25.3', '15/23.3', '15/22.2', '15/26.4', '15/25.9'],
  'Jackpot': ['11/37.7', '11/34.7', '11/33.1', '11/39.3', '11/38.5'],
  'Overtime': ['13/23.1', '13/21.3', '13/20.3', '13/24.1', '13/23.6'],
  'Full Heist': ['11/18.5', '11/17.1', '11/16.3', '11/19.3', '11/18.9'],
  'Express Shipping': ['6/15.1', '6/13.9', '6/13.3', '6/15.8', '6/15.4'],
  'Penthouse Safe': ['14/19.5', '14/17.9', '14/17.1', '14/20.3', '14/19.9'],
  'Return to Sender': ['10/18.4', '10/17.0', '10/16.2', '10/19.2', '10/18.8'],
  'No Refunds': ['9/18.3', '9/16.9', '9/16.1', '9/19.1', '9/18.7'],
  'Storage Wars': ['11/20.6', '11/19.0', '11/18.1', '11/21.6', '11/21.1'],
  'Smash and Grab': ['10/25.7', '10/23.7', '10/22.6', '10/26.9', '10/26.3'],
  'Vanishing Act': ['9/15.9', '9/14.6', '9/13.9', '9/16.6', '9/16.2'],
  'Perfect Crime': ['12/27.9', '12/25.7', '12/24.5', '12/29.1', '12/28.5'],
  'Locked In': ['7/14.1', '7/13.0', '7/12.4', '7/14.8', '7/14.5'],
  'Final Final v3': ['13/23.3', '13/21.5', '13/20.5', '13/24.3', '13/23.8'],
  'Crane Operator': ['10/21.0', '10/19.3', '10/18.4', '10/21.9', '10/21.4'],
  'Scope Creep': ['18/27.0', '18/24.9', '18/23.7', '18/28.2', '18/27.6'],
  'Everything Must Go': ['13/30.0', '13/27.6', '13/26.4', '13/31.3', '13/30.7'],
  'Client Sign-Off': ['13/30.4', '13/28.0', '13/26.7', '13/31.8', '13/31.1'],
  'Use Your Inside Voice': ['5/15.0', '5/13.8', '5/13.2', '5/15.7', '5/15.3'],
  'Spin Cycle': ['9/20.7', '9/19.1', '9/18.2', '9/21.7', '9/21.2'],
  'Copy, Paste, Spin': ['9/19.7', '9/18.1', '9/17.3', '9/20.6', '9/20.1'],
  'Sandwich to Go': ['9/20.9', '9/19.2', '9/18.3', '9/21.8', '9/21.3'],
  'Nine Lives': ['18/23.3', '18/21.5', '18/20.5', '18/24.3', '18/23.8'],
  'Infinite Cat Glitch': ['19/25.1', '19/23.1', '19/22.1', '19/26.2', '19/25.7'],
  'Loud and Fast': ['11/24.5', '11/22.5', '11/21.5', '11/25.6', '11/25.0'],
  'Meowtiplayer': ['19/31.4', '19/28.9', '19/27.6', '19/32.8', '19/32.1'],
  'Moon Landing': ['6/27.0', '6/24.9', '6/23.7', '6/28.2', '6/27.6'],
  'Cat Tower': ['6/17.2', '6/15.9', '6/15.1', '6/18.0', '6/17.6'],
  'Cat-astrophe': ['13/31.0', '13/28.5', '13/27.2', '13/32.3', '13/31.6'],
  'Ceiling Fan': ['10/23.6', '10/21.8', '10/20.7', '10/24.7', '10/24.1'],
  'Herding Cats': ['10/39.4', '10/36.3', '10/34.6', '10/41.1', '10/40.2'],
  'Whole Shelter': ['10/38.1', '10/35.1', '10/33.5', '10/39.8', '10/38.9'],
  'Adopt Them All': ['19/45.0', '19/41.5', '19/39.5', '19/47.0', '19/46.0'],
  'Golden Retriever': ['13/19.8', '13/18.2', '13/17.4', '13/20.7', '13/20.2'],
  'Here, There, Everywhere': ['14/20.7', '14/19.1', '14/18.2', '14/21.7', '14/21.2'],
  'Cat in Orbit': ['10/20.0', '10/18.4', '10/17.6', '10/20.9', '10/20.4'],
  'Ninth Life in Space': ['17/24.5', '17/22.5', '17/21.5', '17/25.6', '17/25.0'],
  'Satellite Dish': ['14/28.7', '14/26.5', '14/25.2', '14/30.0', '14/29.3'],
  'Five Star Scratch': ['17/22.7', '17/20.9', '17/19.9', '17/23.7', '17/23.2'],
  'Alarm Clock': ['16/22.3', '16/20.6', '16/19.6', '16/23.3', '16/22.8'],
  'Up, Down, Around': ['12/23.8', '12/22.0', '12/20.9', '12/24.9', '12/24.3'],
  'Sunset Boulevard': ['16/29.7', '16/27.4', '16/26.1', '16/31.0', '16/30.3'],
  'Sunrise Service': ['25/41.3', '25/38.0', '25/36.3', '25/43.1', '25/42.2'],
  'Halo Effect': ['16/21.4', '16/19.7', '16/18.8', '16/22.3', '16/21.8'],
  'Gold Rush': ['17/27.3', '17/25.2', '17/24.0', '17/28.6', '17/27.9'],
  'Six Piece Nugget': ['8/16.7', '8/15.4', '8/14.7', '8/17.4', '8/17.1'],
  'Combo Meal': ['16/25.6', '16/23.6', '16/22.5', '16/26.8', '16/26.2'],
  'Left Holding the Bag': ['9/20.3', '9/18.7', '9/17.9', '9/21.2', '9/20.8'],
  'Why He Crossed the Road': ['20/26.6', '20/24.5', '20/23.4', '20/27.8', '20/27.2'],
  'Frequent Flyer': ['14/25.4', '14/23.4', '14/22.3', '14/26.6', '14/26.0'],
  'Free Delivery': ['15/22.6', '15/20.8', '15/19.8', '15/23.6', '15/23.0'],
  'Wing It': ['8/20.3', '8/18.7', '8/17.9', '8/21.2', '8/20.8'],
  'Peck, Peck, Yeet': ['4/16.3', '4/15.0', '4/14.3', '4/17.0', '4/16.6'],
  'Bagging Groceries': ['5/24.1', '5/22.3', '5/21.2', '5/25.2', '5/24.7'],
  'Curbside Pickup': ['13/31.4', '13/28.9', '13/27.6', '13/32.8', '13/32.1'],
  'Drum Circle': ['20/34.0', '20/31.4', '20/29.9', '20/35.6', '20/34.8'],
  'Rain of Feet': ['11/23.1', '11/21.3', '11/20.3', '11/24.1', '11/23.6'],
  'Snooze Button': ['7/38.2', '7/35.2', '7/33.6', '7/39.9', '7/39.0'],
  'Five in the Morning': ['18/40.6', '18/37.5', '18/35.7', '18/42.4', '18/41.5'],
  'Noise Complaint': ['8/38.6', '8/35.6', '8/33.9', '8/40.3', '8/39.5'],
  'Hat Rack': ['8/24.8', '8/22.8', '8/21.8', '8/25.9', '8/25.3'],
  'In No Hurry': ['14/30.1', '14/27.7', '14/26.4', '14/31.4', '14/30.8'],
  'Second Helping': ['13/31.7', '13/29.2', '13/27.9', '13/33.1', '13/32.4'],
  'Over the Shoulder': ['7/24.3', '7/22.4', '7/21.3', '7/25.3', '7/24.8'],
  'Feeding Time': ['14/31.5', '14/29.0', '14/27.7', '14/32.9', '14/32.2'],
  'Reserved Seating': ['11/31.7', '11/29.2', '11/27.9', '11/33.1', '11/32.4'],
  'Eyes Closed': ['9/33.7', '9/31.1', '9/29.6', '9/35.2', '9/34.5'],
  'Dinner, Then a Nap': ['14/38.9', '14/35.9', '14/34.2', '14/40.7', '14/39.8'],
  'Doggy Bag': ['13/36.5', '13/33.6', '13/32.1', '13/38.1', '13/37.3'],
  'Catch of the Day': ['11/46.1', '11/42.5', '11/40.5', '11/48.1', '11/47.1'],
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
    run(s, 22 - frames); // j1 của Doge dài 22 khung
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
    run(s, 22, 0, DOWN);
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

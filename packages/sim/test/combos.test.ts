import { describe, expect, test } from 'vitest';
import { BUFFER_FRAMES, Btn, COMBOS, METER_BAR, characterIds, forms } from '../src/index.ts';
import type { InputFrame } from '../src/index.ts';
import { guard, ideal, landed, open, play, replay, same } from './comboLab.ts';
import { fight, run, runUntil } from './helpers.ts';
const { UP, DOWN, ATTACK, SKILL, DASH } = Btn;
// số nhịp trúng / % máu khi đánh Doge, Gigachad, Safecracker và Spin Cat
const EXPECTED: Readonly<Record<string, readonly [doge: string, gigachad: string, locksmith: string, oiia: string]>> = {
  'Bad Dog': ['6/19.0', '6/16.3', '6/18.8', '6/19.9'],
  'Air Bud': ['6/22.1', '6/18.9', '6/21.9', '6/23.1'],
  'Walkies': ['9/24.6', '9/21.0', '9/24.3', '9/25.7'],
  'Fake Doge News': ['7/24.4', '7/20.8', '7/24.1', '7/25.4'],
  'Zoomie Overload': ['11/27.9', '11/23.8', '11/27.6', '11/29.1'],
  'Gym Membership': ['18/38.0', '18/32.5', '18/37.6', '18/39.7'],
  'Bone Appetit': ['11/29.4', '11/25.1', '11/29.1', '11/30.7'],
  'Moon Mission': ['13/46.1', '13/39.4', '13/45.6', '13/48.1'],
  'Swole Patrol': ['12/34.9', '12/29.8', '12/34.5', '12/36.4'],
  'Fetch!': ['7/23.5', '7/20.1', '7/23.3', '7/24.6'],
  'Such Decoy, Very Boom': ['10/29.0', '11/26.2', '10/28.7', '10/30.3'],
  'Dig Site': ['3/17.0', '4/17.0', '3/16.8', '3/17.8'],
  'Stick, Not Ball': ['5/21.7', '5/18.5', '5/21.5', '5/22.7'],
  'Two Doges': ['6/24.8', '7/22.8', '6/24.5', '6/25.9'],
  'Sausage Roll': ['9/23.4', '10/21.5', '10/24.9', '9/24.4'],
  'Lick, Yeet, Rocket': ['6/21.1', '6/18.0', '6/20.8', '6/22.0'],
  'Protein Snack': ['11/29.8', '11/25.5', '11/29.5', '11/31.1'],
  'Go Long': ['14/31.2', '14/26.6', '14/30.8', '14/32.6'],
  'Bounce House': ['10/24.4', '10/20.8', '10/24.1', '10/25.4'],
  'Bonk Jail': ['7/30.2', '7/25.8', '7/29.9', '7/31.6'],
  'Whole Litter': ['10/32.8', '10/28.0', '10/32.4', '10/34.2'],
  'Three Sets': ['3/16.9', '3/14.5', '3/16.7', '3/17.7'],
  'Leg Day': ['5/22.3', '5/19.1', '5/22.1', '5/23.3'],
  'Alley-Oop': ['6/26.8', '6/22.9', '6/26.5', '6/28.0'],
  'Loading Complete': ['4/21.6', '4/18.5', '4/21.4', '4/22.6'],
  'Drop and Give Me One': ['4/24.3', '4/20.7', '4/24.0', '4/25.3'],
  'Pre-Workout': ['3/21.4', '3/18.3', '3/21.2', '3/22.3'],
  'Jawline Tax': ['6/31.0', '6/26.5', '6/30.6', '6/32.3'],
  'Gains Goblin': ['3/19.6', '3/16.7', '3/19.4', '3/20.4'],
  'Final Form': ['9/48.0', '9/41.0', '9/47.5', '9/50.1'],
  'Come Here, Bro': ['3/23.2', '3/19.8', '3/22.9', '3/24.2'],
  'Full Body Day': ['6/26.3', '6/22.5', '6/26.0', '6/27.4'],
  'Black Hole Chin': ['3/19.3', '3/16.5', '3/19.1', '3/20.1'],
  'Chin Reaction': ['3/19.3', '3/16.5', '3/19.1', '3/20.1'],
  'Elevator Music': ['5/23.2', '5/19.8', '5/22.9', '5/24.2'],
  'Chin Check': ['4/16.7', '4/14.3', '4/16.5', '4/17.4'],
  'Free Spotter': ['2/19.0', '2/16.3', '2/18.8', '2/19.9'],
  'Spot Me': ['5/26.1', '5/22.3', '5/25.8', '5/27.2'],
  'Slam Dunk Contest': ['7/27.8', '7/23.7', '7/27.5', '7/29.0'],
  'Sigma Landing': ['7/33.0', '7/28.2', '7/32.6', '7/34.4'],
  'Wall Sit': ['3/24.3', '3/20.7', '3/24.0', '3/25.3'],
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
  'Sandwich to Go': ['9/21.6', '9/18.5', '9/21.4', '9/22.6'],
  'Nine Lives': ['18/23.9', '18/20.5', '18/23.7', '18/25.0'],
  'Infinite Cat Glitch': ['19/25.7', '19/22.0', '19/25.5', '19/26.9'],
  'Loud and Fast': ['11/24.5', '11/20.9', '11/24.2', '11/25.6'],
  'Meowtiplayer': ['19/31.4', '19/26.8', '19/31.1', '19/32.8'],
  'Moon Landing': ['6/27.0', '6/23.1', '6/26.7', '6/28.2'],
  'Cat Tower': ['6/17.2', '6/14.7', '6/17.1', '6/18.0'],
  'Cat-astrophe': ['13/31.0', '13/26.5', '13/30.6', '13/32.3'],
  'Ceiling Fan': ['10/23.6', '10/20.2', '10/23.4', '10/24.7'],
  'Herding Cats': ['10/39.4', '10/33.6', '10/38.9', '10/41.1'],
  'Whole Shelter': ['10/38.1', '10/32.5', '10/37.7', '10/39.8'],
  'Adopt Them All': ['19/45.0', '19/38.5', '19/44.5', '19/47.0'],
  'Golden Retriever': ['12/21.1', '12/18.0', '12/20.8', '12/22.0'],
  'Here, There, Everywhere': ['13/22.0', '13/18.8', '13/21.8', '13/23.0'],
  'Cat in Orbit': ['10/20.0', '10/17.1', '10/19.8', '10/20.9'],
  'Ninth Life in Space': ['16/25.7', '16/22.0', '16/25.5', '16/26.9'],
  'Satellite Dish': ['15/32.4', '15/27.7', '15/32.1', '15/33.9'],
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
    Object.assign(s.fighters[0], { form: 1, formLeft: 720 }); // S + U lúc này là một gậy BONK
    for (const last of [false, true]) {
      run(s, 1, DOWN | SKILL);
      runUntil(s, landed('downS'));
      expect(s.fighters[1].action).toBe(last ? 'falling' : 'hitstun');
      Object.assign(s.fighters[0], { action: 'idle', move: null, readyAt: {} }); // coi như đã huỷ được động tác và nghỉ xong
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

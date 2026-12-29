import { describe, expect, test } from 'vitest';
import { BUFFER_FRAMES, Btn, COMBOS, METER_BAR, characterIds, forms } from '../src/index.ts';
import type { InputFrame } from '../src/index.ts';
import { guard, ideal, landed, open, play, replay, same } from './comboLab.ts';
import { fight, run, runUntil } from './helpers.ts';
const { UP, DOWN, ATTACK, SKILL, DASH } = Btn;
// số nhịp trúng / % máu khi đánh Doge, Gigachad và Safecracker
const EXPECTED: Readonly<Record<string, readonly [doge: string, gigachad: string, locksmith: string]>> = {
  'Bad Dog': ['6/19.0', '6/16.3', '6/18.8'],
  'Air Bud': ['6/22.1', '6/18.9', '6/21.9'],
  'Walkies': ['9/24.6', '9/21.0', '9/24.3'],
  'Fake Doge News': ['7/24.4', '7/20.8', '7/24.1'],
  'Zoomie Overload': ['11/27.9', '11/23.8', '11/27.6'],
  'Gym Membership': ['18/38.0', '18/32.5', '18/37.6'],
  'Bone Appetit': ['11/29.4', '11/25.1', '11/29.1'],
  'Moon Mission': ['13/46.1', '13/39.4', '13/45.6'],
  'Swole Patrol': ['12/34.9', '12/29.8', '12/34.5'],
  'Fetch!': ['7/23.5', '7/20.1', '7/23.3'],
  'Such Decoy, Very Boom': ['10/29.0', '11/26.2', '10/28.7'],
  'Dig Site': ['3/17.0', '4/17.0', '3/16.8'],
  'Stick, Not Ball': ['5/21.7', '5/18.5', '5/21.5'],
  'Two Doges': ['6/24.8', '7/22.8', '6/24.5'],
  'Sausage Roll': ['9/23.4', '10/21.5', '10/24.9'],
  'Lick, Yeet, Rocket': ['6/21.1', '6/18.0', '6/20.8'],
  'Protein Snack': ['11/29.8', '11/25.5', '11/29.5'],
  'Go Long': ['14/31.2', '14/26.6', '14/30.8'],
  'Bounce House': ['10/24.4', '10/20.8', '10/24.1'],
  'Bonk Jail': ['7/30.2', '7/25.8', '7/29.9'],
  'Whole Litter': ['10/32.8', '10/28.0', '10/32.4'],
  'Three Sets': ['3/21.7', '3/18.5', '3/21.5'],
  'Leg Day': ['8/27.2', '8/23.3', '8/26.9'],
  'Alley-Oop': ['5/25.0', '5/21.4', '5/24.7'],
  'Come Here, Bro': ['4/23.0', '4/19.6', '4/22.7'],
  'Drop and Give Me One': ['8/31.0', '8/26.5', '8/30.6'],
  'Pre-Workout': ['8/29.5', '8/25.2', '8/29.2'],
  'Jawline Tax': ['10/32.9', '10/28.1', '10/32.5'],
  'Final Form': ['11/46.8', '11/40.0', '11/46.3'],
  'Too Big to Fail': ['9/29.5', '9/25.2', '9/29.2'],
  'Full Body Day': ['7/28.2', '7/24.1', '7/27.9'],
  'Black Hole Chin': ['7/26.8', '7/22.9', '7/26.5'],
  'Free Spotter': ['6/26.0', '6/22.2', '6/25.7'],
  'Elevator Music': ['6/22.6', '6/19.3', '6/22.3'],
  'Chin Reaction': ['3/16.0', '3/13.6', '3/15.8'],
  'Sigma Landing': ['6/31.0', '6/26.5', '6/30.6'],
  'Chin Check': ['10/32.9', '10/28.1', '10/32.5'],
  'Gains Goblin': ['7/29.5', '7/25.2', '7/29.2'],
  'Wall Sit': ['10/28.7', '10/24.5', '10/28.4'],
  'Heavy Singles': ['5/25.1', '5/21.5', '5/24.8'],
  'Personal Record': ['4/20.4', '4/17.5', '4/20.2'],
  'Wrong Password': ['6/20.4', '6/17.5', '6/20.2'],
  'Upstairs Neighbor': ['6/23.7', '6/20.3', '6/23.5'],
  'Behind You': ['6/24.9', '6/21.3', '6/24.6'],
  'Lost and Found': ['8/24.9', '8/21.3', '8/24.6'],
  'Breaking and Entering': ['8/28.7', '8/24.5', '8/28.4'],
  'Inside Job': ['11/32.8', '11/28.0', '11/32.4'],
  'Make It Rain': ['11/30.6', '11/26.2', '11/30.3'],
  'Jackpot': ['10/47.0', '10/40.2', '10/46.5'],
  'Overtime': ['9/28.6', '9/24.5', '9/28.3'],
  'Full Heist': ['9/29.8', '9/25.5', '9/29.5'],
  'Express Shipping': ['7/26.1', '7/22.3', '7/25.8'],
  'Penthouse Safe': ['8/26.0', '8/22.2', '8/25.7'],
  'Return to Sender': ['5/28.6', '5/24.5', '5/28.3'],
  'No Refunds': ['5/21.1', '5/18.0', '5/20.8'],
  'Storage Wars': ['4/25.0', '4/21.4', '4/24.7'],
  'Smash and Grab': ['11/32.6', '11/27.8', '11/32.2'],
  'Vanishing Act': ['8/26.1', '8/22.3', '8/25.8'],
  'Perfect Crime': ['12/33.6', '12/28.7', '12/33.3'],
  'Locked In': ['9/25.2', '9/21.5', '9/24.9'],
  'Deadline': ['7/23.4', '7/20.0', '7/23.2'],
  'Final Final v3': ['7/23.9', '7/20.5', '7/23.7'],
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

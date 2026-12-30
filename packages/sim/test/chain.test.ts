import { describe, expect, test } from 'vitest';
import { Btn, COMBO_MAX, characters } from '../src/index.ts';
import type { GameState, InputFrame } from '../src/index.ts';
import { fight, run, runUntil } from './helpers.ts';
const { UP, DOWN, ATTACK, JUMP, DASH, SKILL } = Btn;
const SUPER = Btn.DOWN | Btn.SUPER; // đại chiêu 3 vạch
type Events = ReturnType<typeof run>;
const moves = (events: Events) => events.filter((e) => e.type === 'moveStart' && e.fighter === 0).map((e) => e.move);
const hits = (events: Events) => events.filter((e) => e.type === 'hit' && e.fighter === 0).map((e) => [e.move, e.value]);
const landed = (move: string) => (s: GameState) => s.events.some((e) => e.type === 'hit' && e.move === move);
/** bấm nhả một nút liên tục như người thật: 3 khung giữ, 5 khung nhả */
const mash = (s: GameState, key: InputFrame, times: number, foe: InputFrame = 0) =>
  Array.from({ length: times }, () => [...run(s, 3, key, foe), ...run(s, 5, 0, foe)]).flat();

describe.each(['doge', 'gigachad', 'locksmith', 'oiia', 'cocky'] as const)('%s', (who) => {
  const chain = characters[who].chain ?? (['j1', 'j2', 'j3', 'j4'] as const);
  test('J J J J: cả chuỗi (Doge năm đòn) rồi quay lại đòn đầu, kể cả đánh hụt', () => {
    for (const gap of [45, 400])
      expect(moves(mash(fight(who, 'gigachad', { gap }), ATTACK, 22)).slice(0, chain.length + 1), `cách ${gap}`).toEqual([
        ...chain,
        'j1',
      ]);
  });
  test('J J J J đứng gần là combo cả chuỗi, đòn cuối làm ngã (Spin Cat, Gigachad và Cocky thì làm khựng để đánh tiếp)', () => {
    const s = fight(who, 'gigachad', { gap: 45 });
    const events = mash(s, ATTACK, who === 'doge' ? 15 : who === 'gigachad' ? 8 : 12);
    // đòn hai nhịp (Very Bone) tính hai lần trúng: chỉ giữ lần đầu của mỗi đòn
    expect([...new Set(hits(events).map(([m]) => m))].slice(0, chain.length)).toEqual([...chain]);
    expect([...events, ...run(s, 40)].some((e) => e.type === 'knockdown')).toBe(who !== 'oiia' && who !== 'gigachad' && who !== 'cocky');
  });
  test('đỡ được cả chuỗi', () => {
    if (who === 'doge') return; // j4 nhảy qua đầu: người đỡ phải quay mặt lại, xem kit.doge.test.ts
    const s = fight(who, 'gigachad', { gap: 45 });
    expect(hits(mash(s, ATTACK, 7, DOWN))).toEqual([]);
  });
  test('hất tung, nhảy theo, đánh trên không, nhảy lần hai, đánh tiếp: một combo liền', () => {
    const s = fight(who, 'gigachad', { gap: 42 });
    run(s, 1, ATTACK);
    runUntil(s, landed('j1'));
    run(s, 1, UP | ATTACK);
    runUntil(s, landed('launch'));
    run(s, 2);
    if (who !== 'doge') run(s, 1, JUMP); // Such Hop tự bay theo
    runUntil(s, (q) => q.fighters[0].action === 'jump');
    run(s, 1, ATTACK);
    runUntil(s, landed('airJ'));
    run(s, 1, JUMP);
    runUntil(s, (q) => q.hitstop === 0 && q.fighters[0].action === 'jump');
    run(s, 1, ATTACK);
    runUntil(s, landed('airJ'));
    run(s, 1, 0);
    run(s, 1, ATTACK);
    runUntil(s, landed('airJ2'));
    expect(s.events.find((e) => e.type === 'hit')?.value).toBe(5);
    if (who === 'oiia' || who === 'doge' || who === 'locksmith' || who === 'cocky') return; // Spin Cat, Doge (Head Bonk nảy lên), chùm chìa khoá và quả trứng không đóng ai xuống sàn
    run(s, 1, SKILL); // đóng xuống sàn
    runUntil(s, landed('airS'));
    // Gigachad dí xuống rồi để sóng chấn động kết liễu, chưa ngã ngay
    expect([s.fighters[1].action, s.fighters[1].vy < 0]).toEqual([who === 'gigachad' ? 'hitstun' : 'falling', true]);
  });
  test('đang bay thì ăn thêm chiêu được', () => {
    const s = fight(who, 'gigachad', { gap: 42 });
    run(s, 1, UP | ATTACK);
    runUntil(s, landed('launch'));
    if (who === 'doge') runUntil(s, (q) => q.fighters[0].action === 'jump'); // Doge đang bay theo: dậm
    // W + U của Safecracker chỉ là móc đu, nên thử bằng ổ khoá
    const id = who === 'doge' ? 'airS' : who === 'locksmith' ? 'neutralS' : 'upS';
    if (who === 'locksmith') run(s, 20); // hất thấp: chờ họ rơi xuống ngang tầm ổ khoá rồi mới ném
    run(s, 1, id === 'upS' ? UP | SKILL : SKILL);
    runUntil(s, landed(id));
    expect(s.events.find((e) => e.type === 'hit')?.value).toBe(2);
  });
});
test('nghỉ tay một lúc thì chuỗi bắt đầu lại từ đầu', () => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 1, ATTACK);
  expect(moves([...run(s, 60), ...run(s, 1, ATTACK)])).toEqual(['j1']);
});
test('S + L huỷ động tác sau khi đòn chạm, đánh hụt thì không huỷ được', () => {
  const after = (gap: number) => {
    const s = fight('doge', 'gigachad', { gap });
    run(s, 1, ATTACK);
    run(s, 22);
    run(s, 1, DOWN | DASH);
    return run(s, 1).length >= 0 && s.fighters[0].approach;
  };
  const s = fight('doge', 'gigachad', { gap: 45 });
  run(s, 1, ATTACK);
  runUntil(s, landed('j1'));
  run(s, 1, DOWN | DASH);
  runUntil(s, (q) => q.hitstop === 0);
  run(s, 1);
  expect(s.fighters[0].move).toBeNull();
  const miss = fight('doge', 'gigachad', { gap: 400 });
  run(miss, 1, ATTACK);
  run(miss, 5);
  run(miss, 1, DOWN | DASH);
  expect(miss.fighters[0].move).toBe('j1');
  expect(after(400)).toBe(true); // đòn đã xong thì lướt bình thường
});
test('combo không kéo dài mãi: tới đòn thứ COMBO_MAX thì phải ngã', () => {
  const s = fight('doge', 'gigachad', { gap: 45 });
  run(s, 1, ATTACK);
  s.fighters[1].action = 'hitstun';
  s.fighters[1].stun = 30;
  s.fighters[1].comboHits = COMBO_MAX - 1;
  runUntil(s, landed('j1'));
  expect(s.fighters[1].action).toBe('falling');
});
test('chuỗi đánh nối thẳng vào tuyệt chiêu', () => {
  const s = fight('gigachad', 'doge', { gap: 45, meter: [1200, 0] });
  run(s, 1, ATTACK);
  runUntil(s, landed('j1'));
  run(s, 1, SUPER);
  expect(run(s, 60).map((e) => e.type)).toContain('cinematicStart');
});

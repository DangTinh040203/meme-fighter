import { expect, test } from 'vitest';
import { Btn, COMBOS, METER_BAR, METER_MAX, characterIds, characters } from '../src/index.ts';
import type { GameEvent, MoveId } from '../src/index.ts';
import { fight, run, runUntil } from './helpers.ts';
const { RIGHT, UP, DOWN, ATTACK, SKILL, SUPER } = Btn;
const { doge, gigachad, locksmith } = characters;
const count = (events: GameEvent[], type: string) => events.filter((e) => e.type === type && e.fighter === 0).length;
const foes = characterIds;

test('Brute Force Attack: năm nhát xà beng rồi một cú két, đủ 175 máu, đỡ thì chỉ mòn chút máu', () => {
  for (const foe of foes)
    for (const gap of [40, 80, 120]) {
      const s = fight('locksmith', foe, { gap, meter: [METER_BAR, 0] });
      run(s, 1, SUPER);
      const events = run(s, 200);
      expect([foe, gap, count(events, 'hit'), characters[foe].maxHp - s.fighters[1].hp]).toEqual([foe, gap, 6, 175]);
    }
  const s = fight('locksmith', 'gigachad', { gap: 60, meter: [METER_BAR, 0] });
  run(s, 1, SUPER, DOWN);
  expect(count(run(s, 200, 0, DOWN), 'hit')).toBe(0);
  expect(1100 - s.fighters[1].hp).toBeLessThanOrEqual(20);
});
test('Guess the Password: năm nhịp đúng mốc của cảnh, 360 máu; đứng xa thì trượt', () => {
  const s = fight('locksmith', 'gigachad', { gap: 84, meter: [METER_MAX, 0] });
  run(s, 1, DOWN | SUPER, DOWN);
  runUntil(s, (q) => q.cinematic !== null, 0, DOWN);
  const at: number[] = [];
  let frames = 0;
  for (; s.cinematic && frames < 600; frames++) if (count(run(s, 1, 0, DOWN), 'cinematicHit')) at.push(frames + 1);
  expect([frames, at, 1100 - s.fighters[1].hp]).toEqual([480, [90, 170, 250, 330, 420], 360]);
  const far = fight('locksmith', 'gigachad', { gap: 92, meter: [METER_MAX, 0] });
  run(far, 1, DOWN | SUPER);
  run(far, 100);
  expect([far.cinematic, far.fighters[1].hp]).toEqual([null, 1100]);
});
test('Heavy Shipping và Breakout: trúng gần thì đủ nhịp', () => {
  for (const foe of foes)
    for (const [key, hits, damage] of [
      [RIGHT | SKILL, 3, 85],
      [UP | SKILL, 2, 100],
    ] as const) {
      const s = fight('locksmith', foe, { gap: 60 });
      run(s, 1, key);
      const events = run(s, 90);
      expect([foe, count(events, 'hit'), characters[foe].maxHp - s.fighters[1].hp]).toEqual([foe, hits, damage]);
    }
});
test('ném ổ khoá tới tận cuối sàn', () => {
  const s = fight('locksmith', 'doge', { gap: 560 });
  run(s, 1, SKILL);
  expect(count(run(s, 120), 'hit')).toBe(1);
});
test('Self Storage: nhét vào két rồi văng ra thì J J vẫn với tới người đang bay', () => {
  for (const foe of foes) {
    const s = fight('locksmith', foe, { gap: 36 });
    run(s, 1, RIGHT | ATTACK);
    for (const move of ['j1', 'j2']) {
      runUntil(s, (q) => q.fighters[0].holdLeft === 0 && (q.fighters[0].action === 'idle' || q.fighters[0].contact === 'hit'));
      if (move === 'j1') runUntil(s, (q) => q.fighters[0].action === 'idle');
      run(s, 1, ATTACK);
      runUntil(s, (q) => q.events.some((e) => e.type === 'hit' && e.move === move));
    }
    expect([foe, s.fighters[1].comboHits]).toEqual([foe, 3]);
  }
});
test('nhanh hơn Gigachad, chậm hơn Doge', () => {
  for (const k of ['run', 'dash', 'jumpVy', 'jumpVx'] as const)
    expect([k, locksmith[k] < doge[k], locksmith[k] > gigachad[k]]).toEqual([k, true, true]);
});
test('mọi chữ hiện trong game đều là tiếng Anh, tên đòn không trùng nhau', () => {
  for (const id of characterIds) {
    const c = characters[id];
    const names = (Object.keys(c.moves) as MoveId[]).map((m) => c.moves[m].name);
    expect(new Set(names).size).toBe(names.length);
    for (const text of [c.name, c.tagline, ...names, ...COMBOS[id].map((x) => x.name)]) expect(text).toMatch(/^[\x20-\x7e]+$/);
  }
  const all = characterIds.flatMap((id) => COMBOS[id].map((x) => x.name));
  expect(new Set(all).size).toBe(all.length); // bảng ghi chú combo tra theo tên
});

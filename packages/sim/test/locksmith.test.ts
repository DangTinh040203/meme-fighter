import { expect, test } from 'vitest';
import { Btn, COMBOS, METER_MAX, characterIds, characters } from '../src/index.ts';
import type { GameEvent, MoveId } from '../src/index.ts';
import { HP, fight, run, runUntil } from './helpers.ts';
const { RIGHT, DOWN, ATTACK, SKILL, SUPER } = Btn;
const { doge, gigachad, locksmith } = characters;
const count = (events: GameEvent[], type: string) => events.filter((e) => e.type === type && e.fighter === 0).length;
const foes = characterIds;

test('Guess the Password: sáu nhịp đúng mốc của cảnh, 360 máu; đứng xa thì trượt', () => {
  const s = fight('locksmith', 'gigachad', { gap: 84, meter: [METER_MAX, 0] });
  run(s, 1, DOWN | SUPER, DOWN);
  runUntil(s, (q) => q.cinematic !== null, 0, DOWN);
  const at: number[] = [];
  let frames = 0;
  for (; s.cinematic && frames < 700; frames++) if (count(run(s, 1, 0, DOWN), 'cinematicHit')) at.push(frames + 1);
  expect([frames, at, HP.gigachad - s.fighters[1].hp]).toEqual([620, [196, 296, 328, 360, 392, 470], 360]);
  const far = fight('locksmith', 'gigachad', { gap: 96, meter: [METER_MAX, 0] });
  run(far, 1, DOWN | SUPER);
  run(far, 100);
  expect([far.cinematic, far.fighters[1].hp]).toEqual([null, HP.gigachad]);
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

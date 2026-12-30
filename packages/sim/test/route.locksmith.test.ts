import { describe, expect, test } from 'vitest';
import { Btn, METER_MAX } from '../src/index.ts';
import type { GameEvent, GameState, InputFrame, MoveId } from '../src/index.ts';
import { guard } from './comboLab.ts';
import { fight, run } from './helpers.ts';
const { LEFT, RIGHT, UP, DOWN, ATTACK, JUMP, SKILL, SUPER } = Btn;

/** Một chặng của người chơi chỉ biết giữ phím: giữ `keys` tới khi `until` ra đòn (hoặc rời đất, chạm đất). */
type Leg = readonly [keys: InputFrame, until: MoveId | 'jump' | 'land'];
const open = (me: 0 | 1, form: boolean, gap = 40): GameState => {
  const s = me ? fight('gigachad', 'locksmith', { gap }) : fight('locksmith', 'gigachad', { gap });
  Object.assign(s.fighters[me], { meter: METER_MAX, ...(form ? { form: 1, formLeft: 720 } : {}) });
  return s;
};
/** Không nhả phím nào giữa chặng: đổi chặng là lúc đòn cuối của chặng trước vừa ra. Đối thủ đỡ ngay khi được. */
function hold(me: 0 | 1, form: boolean, legs: readonly Leg[]) {
  const s = open(me, form),
    list: GameEvent[] = [],
    foe = s.fighters[me ? 0 : 1];
  let slips = 0;
  const tick = (keys: InputFrame): void => {
    const turned = me && keys & RIGHT ? (keys & ~RIGHT) | LEFT : keys,
      busy = list.some((e) => e.type === 'hit');
    const other = busy ? DOWN | (s.fighters[me].x > foe.x ? RIGHT : LEFT) : 0;
    list.push(...(me ? run(s, 1, other, turned) : run(s, 1, turned, busy ? guard(s) : 0)));
    if (busy && ['idle', 'run', 'guard', 'blockstun'].includes(foe.action)) slips++;
  };
  for (const [keys, until] of legs)
    for (let n = 0; n < 150; n++) {
      tick(keys);
      const f = s.fighters[me];
      if (until === 'land' ? f.y === 0 : until === 'jump' ? f.action === 'jump' : f.move === until) break;
    }
  for (let n = 0; n < 90 && foe.action === 'hitstun'; n++) tick(0);
  return {
    s,
    hits: [...new Set(list.filter((e) => e.type === 'hit' && e.fighter === me).map((e) => e.move))],
    count: list.filter((e) => e.type === 'hit').length,
    slips,
  };
}

describe.each([0, 1] as const)('Safecracker đứng bên %i, chỉ giữ phím', (me) => {
  test('J, D + U giữ luôn, K, J, U, J: cửa sau, núm vô hình, lên trời, đóng đinh xuống rồi đánh tiếp', () => {
    const r = hold(me, false, [
      [ATTACK, 'j3'],
      [RIGHT | SKILL, 'extra'],
      [JUMP, 'jump'],
      [ATTACK, 'airJ2'],
      [SKILL, 'airS'],
      [ATTACK, 'j3'],
    ]);
    expect(r.hits).toEqual(['j1', 'j2', 'j3', 'forwardS', 'extra', 'airJ', 'airJ2', 'airS']);
    expect([r.slips, r.count]).toEqual([0, 13]);
  });
  test('J, W + U, J, U, J rồi S + I: móc lên trời, đóng đinh xuống, kết bằng cảnh phim', () => {
    const r = hold(me, false, [
      [ATTACK, 'j3'],
      [UP | SKILL, 'upS'],
      [ATTACK, 'airJ2'],
      [SKILL, 'airS'],
      [ATTACK, 'j3'],
      [DOWN | SUPER, 'super'],
    ]);
    expect([r.hits, r.slips]).toEqual([['j1', 'j2', 'j3', 'upS', 'airJ', 'airJ2', 'airS'], 0]);
    expect(r.s.cinematic?.attacker).toBe(me);
  });
  test('Day Job: J, U giữ luôn, K, J, U, W + J: bản vẽ, con dấu, lên trời, máy bay giấy rồi đón bằng W + J', () => {
    const r = hold(me, true, [
      [ATTACK, 'j3'],
      [SKILL, 'extra'],
      [JUMP, 'jump'],
      [ATTACK, 'airJ2'],
      [SKILL, 'airS'],
      [UP | ATTACK, 'launch'],
    ]);
    expect([r.hits, r.slips]).toEqual([['j1', 'j2', 'j3', 'neutralS', 'extra', 'airJ', 'airJ2', 'airS', 'launch'], 0]);
  });
  test('Day Job: J, D + U kéo lại, W + U dàn giáo, J, U, I: kết bằng Deadline', () => {
    const r = hold(me, true, [
      [ATTACK, 'j3'],
      [RIGHT | SKILL, 'forwardS'],
      [UP | SKILL, 'upS'],
      [ATTACK, 'airJ2'],
      [SKILL, 'airS'],
      [0, 'land'],
      [SUPER, 'ult'],
    ]);
    expect([r.hits, r.slips]).toEqual([['j1', 'j2', 'j3', 'forwardS', 'upS', 'airJ', 'airJ2', 'airS', 'ult'], 0]);
  });
});

const SKILLS: readonly (readonly [MoveId, InputFrame])[] = [
  ['neutralS', SKILL],
  ['forwardS', RIGHT | SKILL],
  ['upS', UP | SKILL],
  ['downS', DOWN | SKILL],
];
describe.each([
  ['Safecracker', false],
  ['Day Job', true],
] as const)('%s: sau J J J chiêu nào của nút U cũng trúng', (_name, form) => {
  test.each(SKILLS)('%s', (move, keys) => {
    for (const me of [0, 1] as const) {
      const r = hold(me, form, [
        [ATTACK, 'j3'],
        [keys, move],
      ]);
      expect(r.hits.slice(0, 4), `đứng bên ${me}`).toEqual(['j1', 'j2', 'j3', move]);
    }
  });
});

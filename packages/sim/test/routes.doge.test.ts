import { describe, expect, test } from 'vitest';
import { Btn, METER_MAX, characterIds } from '../src/index.ts';
import type { CharacterId, Combo, ComboStep, InputFrame, MoveId } from '../src/index.ts';
import { guard, ideal, same } from './comboLab.ts';
import { fight, run } from './helpers.ts';

const { LEFT, RIGHT, UP, DOWN, ATTACK, SKILL, SUPER } = Btn;
/** D + U: phía trước là phía đối thủ, tuỳ đang đứng bên nào */
const FORWARD_SKILL = 'tới + U';
type Held = readonly [key: InputFrame | typeof FORWARD_SKILL, until: MoveId];

/** Chơi một đường combo chỉ bằng cách GIỮ nút: giữ tổ hợp này tới khi ra đòn `until` rồi đổi sang tổ hợp sau. */
function hold(script: readonly Held[], foe: CharacterId, form: boolean) {
  const s = fight('doge', foe, { gap: 40, meter: [METER_MAX, 0] });
  if (form) Object.assign(s.fighters[0], { form: 1, formLeft: 720 });
  const began: string[] = [],
    landed = new Set<string>();
  let escaped = false,
    fell = false;
  const tick = (key: Held[0]) => {
    const toward = s.fighters[1].x > s.fighters[0].x ? RIGHT : LEFT;
    for (const e of run(s, 1, key === FORWARD_SKILL ? SKILL | toward : key, landed.size ? guard(s) : 0)) {
      if (e.type === 'block') escaped = true;
      if (e.type === 'knockdown') fell = true;
      if (e.fighter !== 0) continue;
      if (e.type === 'moveStart') began.push(e.move!);
      if (e.type === 'hit') {
        landed.add(e.move!);
        escaped ||= fell;
      }
    }
  };
  for (const [key, until] of script) for (let n = 0; n < 160 && !began.includes(until); n++) tick(key);
  for (let n = 0; n < 130; n++) tick(0);
  return { began, landed: [...landed], escaped };
}

const doge: Record<string, { script: Held[]; steps: MoveId[] }> = {
  'Fetch!': {
    script: [
      [ATTACK, 'j4'],
      [SKILL, 'extra'],
      [UP | SKILL, 'extra2'],
    ],
    steps: ['j1', 'j2', 'j3', 'j4', 'neutralS', 'extra', 'upS', 'extra2'],
  },
  'Zoomie Overload': {
    script: [
      [ATTACK, 'j3'],
      [FORWARD_SKILL, 'forwardS'],
      [UP | ATTACK, 'launch'],
      [ATTACK, 'airJ2'],
      [SKILL, 'airS'],
    ],
    steps: ['j1', 'j2', 'j3', 'forwardS', 'launch', 'airJ', 'airJ2', 'airS'],
  },
  'Fake Doge News': {
    script: [
      [ATTACK, 'j3'],
      [DOWN | SKILL, 'downS'],
      [SKILL, 'extra'],
      [UP | SKILL, 'extra2'],
    ],
    steps: ['j1', 'j2', 'j3', 'downS', 'neutralS', 'extra', 'upS', 'extra2'],
  },
};
const swole: typeof doge = {
  'Swole Patrol': {
    script: [
      [ATTACK, 'j3'],
      [UP | SKILL, 'extra2'],
      [FORWARD_SKILL, 'forwardS'],
      [SKILL, 'extra'],
    ],
    steps: ['j1', 'j2', 'j3', 'upS', 'extra2', 'forwardS', 'neutralS', 'extra'],
  },
  'Leg Day Earthquake': {
    script: [
      [ATTACK, 'j3'],
      [DOWN | SKILL, 'downS'],
      [UP | SKILL, 'extra2'],
      [SKILL, 'extra'],
    ],
    steps: ['j1', 'j2', 'j3', 'downS', 'upS', 'extra2', 'neutralS', 'extra'],
  },
  'xoay, quật, dậm rồi bão lửa': {
    script: [
      [ATTACK, 'j2'],
      [SKILL, 'extra'],
      [UP | SKILL, 'extra2'],
      [DOWN | SKILL, 'downS'],
      [SUPER, 'ult'],
    ],
    steps: ['j1', 'j2', 'neutralS', 'extra', 'upS', 'extra2', 'downS', 'ult'],
  },
};

describe.each([
  ['Doge', doge, false],
  ['Swole Doge', swole, true],
] as const)('%s', (_name, routes, form) => {
  test.each(Object.keys(routes))('%s: chỉ giữ nút cũng ra trọn combo, đỡ suốt cũng không thoát', (name) => {
    for (const foe of characterIds) {
      const r = hold(routes[name]!.script, foe, form);
      expect(r, `đánh ${foe}`).toEqual({ began: routes[name]!.steps, landed: routes[name]!.steps, escaped: false });
    }
  });

  const combo = (steps: ComboStep[]): Combo => ({ name: steps.join(' '), bars: 0, steps, ...(form ? { form: true } : {}) });
  const links = (steps: ComboStep[]) =>
    characterIds.every((foe) => {
      const r = ideal('doge', foe, combo(steps));
      return !r.missed && !r.escaped && JSON.stringify(same(r.moves)) === JSON.stringify(same(steps));
    });
  test.each(['neutralS', 'forwardS', 'upS', 'downS'] as const)('J J J rồi %s: chiêu dưới đất nào cũng nối được', (skill) => {
    expect(links(['j1', 'j2', 'j3', skill, ...(skill === 'neutralS' ? (['extra'] as const) : [])])).toBe(true);
  });
  test('chiêu nào trúng cũng nối được ít nhất hai chiêu khác', () => {
    const starts: Partial<Record<MoveId, ComboStep[]>> = {
      neutralS: ['neutralS', 'extra'],
      forwardS: ['forwardS'],
      upS: ['upS', 'extra2'],
      downS: ['downS'],
    };
    for (const [from, opening] of Object.entries(starts)) {
      const next = (['neutralS', 'forwardS', 'upS', 'downS', 'launch'] as const).filter((x) => x !== from);
      const ok = next.filter((x) =>
        links(['j1', 'j2', ...opening, ...(x === 'neutralS' ? (['neutralS', 'extra'] as const) : [x])]),
      );
      expect(ok.length, `${from} nối được ${ok.join(', ')}`).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('máy đánh nhau', () => {
  test('dash nhiều lượt: đổi chiều đúng từng lượt, hụt thì về đúng chỗ của lượt lẻ, người chơi bên phải y như soi gương', () => {
    const left = fight('doge', 'gigachad', { gap: 400 }),
      right = fight('gigachad', 'doge', { gap: 400 });
    const sum = left.fighters[0].x + right.fighters[1].x;
    run(left, 1, RIGHT | SKILL);
    run(right, 1, 0, LEFT | SKILL);
    const faces: number[] = [];
    for (let n = 0; n < 60; n++) {
      run(left, 1);
      run(right, 1);
      const [a, b] = [left.fighters[0], right.fighters[1]];
      expect([b.x, b.facing]).toEqual([sum - a.x, -a.facing]);
      if (faces.at(-1) !== a.facing) faces.push(a.facing);
    }
    expect(faces).toEqual([1, -1, 1, -1, 1]);
  });
  test('Fetch! bấm trễ sau khi xương đã trúng: hiện ra sát đối thủ chứ không ở tận cuối đường bay', () => {
    const s = fight('doge', 'gigachad', { gap: 60 });
    run(s, 1, SKILL);
    run(s, 32);
    expect(s.fighters[1].action).toBe('hitstun');
    run(s, 1, SKILL);
    const e = run(s, 8);
    expect(e.some((x) => x.type === 'hit' && x.move === 'extra')).toBe(true);
    expect(Math.abs(s.fighters[0].x - s.fighters[1].x)).toBeLessThanOrEqual(6000);
  });
});

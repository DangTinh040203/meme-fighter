import { expect, test } from 'vitest';
import { Btn, cloneState, createMatch, hashState, step } from '../src/index.ts';
import type { CharacterId, GameEventType, GameState } from '../src/index.ts';
import { fight, rng } from './helpers.ts';
import type { FightOptions } from './helpers.ts';
const { LEFT, RIGHT, UP, DOWN, LIGHT, HEAVY, SPECIAL } = Btn;
const SUPER = HEAVY | SPECIAL;
const flip = (i: number) => (i & ~3) | ((i & 1) << 1) | ((i & 2) >> 1);

type Script = [frames: number, p1: number, p2: number][];
const scenes: [name: string, p1: CharacterId, p2: CharacterId, start: FightOptions, script: Script, must: GameEventType][] = [
  [
    'phản đòn',
    'gigachad',
    'doge',
    { gap: 45 },
    [
      [1, 0, HEAVY],
      [3, 0, 0],
      [1, DOWN | SPECIAL, 0],
    ],
    'counter',
  ],
  [
    'giáp',
    'gigachad',
    'doge',
    { gap: 120 },
    [
      [1, 0, SPECIAL],
      [14, 0, 0],
      [1, SPECIAL, 0],
    ],
    'armor',
  ],
  ['túm', 'gigachad', 'doge', { gap: 50 }, [[1, RIGHT | SPECIAL, 0]], 'grab'],
  ['hai bên cùng túm', 'gigachad', 'gigachad', { gap: 50 }, [[1, RIGHT | SPECIAL, LEFT | SPECIAL]], 'moveStart'],
  ['Gigachad Mode', 'gigachad', 'doge', { gap: 60, meter: [1000, 0] }, [[1, SUPER, 0]], 'cinematicEnd'],
  ['mưa Dogecoin', 'doge', 'gigachad', { gap: 300, meter: [1000, 0] }, [[1, SUPER, 0]], 'hit'],
  ['đạn chạm đạn', 'doge', 'gigachad', { gap: 200 }, [[1, SPECIAL, SPECIAL]], 'projectileClash'],
  ['cùng ra tuyệt chiêu', 'doge', 'gigachad', { gap: 60, meter: [1000, 1000] }, [[1, SUPER, SUPER]], 'superFreeze'],
];
test.each(scenes)('%s: tua lại 8 khung ở mọi thời điểm đều ra như cũ', (_name, p1, p2, start, script, must) => {
  const s = fight(p1, p2, start);
  const past: { copy: GameState; input: readonly [number, number] }[] = [],
    seen = new Set<string>();
  for (const [frames, a, b] of [...script, [220, 0, 0]] as Script)
    for (let i = 0; i < frames; i++) {
      past.push({ copy: cloneState(s), input: [a, b] });
      if (past.length > 8) past.shift();
      step(s, a, b);
      for (const e of s.events) seen.add(e.type);
      const again = cloneState(past[0]!.copy);
      for (const p of past) step(again, ...p.input);
      expect(hashState(again), `khung ${s.frame}`).toBe(hashState(s));
    }
  expect([...seen]).toContain(must);
});

test('hai bên bấm đối xứng thì trận đối xứng, với đủ 28 đòn', () => {
  const KEYS = [
    0,
    RIGHT,
    RIGHT,
    RIGHT,
    LEFT,
    UP | RIGHT,
    DOWN,
    LIGHT,
    HEAVY,
    DOWN | HEAVY,
    SPECIAL,
    RIGHT | SPECIAL,
    UP | SPECIAL,
    DOWN | SPECIAL,
    SUPER,
    DOWN | LIGHT,
  ];
  const started = new Set<string>();
  for (const c of ['doge', 'gigachad'] as const)
    for (let seed = 1; seed <= 4; seed++) {
      const s = createMatch(c, c, { infiniteTime: true, autoRefill: true }),
        r = rng(seed * 977);
      for (let i = 0, a = 0; i < 4000; i++) {
        if (r() % 8 === 0) a = KEYS[r() % 16]!;
        if (i % 500 < 60) a = i % 8 < 3 ? LIGHT : 0; // đoạn bấm J liên tục, để ra đủ chuỗi J J J
        step(s, a, flip(a));
        for (const e of s.events) if (e.type === 'moveStart') started.add(`${c} ${e.move}`);
        const [p, q] = s.fighters.map((f, k) => [k === 0 ? f.x : 64000 - f.x, f.y, f.hp, f.meter, f.action]);
        expect(p, `${c}, seed ${seed}, khung ${i}`).toEqual(q);
      }
    }
  expect(started.size).toBe(28);
});

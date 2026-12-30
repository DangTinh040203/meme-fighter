import { expect, test } from 'vitest';
import { Btn, METER_MAX, characters, forms, cloneState, createMatch, hashState, step } from '../src/index.ts';
import type { CharacterId, GameEventType, GameState, MoveId } from '../src/index.ts';
import { fight, rng } from './helpers.ts';
import type { FightOptions } from './helpers.ts';
const { LEFT, RIGHT, UP, DOWN, ATTACK, JUMP, SKILL, DASH } = Btn;
const SUPER = Btn.DOWN | Btn.SUPER; // đại chiêu 3 vạch
const flip = (i: number) => (i & ~3) | ((i & 1) << 1) | ((i & 2) >> 1);

type Script = [frames: number, p1: number, p2: number][];
const scenes: [name: string, p1: CharacterId, p2: CharacterId, start: FightOptions, script: Script, must: GameEventType][] = [
  [
    'combo trên không',
    'doge',
    'gigachad',
    { gap: 42 },
    [
      [1, UP | ATTACK, 0],
      [16, 0, 0],
      [1, JUMP, 0],
      [4, 0, 0],
      [1, ATTACK, 0],
    ],
    'hit',
  ],
  [
    'lướt áp sát',
    'doge',
    'gigachad',
    { gap: 200 },
    [
      [1, DOWN | DASH, 0],
      [6, 0, 0],
      [1, ATTACK, DASH],
    ],
    'dash',
  ],
  [
    'phản đòn',
    'gigachad',
    'doge',
    { gap: 45 },
    [
      [1, 0, UP | ATTACK],
      [3, 0, 0],
      [1, DOWN | SKILL, 0],
    ],
    'counter',
  ],
  [
    'giáp',
    'gigachad',
    'doge',
    { gap: 120 },
    [
      [1, 0, SKILL],
      [4, 0, 0],
      [1, SKILL, 0],
    ],
    'armor',
  ],
  ['túm', 'gigachad', 'doge', { gap: 50 }, [[1, RIGHT | SKILL, 0]], 'grab'],
  ['hai bên cùng túm', 'gigachad', 'gigachad', { gap: 50 }, [[1, RIGHT | SKILL, LEFT | SKILL]], 'moveStart'],
  ['Gigachad Mode', 'gigachad', 'doge', { gap: 60, meter: [METER_MAX, 0] }, [[1, SUPER, 0]], 'cinematicEnd'],
  ['BAY LÊN TRĂNG', 'doge', 'gigachad', { gap: 80, meter: [METER_MAX, 0] }, [[1, SUPER, 0]], 'cinematicEnd'],
  ['GỒNG', 'doge', 'gigachad', { gap: 110, meter: [METER_MAX, 0] }, [[1, Btn.SUPER, 0]], 'hit'],
  ['Safecracker đoán mật khẩu', 'locksmith', 'doge', { gap: 60, meter: [METER_MAX, 0] }, [[1, SUPER, 0]], 'cinematicEnd'],
  ['Safecracker cạy liên hoàn', 'locksmith', 'gigachad', { gap: 80, meter: [METER_MAX, 0] }, [[1, Btn.SUPER, 0]], 'hit'],
  ['đạn chạm đạn', 'doge', 'doge', { gap: 200 }, [[1, SKILL, SKILL]], 'projectileClash'],
  ['cùng ra tuyệt chiêu', 'doge', 'gigachad', { gap: 60, meter: [METER_MAX, METER_MAX] }, [[1, SUPER, SUPER]], 'superFreeze'],
];
test.each(scenes)('%s: tua lại 8 khung ở mọi thời điểm đều ra như cũ', (_name, p1, p2, start, script, must) => {
  const s = fight(p1, p2, start);
  const past: { copy: GameState; input: readonly [number, number] }[] = [],
    seen = new Set<string>();
  for (const [frames, a, b] of [...script, [720, 0, 0]] as Script)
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

test('hai bên bấm đối xứng thì trận đối xứng, với đủ mọi đòn ra được', () => {
  const KEYS = [
    0,
    RIGHT,
    RIGHT,
    RIGHT,
    LEFT,
    JUMP | RIGHT,
    DOWN,
    DASH,
    UP | ATTACK,
    DOWN | ATTACK,
    SKILL,
    RIGHT | SKILL,
    UP | SKILL,
    DOWN | SKILL,
    SUPER,
    Btn.SUPER,
    Btn.BURST,
    RIGHT | ATTACK,
    JUMP,
    UP | Btn.SUPER,
    ATTACK | JUMP,
  ];
  const started = new Set<string>();
  for (const c of ['doge', 'gigachad', 'locksmith', 'oiia', 'cocky'] as const)
    for (let seed = 1; seed <= (c === 'gigachad' ? 8 : 4); seed++) { // đô vật ăn đòn được, nên cần thêm trận mới tới lúc bấm O
      const s = createMatch(c, c, { infiniteTime: true, autoRefill: true }),
        r = rng(seed * 977);
      for (let i = 0, a = 0; i < 4000; i++) {
        if (r() % 8 === 0) a = KEYS[r() % KEYS.length]!;
        if (i % 500 < 60) a = i % 8 < 3 ? ATTACK : 0; // đoạn bấm J liên tục, để ra đủ chuỗi J J J J
        if (i % 500 >= 50 && i % 500 < 70) a = i % 4 < 2 ? Btn.BURST : 0; // đang ăn đòn của chuỗi đó thì thoát
        if (i % 500 >= 100 && i % 500 < 170) a = i % 500 < 103 ? JUMP : i % 8 < 3 ? ATTACK : 0; // và chuỗi trên không
        if (i % 500 >= 200 && i % 500 < 230) a = i % 500 < 203 ? DASH : i % 500 < 208 ? ATTACK : 0;
        if (i % 500 >= 300 && i % 500 < 345) a = i % 500 < 303 ? DOWN | DASH : i % 500 === 330 || i % 500 === 340 ? RIGHT | ATTACK : 0; // áp sát rồi vật
        if (i % 500 >= 400 && i % 500 < 450) a = i % 500 < 403 ? UP | SKILL : i % 8 < 3 ? SKILL : 0; // W + U rồi bấm U tiếp
        if (i % 500 >= 450 && i % 500 < 495) a = i % 500 < 453 ? DOWN | SKILL : i % 8 < 3 ? SKILL : 0; // S + U rồi bấm U tiếp
        step(s, a, flip(a));
        for (const e of s.events) if (e.type === 'moveStart') started.add(`${c} ${e.move}`);
        const [p, q] = s.fighters.map((f, k) => [k === 0 ? f.x : 64000 - f.x, f.y, f.hp, f.meter, f.action]);
        expect(p, `${c}, seed ${seed}, khung ${i}`).toEqual(q);
      }
    }
  const all = (['doge', 'gigachad', 'locksmith', 'oiia', 'cocky'] as const).flatMap((c) => Object.keys(characters[c].moves).map((m) => `${c} ${m}`));
  // hai người cùng ra một đòn thì cùng dính đòn, nên đòn hai đòi phải trúng (`onHit`) hiếm khi ra ở đây: các test khác lo phần đó
  const reachable = (m: string) => {
    const [c, id] = m.split(' ') as [CharacterId, MoveId];
    if (id === 'transform') return !!forms[c];
    if (id === 'j5' || (id === 'j4' && characters[c].chain)) return characters[c].chain?.includes(id) ?? false;
    if (id !== 'extra' && id !== 'extra2') return true;
    return Object.values(characters[c].moves).some((d) => d.behaviors.some((b) => b.type === 'followUp' && !b.onHit && (b.into ?? 'extra') === id));
  };
  expect(all.filter((m) => reachable(m) && !started.has(m))).toEqual([]);
});

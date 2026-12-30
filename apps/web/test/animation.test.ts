// apps/web/test/animation.test.ts
import { expect, test } from 'vitest';
import { characterIds, characters, createMatch, hitRect } from '@meme/sim';
import type { CharacterId, FighterState, GameState, MoveId } from '@meme/sim';
import { lookOf, pick, poseAt, spriteAt } from '../src/render/animation.ts';
import type { ActionClip, CharacterArt, Clip } from '../src/render/animation.ts';

const poses: string[] = [],
  clip = (...names: string[]): Clip => ({ poses: names.map((n) => poses.push(n) - 1) }),
  moveIds = Object.keys(characters.doge.moves) as MoveId[];
const actions: ActionClip[] = [
  'idle',
  'run',
  'dash',
  'dizzy',
  'guard',
  'prejump',
  'jump',
  'hitstun',
  'blockstun',
  'falling',
  'knockdown',
  'grabbed',
  'ko',
  'win',
];
const art: CharacterArt = {
  cell: { w: 9, h: 9, x: 4, y: 8 },
  frames: [],
  poses,
  actions: {
    ...(Object.fromEntries(actions.map((a) => [a, clip(a)])) as Record<ActionClip, Clip>),
    idle: { ...clip('idle', 'idle2'), each: 20 },
    jump: clip('up', 'down'),
    dash: clip('flat', 'rise', 'dive'),
  },
  moves: Object.fromEntries(
    moveIds.map((m) => [m, { startup: clip('startup'), active: clip('active'), recovery: clip('recovery') }]),
  ) as CharacterArt['moves'],
};
Object.assign(art.moves.forwardS, {
  hold: clip('hug', 'lift', 'slam'),
  victim: [
    { x: 30, y: 38, angle: 0 },
    { x: 3, y: 122, angle: 90 },
    { x: 42, y: 34, angle: 180 },
  ],
});
Object.assign(art.moves.downS, { hit: clip('slap') });
const arts = { doge: art, gigachad: art, locksmith: art, oiia: art, cocky: art },
  name = (s: GameState, i: 0 | 1 = 0) => poses[poseAt(art, s, i)]!;
const scene = (
  a: CharacterId,
  b: CharacterId,
  one: Partial<FighterState>,
  two: Partial<FighterState> = {},
  more: Partial<GameState> = {},
) => {
  const s = Object.assign(createMatch(a, b), { phase: 'fight' }, more);
  Object.assign(s.fighters[0], one);
  Object.assign(s.fighters[1], two);
  return s;
};

test('chia đều các dáng cho cả đoạn; có each thì lặp vòng', () => {
  expect([0, 1, 2, 3, 4, 5, 6, 7].map((k) => pick({ poses: [5, 6, 7] }, k, 8))).toEqual([5, 5, 5, 6, 6, 6, 7, 7]);
  expect([0, 2, 3, 5, 6].map((k) => pick({ poses: [5, 6], each: 3 }, k, 99))).toEqual([5, 5, 6, 6, 5]);
});
test.each(characterIds.flatMap((c) => moveIds.map((m) => [c, m] as const)))(
  '%s %s: đà, ra đòn, thu dài đúng theo sim',
  (c, m) => {
    const d = characters[c].moves[m],
      end = d.startup + d.active + d.recovery,
      count: Record<string, number> = { startup: 0, active: 0, recovery: 0 };
    for (let k = 1; k <= end; k++) {
      const s = scene(c, 'doge', { action: 'move', move: m, actionFrame: k, moveEnd: end }),
        now = name(s);
      count[now]!++;
      if (hitRect(s.fighters[0])) expect(now, `khung ${k}`).toBe('active');
    }
    expect(count).toEqual({ startup: d.startup, active: d.active, recovery: d.recovery });
  },
);
test('đang giữ người: ba dáng chia đều 28 khung, nạn nhân đi theo bảng, quay mặt trái thì lật lại', () => {
  const at = (holdLeft: number, facing: 1 | -1 = 1) =>
    scene(
      'gigachad',
      'doge',
      { action: 'move', move: 'forwardS', actionFrame: 7, contact: 'hit', holdLeft, facing, x: 30000 },
      { action: 'grabbed', x: 34000 },
    );
  expect([28, 19, 18, 10, 9, 1].map((h) => name(at(h)))).toEqual(['hug', 'hug', 'lift', 'lift', 'slam', 'slam']);
  expect([at(28), at(15), at(5), at(15, -1)].map((s) => spriteAt(arts, s, 1))).toMatchObject([
    { x: 330, y: 2, angle: 0 },
    { x: 267, y: 122, angle: 90 },
    { x: 342, y: 70, angle: 180 },
    { x: 333, y: 122, angle: -90 },
  ]);
});
test('phản đòn trúng, nhảy, lướt, intro, thắng thua', () => {
  expect(name(scene('gigachad', 'doge', { action: 'move', move: 'downS', actionFrame: 26, moveEnd: 38, contact: 'hit' }))).toBe(
    'slap',
  );
  expect([300, 0, -300].map((vy) => name(scene('doge', 'doge', { action: 'jump', vy, y: 5000 })))).toEqual([
    'up',
    'down',
    'down',
  ]);
  expect([0, 600, -1900].map((vy) => name(scene('doge', 'doge', { action: 'dash', vy })))).toEqual(['flat', 'rise', 'dive']);
  expect([0, 25].map((phaseFrame) => name(scene('doge', 'doge', {}, {}, { phase: 'intro', phaseFrame })))).toEqual([
    'idle',
    'idle2',
  ]);
  const end = scene('doge', 'gigachad', {}, { action: 'ko' }, { phase: 'roundEnd', roundWinner: 0 });
  expect([name(end), name(end, 1)]).toEqual(['win', 'ko']);
});
test('loé trắng theo độ nặng của đòn, toạ độ tròn 0,5 px, đấu gương thì người 2 đổi bộ ảnh', () => {
  const hit = (hitstop: number, actionFrame: number) =>
    spriteAt(arts, scene('doge', 'doge', {}, { action: 'hitstun', actionFrame, x: 40026, facing: -1 }, { hitstop }), 1);
  expect([hit(8, 0), hit(4, 0), hit(8, 1)].map((v) => v.flash)).toEqual([true, false, false]);
  expect(hit(8, 0)).toMatchObject({ x: 400.5, y: 0, flip: -1 });
  const looks = (a: CharacterId, b: CharacterId) => ([0, 1] as const).map((i) => lookOf(createMatch(a, b), i));
  expect([looks('doge', 'doge'), looks('gigachad', 'gigachad'), looks('gigachad', 'doge')]).toEqual([
    ['doge', 'doge-p2'],
    ['gigachad', 'gigachad-p2'],
    ['gigachad', 'doge'],
  ]);
});
test('hết choáng thì êm dần về dáng đứng; vừa trúng đòn hoặc đang bay thì chưa', () => {
  const back = { ...art, actions: { ...art.actions, hitstun: { poses: [0], out: [7, 8, 9] } } };
  const at = (stun: number, more: Partial<FighterState> = {}) =>
    poseAt(back, scene('doge', 'doge', { action: 'hitstun', actionFrame: 12, stun, ...more }), 0);
  expect([4, 3, 2, 1, 0].map((n) => at(n))).toEqual([0, 0, 7, 8, 9]);
  expect([at(1, { actionFrame: 0 }), at(1, { y: 3000 })]).toEqual([0, 0]);
});
test('lướt: hai khung đầu còn đang vào dáng, sau đó giữ dáng chính của đúng hướng', () => {
  const dash = { ...art, actions: { ...art.actions, dash: { poses: [0, 1, 2, 3, 4, 5, 6, 7, 8] } } };
  const at = (actionFrame: number, vy: number) => poseAt(dash, scene('doge', 'doge', { action: 'dash', actionFrame, vy }), 0);
  expect([at(1, 0), at(2, 0), at(9, 0), at(1, 600), at(9, 600), at(9, -900)]).toEqual([0, 1, 2, 3, 5, 8]);
});

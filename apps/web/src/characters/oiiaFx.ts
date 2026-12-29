import { frames } from '../render/moveFx.ts';
import type { MoveFx, MoveFxTable } from '../render/moveFx.ts';
const HIT = frames('hit', 5),
  RING = frames('ring'),
  SMASH = frames('smash'),
  CRACK = frames('crack'),
  STEP = frames('step'),
  STREAK = frames('streak'),
  SMOKE = frames('smoke'),
  BLAZE = frames('blaze'),
  FIRE = frames('fire'),
  SHOUT = frames('shout'),
  WHIRL = Array.from({ length: 8 }, (_, i) => `spin${i}`);
type Change = Partial<MoveFx>;
const step = (at: number, x: number, vx = 0, scale = 1): MoveFx => ({
  at,
  frames: 16,
  sprites: STEP,
  x,
  y: -2,
  vx,
  scale,
  scaleTo: scale * 1.3,
  fade: true,
  behind: true,
});
const streak = (at: number, long: number, y = 40, scale = 1, x = -46): MoveFx => ({
  at,
  frames: long,
  sprites: STREAK,
  x,
  y,
  scale,
  follow: true,
  behind: true,
});
const ring = (at: number, x: number, y: number, scale = 0.8, shake = 0): MoveFx => ({
  at,
  frames: 14,
  sprites: RING,
  x,
  y,
  scale,
  scaleTo: scale * 1.6,
  fade: true,
  ...(shake ? { shake } : {}),
});
/** làn khói lúc phân thân hiện ra hoặc biến mất */
const poof = (at: number, x: number, y = 0, scale = 0.6): MoveFx => ({
  at,
  frames: 16,
  sprites: SMOKE,
  x,
  y,
  scale,
  scaleTo: scale * 1.25,
  fade: true,
});
/** một phân thân: chính con mèo, làm động tác của mình rồi tan thành khói */
const clone = (at: number, long: number, sprites: readonly string[], x: number, y: number, change: Change = {}): MoveFx => ({
  at,
  frames: long,
  sprites,
  self: true,
  x,
  y,
  behind: true,
  ...change,
});
/** quả cầu xoáy, xoay hết vòng trong 12 khung */
const orb = (at: number, long: number, x: number, y: number, scale: number, change: Change = {}): MoveFx => ({
  at,
  frames: long,
  sprites: frames('orb'),
  each: 2,
  x,
  y,
  scale,
  follow: true,
  ...change,
});
const gold = (fx: MoveFx): MoveFx => ({
  ...fx,
  sprites: fx.sprites.map((n) => n.replace(/^orb/, 'goldOrb').replace(/^dome/, 'goldDome')),
});
const dome = (at: number, long: number, x: number, scale: number, shake = 0): MoveFx => ({
  at,
  frames: long,
  sprites: frames('dome'),
  x,
  y: -6,
  scale,
  ground: true,
  ...(shake ? { shake, sfx: 'boom' as const } : {}),
});
/** tiếng thét hình nón từ miệng */
const shout = (at: number, long: number, x: number, y: number, scale: number): MoveFx => ({
  at,
  frames: long,
  sprites: SHOUT,
  x,
  y,
  scale,
  follow: true,
});
/** phân thân chạy ngược lại, kẹp đối thủ ở giữa */
const pincer: readonly MoveFx[] = [
  poof(4, 128),
  clone(5, 15, ['fly0', 'fly1', 'fly2', 'clap'], 128, 0, {
    back: true,
    vx: -5,
    follow: true,
  }),
  streak(6, 12, 38, 0.8),
  ring(11, 40, 40, 0.6),
  poof(20, 58),
];
/** mèo rơi như mưa: [chỗ rơi, rơi lúc nào] */
const RAIN: readonly (readonly [x: number, at: number])[] = [
  [70, 8],
  [-60, 13],
  [130, 18],
  [20, 25],
  [-120, 30],
  [95, 36],
  [170, 41],
  [-30, 47],
  [55, 53],
  [120, 59],
];
const cats: readonly MoveFx[] = [
  // hai con đứng xoay hai bên, còn lại rơi xuống
  ...[-62, 62].flatMap((x) => [poof(4, x), clone(6, 62, WHIRL, x, 0, { each: 3 }), poof(67, x)]),
  ...RAIN.flatMap(([x, at], k) => [
    clone(at, 12, k % 2 ? ['drill1'] : ['smash0', 'smash1'], x, 156, {
      vy: -13,
      behind: false,
    }),
    orb(at + 9, 12, x, 26, 0.55, { follow: false, scaleTo: 0.9, fade: true }),
    ...(k % 2 ? [poof(at + 11, x, 0, 0.5)] : [step(at + 11, x)]),
  ]),
];
export const oiiaFx: MoveFxTable = {
  j1: [step(3, 10, 0.4, 0.6)],
  j2: [step(4, 12, 0.6, 0.7)],
  j3: [streak(4, 8, 16, 0.6), step(6, 24, 1.2, 0.8), step(12, 34, 1.4, 0.7)],
  j4: [step(9, 6, -0.6, 0.8), { ...ring(10, 74, 40, 0.45), follow: true }],
  launch: [poof(7, 40, 0, 0.7)],
  sweep: [orb(8, 13, 14, -6, 0.5), step(20, 0, 0, 1.2)],
  dashJ: [streak(3, 12, 40, 0.9), step(6, 4, -0.8), { ...ring(8, 56, 40, 0.45), follow: true }],
  airJ: [
    {
      at: 5,
      frames: 10,
      sprites: HIT,
      x: 44,
      y: 34,
      scale: 0.4,
      scaleTo: 0.6,
      follow: true,
    },
  ],
  airJ2: [{ ...ring(7, 34, 20, 0.5), follow: true }],
  neutralS: pincer,
  forwardS: pincer,
  upS: [orb(3, 20, 42, 50, 0.58), step(6, 0, -0.6), streak(8, 12, 10, 0.7, -14)],
  extra2: [
    poof(2, -34, 6, 0.5),
    clone(3, 18, ['orb0', 'orb2', 'orbHit', 'orbUp'], -34, 6, { follow: true }),
    orb(4, 14, 46, 32, 0.85, { scaleTo: 1.1 }),
    ring(11, 46, 30, 1, 4),
    poof(21, -34, 6, 0.5),
  ],
  downS: [shout(8, 9, 60, 44, 0.72), shout(14, 12, 64, 44, 0.86)],
  extra: [
    { ...shout(10, 18, 84, 42, 1.05), follow: false },
    poof(4, -34),
    clone(5, 26, ['roar', 'roar2'], -34, 0, { each: 3 }),
    step(10, -6, -1, 1.1),
    poof(30, -34),
  ],
  airS: [orb(4, 6, 14, 38, 0.3), ring(9, 26, 22, 0.4)],
  // hai con cùng nâng quả cầu to dần trên đầu rồi nện xuống
  support: [
    poof(2, -40),
    clone(4, 14, ['lift0', 'lift1'], -40, 0),
    orb(3, 22, 0, 104, 0.35, { scaleTo: 1.35 }),
    poof(18, -40),
    orb(25, 9, 36, 40, 1.4, { scaleTo: 1.6 }),
    {
      at: 31,
      frames: 20,
      sprites: CRACK,
      x: 34,
      y: 2,
      scale: 1,
      ground: true,
      fade: true,
      behind: true,
      shake: 7,
      sfx: 'boom',
    },
    { ...ring(31, 36, 30, 1.2), ground: true },
  ],
  transform: [step(2, 0, 0, 1.2), orb(3, 10, 0, 42, 0.4, { scaleTo: 1.4, behind: true })],
  throwJ: [step(4, 14, 0.5)],
  burst: [poof(2, 0, 0, 1.1), poof(3, -40, 0, 0.7), poof(3, 40, 0, 0.7), ring(3, 0, 44, 1, 4)],
  // hai phân thân đẩy lưng, cùng lao đi
  ult: [
    poof(3, -36),
    poof(5, -70),
    clone(5, 33, ['fly0', 'fly1', 'fly2'], -36, 0, { each: 4, follow: true }),
    clone(7, 31, ['fly2', 'fly0', 'fly1'], -70, 0, { each: 4, follow: true }),
    streak(10, 26, 40, 1.2, -90),
    orb(8, 28, 54, 42, 0.7, { scaleTo: 0.95 }),
    dome(35, 24, 56, 0.85, 8),
    poof(38, -36),
    poof(38, -70),
  ],
  airUlt: [
    { at: 2, frames: 9, sprites: ['spinner1'], x: 26, y: 78, scale: 0.3, scaleTo: 1.2, spin: 23, follow: true },
    ring(10, 28, 24, 0.9, 4),
  ],
  super: [...cats, dome(64, 26, 40, 1.35, 9)],
};
/** quả cầu vàng hai tay, hiện ra ở phía bên kia */
const blink = (scale: number, shake = 0): readonly MoveFx[] => [
  gold(orb(8, 14, 42, 42, scale, { scaleTo: scale * 1.2 })),
  ...(shake ? [ring(12, 40, 42, 1, shake)] : []),
];
/** Mèo vàng: quả cầu vàng, vòm vàng, đá lửa. Chiêu nào không ghi ở đây thì dùng lại của mèo thường. */
export const goldenFx: MoveFxTable = {
  neutralS: [gold(orb(3, 8, 28, 44, 0.25, { scaleTo: 0.55 })), ring(11, 34, 42, 0.5)],
  forwardS: [...pincer, gold(orb(9, 11, 36, 40, 0.7))],
  upS: blink(0.5),
  extra: blink(0.6),
  extra2: blink(0.85, 4),
  downS: [poof(9, 22), poof(18, 22), ring(4, 0, 50, 0.5)],
  airS: [{ at: 8, frames: 16, sprites: FIRE, x: 20, y: 18, scale: 0.9, follow: true }],
  support: [
    gold(orb(3, 22, 0, 108, 0.4, { scaleTo: 1.6 })),
    gold(orb(25, 10, 36, 44, 1.6, { scaleTo: 1.9 })),
    { ...gold(dome(31, 24, 34, 0.75, 8)) },
    {
      at: 31,
      frames: 20,
      sprites: CRACK,
      x: 34,
      y: 2,
      scale: 1.1,
      ground: true,
      fade: true,
      behind: true,
    },
  ],
  transform: [
    {
      at: 13,
      frames: 30,
      sprites: BLAZE,
      each: 4,
      x: 0,
      y: -4,
      scale: 1.2,
      follow: true,
      behind: true,
    },
    gold(orb(13, 18, 0, 44, 0.8, { scaleTo: 2.2, fade: true, behind: true })),
    ring(13, 0, 44, 1.4, 6),
  ],
  ult: [
    gold(orb(8, 22, 54, 42, 0.75, { scaleTo: 1.05 })),
    streak(10, 20, 40, 1.2, -60),
    { ...gold(dome(28, 40, 25, 1.05, 8)), follow: true },
    {
      at: 58,
      frames: 18,
      sprites: SMASH,
      x: 25,
      y: 50,
      scale: 1.4,
      scaleTo: 2,
      fade: true,
      follow: true,
      shake: 9,
    },
  ],
  airUlt: [
    { at: 2, frames: 9, sprites: ['goldSpinner1'], x: 26, y: 78, scale: 0.3, scaleTo: 1.2, spin: 23, follow: true },
    ring(10, 28, 24, 0.9, 4),
  ],
  super: [...cats.map(gold), gold(dome(64, 26, 40, 1.3, 9))],
};

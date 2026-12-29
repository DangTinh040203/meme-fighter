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
  SHOUT = frames('shout');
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
/** quả cầu gió: sợi gió chạy quanh mặt cầu (6 hình), cả quả thì tự quay, thêm một lớp cộng sáng cho lõi cháy lên */
const orb = (at: number, long: number, x: number, y: number, scale: number, change: Change = {}): readonly MoveFx[] => {
  const ball: MoveFx = { at, frames: long, sprites: frames('orb'), each: 2, x, y, scale, spin: 11, follow: true, ...change };
  return [ball, { ...ball, glow: true, alpha: 0.22, spin: -7, scale: scale * 1.1, scaleTo: (change.scaleTo ?? scale) * 1.1 }];
};
/** khí xoáy từ xung quanh hút vào lòng bàn tay thành một quả cầu nhỏ */
const gather = (at: number, long: number, x: number, y: number, scale: number, change: Change = {}): MoveFx => ({
  at,
  frames: long,
  sprites: frames('gather'),
  x,
  y,
  scale,
  spin: 9,
  follow: true,
  ...change,
});
/** cơn gió xoáy bung ra, dùng khi quả cầu vỡ hoặc lúc đá */
const whirl = (at: number, long: number, x: number, y: number, scale: number, change: Change = {}): MoveFx => ({
  at,
  frames: long,
  sprites: frames('windHit').slice(2),
  x,
  y,
  scale,
  scaleTo: scale * 1.5,
  spin: 12,
  fade: true,
  ...change,
});
const GOLD: readonly (readonly [RegExp, string])[] = [
  [/^orb/, 'goldOrb'],
  [/^dome/, 'goldDome'],
  [/^gather/, 'goldGather'],
  [/^windHit/, 'goldWindHit'],
];
const gold = (fx: MoveFx): MoveFx =>
  fx.self ? fx : { ...fx, sprites: fx.sprites.map((n) => GOLD.reduce((name, [from, to]) => name.replace(from, to), n)) };
const golden = (...list: readonly (MoveFx | readonly MoveFx[])[]): readonly MoveFx[] => list.flat().map(gold);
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
export const oiiaFx: MoveFxTable = {
  j1: [step(3, 10, 0.4, 0.6)],
  j2: [step(4, 12, 0.6, 0.7)],
  j3: [streak(4, 8, 16, 0.6), step(6, 24, 1.2, 0.8), step(12, 34, 1.4, 0.7)],
  j4: [step(9, 6, -0.6, 0.8), { ...ring(10, 74, 40, 0.45), follow: true }],
  launch: [poof(7, 40, 0, 0.7)],
  sweep: [...orb(8, 13, 14, -6, 0.5), step(20, 0, 0, 1.2)],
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
  upS: [gather(1, 5, 34, 44, 0.7), ...orb(5, 18, 42, 50, 0.5, { scaleTo: 0.66 }), step(6, 0, -0.6), streak(8, 12, 10, 0.7, -14)],
  extra2: [
    poof(2, -34, 6, 0.5),
    clone(3, 18, ['orb0', 'orb2', 'orbHit', 'orbUp'], -34, 6, { follow: true }),
    gather(1, 5, 40, 32, 0.9),
    ...orb(4, 14, 46, 32, 0.8, { scaleTo: 1.2 }),
    whirl(17, 16, 46, 32, 1.1, { follow: true }),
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
  airS: [gather(2, 7, 14, 38, 0.5), ring(9, 26, 22, 0.4)],
  // hai con cùng nâng quả cầu to dần trên đầu rồi nện xuống
  support: [
    poof(2, -40),
    clone(4, 14, ['lift0', 'lift1'], -40, 0),
    gather(1, 9, 0, 100, 1.3),
    ...orb(6, 19, 0, 104, 0.4, { scaleTo: 1.45 }),
    poof(18, -40),
    ...orb(25, 9, 36, 40, 1.45, { scaleTo: 1.7 }),
    whirl(32, 20, 36, 40, 1.5),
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
  transform: [step(2, 0, 0, 1.2), gather(1, 13, 0, 42, 1.3, { behind: true })],
  throwJ: [step(4, 14, 0.5)],
  burst: [poof(2, 0, 0, 1.1), poof(3, -40, 0, 0.7), poof(3, 40, 0, 0.7), ring(3, 0, 44, 1, 4)],
  // hai phân thân đẩy lưng, cùng lao đi
  ult: [
    poof(3, -36),
    poof(5, -70),
    clone(5, 33, ['fly0', 'fly1', 'fly2'], -36, 0, { each: 4, follow: true }),
    clone(7, 31, ['fly2', 'fly0', 'fly1'], -70, 0, { each: 4, follow: true }),
    streak(10, 26, 40, 1.2, -90),
    gather(2, 7, 40, 42, 1),
    ...orb(8, 28, 54, 42, 0.7, { scaleTo: 1.05 }),
    dome(35, 24, 56, 0.85, 8),
    poof(38, -36),
    poof(38, -70),
  ],
  airUlt: [
    { at: 2, frames: 9, sprites: ['spinner1'], x: 26, y: 78, scale: 0.3, scaleTo: 1.2, spin: 23, follow: true },
    { ...ring(10, 28, 24, 0.9, 4), sfx: 'whoosh' },
  ],
  // cảnh phim nối ngay sau cú này
  super: [gather(1, 9, 20, 44, 1.6), ...orb(5, 12, 34, 44, 0.6, { scaleTo: 1 })],
};
/** quả cầu vàng hai tay, hiện ra ở phía bên kia */
const blink = (scale: number, shake = 0): readonly MoveFx[] => [
  ...golden(gather(1, 7, 10, 42, scale * 1.2), orb(8, 14, 42, 42, scale, { scaleTo: scale * 1.25 })),
  ...(shake ? [ring(12, 40, 42, 1, shake)] : []),
];
/** Mèo vàng: quả cầu vàng, vòm vàng, đá lửa. Chiêu nào không ghi ở đây thì dùng lại của mèo thường. */
export const goldenFx: MoveFxTable = {
  neutralS: [...golden(gather(2, 9, 28, 44, 0.7)), ring(11, 34, 42, 0.5)],
  forwardS: [...pincer, ...golden(orb(9, 11, 36, 40, 0.75))],
  // cú đá thẳng lên trời: gió xoáy quanh bàn chân, bụi tung dưới đất
  launch: [
    step(5, 0, 0, 1.4),
    ...golden(whirl(6, 16, 16, 74, 0.55, { follow: true })),
    { ...ring(6, 14, 70, 0.6, 2), follow: true },
    streak(8, 12, 6, 0.9, -8),
  ],
  upS: blink(0.5),
  extra: blink(0.6),
  extra2: blink(0.85, 4),
  downS: [poof(9, 22), poof(18, 22), ring(4, 0, 50, 0.5)],
  // khoan trên trời: cầu vàng to dần trong tay, nhịp chót thì vỡ tung
  airS: [
    ...golden(gather(1, 5, 24, 40, 0.8), orb(5, 25, 40, 40, 0.75, { scaleTo: 1.15 }), whirl(27, 18, 44, 36, 1.2, { follow: true })),
    { ...ring(8, 40, 40, 0.5), follow: true },
    { ...ring(16, 40, 40, 0.6), follow: true },
    ring(27, 44, 36, 1.1, 6),
  ],
  support: [
    ...golden(gather(1, 9, 0, 104, 1.5), orb(6, 19, 0, 108, 0.5, { scaleTo: 1.7 }), orb(25, 10, 36, 44, 1.7, { scaleTo: 2 }), whirl(32, 20, 36, 44, 1.7)),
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
    ...golden(gather(1, 13, 0, 44, 1.5, { behind: true }), whirl(13, 24, 0, 44, 1.6, { behind: true })),
    ring(13, 0, 44, 1.4, 6),
  ],
  ult: [
    ...golden(gather(2, 7, 40, 42, 1), orb(8, 22, 54, 42, 0.8, { scaleTo: 1.15 })),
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
    { ...ring(10, 28, 24, 0.9, 4), sfx: 'whoosh' },
  ],
  super: golden(gather(1, 9, 20, 44, 1.6), orb(5, 12, 34, 44, 0.6, { scaleTo: 1 })),
};

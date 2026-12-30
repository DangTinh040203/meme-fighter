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
/** ba vệt móng vuốt vàng xé ngang */
const claw = (at: number, x: number, y: number, scale: number, change: Change = {}): MoveFx => ({
  at,
  frames: 13,
  sprites: frames('goldClaw'),
  x,
  y,
  scale,
  follow: true,
  ...change,
});
const halo = (at: number, x: number, y: number, scale: number, change: Change = {}): MoveFx => ({
  at,
  frames: 16,
  sprites: frames('goldRing'),
  x,
  y,
  scale,
  ground: true,
  ...change,
});
/** luồng nắng: một tấm phủ từ tay tới hết màn hình, thêm một lớp cộng sáng */
const sunbeam = (at: number, long: number): readonly MoveFx[] => {
  const beam: MoveFx = { at, frames: long, sprites: frames('sunbeam'), each: 3, x: 352, y: 46, scale: 2.05, follow: true };
  return [
    { ...beam, behind: true },
    { ...beam, glow: true, alpha: 0.3, scale: 2.2 },
  ];
};
/** Mèo vàng: móng vuốt, sao băng, vòng gió và quả cầu vàng. Chỉ những chiêu không ghi ở đây mới dùng lại của mèo thường. */
export const goldenFx: MoveFxTable = {
  j1: [claw(4, 36, 42, 0.62, { angle: -14 })],
  j2: [step(4, 0, 0, 0.9), claw(6, 34, 44, 0.7, { angle: 160 })],
  j3: [claw(6, 38, 42, 0.8, { angle: 30 }), claw(10, 42, 42, 0.95, { angle: -30 })],
  j4: [streak(7, 15, 34, 1.1, -60), ...golden(orb(8, 13, 30, 36, 0.62, { scaleTo: 0.8, alpha: 0.7 })), claw(18, 52, 36, 0.8)],
  j5: [step(9, 10, 0.5, 1.2), claw(9, 38, 44, 1, { angle: 62 }), halo(11, 34, 6, 0.75), ring(11, 34, 12, 0.6, 3)],
  sweep: [halo(6, 0, 14, 0.85, { frames: 9 }), halo(10, 0, 16, 1, { frames: 10 }), halo(14, 0, 14, 1.1)],
  dashJ: [streak(4, 13, 36, 1.2, -56), claw(5, 30, 38, 0.8), claw(10, 30, 38, 0.9, { angle: 180 })],
  airJ: [claw(4, 32, 28, 0.66, { angle: 24 })],
  airJ2: [claw(6, 28, 14, 0.85, { angle: 74 }), { ...ring(7, 26, 8, 0.5), follow: true }],
  throwJ: [step(4, 14, 0.5), ...golden(gather(4, 18, 30, 42, 0.8))],
  neutralS: [...golden(gather(2, 9, 28, 44, 0.7)), ring(11, 34, 42, 0.5)],
  // chớp lên trên đầu, cắm xuống thành sóng vàng
  forwardS: [
    streak(9, 8, 40, 0.8, 0),
    ...golden(orb(8, 9, 0, -4, 0.55)),
    halo(17, 0, 12, 1.15),
    { ...gold(dome(17, 16, 0, 0.55, 3)) },
  ],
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
    ...golden(
      gather(1, 5, 24, 40, 0.8),
      orb(5, 25, 40, 40, 0.75, { scaleTo: 1.15 }),
      whirl(27, 18, 44, 36, 1.2, { follow: true }),
    ),
    { ...ring(8, 40, 40, 0.5), follow: true },
    { ...ring(16, 40, 40, 0.6), follow: true },
    ring(27, 44, 36, 1.1, 6),
  ],
  support: [
    ...golden(
      gather(1, 9, 0, 104, 1.5),
      orb(6, 19, 0, 108, 0.5, { scaleTo: 1.7 }),
      orb(25, 10, 36, 44, 1.7, { scaleTo: 2 }),
      whirl(32, 20, 36, 44, 1.7),
    ),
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
  // mặt trời nhỏ mở ra trước mặt: nằm sau lưng đối thủ, chỉ lớp sáng mỏng ở trước, nên vẫn thấy ai đang bị hút
  ult: [
    ...golden(
      gather(3, 14, 60, 60, 1.1),
      orb(12, 50, 88, 70, 0.5, { scaleTo: 2.3, behind: true }),
      gather(14, 46, 88, 70, 2.1, { behind: true, alpha: 0.8 }),
    ),
    halo(14, 88, 12, 1.1, { frames: 22 }),
    halo(36, 88, 12, 1.6, { frames: 22 }),
    gold(dome(60, 26, 88, 1.35, 8)),
    { at: 60, frames: 20, sprites: SMASH, x: 88, y: 64, scale: 1.5, scaleTo: 2.3, fade: true },
  ],
  // ôm mặt trời cắm xuống đất
  airUlt: [
    ...golden(gather(2, 11, 0, 20, 1.5), orb(9, 32, 4, 4, 0.7, { scaleTo: 1.7 })),
    streak(13, 26, 70, 1.2, 0),
    halo(40, 0, 14, 1.8, { frames: 20 }),
    { ...gold(dome(40, 26, 0, 1.15, 8)) },
    { at: 41, frames: 22, sprites: CRACK, x: 0, y: 2, scale: 1.3, ground: true, fade: true, behind: true },
  ],
  // hít một hơi, gom nắng vào hai tay, rồi bắn hết màn hình
  super: [
    halo(4, 0, 12, 1.1, { frames: 26 }),
    ...golden(gather(2, 28, -14, 34, 1.9), orb(10, 21, -14, 34, 0.3, { scaleTo: 1.1 })),
    ...sunbeam(30, 74),
    ...golden(orb(30, 74, 44, 46, 1.25, { scaleTo: 1.5 })),
    { ...ring(30, 60, 46, 1.6, 6), sfx: 'boom' },
    halo(46, 0, 12, 1.2),
    halo(64, 0, 12, 1.3),
    halo(82, 0, 12, 1.4),
    { ...ring(98, 80, 46, 2.2, 8), sfx: 'boom' },
  ],
};

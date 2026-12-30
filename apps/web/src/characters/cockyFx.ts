import { frames } from '../render/moveFx.ts';
import type { MoveFx, MoveFxTable } from '../render/moveFx.ts';
/** Tranh ở tools/art/pictures/fx/cocky.ts. Cocky: vệt chân màu nắng, bụi đất, lông gà. Lão gà: vệt nước sông, chỉ một nét cho mỗi đòn. */
type Change = Partial<MoveFx>;
/** Vệt cung của một cú đá: nét hiện dần rồi tan, cả vệt đi theo người. */
const arc = (at: number, x: number, y: number, scale: number, angle = 0, change: Change = {}): MoveFx => ({
  at,
  frames: 15,
  sprites: frames('ckArc'),
  x,
  y,
  scale,
  scaleTo: scale * 1.12,
  angle,
  follow: true,
  ...change,
});
/** Đất tung lên dưới chân, nằm lại chỗ cũ. */
const dirt = (at: number, x: number, scale: number, change: Change = {}): MoveFx => ({
  at,
  frames: 20,
  sprites: frames('ckHeel').slice(3),
  x,
  y: -3,
  scale,
  fade: true,
  ground: true,
  behind: true,
  ...change,
});
/** Gót chân bổ xuống sàn. */
const crater = (at: number, x: number, scale: number, change: Change = {}): MoveFx => ({
  at,
  frames: 24,
  sprites: frames('ckHeel'),
  x,
  y: -4,
  scale,
  ground: true,
  ...change,
});
/** Lông gà bay tứ tung. */
const plume = (at: number, x: number, y: number, scale: number, change: Change = {}): MoveFx => ({
  at,
  frames: 24,
  sprites: frames('ckPlume'),
  x,
  y,
  scale,
  scaleTo: scale * 1.2,
  fade: true,
  ...change,
});
/** Mưa chân: những vệt nhọn lặp vòng, mỗi lớp lệch nhau một chút nên nhìn không đứng yên. */
const flurry = (at: number, long: number, x: number, y: number, scale: number, change: Change = {}): readonly MoveFx[] => {
  const one: MoveFx = { at, frames: long, sprites: frames('ckFlurry', 3), each: 2, x, y, scale, follow: true, ...change };
  return [one, { ...one, x: x - 10, y: y - 9, scale: scale * 0.82, alpha: 0.55, vx: 0.5, glow: true }];
};
/** Một làn sóng tiếng gáy, đếm từ lúc bắt đầu gồng. */
const crow = (at: number, scale: number, clock = true): MoveFx => ({
  at,
  frames: 25,
  sprites: frames('ckCrow'),
  x: 66,
  y: 104,
  scale,
  scaleTo: scale * 1.15,
  sfx: 'power',
  ...(clock ? { clock: 'charge' as const } : {}),
});
export const cockyFx: MoveFxTable = {
  j1: [arc(4, 32, 46, 0.42, -18, { frames: 11 })],
  j2: [arc(5, 34, 24, 0.44, 24, { frames: 11 }), dirt(5, -6, 0.42)],
  j3: [dirt(2, -8, 0.5), arc(6, 30, 48, 0.72, -8)],
  j4: [arc(8, 26, 56, 0.86, 16, { frames: 16 }), crater(12, 46, 0.72)],
  launch: [dirt(4, 0, 0.55), arc(6, 16, 62, 0.8, -62)],
  sweep: [dirt(4, -10, 0.62), arc(7, 40, 12, 0.6, 52, { frames: 13 }), dirt(13, 30, 0.5)],
  dashJ: [dirt(3, -14, 0.6), arc(6, 34, 42, 0.6, 0)],
  airJ: [arc(4, 28, 24, 0.5, 8, { frames: 11 })],
  airJ2: [arc(6, 20, 8, 0.62, 60, { frames: 13 })],
  neutralS: [plume(12, 26, 54, 0.3, { frames: 14 })],
  extra: [dirt(5, -10, 0.7), ...flurry(7, 16, 24, 38, 0.6), plume(20, 40, 40, 0.5)],
  forwardS: [dirt(6, -12, 0.55), ...flurry(8, 25, 40, 40, 0.74), dirt(19, -8, 0.5), plume(28, 58, 42, 0.55)],
  upS: [dirt(4, 0, 0.9), arc(6, 12, 54, 0.74, -58, { frames: 18 }), arc(13, 16, 74, 0.66, -70, { frames: 14 }), plume(15, 8, 44, 0.42)],
  extra2: [arc(7, 20, 26, 0.84, 44, { frames: 14 }), crater(17, 18, 1.02, { shake: 5, sfx: 'boom' }), plume(18, 14, 30, 0.5)],
  downS: [
    { at: 7, frames: 22, sprites: frames('ckDust').slice(1), x: 62, y: -4, scale: 0.8, scaleTo: 0.95, ground: true },
    { at: 15, frames: 22, sprites: frames('ckDust').slice(1), x: 70, y: -4, scale: 0.72, ground: true, alpha: 0.85 },
    dirt(6, -4, 0.4),
  ],
  airS: [plume(8, 0, 4, 0.34, { frames: 16 })],
  throwJ: [plume(6, 34, 54, 0.3, { clock: 'hold', frames: 12 }), plume(18, 34, 54, 0.34, { clock: 'hold', frames: 12 }), plume(30, 34, 52, 0.44, { clock: 'hold', frames: 14 })],
  burst: [plume(2, 0, 44, 1.05, { frames: 26 }), crater(3, 0, 0.9)],
  support: [
    { at: 13, frames: 16, sprites: frames('ckAura', 4), x: 0, y: -4, scale: 0.86, behind: true, follow: true, alpha: 0.8 },
    { at: 0, frames: 78, sprites: frames('ckAura', 4), each: 4, x: 0, y: -4, scale: 0.9, scaleTo: 1.16, behind: true, follow: true, alpha: 0.8, clock: 'charge' },
    crow(1, 0.5),
    crow(26, 0.66),
    crow(52, 0.84),
    crow(16, 0.9, false),
  ],
  transform: [
    plume(13, 0, 46, 1.1, { frames: 30 }),
    { at: 14, frames: 36, sprites: frames('cfMist'), each: 4, x: 0, y: -4, scale: 1.05, behind: true, follow: true },
    { at: 14, frames: 28, sprites: frames('cfSplash'), x: 0, y: -6, scale: 1.25, ground: true, behind: true },
  ],
  // người nằm trong túi nên cả màn này chỉ thấy cái túi; sút xong túi bay đi rồi bung ra
  ult: [
    dirt(2, -14, 0.7, { frames: 8 }),
    dirt(8, 20, 0.5, { clock: 'hold' }),
    dirt(34, -10, 0.6, { clock: 'hold' }),
    dirt(52, 16, 0.7, { clock: 'hold' }),
    { at: 74, frames: 2, sprites: frames('ckHit').slice(0, 1), x: 52, y: 44, scale: 1.4, clock: 'hold' },
  ],
  airUlt: [
    { at: 2, frames: 10, sprites: frames('ckAura', 4), each: 3, x: 0, y: -8, scale: 0.9, follow: true, behind: true, alpha: 0.8 },
    ...flurry(11, 42, 52, -34, 1.08, { angle: 48 }),
    arc(56, 24, 0, 1, 50, { frames: 12 }),
    crater(63, 20, 1.5, { shake: 8, sfx: 'boom', frames: 30 }),
    plume(64, 20, 44, 1.1, { frames: 30 }),
  ],
  super: [dirt(4, -12, 0.8), plume(6, 24, 46, 0.5)],
};

/** Vệt nước của một cú đá thong thả. */
const flow = (at: number, x: number, y: number, scale: number, angle = 0, change: Change = {}): MoveFx => ({
  at,
  frames: 18,
  sprites: frames('cfArc', 4),
  x,
  y,
  scale,
  scaleTo: scale * 1.1,
  angle,
  follow: true,
  ...change,
});
/** Sóng ép thẳng ra trước, gốc ở lòng bàn chân. */
const thrust = (at: number, x: number, y: number, scale: number, change: Change = {}): MoveFx => ({
  at,
  frames: 22,
  sprites: frames('cfThrust'),
  x,
  y,
  scale,
  scaleTo: scale * 1.15,
  ...change,
});
const splash = (at: number, x: number, scale: number, change: Change = {}): MoveFx => ({
  at,
  frames: 24,
  sprites: frames('cfSplash'),
  x,
  y: -6,
  scale,
  ground: true,
  ...change,
});
const ripple = (at: number, x: number, scale: number, change: Change = {}): MoveFx => ({ ...splash(at, x, scale, change), frames: 18, sprites: frames('cfSplash').slice(4), behind: true });
export const oldMasterFx: MoveFxTable = {
  j1: [flow(8, 40, 52, 0.5, -6, { frames: 13 })],
  j2: [thrust(9, 96, 50, 0.42, { frames: 14, alpha: 0.8 })],
  j3: [ripple(4, 0, 0.8), thrust(13, 78, 48, 0.74, { shake: 4 }), ripple(14, -4, 1)],
  launch: [ripple(5, 0, 0.7), flow(9, 26, 74, 0.92, -58)],
  sweep: [flow(11, 54, 14, 0.8, 56, { frames: 16 }), splash(12, 76, 0.55)],
  dashJ: [ripple(3, -10, 0.6), flow(8, 40, 44, 0.62, 0)],
  airJ: [flow(6, 38, 22, 0.56, 6, { frames: 13 })],
  airJ2: [flow(9, 26, 20, 0.86, 52, { frames: 15 })],
  neutralS: [ripple(10, 0, 0.6), flow(12, 24, 48, 0.4, 0, { frames: 12, follow: false })],
  // đi qua rồi đòn mới nổ: ba vết nước hiện ngay chỗ người vừa bị đi xuyên qua
  forwardS: [
    ripple(5, 0, 0.8),
    { at: 8, frames: 14, sprites: frames('cfThrust').slice(1), x: -30, y: 40, scale: 0.6, follow: true, behind: true, alpha: 0.7, fade: true },
    { at: 22, frames: 26, sprites: frames('cfLate'), x: -62, y: 44, scale: 1.1, scaleTo: 1.3 },
    splash(28, -62, 0.8, { shake: 4 }),
  ],
  // người đang bị khăn giữ thì đồng hồ của chiêu đứng lại, nên vệt này phải tan trước lúc chụp trúng
  upS: [flow(6, 60, 60, 0.6, -20, { frames: 7 }), splash(4, -44, 0.7, { clock: 'hold', frames: 22 })],
  downS: [{ at: 11, frames: 24, sprites: frames('cfRice'), x: 58, y: 40, scale: 0.9 }],
  airS: [
    { at: 2, frames: 23, sprites: frames('cfHat', 3), each: 2, x: 0, y: -6, scale: 0.9, follow: true },
    splash(25, 0, 1.15, { shake: 5, sfx: 'splash' }),
    ripple(27, 0, 1.4),
  ],
  throwJ: [ripple(20, 34, 0.6, { clock: 'hold' }), { at: 38, frames: 14, sprites: frames('cfLate').slice(1), x: 50, y: 46, scale: 0.5, clock: 'hold' }],
  support: [{ at: 14, frames: 44, sprites: frames('cfTea', 3), each: 5, x: 0, y: -4, scale: 0.92, follow: true, behind: true, alpha: 0.9 }],
  // đứng yên rất lâu, mặt nước lặng dần, rồi một luồng nước chạy hết màn hình
  ult: [
    ripple(2, 0, 0.9, { frames: 16 }),
    ripple(14, 0, 1.3, { frames: 16 }),
    { at: 2, frames: 29, sprites: frames('cfMist'), each: 5, x: 0, y: -4, scale: 0.95, behind: true, follow: true, alpha: 0.8 },
    // trúng là khựng rất lâu ở khung 31, nên lúc đó sóng phải phủ hết màn hình rồi
    thrust(29, 120, 50, 1.3, { frames: 36, scaleTo: 1.7, shake: 8, sfx: 'boom' }),
    thrust(30, 300, 52, 1.6, { frames: 36, scaleTo: 2 }),
    thrust(30, 500, 54, 1.9, { frames: 36, scaleTo: 2.3 }),
    splash(29, 30, 1.1),
    splash(30, 210, 1.2, { behind: true, sprites: frames('cfSplash').slice(2) }),
    splash(30, 390, 1.3, { behind: true, sprites: frames('cfSplash').slice(2) }),
  ],
  airUlt: [
    { at: 2, frames: 14, sprites: frames('cfMist'), each: 4, x: 0, y: -8, scale: 0.9, follow: true, behind: true },
    // cái túi rơi tới sàn ở khung 26
    splash(26, 74, 1.7, { shake: 8, sfx: 'boom', behind: true, frames: 30 }),
  ],
  super: [ripple(3, 0, 0.9), thrust(12, 98, 48, 0.72, { frames: 14 })],
};

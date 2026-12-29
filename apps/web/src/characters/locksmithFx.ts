import sheet from '../art/fx/sheet.json' with { type: 'json' };
import { frames } from '../render/moveFx.ts';
import type { MoveFx, MoveFxTable } from '../render/moveFx.ts';
const HIT = frames('hit', 5),
  DUST = frames('dust'),
  CRACK = frames('crack'),
  GROUND = frames('ground'),
  SPEED = frames('speed', 5),
  SLASH = frames('slash'),
  SCREAM = frames('bark'),
  AURA = frames('aura'),
  COIN = ['coin1', 'coin2', 'coin3', 'coin4'],
  STAR = ['gigachadStar2', 'gigachadStar1', 'gigachadStar2'];

const pow = (at: number, x: number, y: number, scale = 1, shake = 0): MoveFx => ({
  at,
  frames: 14,
  sprites: HIT,
  x,
  y,
  scale,
  scaleTo: scale * 1.4,
  follow: true,
  shake,
});
const puff = (at: number, x: number, vx: number, scale = 0.8, y = 5): MoveFx => ({
  at,
  frames: 16,
  sprites: DUST,
  x,
  y,
  vx,
  vy: 0.4,
  scale,
  scaleTo: scale * 1.7,
  fade: true,
  behind: true,
});
const ring = (at: number, x: number, scale: number, shake = 0): MoveFx => ({
  at,
  frames: 15,
  sprites: GROUND,
  x,
  y: 3,
  scale: scale * 0.6,
  scaleTo: scale * 1.6,
  fade: true,
  shake,
});
const wave = (at: number, x: number, y: number, scale: number, shake = 0): MoveFx => ({
  at,
  frames: 14,
  sprites: frames('ring', 5),
  x,
  y,
  scale: scale * 0.4,
  scaleTo: scale * 1.5,
  fade: true,
  shake,
});
const crack = (at: number, x: number, scale = 1): MoveFx => ({
  at,
  frames: 24,
  sprites: CRACK,
  x,
  y: -2,
  scale,
  scaleTo: scale * 1.3,
  fade: true,
  behind: true,
});
const gleam = (at: number, x: number, y: number, scale = 0.7): MoveFx => ({
  at,
  frames: 12,
  sprites: STAR,
  x,
  y,
  scale,
  spin: 8,
  follow: true,
});
/** vệt xà beng quét */
const swing = (at: number, x: number, y: number, scale: number, angle: number, vx = 1.5): MoveFx => ({
  at,
  frames: 11,
  sprites: SLASH,
  x,
  y,
  vx,
  scale: scale * 0.65,
  scaleTo: scale,
  angle,
  fade: true,
});
const rush = (at: number, x: number, y: number, frames = 10, angle = 0): MoveFx => ({
  at,
  frames,
  sprites: SPEED,
  x,
  y,
  angle,
  follow: true,
  behind: true,
  fade: true,
});
/** xu văng ra, vừa bay vừa lật */
const coin = (at: number, x: number, y: number, vx: number, vy: number, life = 20): MoveFx => ({
  at,
  frames: life,
  sprites: COIN,
  each: 2,
  x,
  y,
  vx,
  vy,
  scale: 0.7,
  fade: true,
});
const alarm = (at: number, x: number, y: number, vx: number, angle: number, scale: number): MoveFx => ({
  at,
  frames: 13,
  sprites: SCREAM,
  x,
  y,
  vx,
  angle,
  scale: scale * 0.6,
  scaleTo: scale * 1.5,
  fade: true,
});
/** Hình riêng (chữ, ổ khoá, núm xoay, chìa khoá); chưa được đóng vào sheet fx thì bỏ qua, không làm hỏng trận đấu. */
const own = (name: string, more: Omit<MoveFx, 'sprites'>): MoveFx[] =>
  sheet.poses.includes(`locksmith${name}`) ? [{ sprites: [`locksmith${name}`], ...more }] : [];
/** chữ nảy ra rồi trôi lên */
const say = (name: string, at: number, x: number, y: number, life = 18, scale = 1): MoveFx[] =>
  own(name, { at, frames: life, x, y, vx: 0.3, vy: 0.8, scale: scale * 0.7, scaleTo: scale * 1.1, fade: true });

const FLURRY = [15, 20, 25, 30, 35] as const;
const SLAM = 43;
/** Hiệu ứng riêng của từng chiêu của Safecracker. Mốc khung khớp với packages/sim/src/characters/locksmith.ts. */
export const locksmithFx: MoveFxTable = {
  // ổ khoá đấm như quả đấm sắt
  j1: [pow(6, 48, 50, 0.6), gleam(6, 44, 56, 0.5), ...say('Tick', 6, 52, 74, 12, 0.8)],
  j2: [swing(6, 30, 50, 0.45, -20), pow(7, 50, 50, 0.8), gleam(8, 48, 58, 0.6), ...say('Tick', 8, 54, 76, 14)],
  // xà beng vung ngang
  j3: [swing(8, 30, 44, 0.6, 8), pow(8, 56, 42, 0.8), gleam(8, 58, 48, 0.7), puff(8, -12, -1, 0.6), ...say('Clank', 9, 50, 78, 16, 0.8)],
  // cạy hai nhịp: nhịp đầu cắm vào, nhịp sau bật tung ra xu
  j4: [
    pow(11, 52, 38, 0.7),
    ring(11, 46, 0.6, 3),
    swing(18, 40, 46, 0.75, -48, 1),
    pow(19, 60, 42, 1.2, 8),
    crack(19, 56, 0.8),
    puff(19, 40, -1.6),
    puff(19, 70, 1.8),
    coin(19, 58, 48, 1.8, 4.4),
    coin(20, 54, 46, -1, 5, 22),
    coin(21, 60, 44, 3, 3.2, 18),
    ...say('Clank', 19, 62, 88, 20),
  ],
  // xà beng móc từ dưới lên
  launch: [
    puff(7, 14, -1.1),
    swing(9, 22, 58, 0.8, -66, 0.6),
    pow(9, 34, 62, 0.8, 4),
    rush(9, 26, 66, 10, -90),
    gleam(10, 32, 104, 1),
    coin(10, 32, 84, 1, 4.6, 22),
    coin(11, 28, 80, -1.2, 4, 20),
  ],
  // quờ chân tìm chìa khoá rơi
  sweep: [
    puff(9, 34, 2),
    puff(11, 56, 1.6, 0.7),
    puff(13, 18, -1.2, 0.6),
    ring(9, 46, 0.9, 3),
    gleam(9, 66, 12, 0.6),
    ...own('Key', { at: 9, frames: 20, x: 58, y: 8, vx: 3.2, vy: 1.6, spin: 22, fade: true }),
  ],
  // hích vai phá cửa
  dashJ: [
    puff(3, -12, -1.6),
    rush(4, -22, 46, 12),
    puff(7, -16, -1.4, 0.7),
    pow(8, 52, 44, 1, 5),
    wave(8, 54, 44, 0.8),
    ...say('Knock', 9, 50, 86, 16),
  ],
  // đá bay cả dép
  airJ: [rush(4, 2, 28, 10, 20), pow(6, 34, 20, 0.7), gleam(7, 38, 24, 0.5)],
  airJ2: [rush(7, 16, 52, 11, 90), pow(9, 22, 8, 0.8, 4), wave(9, 22, 6, 0.7), ...say('Knock', 9, 26, 82, 14)],
  // ném ổ khoá: viên đạn vẽ riêng, ở đây chỉ có luồng gió lúc vung tay
  neutralS: [
    gleam(4, -16, 72, 0.6),
    rush(12, 22, 44, 9),
    wave(14, 40, 38, 0.6),
    { at: 14, frames: 12, sprites: SPEED, x: 34, y: 37, vx: 4, scale: 0.7, fade: true },
    puff(14, 6, -1, 0.6),
    ...say('Clank', 15, 36, 80, 16, 0.8),
  ],
  // đẩy két như đẩy xe hàng: bụi và tia lửa kéo dài phía sau
  forwardS: [
    puff(3, -16, -0.8, 0.6),
    rush(9, -26, 40, 14),
    ...[9, 13, 17, 21].map((at, i) => puff(at, -20, -1.4, 0.7 + i * 0.1)),
    pow(9, 38, 34, 0.7),
    pow(14, 42, 40, 0.8, 2),
    pow(19, 46, 32, 1.1, 6),
    gleam(12, 24, 6, 0.5),
    gleam(17, 28, 6, 0.6),
    coin(14, 20, 58, -1.4, 3.8),
    coin(19, 24, 60, -2.2, 4.4),
    coin(20, 28, 60, 0.8, 5, 22),
    ...say('Clank', 19, 46, 84, 18),
  ],
  // vọt lên phá cửa
  upS: [
    ring(4, 0, 1, 4),
    crack(4, 2, 0.7),
    puff(4, -12, -1.6),
    puff(4, 16, 1.6),
    rush(5, 10, 44, 14, -90),
    pow(5, 26, 58, 0.7),
    pow(9, 26, 92, 1.1, 5),
    gleam(10, 24, 116, 1.1),
    coin(9, 20, 96, 1.6, 4.2, 22),
    coin(10, 14, 92, -1.8, 4, 22),
    ...say('Clank', 10, 44, 120, 20),
  ],
  // vặn núm vô hình rồi TÁCH một cái
  downS: [
    ...own('Dial', { at: 2, frames: 11, x: 34, y: 38, spin: 14, scale: 0.7, scaleTo: 1.2, follow: true }),
    gleam(4, 34, 38, 0.4),
    gleam(8, 34, 38, 0.6),
    ...say('Tick', 4, 18, 74, 9, 0.8),
    ...say('Tick', 8, 46, 78, 9, 0.9),
    pow(13, 38, 36, 1.1, 6),
    wave(13, 36, 36, 1.2),
    wave(16, 36, 36, 0.8),
    ring(13, 34, 1),
    puff(13, 20, -1.6),
    puff(13, 52, 1.6),
    ...own('Dial', { at: 13, frames: 16, x: 36, y: 38, vy: 1, spin: 34, scale: 1.2, scaleTo: 1.8, fade: true }),
    ...say('Click', 13, 44, 82, 22, 1.1),
  ],
  // lúc giữ người actionFrame đứng yên, nên hiệu ứng nằm ở khung buông tay
  throwJ: [
    puff(7, 20, -1.4),
    puff(7, 44, 1.6),
    ring(7, 34, 0.9, 4),
    ...own('Pad', { at: 7, frames: 20, x: 34, y: 60, vx: 0.8, vy: 1.4, spin: 6, scale: 0.8, scaleTo: 1.3, fade: true }),
  ],
  // chuông báo động réo ra bốn phía
  burst: [
    wave(3, 0, 60, 2, 8),
    wave(8, 0, 60, 1.6),
    ring(3, 0, 1.8),
    crack(3, 0, 1),
    alarm(3, 26, 92, 2.6, -14, 1),
    alarm(3, -26, 92, -2.6, 194, 1),
    alarm(9, 26, 84, 2.6, 6, 0.9),
    alarm(9, -26, 84, -2.6, 174, 0.9),
    puff(3, -36, -1.8, 1),
    puff(3, 36, 1.8, 1),
    ...say('Weee', 3, -36, 118, 20),
    ...say('Oooo', 7, 38, 124, 16),
  ],
  // cưỡi két rơi: xu bay ngược lên trong lúc rơi, chạm đất thì nứt sàn
  airS: [
    gleam(4, 10, 80, 0.7),
    rush(9, 18, 74, 22, 90),
    coin(11, 0, 60, -0.6, 3, 16),
    coin(15, 34, 60, 0.6, 3.4, 16),
    coin(19, 6, 60, -0.4, 3.2, 16),
    ring(31, 22, 1.7, 10),
    crack(31, 22, 1.2),
    wave(31, 22, 20, 1.2),
    puff(31, 0, -2.2, 1),
    puff(31, 46, 2.2, 1),
    coin(31, 12, 24, -2, 4.6, 14),
    coin(31, 32, 24, 2, 5, 14),
    ...say('Clank', 31, 24, 84, 15, 1.3),
  ],
  // năm nhát xà beng rồi giáng cả cái két
  ult: [
    {
      at: 2,
      frames: 40,
      sprites: AURA,
      each: 3,
      x: 0,
      y: 0,
      scale: 0.9,
      scaleTo: 1.05,
      follow: true,
      behind: true,
    },
    ring(3, 0, 1.4, 4),
    gleam(6, 14, 84, 1.3),
    rush(12, -24, 46, 12),
    ...FLURRY.flatMap((at, k) => [
      swing(at, 42, 50, 0.85 + k * 0.08, [14, -34, 20, -48, 30][k]!, 2.2),
      pow(at, 60 + (k % 2) * 10, [44, 66, 38, 72, 52][k]!, 0.8 + k * 0.06, 3),
      coin(at + 1, 58, 60, [2, -1, 3, -2, 1][k]!, 4 + (k % 3) * 0.6, 18),
    ]),
    { at: 38, frames: 10, sprites: SPEED, x: 52, y: 104, angle: 90, scale: 1.2, fade: true },
    { at: SLAM, frames: 30, sprites: frames('smash'), x: 56, y: 40, scale: 0.7, scaleTo: 1.7, fade: true, shake: 18 },
    ring(SLAM, 54, 2.4),
    ring(SLAM + 5, 54, 1.6),
    crack(SLAM, 54, 1.5),
    wave(SLAM, 54, 34, 2),
    puff(SLAM, 26, -2.6, 1.2),
    puff(SLAM, 84, 2.6, 1.2),
    ...[-3, -1.6, 0.4, 2, 3.4].map((vx, k) => coin(SLAM + 1, 54, 46, vx, 5.4 + (k % 2) * 1.2, 28)),
    gleam(62, 20, 76, 1.1),
    ...say('Click', SLAM + 2, 66, 122, 28, 1.6),
  ],
  super: [ring(5, 0, 1.4, 4), rush(5, 0, 46, 10), gleam(5, 34, 60, 1), ...say('Click', 6, 40, 92, 14, 0.9)],
};

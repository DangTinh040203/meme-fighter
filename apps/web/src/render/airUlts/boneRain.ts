/** Bone Rain: mưa xương xiên từ trên trời xuống, rồi một khúc khổng lồ. Mốc khung khớp với `airUlt` trong packages/sim/src/characters/doge.ts. */
import { INK, debris, points } from '../cinematics/brushes.ts';
import type { Point } from '../cinematics/brushes.ts';
import { clamp, lerp, noise, outCubic, span } from '../cinematics/engine.ts';
import type { Pen } from '../cinematics/engine.ts';
import type { MovePaint } from '../movePaint.ts';

export interface Bone {
  /** khung chạm đất */
  land: number;
  /** chỗ chạm đất, px phía trước mặt */
  x: number;
  size: number;
  /** độ mỗi khung */
  spin: number;
  /** góc lúc cắm xuống đất, độ */
  tilt: number;
}
/** khúc khổng lồ chạm đất ở khung này, tâm vụ nổ cách người chừng này */
export const SLAM = 57;
export const SLAM_X = 85;
/** mỗi nhịp đánh một khúc to, rơi đúng vào cửa sổ trúng đòn */
export const HEROES: readonly Bone[] = [62, 118, 36, 142, 88].map((x, k) => ({
  land: 14 + 8 * k,
  x,
  size: 50,
  spin: k % 2 ? 17 : -15,
  tilt: [66, 112, 74, 100, 82][k]!,
}));
export const SMALL: readonly Bone[] = Array.from({ length: 30 }, (_, i) => ({
  land: 11 + i * 1.45,
  x: 2 + 166 * ((i * 0.618 + 0.3 * noise(i)) % 1),
  size: 15 + 16 * noise(i + 40),
  spin: (noise(i + 80) - 0.5) * 60,
  tilt: noise(i + 120) * 180,
}));
/** lớp xa cho có chiều sâu: nhỏ, mờ, rải rộng, không chạm ai */
const FAR: readonly Bone[] = Array.from({ length: 22 }, (_, i) => ({
  land: 9 + i * 2.1,
  x: -110 + 380 * noise(i + 200),
  size: 8 + 6 * noise(i + 240),
  spin: (noise(i + 280) - 0.5) * 40,
  tilt: noise(i + 320) * 180,
}));
/** xương rơi xiên: cứ xuống 1 thì tới trước chừng này */
const SLANT = 0.46;
const HIGH = 345;
const rad = Math.PI / 180;

/** Giọt nước: đầu tròn ở (x, y), đuôi nhọn kéo dài theo hướng (ux, uy). */
export function comet(g: Pen, x: number, y: number, ux: number, uy: number, w: number, len: number): void {
  const list: Point[] = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 10) * Math.PI,
      c = Math.cos(a) * w,
      s = -Math.sin(a) * w;
    return [x - uy * c + ux * s, y + ux * c + uy * s];
  });
  g.fillPoints(points([...list, [x + ux * len, y + uy * len]]), true);
}
function bone(g: Pen, x: number, y: number, size: number, turn: number, alpha: number, glow = false, half = false): void {
  const c = Math.cos(turn),
    s = Math.sin(turn),
    at = (u: number, w: number): Point => [x + (c * u - s * w) * size, y + (s * u + c * w) * size];
  const body = (color: number, grow: number, up: number, k: number) => {
    const w = 0.105 + grow;
    // nửa khúc thì đầu kia là vết gãy răng cưa
    const rest = half
      ? [
          at(-grow, w + up),
          at(0.07 - grow, w * 0.4 + up),
          at(-0.05 - grow, up),
          at(0.05 - grow, -w * 0.5 + up),
          at(-0.03 - grow, -w + up),
        ]
      : [at(-0.4, w + up), at(-0.4, -w + up)];
    g.fillStyle(color, alpha * k).fillPoints(points([at(0.4, -w + up), at(0.4, w + up), ...rest]), true);
    for (const u of half ? [0.4] : [-0.4, 0.4])
      for (const v of [-0.125, 0.125]) {
        const [a, b] = at(u, v + up);
        g.fillCircle(a, b, size * (0.145 + grow));
      }
  };
  const ink = Math.min(0.09, 1.7 / size); // viền dày như nhau dù xương to nhỏ
  if (glow)
    for (const [grow, k] of [
      [0.1, 0.12],
      [0.065, 0.16],
      [0.035, 0.22],
    ] as const)
      body(0xffb52e, ink + grow, 0, k);
  body(INK, ink, 0, 1);
  body(0xd8bf94, 0, 0, 1);
  body(0xfff6e0, -0.03, -0.022, 1);
}
/** nửa trên của khúc xương đang cắm dưới đất, kèm ụ đất ở gốc */
function planted(g: Pen, x: number, y: number, size: number, turn: number, alpha: number): void {
  const c = Math.cos(turn),
    s = Math.sin(turn);
  bone(g, x - c * size * 0.26, y - Math.abs(s) * size * 0.26, size, turn, alpha);
  g.fillStyle(INK, alpha).fillEllipse(x + c * size * 0.2, y + size * 0.2, size * 0.62, size * 0.34);
  g.fillStyle(0x8a6a4a, alpha).fillEllipse(x + c * size * 0.2, y + size * 0.19, size * 0.54, size * 0.26);
}
/** Khúc xương đang ở đâu tại khung `f`: px phía trước mặt và px trên mặt sàn. */
export function flight(b: Bone, f: number): { x: number; up: number; k: number } {
  const from = Math.max(2, b.land - 19 - b.size * 0.05),
    k = span(f, from, b.land),
    up = HIGH * (1 - k);
  return { x: b.x - up * SLANT, up, k };
}
function falling(g: Pen, b: Bone, f: number, x: number, floor: number, facing: number, alpha: number, calm: boolean): void {
  const p = flight(b, f);
  if (p.k <= 0 || p.k >= 1) return;
  const X = x + facing * p.x,
    Y = floor - p.up,
    tail = b.size * 2.6,
    n = Math.hypot(1, SLANT),
    ux = (-facing * SLANT) / n,
    uy = -1 / n,
    turn = (at: number) => facing * (b.tilt + b.spin * (at - b.land)) * rad;
  // vệt gió nhọn dần về phía sau
  for (const [w, len, color, a] of [
    [0.42, 1, 0xffc64a, 0.3],
    [0.2, 0.75, 0xffffff, 0.5],
  ] as const)
    comet(g.fillStyle(color, a * alpha), X, Y, ux, uy, b.size * w, tail * len);
  if (!calm && b.size > 20)
    for (const back of [2.4, 1.2]) {
      const q = flight(b, f - back);
      if (q.k > 0) bone(g, x + facing * q.x, floor - q.up, b.size * 0.94, turn(f - back), alpha * (back > 2 ? 0.14 : 0.26));
    }
  bone(g, X, Y, b.size, turn(f), alpha);
}
/** Vừa chạm đất: vụn đất bắn lên, khúc nhỏ nảy đi rồi tan. */
function landed(g: Pen, b: Bone, f: number, x: number, floor: number, facing: number): void {
  const t = f - b.land;
  if (t < 0 || t > 15) return;
  const k = t / 15,
    X = x + facing * b.x;
  g.lineStyle(1.6, 0xffe9b8, 0.8 * (1 - k)).strokeEllipse(
    X,
    floor + 2,
    b.size * (0.8 + 2.4 * outCubic(k)),
    b.size * (0.2 + 0.5 * k),
  );
  for (let i = 0; i < 4; i++) {
    const way = (noise(i + b.x) - 0.5) * 5;
    g.fillStyle(i % 2 ? 0x8a6a4a : 0xe9d9b8, 1 - k).fillCircle(
      X + way * t,
      floor - (2.6 + noise(i + b.size)) * t + 0.26 * t * t,
      1.7,
    );
  }
  if (b.size < 40)
    bone(
      g,
      X + facing * (1.4 + noise(b.x) * 1.6) * t,
      floor - b.size * 0.2 - 3.4 * t + 0.27 * t * t,
      b.size * clamp(2 - 2 * k), // nhỏ dần chứ không mờ dần: hình nhiều lớp mà mờ thì lộ các lớp
      facing * (b.tilt + b.spin * 0.7 * t) * rad,
      1,
    );
}
export const boneRain: MovePaint = (back, front, { f, x, y, floor, facing, calm }) => {
  /** xương bay ngang chỗ người ra đòn thì ở sau lưng, không che mặt */
  const layer = (b: Bone) => {
    const p = flight(b, f);
    return Math.abs(p.x) < 56 + b.size / 2 && p.up > floor - y - 24 ? back : front;
  };
  // trời tối lại để xương trắng nổi lên; sáng dần khi rơi xuống
  const dusk = span(f, 1, 9) * (1 - span(f, 70, 90));
  back.fillStyle(0x150d2e, 0.5 * dusk).fillRect(-40, -40, 720, 440);
  if (f < SLAM) for (const b of FAR) falling(back, b, f, x, floor - 6, facing, 0.5, true);
  for (const b of SMALL) {
    if (f < b.land) falling(layer(b), b, f, x, floor, facing, 1, calm);
    else landed(front, b, f, x, floor, facing);
  }
  for (const b of HEROES) {
    if (f < b.land) {
      falling(layer(b), b, f, x, floor, facing, 1, calm);
      continue;
    }
    landed(front, b, f, x, floor, facing);
    // cắm lại trên sàn tới lúc khúc khổng lồ thổi bay tất cả
    const gone = f - SLAM,
      wobble = f < SLAM ? 9 * Math.sin((f - b.land) * 1.3) * Math.exp((b.land - f) / 5) : 0;
    if (gone < 1)
      planted(back, x + facing * b.x, floor, b.size, facing * (b.tilt + wobble) * rad + (facing < 0 ? Math.PI : 0), 1);
    else if (gone < 24) {
      const way = Math.sign(b.x - SLAM_X + 1) * facing;
      bone(
        front,
        x + facing * b.x + way * (3 + 9 * noise(b.x)) * gone,
        floor - 20 - (5 + 8 * noise(b.x + 7)) * gone + 0.33 * gone * gone,
        b.size * (1 - span(gone, 14, 24)),
        way * gone * (0.25 + 0.4 * noise(b.x + 3)),
        1,
      );
    }
  }
  // bóng đổ dưới sàn báo trước chỗ khúc khổng lồ sắp giáng xuống
  const sx = x + facing * SLAM_X,
    warn = span(f, 40, SLAM);
  if (warn > 0 && f < SLAM + 3) {
    back.fillStyle(0x000000, 0.5 * warn).fillEllipse(sx, floor + 4, 40 + 150 * warn, 8 + 18 * warn);
    back.lineStyle(2, 0xffc64a, warn).strokeEllipse(sx, floor + 4, 230 - 80 * warn, 34 - 8 * warn);
  }
  if (f >= 44 && f < SLAM + 3) {
    const k = span(f, 44, SLAM),
      fall = k * k,
      gx = sx - facing * (1 - fall) * 150,
      gy = lerp(-170, floor - 62, fall),
      turn = facing * lerp(-150, 62, k) * rad,
      size = 205;
    // đuôi lửa phía sau, chạm đất là tắt
    if (f < SLAM - 0.5)
      for (const [w, len, color, a] of [
        [74, 330, 0xff7a1f, 0.4],
        [52, 260, 0xffc64a, 0.5],
        [28, 190, 0xffffff, 0.55],
      ] as const)
        comet(front.fillStyle(color, a * k), gx, gy, (-facing * SLANT) / 1.1, -1 / 1.1, w, len);
    bone(front, gx, gy, size, turn, 1, true);
  }
  // gãy đôi, hai nửa văng ra hai phía
  const snap = f - SLAM - 3;
  if (snap >= 0 && snap < 26)
    for (const way of [-1, 1])
      bone(
        way > 0 ? front : back, // nửa văng ngược lại bay sau lưng người ra đòn
        sx + way * facing * (24 + (way > 0 ? 8.5 : 6) * snap),
        floor - 66 - (way > 0 ? 6 : 9) * snap + 0.36 * snap * snap,
        170 * (1 - span(snap, 12, 26)),
        way * facing * (way > 0 ? 1 + 0.2 * snap : 2.4 + 0.27 * snap),
        1,
        false,
        true,
      );
  // xương vỡ và đất đá văng ra
  debris(front, f, {
    from: SLAM + 1,
    x: sx,
    y: floor - 24,
    n: calm ? 14 : 34,
    power: 8.5,
    colors: [0xfff6e0, 0xe9d9b8, 0x8a6a4a, 0xffb52e],
    life: 30,
    pull: 0.3,
  });
  shock(back, front, f - SLAM, sx, floor, calm);
  // luồng gió nâng dưới chân lúc lơ lửng
  const lift = span(f, 3, 8) * (1 - span(f, 60, 66));
  for (let i = 0; i < 3; i++) {
    const t = (f / 16 + i / 3) % 1;
    back.lineStyle(2.2 * (1 - t) + 0.4, 0xffe08a, 0.8 * lift * (1 - t)).strokeEllipse(x, y + 4 + 22 * t, 26 + 42 * t, 7 + 9 * t);
  }
};
/** Vòng chấn động dẹt chạy sát sàn sang hai bên. `t`: số khung từ lúc va. */
export function shock(back: Pen, front: Pen, t: number, x: number, floor: number, calm: boolean): void {
  for (const [late, far, color] of [
    [0, 330, 0xffffff],
    [3, 260, 0xffc64a],
    [7, 210, 0xff7a1f],
  ] as const) {
    const k = span(t, late, late + 20);
    if (k <= 0 || k >= 1) continue;
    const w = 40 + far * outCubic(k);
    back.lineStyle(9 * (1 - k) + 0.5, color, 0.9 * (1 - k)).strokeEllipse(x, floor + 4, w, w * 0.16);
  }
  // ánh lửa hắt lên cả màn hình, không trắng xoá và tắt trong vài khung; chờ qua cú khựng ở khung va để không phủ màu lên cả đoạn đứng hình
  const hot = t <= 1 ? 0 : (1 - span(t, 1, 6)) * (calm ? 0.08 : 0.26);
  if (hot > 0) front.fillStyle(0xffb24a, hot).fillRect(-40, -40, 720, 440);
}

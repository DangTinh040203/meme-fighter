/** Make It Rain: mưa xu và thỏi vàng, rồi cả cái két khổng lồ. Cùng nhịp rơi với Bone Rain; mốc khung khớp với `airUlt` trong packages/sim/src/characters/locksmith.ts. */
import { INK, debris, points } from '../cinematics/brushes.ts';
import { lerp, noise, outCubic, span } from '../cinematics/engine.ts';
import type { Pen } from '../cinematics/engine.ts';
import type { MovePaint } from '../movePaint.ts';
import { HEROES, SLAM, SLAM_X, SMALL, comet, flight, shock } from './boneRain.ts';
import type { Bone } from './boneRain.ts';

const GOLD = 0xffd23f,
  LIGHT = 0xfff0a0,
  DARK = 0xc98a12;
const rad = Math.PI / 180;

/** Đa giác đặt ở (x, y), xoay `turn`. */
const shape = (g: Pen, x: number, y: number, turn: number, list: readonly (readonly [number, number])[], color: number) => {
  const c = Math.cos(turn),
    s = Math.sin(turn);
  g.fillStyle(color, 1).fillPoints(points(list.map(([u, v]) => [x + c * u - s * v, y + s * u + c * v] as const)), true);
};
const box = (x0: number, y0: number, x1: number, y1: number) =>
  [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ] as const;
/** đồng xu lật: `flip` 0..1 là bề ngang đang thấy */
function coin(g: Pen, x: number, y: number, r: number, flip: number): void {
  const w = Math.max(0.16, Math.abs(flip)) * r;
  g.fillStyle(INK, 1).fillEllipse(x, y, 2 * w + 3, 2 * r + 3);
  g.fillStyle(DARK, 1).fillEllipse(x, y, 2 * w, 2 * r);
  g.fillStyle(GOLD, 1).fillEllipse(x - w * 0.1, y - r * 0.08, 1.7 * w, 1.7 * r);
  g.fillStyle(LIGHT, 1).fillEllipse(x - w * 0.3, y - r * 0.35, 0.6 * w, 0.5 * r);
}
/** thỏi vàng nhìn chếch: mặt trên sáng, mặt trước tối */
function bar(g: Pen, x: number, y: number, size: number, turn: number): void {
  const w = size * 0.5,
    h = size * 0.2;
  shape(
    g,
    x,
    y,
    turn,
    [
      [-w - 2, h + 2],
      [-w * 0.72 - 2, -h - 2],
      [w * 0.72 + 2, -h - 2],
      [w + 2, h + 2],
    ],
    INK,
  );
  shape(
    g,
    x,
    y,
    turn,
    [
      [-w, h],
      [-w * 0.8, -h * 0.1],
      [w * 0.8, -h * 0.1],
      [w, h],
    ],
    DARK,
  );
  shape(
    g,
    x,
    y,
    turn,
    [
      [-w * 0.8, -h * 0.1],
      [-w * 0.7, -h],
      [w * 0.7, -h],
      [w * 0.8, -h * 0.1],
    ],
    GOLD,
  );
  shape(
    g,
    x,
    y,
    turn,
    [
      [-w * 0.6, -h * 0.72],
      [-w * 0.56, -h * 0.9],
      [w * 0.2, -h * 0.9],
      [w * 0.16, -h * 0.72],
    ],
    LIGHT,
  );
}
/** két sắt; `open` thì cửa đã bung, bên trong đầy vàng */
function safe(g: Pen, x: number, y: number, size: number, turn: number, open: boolean): void {
  const h = size / 2,
    at = (u: number, v: number) =>
      [x + Math.cos(turn) * u - Math.sin(turn) * v, y + Math.sin(turn) * u + Math.cos(turn) * v] as const;
  shape(g, x, y, turn, box(-h - 4, -h - 4, h + 4, h + 4), INK);
  shape(g, x, y, turn, box(-h, -h, h, h), 0x3a4152);
  shape(g, x, y, turn, box(-h, -h, h, -h * 0.86), 0x6d778f);
  shape(g, x, y, turn, box(-h * 0.8, -h * 0.76, h * 0.8, h * 0.8), INK);
  if (open) {
    shape(g, x, y, turn, box(-h * 0.76, -h * 0.72, h * 0.76, h * 0.76), 0x2a1a08);
    for (let i = 0; i < 16; i++) {
      const [a, b] = at((-0.6 + 0.4 * (i % 4)) * h, (0.6 - 0.28 * Math.floor(i / 4)) * h);
      coin(g, a, b, h * 0.2, 0.7 + 0.3 * noise(i));
    }
    return;
  }
  shape(g, x, y, turn, box(-h * 0.76, -h * 0.72, h * 0.76, h * 0.76), 0x525b72);
  shape(g, x, y, turn, box(h * 0.42, -h * 0.3, h * 0.58, h * 0.36), 0xe0393e);
  const [a, b] = at(-h * 0.12, 0);
  g.fillStyle(INK, 1).fillCircle(a, b, h * 0.42);
  g.fillStyle(0xdfe5ee, 1).fillCircle(a, b, h * 0.36);
  for (let i = 0; i < 12; i++) {
    const t = turn + (i * Math.PI) / 6;
    g.lineStyle(size * 0.018, INK, 1).lineBetween(
      a + Math.cos(t) * h * 0.27,
      b + Math.sin(t) * h * 0.27,
      a + Math.cos(t) * h * 0.34,
      b + Math.sin(t) * h * 0.34,
    );
  }
  g.fillStyle(0x8b95aa, 1).fillCircle(a, b, h * 0.14);
}
const one = (g: Pen, b: Bone, x: number, y: number, size: number, f: number, facing: number): void => {
  const turn = facing * (b.tilt + b.spin * (f - b.land)) * rad;
  if (b.size > 40) bar(g, x, y, size, turn);
  else coin(g, x, y, size * 0.32, Math.cos(turn * 0.8));
};
export const makeItRain: MovePaint = (back, front, { f, x, y, floor, facing, calm }) => {
  const dusk = span(f, 1, 9) * (1 - span(f, 70, 90));
  back.fillStyle(0x0c1a2e, 0.55 * dusk).fillRect(-40, -40, 720, 440);
  for (const b of [...SMALL, ...HEROES]) {
    const hero = b.size > 40,
      X = x + facing * b.x,
      t = f - b.land;
    if (t < 0) {
      const p = flight(b, f);
      if (p.k <= 0) continue;
      // vàng bay ngang chỗ người ra đòn thì ở sau lưng, không che mặt
      const g = Math.abs(p.x) < 56 + b.size / 2 && p.up > floor - y - 24 ? back : front,
        gx = x + facing * p.x,
        gy = floor - p.up;
      comet(g.fillStyle(GOLD, 0.35), gx, gy, -facing * 0.42, -0.91, b.size * 0.3, b.size * 2.6);
      comet(g.fillStyle(0xffffff, 0.45), gx, gy, -facing * 0.42, -0.91, b.size * 0.14, b.size * 1.8);
      one(g, b, gx, gy, b.size, f, facing);
      continue;
    }
    if (t < 15) {
      const k = t / 15;
      front
        .lineStyle(1.6, LIGHT, 0.8 * (1 - k))
        .strokeEllipse(X, floor + 2, b.size * (0.8 + 2.4 * outCubic(k)), b.size * (0.2 + 0.5 * k));
      // xu nảy đi rồi nhỏ dần
      if (!hero)
        one(
          front,
          b,
          X + facing * (1.4 + noise(b.x) * 1.6) * t,
          floor - 6 - 3.4 * t + 0.27 * t * t,
          b.size * Math.min(1, 2 - 2 * k),
          f,
          facing,
        );
    }
    if (!hero) continue;
    const gone = f - SLAM,
      way = Math.sign(b.x - SLAM_X + 1) * facing;
    if (gone < 1) bar(back, X, floor - 8, b.size, facing * (b.x % 3) * 5 * rad);
    else if (gone < 24)
      bar(
        front,
        X + way * (3 + 9 * noise(b.x)) * gone,
        floor - 20 - (5 + 8 * noise(b.x + 7)) * gone + 0.33 * gone * gone,
        b.size * (1 - span(gone, 14, 24)),
        way * gone * (0.25 + 0.4 * noise(b.x + 3)),
      );
  }
  const sx = x + facing * SLAM_X,
    warn = span(f, 40, SLAM);
  if (warn > 0 && f < SLAM + 3) {
    back.fillStyle(0x000000, 0.5 * warn).fillEllipse(sx, floor + 4, 40 + 150 * warn, 8 + 18 * warn);
    back.lineStyle(2, 0xff4a4a, warn).strokeEllipse(sx, floor + 4, 230 - 80 * warn, 34 - 8 * warn);
  }
  const size = 128;
  if (f >= 44 && f < SLAM + 3) {
    const k = span(f, 44, SLAM),
      fall = k * k,
      gx = sx - facing * (1 - fall) * 150,
      gy = lerp(-150, floor - size / 2, fall);
    if (f < SLAM - 0.5)
      for (const [w, len, color, a] of [
        [74, 330, 0xff7a1f, 0.4],
        [52, 260, GOLD, 0.5],
        [28, 190, 0xffffff, 0.55],
      ] as const)
        comet(front.fillStyle(color, a * k), gx, gy, -facing * 0.42, -0.91, w, len);
    safe(front, gx, gy, size, facing * lerp(-70, 0, k) * rad, false);
  }
  // cửa bung, vàng phun ra như núi lửa
  const out = f - SLAM - 3;
  if (out >= 0 && f < 92) {
    const s = size * (1 - span(f, 82, 92));
    if (s > 1) safe(back, sx, floor - s / 2, s, 0, true);
    for (let i = 0; i < (calm ? 12 : 34); i++) {
      const t = out - i * 0.35;
      if (t < 0) continue;
      const cy = floor - size * 0.6 - (6 + 6 * noise(i + 500)) * t + 0.3 * t * t;
      if (cy < floor) coin(front, sx + (noise(i + 520) - 0.5) * 15 * t, cy, 5 + 6 * noise(i + 540), Math.cos(t * 0.4 + i));
    }
    if (out < 26) {
      const h = 34 * (1 - span(out, 14, 26)),
        dx = sx + facing * (30 + 9 * out),
        dy = floor - 60 - 8 * out + 0.34 * out * out,
        turn = facing * 0.28 * out;
      shape(front, dx, dy, turn, box(-h - 2.5, -h - 2.5, h + 2.5, h + 2.5), INK);
      shape(front, dx, dy, turn, box(-h, -h, h, h), 0x6d778f);
      shape(front, dx, dy, turn, box(-h * 0.8, -h * 0.8, h * 0.8, h * 0.8), 0x525b72);
      shape(front, dx, dy, turn, box(h * 0.4, -h * 0.35, h * 0.6, h * 0.35), 0xe0393e);
      front.fillStyle(INK, 1).fillCircle(dx, dy, h * 0.36);
      front.fillStyle(0xdfe5ee, 1).fillCircle(dx, dy, h * 0.28);
    }
  }
  debris(front, f, {
    from: SLAM + 1,
    x: sx,
    y: floor - 24,
    n: calm ? 14 : 30,
    power: 8.5,
    colors: [GOLD, LIGHT, 0x525b72, 0xffb52e],
    life: 30,
    pull: 0.3,
  });
  shock(back, front, f - SLAM, sx, floor, calm);
  const lift = span(f, 3, 8) * (1 - span(f, 60, 66));
  for (let i = 0; i < 3; i++) {
    const t = (f / 16 + i / 3) % 1;
    back.lineStyle(2.2 * (1 - t) + 0.4, LIGHT, 0.8 * lift * (1 - t)).strokeEllipse(x, y + 4 + 22 * t, 26 + 42 * t, 7 + 9 * t);
  }
};

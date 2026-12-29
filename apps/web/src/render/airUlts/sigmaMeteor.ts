/** Sigma Meteor: gồng giữa hào quang vàng, rồi lao xuống như sao băng. Mốc khung khớp với `airUlt` trong packages/sim/src/characters/gigachad.ts. */
import { INK, debris, points, wind } from '../cinematics/brushes.ts';
import type { Point } from '../cinematics/brushes.ts';
import { clamp, noise, outCubic, span } from '../cinematics/engine.ts';
import type { Pen } from '../cinematics/engine.ts';
import type { MovePaint } from '../movePaint.ts';
import { comet, shock } from './boneRain.ts';

/** khung bắt đầu lao, và khung chạm đất (chạm lúc nào thì sim cũng nhảy tới khung này) */
export const DIVE = 21;
export const CRASH = 47;
/** mỗi khung lao tới trước và xuống dưới chừng này px */
const VX = 220 / 26,
  VY = 320 / 26,
  FAST = Math.hypot(VX, VY);
const FIRE = [0xff5a1f, 0xff9a2b, 0xffd35a, 0xfff6d0] as const;

/** Lưỡi lửa nhọn kéo ngược hướng lao. */
function tongues(g: Pen, f: number, x: number, y: number, ux: number, uy: number, power: number): void {
  for (let i = 0; i < 22; i++) {
    const layer = Math.min(3, Math.trunc(i / 6)),
      side = (noise(i + 10) - 0.5) * (92 - layer * 20),
      len = (250 - layer * 48) * (0.55 + 0.45 * noise(i + Math.trunc(f / 2) * 31)) * power,
      w = (17 - layer * 3) * (0.7 + 0.5 * noise(i + 50)),
      bx = x - uy * side,
      by = y + ux * side,
      flick = 9 * Math.sin(f * 0.9 + i);
    // lưỡi nào cũng chụm dần về giữa đuôi
    const dx = ux * len - uy * (flick - side * 0.55),
      dy = uy * len + ux * (flick - side * 0.55),
      n = Math.hypot(dx, dy) || 1;
    comet(g.fillStyle(FIRE[layer]!, 0.36 + 0.08 * layer), bx, by, dx / n, dy / n, w, n);
  }
}
/** Cột lửa bốc từ sàn, thân phình rồi nhọn dần và uốn éo. */
function pillar(g: Pen, f: number, x: number, floor: number, w: number, h: number, seed: number): void {
  const at = (s: number, side: number): Point => {
    const half = w * (0.7 + 0.45 * Math.sin(Math.PI * Math.min(1, s * 1.8))) * (1 - s) ** 0.7;
    return [x + side * half + 9 * s * Math.sin(f * 0.75 + seed + s * 5), floor + 6 - h * s];
  };
  const up = [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1];
  g.fillPoints(points([...up.map((s) => at(s, -1)), ...up.map((s) => at(1 - s, 1))]), true);
}
/** Hố lõm và các đường nứt đỏ rực, vẽ dẹt theo mặt sàn. */
function crater(g: Pen, t: number, x: number, floor: number): void {
  if (t < 0) return;
  const grow = outCubic(span(t, 0, 5)),
    fade = 1 - span(t, 22, 32);
  g.fillStyle(0x1a0f0c, 0.75 * fade).fillEllipse(x, floor + 6, 150 * grow, 30 * grow);
  g.fillStyle(0xff6a1f, 0.55 * fade * (1 - span(t, 6, 26))).fillEllipse(x, floor + 6, 104 * grow, 18 * grow);
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2 + 0.3 * noise(i),
      far = (55 + 50 * noise(i + 20)) * grow,
      path: Point[] = [0.3, 0.52, 0.74, 1].map((r, j) => {
        const bend = a + (noise(i * 7 + j) - 0.5) * 0.42;
        return [x + Math.cos(bend) * far * r, floor + 6 + Math.sin(bend) * far * r * 0.24];
      });
    g.lineStyle(3.6, INK, 0.9 * fade).strokePoints(points(path));
    g.lineStyle(1.5, 0xffa53a, fade * (1 - span(t, 8, 20))).strokePoints(points(path));
  }
}
export const sigmaMeteor: MovePaint = (back, front, { f, x, y, floor, facing, calm }) => {
  const dusk = span(f, 1, 8) * (1 - span(f, 58, 78));
  back.fillStyle(0x1c0f08, 0.5 * dusk).fillRect(-40, -40, 720, 440);
  const chest = y - 52;
  if (f < DIVE + 3) {
    // quạt sáng vàng xoay chậm sau lưng
    const on = span(f, 2, 9) * (1 - span(f, DIVE - 1, DIVE + 3)),
      turn = f * (calm ? 0.004 : 0.022);
    for (let i = 0; i < 16; i++) {
      const a = turn + (i / 16) * Math.PI * 2,
        w = 0.07 + 0.06 * noise(i + 70),
        far = 230 + 190 * noise(i + 90),
        at = (r: number, b: number): Point => [x + Math.cos(b) * far * r, chest + Math.sin(b) * far * r];
      // thoi dài nhọn hai đầu, chồng ba lớp cho mềm mép
      for (const [m, len, alpha] of [
        [1.5, 1, 0.1],
        [1, 0.88, 0.16],
        [0.5, 0.74, 0.26],
      ] as const)
        back
          .fillStyle(i % 2 ? 0xffd35a : 0xfff0b0, alpha * on)
          .fillPoints(points([[x, chest], at(0.5 * len, a - w * m), at(len, a), at(0.5 * len, a + w * m)]), true);
    }
    // đốm lửa hút vào người, mỗi lúc một dày
    for (let i = 0; i < 26; i++) {
      const at = 6 + 11 * noise(i + 130),
        k = span(f, at, at + 7);
      if (k <= 0 || k >= 1) continue;
      const a = noise(i + 150) * Math.PI * 2 + k * 0.7,
        r = 120 * (1 - k * k) + 8;
      front.fillStyle(FIRE[1 + (i % 3)]!, k).fillCircle(x + Math.cos(a) * r, chest + Math.sin(a) * r, 1.4 + 2.6 * k);
    }
  }
  const ux = (-facing * VX) / FAST,
    uy = -VY / FAST;
  if (f >= DIVE && f < CRASH) {
    wind(back, f, Math.atan2(-uy, -ux), -34, 0xffe3a6, calm ? 0.12 : 0.4);
    const cx = x + facing * 8,
      cy = y - 34;
    tongues(back, f, cx, cy, ux, uy, 0.35 + 0.65 * span(f, DIVE, DIVE + 5));
    // than hồng rơi lại dọc đường bay
    for (let i = 0; i < 34; i++) {
      const born = DIVE + i * 0.8,
        t = f - born;
      if (t < 0 || t > 12) continue;
      const side = (noise(i + 170) - 0.5) * 60;
      front
        .fillStyle(FIRE[i % 3]!, 1 - t / 12)
        .fillCircle(cx + ux * FAST * t - uy * side, cy + uy * FAST * t + ux * side + 0.12 * t * t, 3.6 * (1 - t / 14));
    }
  }
  if (f < CRASH) return;
  const t = f - CRASH;
  crater(back, t, x, floor);
  // vệt sao băng còn hằn trên trời rồi tan
  if (t < 12) tongues(back, CRASH, x, floor - 30, ux, uy, 1.25 * (1 - t / 12));
  // sáu cột lửa phụt lên dọc theo vùng chấn động, từ giữa toả ra hai bên
  for (const [k, far] of [0, 24, -46, 62, -78, 92].entries()) {
    const p = t - k * 0.9;
    if (p <= 0 || p >= 17) continue;
    const X = x + facing * far,
      tall = (185 - Math.abs(far) * 0.8) * Math.sin(Math.PI * clamp(p / 17) ** 0.6);
    for (const [j, color] of FIRE.entries())
      pillar(back.fillStyle(color, 0.62), f, X, floor, (22 - j * 5) * (1 - p / 26), tall * (1 - j * 0.19), k * 2);
  }
  debris(front, f, {
    from: CRASH,
    x,
    y: floor - 8,
    n: calm ? 14 : 36,
    power: 8,
    colors: [0x4a3a30, 0x8a6a4a, 0xff9a2b, 0x2b201a],
    life: 32,
    pull: 0.32,
  });
  // đất hai bên bị hất lên thành từng tảng rồi rơi lại
  for (let i = 0; i < 10; i++) {
    const way = i % 2 ? 1 : -1,
      far = 26 + 13 * i,
      p = t - i * 0.7;
    if (p < 0 || p > 22) continue;
    const up = Math.sin((p / 22) * Math.PI) * (46 - 2.6 * i),
      s = 7.5 - i * 0.35 - 2 * noise(i + 190),
      X = x + way * far,
      Y = floor + 4 - up,
      a = way * p * 0.09,
      at = (u: number, w: number): Point => [
        X + (Math.cos(a) * u - Math.sin(a) * w) * s,
        Y + (Math.sin(a) * u + Math.cos(a) * w) * s,
      ];
    front
      .fillStyle(INK, clamp((22 - p) / 5))
      .fillPoints(points([at(-1.25, -0.6), at(-0.2, -1.3), at(1.25, -0.7), at(1.1, 1), at(-1, 1.1)]), true);
    front
      .fillStyle(0x9a7a58, clamp((22 - p) / 5))
      .fillPoints(points([at(-0.95, -0.42), at(-0.15, -1), at(0.95, -0.5), at(0.8, 0.72), at(-0.75, 0.8)]), true);
  }
  shock(back, front, t, x, floor, calm);
};

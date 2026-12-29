/** Biểu tượng của từng tác dụng trên bảng máu, vẽ bằng nét để nhỏ xíu vẫn rõ. */
import { points } from './cinematics/brushes.ts';
import type { Point } from './cinematics/brushes.ts';
import type { Pen } from './cinematics/engine.ts';
import { easeOut } from './motion.ts';
import { STATUS_COLOR } from './status.ts';
import type { StatusIcon, StatusId } from './status.ts';

const INK = 0x1b1030;
/** Hình trong ô vuông -1..1, y hướng xuống. */
export const GLYPHS: Readonly<Record<StatusId, readonly (readonly Point[])[]>> = {
  // tia chớp
  haste: [
    [
      [0.25, -1],
      [-0.6, 0.15],
      [-0.05, 0.15],
      [-0.25, 1],
      [0.6, -0.2],
      [0.05, -0.2],
    ],
  ],
  // ngọn lửa
  power: [
    [
      [0, -1],
      [0.35, -0.45],
      [0.5, -0.6],
      [0.75, 0.2],
      [0.45, 0.85],
      [0, 1],
      [-0.45, 0.85],
      [-0.75, 0.2],
      [-0.4, -0.3],
    ],
  ],
  // con mắt, thêm gạch chéo ở drawIcon
  stealth: [
    [
      [-1, 0],
      [-0.5, -0.5],
      [0, -0.65],
      [0.5, -0.5],
      [1, 0],
      [0.5, 0.5],
      [0, 0.65],
      [-0.5, 0.5],
    ],
  ],
  // quả tạ
  gains: [
    [
      [-1, -0.7],
      [-0.55, -0.7],
      [-0.55, -0.18],
      [0.55, -0.18],
      [0.55, -0.7],
      [1, -0.7],
      [1, 0.7],
      [0.55, 0.7],
      [0.55, 0.18],
      [-0.55, 0.18],
      [-0.55, 0.7],
      [-1, 0.7],
    ],
  ],
  // ổ khoá: thân rồi tới quai
  sealed: [
    [
      [-0.75, -0.1],
      [0.75, -0.1],
      [0.75, 0.95],
      [-0.75, 0.95],
    ],
    [
      [-0.55, -0.1],
      [-0.55, -0.65],
      [-0.25, -1],
      [0.25, -1],
      [0.55, -0.65],
      [0.55, -0.1],
      [0.25, -0.1],
      [0.25, -0.6],
      [-0.25, -0.6],
      [-0.25, -0.1],
    ],
  ],
  // ngôi sao
  form: [
    Array.from({ length: 10 }, (_, k): Point => {
      const a = (k * Math.PI) / 5 - Math.PI / 2,
        r = k % 2 ? 0.45 : 1;
      return [Math.cos(a) * r, Math.sin(a) * r];
    }),
  ],
};
/** Cỡ của biểu tượng lúc này: đập vào lúc mới có, nhấp nháy hai giây cuối. */
export function iconPulse(v: StatusIcon, frame: number): { scale: number; bright: boolean } {
  return {
    scale: 1 + 0.9 * (1 - easeOut(v.age / 10)),
    bright: v.frames >= 120 || frame % 16 < 9,
  };
}
export function drawIcon(g: Pen, v: StatusIcon, x: number, y: number, r: number, aura: number, frame: number): void {
  const color = v.id === 'form' ? aura : v.id === 'gains' ? 0xffb930 : v.id === 'sealed' ? 0xc5cbe0 : STATUS_COLOR[v.id],
    { scale, bright } = iconPulse(v, frame),
    z = r * scale,
    from = -Math.PI / 2;
  g.fillStyle(INK, 1).fillCircle(x, y, z + 2);
  g.fillStyle(0x43306b, 1).fillCircle(x, y, z - 1.4);
  g.lineStyle(2.6, 0x6d5a8c, 1).strokeCircle(x, y, z - 0.4);
  // vòng đếm giờ: cạn dần theo chiều kim đồng hồ
  g.lineStyle(2.6, bright ? color : 0xffffff, 1);
  g.beginPath();
  g.arc(x, y, z - 0.4, from + Math.PI * 2 * (1 - v.left), from + Math.PI * 2, false);
  g.strokePath();
  const size = z * 0.56;
  for (const shape of GLYPHS[v.id])
    g.fillStyle(bright ? color : 0xffffff, 1).fillPoints(points(shape.map(([a, b]): Point => [x + a * size, y + b * size])), true);
  if (v.id === 'stealth') {
    g.fillStyle(0x43306b, 1).fillCircle(x, y, size * 0.32);
    g.lineStyle(2.8, INK, 1).lineBetween(x - size * 0.85, y + size * 0.85, x + size * 0.85, y - size * 0.85);
    g.lineStyle(1.5, 0xffffff, 1).lineBetween(x - size * 0.85, y + size * 0.85, x + size * 0.85, y - size * 0.85);
  }
}

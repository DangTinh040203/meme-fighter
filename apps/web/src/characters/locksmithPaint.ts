/** Đồ nghề của Safecracker và Day Job vẽ bằng nét: móc đu, ổ khoá bập lên người, thước, dàn giáo, gạch rơi, cà phê. */
import { INK } from '../render/cinematics/brushes.ts';
import type { Pen } from '../render/cinematics/engine.ts';
import type { MovePaint, MovePaintTable, PaintAt } from '../render/movePaint.ts';

const GOLD = 0xffd23f,
  STEEL = 0x8f9aad,
  PALE = 0xeef2f7,
  BLUE = 0x3f7fd6,
  BRICK = 0xc4553a,
  WOOD = 0xd9a25a;

const clamp = (v: number): number => Math.max(0, Math.min(1, v));
/** đoạn thẳng có viền đậm */
function bar(g: Pen, x1: number, y1: number, x2: number, y2: number, w: number, color: number, alpha = 1): void {
  g.lineStyle(w + 2.4, INK, alpha).lineBetween(x1, y1, x2, y2);
  g.lineStyle(w, color, alpha).lineBetween(x1, y1, x2, y2);
}
function box(g: Pen, x: number, y: number, w: number, h: number, color: number, alpha = 1): void {
  g.fillStyle(INK, alpha).fillRect(x - w / 2 - 1.4, y - h / 2 - 1.4, w + 2.8, h + 2.8);
  g.fillStyle(color, alpha).fillRect(x - w / 2, y - h / 2, w, h);
}
function padlock(g: Pen, x: number, y: number, size: number, alpha: number): void {
  g.lineStyle(5 * size, INK, alpha).strokeCircle(x, y - 8 * size, 7 * size);
  g.lineStyle(2.4 * size, STEEL, alpha).strokeCircle(x, y - 8 * size, 7 * size);
  box(g, x, y + 3 * size, 22 * size, 18 * size, GOLD, alpha);
  g.fillStyle(INK, alpha).fillCircle(x, y + 1 * size, 3 * size);
  g.fillRect(x - 1.4 * size, y + 1 * size, 2.8 * size, 8 * size);
}

/** W + U: dây móc căng ra phía trước lên cao, người đu theo thì dây ngắn lại */
const grapple: MovePaint = (back, _front, a) => {
  if (a.f < 4 || a.f > 25) return;
  const out = clamp((a.f - 4) / 5),
    left = 1 - clamp((a.f - 9) / 16) * 0.7,
    hx = a.x + a.facing * 12,
    hy = a.y - 46,
    tx = hx + a.facing * 100 * out * left,
    ty = hy - 76 * out * left;
  bar(back, hx, hy, tx, ty, 2, WOOD);
  back.lineStyle(5, INK, 1).strokeCircle(tx + a.facing * 4, ty - 3, 5);
  back.lineStyle(2.4, GOLD, 1).strokeCircle(tx + a.facing * 4, ty - 3, 5);
};

/** Triple Lock: ba ổ khoá lần lượt chụp xuống người đối thủ, đúng khung trúng 16, 28, 40 */
const tripleLock: MovePaint = (_back, front, a) => {
  if (!a.foe) return;
  const near = Math.abs(a.foe.x - a.x) <= 230,
    x = near ? a.foe.x : a.x + a.facing * 230,
    y = near ? a.foe.y : a.floor;
  [16, 28, 40].forEach((hit, k) => {
    const t = a.f - hit;
    if (t < -7 || a.f > 52) return;
    const fall = clamp(-t / 7),
      alpha = near ? 1 : 0.5;
    padlock(front, x + (k - 1) * 15, y - 30 - k * 19 - fall * 46, 0.9 + (t >= 0 && t < 4 ? 0.3 : 0), alpha);
  });
};

/** thước gấp: từng khúc vàng duỗi ra từ tay tới hết tầm */
function rule(from: number, to: number, reach: number, high: number, drop = 0): MovePaint {
  return (_back, front, a) => {
    if (a.f < from - 3 || a.f > to + 5) return;
    const grow = a.f < from ? clamp((a.f - from + 3) / 3) : 1 - clamp((a.f - to) / 5),
      sx = a.x + a.facing * 16,
      sy = a.y - high,
      n = 5;
    for (let k = 0; k < n; k++) {
      const u = (w: number) => sx + a.facing * (reach - 16) * grow * (w / n),
        v = (w: number) => sy + drop * grow * (w / n) + (w % 2 ? -2.5 : 2.5) * grow;
      bar(front, u(k), v(k), u(k + 1), v(k + 1), 3.6, k % 2 ? 0xffe27a : GOLD);
      front.fillStyle(INK, 1).fillCircle(u(k + 1), v(k + 1), 1.6);
    }
  };
}

/** D + U: thước dây phóng 230 px rồi cuộn về */
const tape: MovePaint = (_back, front, a) => {
  if (a.f < 12 || a.f > 44) return;
  const long = a.f < 16 ? clamp((a.f - 11) / 4) : 1 - clamp((a.f - 19) / 20),
    sx = a.x + a.facing * 16,
    sy = a.y - 37,
    tip = sx + a.facing * 214 * long;
  bar(front, sx, sy, tip, sy, 5, GOLD);
  for (let d = 10; d < 214 * long; d += 10)
    front.lineStyle(1, INK, 1).lineBetween(sx + a.facing * d, sy - 2.5, sx + a.facing * d, sy + (d % 50 ? 0 : 2.5));
  box(front, tip, sy, 5, 12, STEEL);
  box(front, sx, sy, 13, 13, 0xffb52e);
};

/** W + U: dàn giáo mọc lên dưới chân */
const scaffold: MovePaint = (back, _front, a) => {
  if (a.f < 4) return;
  const alpha = 1 - clamp((a.f - 20) / 14),
    rise = clamp((a.f - 5) / 12),
    top = a.floor - 100 * rise + 2;
  if (!alpha) return;
  const cx = a.x;
  for (const dx of [-24, 24]) bar(back, cx + dx, a.floor, cx + dx, top, 3, STEEL, alpha);
  for (let y = a.floor; y - 25 > top; y -= 25) bar(back, cx - 24, y, cx + 24, y - 25, 1.6, STEEL, alpha);
  for (let y = top; y < a.floor - 8; y += 33) box(back, cx, y + 3, 62, 6, WOOD, alpha);
};

/** gạch và thùng rơi xuống đầu đối thủ, mỗi cục một nhịp trúng */
function rain(first: number, every: number, count: number, size: number): MovePaint {
  return (_back, front, a) => {
    if (!a.foe) return;
    for (let k = 0; k < count; k++) {
      const t = a.f - (first + k * every);
      if (t < -10 || t > 8) continue;
      const x = a.foe.x + ((k % 3) - 1) * 12,
        y = a.foe.y - 62 + (t < 0 ? t * 11 : t * 4),
        alpha = 1 - clamp((t - 2) / 6),
        lean = (k % 2 ? 1 : -1) * 3;
      box(front, x, y, size, size * 0.62, k % 2 ? BRICK : WOOD, alpha);
      bar(front, x - size / 2, y - lean, x + size / 2, y + lean, 1.2, PALE, alpha);
    }
  };
}

/** cả bức tường gạch đổ ập xuống */
const wall: MovePaint = (back, front, a) => {
  if (!a.foe) return;
  const up = clamp((a.f - 8) / 14),
    fall = clamp((a.f - 62) / 14),
    alpha = 1 - clamp((a.f - 78) / 12);
  if (!up || !alpha) return;
  const x = a.foe.x;
  for (let row = 0; row < 6; row++)
    for (let col = -2; col <= 2; col++) {
      const bx = x + col * 21 + (row % 2 ? 10 : 0) + fall * col * 12,
        by = a.floor - 8 - row * 17 * up + fall * row * 14;
      box(back, bx, Math.min(by, a.floor - 6), 19, 14, BRICK, 0.8 * alpha);
    }
  rain(24, 9, 6, 24)(back, front, a);
};

/** W + I: cốc cà phê bốc khói */
const coffee: MovePaint = (_back, front, a: PaintAt) => {
  if (a.f < 8) return;
  const x = a.x + a.facing * 22,
    y = a.y - 50;
  front.lineStyle(3, INK, 1).strokeCircle(x + a.facing * 8, y, 5);
  box(front, x, y, 14, 17, PALE);
  front.fillStyle(BLUE, 1).fillRect(x - 7, y - 2, 14, 5);
  if (a.calm) return;
  for (let k = 0; k < 2; k++) {
    const t = (a.f / 14 + k / 2) % 1;
    front
      .lineStyle(2, PALE, 0.8 * (1 - t))
      .lineBetween(x - 3 + k * 6, y - 11 - t * 18, x - 3 + k * 6 + Math.sin(t * 6) * 3, y - 18 - t * 18);
  }
};

export const locksmithPaint: MovePaintTable = { upS: grapple, ult: tripleLock };
export const dayJobPaint: MovePaintTable = {
  j1: rule(8, 9, 98, 43),
  j2: rule(9, 10, 112, 39),
  j3: rule(11, 13, 130, 36),
  airJ: rule(7, 11, 66, 18, 8),
  airJ2: rule(10, 14, 74, 30, 34),
  sweep: rule(10, 12, 114, 8),
  forwardS: tape,
  upS: scaffold,
  airUlt: rain(13, 7, 5, 20),
  super: wall,
  support: coffee,
};

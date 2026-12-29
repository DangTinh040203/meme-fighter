/** Nét vẽ dùng chung cho các cảnh. Hàm nào cũng chỉ phụ thuộc thời điểm, nên vẽ ở khung lẻ vẫn trôi đều. */
import type Phaser from 'phaser';
import { clamp, lerp, noise, span } from './engine.ts';
import { BACKDROPS } from './fxArt.ts';
import type { FxName } from './fxArt.ts';
import type { Layer, Pen, Plate, Sprite, Words } from './engine.ts';

export const INK = 0x1b120e;
export type Point = readonly [x: number, y: number];
/** Graphics chỉ đọc x, y; nạp Phaser thật ở đây thì test chạy ngoài trình duyệt sẽ hỏng */
export const points = (list: readonly Point[]): Phaser.Math.Vector2[] => list.map(([x, y]) => ({ x, y }) as Phaser.Math.Vector2);
export const mixColor = (a: number, b: number, t: number): number =>
  [16, 8, 0].reduce((n, k) => n | (Math.round(lerp((a >> k) & 255, (b >> k) & 255, clamp(t))) << k), 0);
const wrap = (v: number, n: number): number => ((v % n) + n) % n;

export function sky(g: Pen, top: number, bottom: number): void {
  for (let i = 0; i < 60; i++) g.fillStyle(mixColor(top, bottom, i / 59), 1).fillRect(-60, -60 + i * 8, 760, 9);
}
export function stars(g: Pen, dx: number, dy: number, alpha: number): void {
  if (alpha <= 0) return;
  for (let i = 0; i < 90; i++) {
    const near = 0.3 + noise(i) * 0.9;
    g.fillStyle(i % 7 ? 0xffffff : 0xffe27a, clamp(alpha * near)).fillCircle(
      wrap(noise(i + 100) * 760 + dx * near, 760) - 60,
      wrap(noise(i + 200) * 480 + dy * near, 480) - 60,
      0.5 + near * 1.1,
    );
  }
}
export interface Sky {
  scroll: number;
  n: number;
  size: number;
  color: number;
  /** màu mặt dưới */
  shade: number;
}
/** Mây trôi dọc `scroll` px. */
export function clouds(g: Pen, { scroll, n, size, color, shade }: Sky): void {
  for (let i = 0; i < n; i++) {
    const d = size * (0.7 + noise(i + 5) * 0.8),
      y = wrap(noise(i + 7) * 700 + scroll * (0.8 + noise(i + 9) * 0.5), 700) - 170,
      x = noise(i + 40) * 700 - 30;
    for (const [tone, drop, cut] of [
      [shade, 5, 0],
      [color, 0, 2],
    ] as const) {
      g.fillStyle(tone, 1);
      for (const [ox, oy, r] of [
        [-44, 8, 17],
        [-18, -4, 25],
        [14, -9, 29],
        [42, 5, 20],
      ] as const)
        g.fillCircle(x + ox * d, y + (oy + drop) * d, (r - cut) * d);
    }
  }
}
/** Vệt gió chạy theo hướng `angle` (radian). */
export function wind(g: Pen, f: number, angle: number, speed: number, color: number, alpha: number): void {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  for (let i = 0; i < 22; i++) {
    const along = wrap(noise(i + 300) * 1000 + f * speed * (0.7 + noise(i) * 0.6), 1000) - 500,
      across = (noise(i + 330) - 0.5) * 760,
      len = 40 + noise(i + 360) * 90,
      x = 320 + c * along - s * across,
      y = 180 + s * along + c * across;
    g.lineStyle(1 + noise(i + 5) * 2, color, alpha).lineBetween(x, y, x + c * len, y + s * len);
  }
}
export interface Shards {
  from: number;
  x: number;
  y: number;
  n: number;
  power: number;
  colors: readonly number[];
  life?: number;
  /** trọng lực, px mỗi khung mỗi khung */
  pull?: number;
}
/** Mảnh vụn văng ra từ khung `from`. */
export function debris(g: Pen, f: number, o: Shards): void {
  const t = f - o.from,
    k = t / (o.life ?? 26);
  if (k <= 0 || k >= 1) return;
  for (let i = 0; i < o.n; i++) {
    const r = noise(i + 600),
      a = r * Math.PI * 2,
      v = o.power * (0.4 + noise(i + 640)),
      s = (3 + noise(i + 660) * 7) * (1 - k * 0.6),
      x = o.x + Math.cos(a) * v * t,
      y = o.y + Math.sin(a) * v * t + (o.pull ?? 0.12) * t * t,
      turn = t * (r - 0.5) * 0.7,
      at = (u: number, w: number): Point => [
        x + Math.cos(turn) * u - Math.sin(turn) * w,
        y + Math.sin(turn) * u + Math.cos(turn) * w,
      ];
    g.fillStyle(o.colors[i % o.colors.length]!, clamp((1 - k) * 2)).fillPoints(
      points([at(-s, -s * 0.6), at(s, -s * 0.7), at(s * 0.8, s * 0.6), at(-s * 0.7, s * 0.5)]),
      true,
    );
  }
}
/** Dây thừng có viền đậm. */
export function rope(g: Pen, list: readonly Point[], width: number): void {
  g.lineStyle(width + 2.4, INK, 1).strokePoints(points(list));
  g.lineStyle(width, 0xe0393e, 1).strokePoints(points(list));
}
/** Kính "deal with it" quanh gốc toạ độ, rộng chừng 29 px. */
export function shades(g: Pen): void {
  g.fillStyle(0x0b0b0d, 1).fillRect(-14, -4, 29, 3);
  for (const x of [-10, 3]) {
    g.fillStyle(0x0b0b0d, 1).fillRect(x, -2, 11, 4);
    g.fillRect(x + 1.5, 2, 8, 2.4);
    g.fillStyle(0xffffff, 1).fillRect(x + 2, -1, 2, 2);
    g.fillRect(x + 4, 1, 2, 2);
  }
}
/** Tia toả ra từ một điểm. */
export function rays(g: Pen, x: number, y: number, turn: number, dark: number, light: number, n = 14): void {
  g.fillStyle(dark, 1).fillRect(-80, -80, 800, 520);
  g.fillStyle(light, 1);
  for (let i = 0; i < n; i++) {
    const a = turn + (i * Math.PI * 2) / n,
      b = a + Math.PI / n;
    g.fillTriangle(x, y, x + Math.cos(a) * 900, y + Math.sin(a) * 900, x + Math.cos(b) * 900, y + Math.sin(b) * 900);
  }
}

const cover = (id: string, from: number, to: number, draw: (g: Pen, f: number) => void): Layer => ({
  kind: 'paint',
  id,
  near: 0,
  from,
  to,
  draw,
});
/** Chớp: sáng dần trong `before` khung rồi tắt trong `after` khung. Che chỗ cắt cảnh. */
export const flash = (at: number, before: number, after: number, calm: boolean, peak = 1, color = 0xffffff): Layer =>
  cover(`flash${at}`, at - before, at + after, (g, f) => {
    const k = f < at ? 1 - (at - f) / before : (1 - (f - at) / after) ** 2;
    g.fillStyle(color, clamp(k) * (calm ? Math.min(peak, 0.35) : peak)).fillRect(-20, -20, 680, 400);
  });
/** Máy quay quất sang cảnh khác: màn hình nhoè thành vệt trong 11 khung, đúng khung `at` thì kín hẳn. */
export const whip = (at: number, way: 'x' | 'y', colors: readonly [number, number, number], calm: boolean): Layer =>
  cover(`whip${at}`, at - 5, at + 6, (g, f) => {
    const t = f - at,
      k = clamp((1 - Math.abs(t) / 6) * 1.35);
    g.fillStyle(colors[0], k).fillRect(-20, -20, 680, 400);
    if (calm) return;
    for (let i = 0; i < 46; i++) {
      const size = 3 + noise(i + 800) * 13,
        len = 260 + noise(i + 840) * 420,
        go = (noise(i + 820) - 0.5) * 900 + t * 95;
      g.fillStyle(colors[i % 2 ? 1 : 2], k * 0.8);
      if (way === 'x') g.fillRect(320 - len / 2 - go, noise(i + 860) * 380 - 10, len, size);
      else g.fillRect(noise(i + 860) * 660 - 10, 180 - len / 2 + go, size, len);
    }
  });

interface Style {
  font?: Words['font'];
  /** đập từ to xuống nhỏ thay vì nảy ra */
  slam?: boolean;
  tilt?: number;
}
/** Chữ nảy ra rồi trôi nhẹ và tan. Dán lên màn hình, không theo máy quay. */
export const say = (
  text: string,
  from: number,
  to: number,
  x: number,
  y: number,
  size: number,
  color: string,
  { font = 'comic', slam = false, tilt = -4 }: Style = {},
): Layer => ({
  kind: 'words',
  id: `say ${text} ${from}`,
  near: 0,
  text,
  size,
  color,
  font,
  from,
  to,
  x,
  y: [
    [from, y],
    [to, y - 9, 'line'],
  ],
  angle: (f) => tilt + 1.6 * Math.sin((f - from) * 0.16),
  scale: [
    [from, slam ? 2.3 : 0.2],
    [from + (slam ? 7 : 9), 1, slam ? 'out' : 'back'],
    [to, 1.06, 'line'],
  ],
  alpha: (f) => span(f, from, from + 3) * (1 - span(f, to - 5, to)),
});
/** Bảng màu xoay vòng cho chữ của Doge. */
export const WOW = ['#ff7ae0', '#5fe8ff', '#fff04a', '#8dff7a', '#ffb347'] as const;

/** Một lượt hiệu ứng vẽ tay nổ ra ở (x, y), nở từ cỡ `small` tới cỡ `big`. */
export const burst = (
  art: FxName,
  at: number,
  life: number,
  x: number,
  y: number,
  small: number,
  big: number,
  more: Partial<Sprite> = {},
): Layer => ({
  kind: 'fx',
  id: `${art} ${at} ${x} ${y}`,
  art,
  from: at,
  to: at + life,
  x,
  y,
  scale: [
    [at, small],
    [at + life, big, 'out'],
  ],
  ...more,
});
export interface Billow {
  from: number;
  x: number;
  y: number;
  n: number;
  /** số khung giữa hai cụm */
  gap: number;
  /** toả ra xa nhất bao nhiêu px mỗi bên */
  wide: number;
  size: number;
  life: number;
}
/** Khói cuồn cuộn toả ra hai bên từ một chỗ: nhiều cụm lệch giờ, lệch cỡ. */
export const billow = (o: Billow): Layer[] =>
  Array.from({ length: o.n }, (_, i): Layer => {
    const at = o.from + i * o.gap,
      far = (i % 2 ? 1 : -1) * o.wide * (0.25 + 0.75 * noise(i + 500)),
      size = o.size * (0.7 + 0.6 * noise(i + 520));
    return burst('smoke', at, o.life * (0.8 + 0.4 * noise(i + 540)), o.x, o.y, size * 0.5, size * 1.3, {
      id: `smoke ${o.from} ${o.x} ${i}`,
      x: [
        [at, o.x],
        [at + o.life, o.x + far, 'out'],
      ],
      y: [
        [at, o.y],
        [at + o.life, o.y - 14 * noise(i + 560), 'line'],
      ],
      angle: far * 0.05,
    });
  });
/** Tranh nền của một cảnh, trôi chậm và lớn dần; chưa có tranh thì dùng nét vẽ `draw`. */
export const backdrop = (name: keyof typeof BACKDROPS, draw: (g: Pen, f: number) => void, move: Partial<Plate> = {}): Layer => {
  const image = BACKDROPS[name];
  return image ? { kind: 'plate', id: name, image, width: 860, x: 320, y: 180, near: 0.35, ...move } : { kind: 'paint', id: name, near: 0, draw };
};

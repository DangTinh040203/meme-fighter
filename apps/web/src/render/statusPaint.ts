/** Nét vẽ quanh người đang có tác dụng: tia lửa, hạt sáng, dấu cộng và trái tim lúc hồi máu, vệt gió lúc Zoomies. */
import type { FighterState, GameState } from '@meme/sim';
import { INK } from './cinematics/brushes.ts';
import type { Pen } from './cinematics/engine.ts';
import { STATUS_COLOR, healing, rising, vanished } from './status.ts';

export interface StatusAt {
  /** bàn chân trên màn hình, px logic, y hướng xuống */
  x: number;
  y: number;
  floor: number;
  scale: number;
  /** màu hào quang của dạng biến hình, null = đang ở dạng thường */
  aura: number | null;
  calm: boolean;
}
const JADE = 0x4dea7d,
  PINK = 0xff5d8f;

export function plus(g: Pen, x: number, y: number, r: number, color: number, alpha: number): void {
  const t = r * 0.62;
  for (const [grow, c] of [
    [1.4, INK],
    [0, color],
  ] as const) {
    g.fillStyle(c, alpha);
    g.fillRect(x - r - grow, y - t / 2 - grow, 2 * (r + grow), t + 2 * grow);
    g.fillRect(x - t / 2 - grow, y - r - grow, t + 2 * grow, 2 * (r + grow));
  }
}
export function heart(g: Pen, x: number, y: number, r: number, color: number, alpha: number): void {
  for (const [z, c] of [
    [r + 1.4, INK],
    [r, color],
  ] as const) {
    g.fillStyle(c, alpha);
    g.fillCircle(x - z * 0.5, y - z * 0.25, z * 0.56).fillCircle(x + z * 0.5, y - z * 0.25, z * 0.56);
    g.fillTriangle(x - z * 1.03, y - z * 0.02, x + z * 1.03, y - z * 0.02, x, y + z);
  }
}
/** Hạt lửa bay lên, gốc to ngọn nhỏ. */
function embers(g: Pen, frame: number, at: StatusAt, n: number, colors: readonly number[], seed: number): void {
  for (const m of rising(frame, n, 34, 22 * at.scale, 86 * at.scale, seed)) {
    const r = 3.8 * m.size * (1 - m.y / (150 * at.scale));
    g.fillStyle(colors[m.n % colors.length]!, 0.85 * m.alpha).fillCircle(at.x + m.x, at.y - m.y, Math.max(0.8, r));
  }
}
/** `back` nằm sau hai nhân vật, `front` nằm trước. */
export function paintStatus(back: Pen, front: Pen, s: Readonly<GameState>, f: Readonly<FighterState>, at: StatusAt): void {
  const { frame } = s,
    few = at.calm ? 0.4 : 1,
    many = (n: number) => Math.max(1, Math.round(n * few));
  if (f.action === 'ko') return;
  if (vanished(f)) {
    // chỉ có bụi dưới chân là tố cáo chỗ đứng
    if (f.y > 0) return;
    for (const m of rising(frame, f.vx ? 4 : 2, f.vx ? 18 : 40, 11, 7, 3))
      back.fillStyle(0xd9cdb8, 0.4 * m.alpha).fillEllipse(at.x + m.x - Math.sign(f.vx) * 6, at.floor - 1 - m.y, 9 * m.size, 4 * m.size);
    return;
  }
  const glow = (color: number, alpha: number) => {
    const beat = at.calm ? 0.5 : 0.5 + 0.5 * Math.sin(frame / 6);
    back.fillStyle(color, alpha * (0.6 + 0.4 * beat)).fillEllipse(at.x, at.floor, (74 + 10 * beat) * at.scale, 12 * at.scale);
    back.lineStyle(1.6, color, alpha * 1.6).strokeEllipse(at.x, at.floor, (88 + 14 * beat) * at.scale, 16 * at.scale);
  };
  if (at.aura !== null) {
    glow(at.aura, 0.3);
    embers(back, frame, at, many(16), [at.aura, 0xffffff], 0);
    embers(front, frame, at, many(5), [at.aura, 0xffffff], 40);
  }
  if (f.power) {
    glow(STATUS_COLOR.power, 0.34);
    embers(back, frame, at, many(10), [STATUS_COLOR.power, 0xffa23a, 0xffe08a], 80);
    embers(front, frame, at, many(4), [0xffa23a, STATUS_COLOR.power], 120);
  }
  if (f.haste && f.vx) {
    const go = Math.sign(f.vx);
    for (const m of rising(frame, many(7), 12, 14, 62, 160)) {
      const far = 26 + ((frame * 5 + m.n * 23) % 40),
        long = 20 + 26 * m.size;
      back
        .lineStyle(1 + 1.4 * m.size, m.n % 2 ? 0xffffff : STATUS_COLOR.haste, 0.75 * m.alpha)
        .lineBetween(at.x - go * far, at.y - 8 - m.y, at.x - go * (far + long), at.y - 8 - m.y);
    }
  } else if (f.haste)
    // đứng yên vẫn giậm chân sốt ruột
    for (const m of rising(frame, many(4), 16, 18, 26, 200))
      front.lineStyle(1.6, STATUS_COLOR.haste, 0.8 * m.alpha).lineBetween(at.x + m.x, at.y - m.y, at.x + m.x * 1.2, at.y - m.y - 7);
  if (healing(f))
    for (const m of rising(frame, many(9), 40, 30, 78, 240)) {
      if (m.n % 3 === 2) heart(front, at.x + m.x, at.y - 8 - m.y, 5.2 * m.size, PINK, m.alpha);
      else plus(front, at.x + m.x, at.y - 8 - m.y, 5 * m.size, JADE, m.alpha);
    }
}

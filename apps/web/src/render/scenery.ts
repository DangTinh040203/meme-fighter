/** Phần cử động nhẹ của phong cảnh từng sân: đèn lồng đung đưa, sương khói trôi, bụi nắng, mặt nước lăn tăn. Tất cả nằm sau lưng nhân vật. Không đụng tới Phaser. */
import { ARENAS, beltAt } from '@meme/sim';
import type { ArenaId, GameState } from '@meme/sim';
import { VIEW } from './coords.ts';

export interface Lantern {
  /** `lantern1`..`lantern8` trong ảnh `fx-arena` */
  name: string;
  x: number;
  /** đèn treo: chiều dài dây từ mép trên màn hình; đèn thả trôi: vị trí ban đầu */
  y: number;
  size: number;
  /** thả trôi lên, px mỗi khung; không ghi là đèn treo dây */
  rise?: number;
  /** màu quầng sáng quanh đèn */
  glow: number;
}
export interface Mist {
  /** `mist1`..`mist6` */
  name: string;
  x: number;
  y: number;
  size: number;
  /** px mỗi khung, âm là trôi sang trái */
  drift: number;
  alpha: number;
  tint: number;
}
export interface Scenery {
  lanterns?: readonly Lantern[];
  mist?: readonly Mist[];
  /** bụi vàng bay trong nắng: số hạt */
  motes?: number;
  /** mặt nước trong tranh bắt đầu từ hàng này, px */
  water?: number;
}
const wrap = (v: number, n: number): number => ((v % n) + n) % n;
const veil = (
  tint: number,
  alpha: number,
  spots: readonly (readonly [x: number, y: number, size: number, drift: number])[],
): Mist[] => spots.map(([x, y, size, drift], i) => ({ name: `mist${1 + (i % 6)}`, x, y, size, drift, alpha, tint }));

export const SCENERY: Record<ArenaId, Scenery> = {
  alley: {
    mist: veil(0xffdca0, 0.16, [
      [90, 196, 2.4, 0.05],
      [330, 176, 3, 0.07],
      [560, 204, 2.6, 0.06],
    ]),
    motes: 16,
  },
  gym: {
    mist: veil(0xffe6a0, 0.12, [
      [380, 150, 2.6, -0.05],
      [560, 190, 2.2, -0.04],
    ]),
    motes: 26,
  },
  launchpad: {
    lanterns: [
      { name: 'lantern5', x: 232, y: 210, size: 0.5, rise: 0.1, glow: 0xff5a2a },
      { name: 'lantern6', x: 566, y: 120, size: 0.62, rise: 0.12, glow: 0xffd24a },
      { name: 'lantern7', x: 420, y: 40, size: 0.42, rise: 0.08, glow: 0xff7a2a },
      { name: 'lantern6', x: 40, y: 160, size: 0.55, rise: 0.11, glow: 0xffd24a },
      { name: 'lantern5', x: 496, y: 250, size: 0.4, rise: 0.07, glow: 0xff5a2a },
    ],
    mist: veil(0xc4ccff, 0.2, [
      [60, 236, 2.8, 0.05],
      [300, 242, 3.2, 0.07],
      [560, 234, 2.6, 0.06],
    ]),
  },
  rink: {
    mist: veil(0xffffff, 0.34, [
      [120, 138, 3, 0.05],
      [330, 146, 3.4, 0.07],
      [520, 134, 2.8, 0.06],
      [220, 238, 2.6, 0.1],
      [600, 242, 2.4, 0.09],
    ]),
  },
  flood: {
    lanterns: [
      { name: 'lantern2', x: 34, y: 74, size: 1.15, glow: 0xffc04a },
      { name: 'lantern1', x: 106, y: 50, size: 0.95, glow: 0xff4a2a },
      { name: 'lantern4', x: 534, y: 50, size: 0.95, glow: 0x4ad0ff },
      { name: 'lantern3', x: 606, y: 78, size: 1.15, glow: 0xff4ab0 },
    ],
    mist: veil(0x9db4ff, 0.14, [
      [260, 176, 2.8, 0.05],
      [420, 190, 2.6, 0.06],
    ]),
    water: 254,
  },
  fine: {
    mist: veil(0x6b4038, 0.42, [
      [80, 96, 3.2, 0.09],
      [250, 130, 3.4, 0.07],
      [420, 104, 3, 0.1],
      [560, 140, 2.8, 0.08],
      [330, 190, 2.6, 0.06],
    ]),
  },
};
const EDGE = 60;
/** Đèn treo lắc quanh đầu dây, rất khẽ; đèn thả trôi lên, lượn ngang, mờ dần ở hai đầu đường bay. */
export function lanternAt(l: Lantern, i: number, t: number): { x: number; y: number; angle: number; alpha: number } {
  const sway = Math.sin(t / (74 + i * 9) + i * 1.9);
  if (!l.rise) return { x: l.x, y: 0, angle: sway * 1.6, alpha: 1 };
  const span = VIEW.floorY - 20,
    y = wrap(l.y - t * l.rise, span);
  return { x: l.x + sway * 7, y, angle: sway * 5, alpha: Math.min(1, y / 50, (span - y) / 50) };
}
/** Dải sương trôi ngang, ra khỏi màn thì vào lại từ mép kia. */
export function mistAt(m: Mist, t: number): { x: number; y: number } {
  const half = 50 * m.size,
    lap = VIEW.width + 2 * half + EDGE;
  return { x: wrap(m.x + half + t * m.drift, lap) - half, y: m.y + Math.sin(t / 130 + m.x) * 3 };
}
/** Hàng nước ở độ cao `y` xê dịch bao nhiêu px: càng gần người xem càng mạnh. */
export const rippleAt = (y: number, top: number, t: number): number =>
  Math.sin(t / 26 + y / 5.5) * (0.3 + (1.5 * (y - top)) / (VIEW.height - top));

/** Băng chuyền: đã chạy bao xa kể từ lần đổi chiều gần nhất, chạy về đâu; lúc nghỉ thì mũi tên đã quay sang chiều sắp chạy. */
export function beltRide(s: Readonly<GameState>): { dir: 1 | -1; moving: boolean; travel: number; rest: number } {
  const { push, every, rest } = ARENAS.gym.belt,
    at = s.arenaClock % (every + rest),
    now = beltAt(s);
  if (now) return { dir: now, moving: true, travel: ((at - rest) * push) / 100, rest: 0 };
  const next = beltAt({ ...s, phase: 'fight', arenaClock: s.arenaClock - at + rest });
  return { dir: next || 1, moving: false, travel: 0, rest: at };
}

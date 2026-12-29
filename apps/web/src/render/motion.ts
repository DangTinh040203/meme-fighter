/** Chuyển động thêm ở phía hình: co giãn, bóng mờ, bụi, phóng máy quay. Tất cả tính lại từ trạng thái trận mỗi lần vẽ, không đụng tới luật. */
import {
  KNOCKDOWN_FRAMES,
  STAGE_LEFT,
  STAGE_RIGHT,
  SUPER_FREEZE_FRAMES,
  ULT_FREEZE_FRAMES,
  findBehavior,
  moveOf,
} from '@meme/sim';
import type { GameState, PlayerIndex } from '@meme/sim';
import { VIEW } from './coords.ts';

/** Lò xo tắt dần: 1 ở khung 0, nảy qua phía kia một chút rồi về 0. */
export const spring = (t: number): number => (t < 0 || t > 16 ? 0 : Math.cos((t * Math.PI) / 5) * Math.exp(-t / 4));
export const easeOut = (t: number): number => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

export interface Warp {
  /** lệch ngang, px logic */
  dx: number;
  sx: number;
  sy: number;
}
/** `landed`: số khung từ lúc chạm đất gần nhất. */
export function warpAt(s: Readonly<GameState>, i: PlayerIndex, landed: number): Warp {
  const f = s.fighters[i];
  let squash = 0, // dương = bẹp xuống, âm = dài ra
    dx = 0;
  const reeling = f.action === 'hitstun' || f.action === 'falling' || f.action === 'blockstun';
  if (reeling && f.actionFrame === 0 && s.hitstop > 0) {
    // khựng hình: người ăn đòn rung tại chỗ, đòn càng nặng rung càng rộng
    const wide = Math.min(3, 1 + s.hitstop / 5) * (f.action === 'blockstun' ? 0.5 : 1);
    dx = Math.trunc(s.hitstop / 2) % 2 ? wide : -wide;
  }
  if (f.action === 'hitstun') squash = 0.09 * spring(f.actionFrame);
  else if (f.action === 'blockstun') squash = 0.06 * spring(f.actionFrame);
  else if (f.action === 'knockdown' || (f.action === 'ko' && f.y === 0))
    squash = f.actionFrame <= KNOCKDOWN_FRAMES ? 0.16 * spring(f.actionFrame - 1) : 0;
  else if (f.action === 'jump') squash = -0.1 * Math.min(1, Math.abs(f.vy) / 1000);
  else if (f.action === 'prejump') squash = 0.08;
  else if (f.y === 0 && (f.action === 'idle' || f.action === 'run' || f.action === 'guard')) squash = 0.17 * spring(landed);
  return { dx, sx: 1 + squash * 0.8, sy: 1 - squash };
}

export interface Ghost {
  /** px logic so với chỗ đứng hiện tại, y lên trên */
  x: number;
  y: number;
  scale: number;
  alpha: number;
}
const TRAIL = 4,
  APART = 2;
/** Bóng mờ kéo sau lưng khi lướt và khi chiêu lao tới; vầng sáng quanh người khi ra tuyệt chiêu. */
export function ghostsAt(s: Readonly<GameState>, i: PlayerIndex): Ghost[] {
  const f = s.fighters[i],
    m = moveOf(f),
    rush = findBehavior(m, 'dash');
  let vx = 0,
    vy = 0,
    age = 0;
  if (f.action === 'dash') [vx, vy, age] = [f.vx / 100, f.vy / 100, f.actionFrame];
  else if (rush && f.actionFrame >= rush.from && f.actionFrame <= rush.to + TRAIL * APART) {
    const n = rush.to - rush.from + 1;
    [vx, vy, age] = [(rush.dx * f.facing) / n / 100, rush.dy / n / 100, Math.min(n, f.actionFrame - rush.from + 1)];
  }
  const out: Ghost[] = [];
  const late = rush && f.action === 'move' ? Math.max(0, f.actionFrame - rush.to) : 0; // hết lao thì bóng tan dần từ xa tới gần
  for (let k = 1; k <= TRAIL; k++) {
    const back = k * APART;
    if ((vx || vy) && back <= age && back + late <= TRAIL * APART) {
      const x = -vx * back;
      if (f.x / 100 + x < STAGE_LEFT / 100 || f.x / 100 + x > STAGE_RIGHT / 100) continue;
      out.push({ x, y: Math.max(-f.y / 100, -vy * back), scale: 1, alpha: 0.42 * (1 - k / (TRAIL + 1)) });
    }
  }
  if (!out.length && m?.kind === 'super' && !s.cinematic && f.actionFrame <= m.startup + m.active)
    for (const k of [0, 1]) {
      const t = ((s.frame + k * 10) % 20) / 20;
      out.push({ x: 0, y: 0, scale: 1 + 0.16 * t, alpha: 0.4 * (1 - t) });
    }
  return out;
}

export interface Puff {
  sprite: string;
  x: number;
  y: number;
  dir: 1 | -1;
  scale: number;
  alpha: number;
}
const STEP = 15,
  PUFF = 12;
/** Bụi dưới chân khi chạy: cứ `STEP` khung một cụm, nằm lại đúng chỗ bàn chân vừa đạp. */
export function runDust(s: Readonly<GameState>, i: PlayerIndex): Puff | null {
  const f = s.fighters[i],
    t = (f.actionFrame - 1) % STEP;
  if (f.action !== 'run' || f.y > 0 || t < 0 || t >= PUFF) return null;
  return {
    sprite: `dust${1 + Math.trunc((t * 6) / PUFF)}`,
    x: (f.x - f.vx * t) / 100 - f.facing * 12,
    y: 0,
    dir: f.facing,
    scale: 0.4,
    alpha: 1 - t / (PUFF + 4),
  };
}

export interface Blow {
  at: number;
  x: number;
  y: number;
  /** 1 = đòn mạnh, lớn hơn cho đại chiêu và KO */
  power: number;
}
export interface Shot {
  zoom: number;
  x: number;
  y: number;
}
const REST: Shot = { zoom: 1, x: VIEW.width / 2, y: VIEW.height / 2 };
/** Máy quay chồm tới chỗ trúng đòn rồi lùi ra êm. Không bao giờ để lộ ra ngoài mép sàn đấu. */
export function shotAt(frame: number, b: Blow | null): Shot {
  const t = b ? frame - b.at : -1;
  if (!b || t < 0 || t >= 22) return REST;
  const k = t < 3 ? (t + 1) / 3 : t < 7 ? 1 : 1 - easeOut((t - 7) / 15),
    zoom = 1 + 0.045 * Math.min(2, b.power) * k,
    room = (size: number) => (size / 2) * (1 - 1 / zoom),
    pull = (to: number, size: number) => size / 2 + Math.max(-room(size), Math.min(room(size), to - size / 2));
  return { zoom, x: pull(b.x, VIEW.width), y: pull(b.y, VIEW.height) };
}

/** Đứng hình để tung tuyệt chiêu: ai ra đòn, đã qua mấy khung trên tổng bao nhiêu. */
export function activation(s: Readonly<GameState>): { who: PlayerIndex; t: number; n: number } | null {
  if (s.cinematic || s.freeze <= 0) return null;
  const who = ([0, 1] as const).find((k) => moveOf(s.fighters[k])?.kind === 'super' && s.fighters[k].actionFrame === 1);
  if (who === undefined) return null;
  const n = s.fighters[who].move === 'super' ? SUPER_FREEZE_FRAMES : ULT_FREEZE_FRAMES;
  return { who, t: Math.max(0, n - s.freeze), n };
}
/** Vạch tốc độ toả ra quanh một điểm: mỗi vạch là một tam giác [x, y] x 3. Đổi hình mỗi 2 khung. */
export function speedLines(cx: number, cy: number, t: number): (readonly [number, number, number, number, number, number])[] {
  const seed = Math.trunc(t / 2),
    near = 46 + 60 * (1 - easeOut(t / 8));
  return Array.from({ length: 34 }, (_, k) => {
    const r = Math.abs(Math.sin((k + 1) * 12.9898 + seed * 78.233) * 43758.5453) % 1,
      a = ((k + r * 0.8) / 34) * Math.PI * 2,
      w = 0.012 + 0.022 * r,
      from = near * (1 + r * 0.9);
    return [
      cx + Math.cos(a) * from * 1.35,
      cy + Math.sin(a) * from,
      cx + Math.cos(a - w) * 760,
      cy + Math.sin(a - w) * 760,
      cx + Math.cos(a + w) * 760,
      cy + Math.sin(a + w) * 760,
    ] as const;
  });
}

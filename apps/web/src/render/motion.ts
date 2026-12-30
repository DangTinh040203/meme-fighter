/** Chuyển động thêm ở phía hình: co giãn, bóng mờ, bụi, phóng máy quay. Tất cả tính lại từ trạng thái trận mỗi lần vẽ, không đụng tới luật. */
import {
  KNOCKDOWN_FRAMES,
  STAGE_LEFT,
  STAGE_RIGHT,
  SUPER_FREEZE_FRAMES,
  SUPPORT_FREEZE_FRAMES,
  ULT_FREEZE_FRAMES,
  findBehavior,
  moveOf,
} from '@meme/sim';
import type { GameState, PlayerIndex } from '@meme/sim';
import { VIEW } from './coords.ts';

/** Lò xo tắt dần: 1 ở khung 0, nảy qua phía kia một chút rồi về 0. */
export const spring = (t: number): number => (t < 0 || t > 16 ? 0 : Math.cos((t * Math.PI) / 5) * Math.exp(-t / 4));
export const easeOut = (t: number): number => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

/** số khung gồng trước khi biến hình */
const CHARGE = 12;
export interface Warp {
  /** lệch ngang, px logic */
  dx: number;
  sx: number;
  sy: number;
  /** nghiêng quanh bàn chân, độ; dương = ngả về phía trước mặt */
  lean: number;
}
/** Nhịp thở lúc đứng yên hay thủ: một hình duy nhất co giãn liên tục mỗi khung, nên không bao giờ giật. Hai người lệch nhịp nhau. */
export function breathAt(s: Readonly<GameState>, i: PlayerIndex): { sx: number; sy: number; lean: number } {
  const f = s.fighters[i],
    k = f.action === 'idle' ? 1 : f.action === 'guard' ? 0.35 : 0;
  if (!k || f.y > 0) return { sx: 1, sy: 1, lean: 0 };
  const t = ((s.frame + i * 37) * Math.PI * 2) / 84,
    ease = k * Math.min(1, f.actionFrame / 14); // vừa đứng lại thì vào nhịp từ từ
  return { sx: 1 - 0.008 * ease * Math.sin(t), sy: 1 + 0.017 * ease * Math.sin(t), lean: 0.7 * ease * Math.sin(t / 2 + 0.6) };
}
/** `landed`: số khung từ lúc chạm đất gần nhất. */
export function warpAt(s: Readonly<GameState>, i: PlayerIndex, landed: number): Warp {
  const f = s.fighters[i];
  let squash = 0, // dương = bẹp xuống, âm = dài ra
    dx = 0;
  const reeling = f.action === 'hitstun' || f.action === 'falling' || f.action === 'blockstun';
  if (reeling && f.actionFrame === 0 && s.hitstop > 0) {
    // khựng hình: người ăn đòn rung tại chỗ, đòn càng nặng rung càng rộng
    const wide = Math.min(1.5, 0.5 + s.hitstop / 10) * (f.action === 'blockstun' ? 0.5 : 1);
    dx = Math.trunc(s.hitstop / 2) % 2 ? wide : -wide;
  }
  if (f.action === 'hitstun') squash = 0.09 * spring(f.actionFrame);
  else if (f.action === 'blockstun') squash = 0.06 * spring(f.actionFrame);
  else if (f.action === 'knockdown' || (f.action === 'ko' && f.y === 0))
    squash = f.actionFrame <= KNOCKDOWN_FRAMES ? 0.16 * spring(f.actionFrame - 1) : 0;
  else if (f.action === 'move' && f.move === 'transform' && f.actionFrame <= CHARGE) {
    // gồng: người run lên rồi lún xuống trước khi bung ra
    dx = f.actionFrame % 4 < 2 ? 1.6 : -1.6;
    squash = (0.1 * f.actionFrame) / CHARGE;
  } else if (f.action === 'jump') squash = -0.1 * Math.min(1, Math.abs(f.vy) / 1000);
  else if (f.action === 'prejump') squash = 0.08;
  else if (f.move === 'ult' && f.action === 'move') {
    // tuyệt chiêu: mỗi cú trong chuỗi nhoài người tới rồi rụt lại
    const hit = moveOf(f)?.hitboxes.findLast((h) => h.from <= f.actionFrame);
    if (hit) dx = f.facing * 8 * Math.exp((hit.from - f.actionFrame) / 2.2);
  } else if (f.y === 0 && (f.action === 'idle' || f.action === 'run' || f.action === 'guard')) squash = 0.17 * spring(landed);
  const b = breathAt(s, i);
  return { dx, sx: (1 + squash * 0.8) * b.sx, sy: (1 - squash) * b.sy, lean: b.lean };
}

export interface Ghost {
  /** px logic so với chỗ đứng hiện tại, y lên trên */
  x: number;
  y: number;
  scale: number;
  alpha: number;
  /** vẽ dáng của chừng này khung trước, thay vì dáng hiện tại */
  back?: number;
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
    const k = f.actionFrame - rush.from + 1,
      ahead = (s.fighters[i === 0 ? 1 : 0].x - f.x) * f.facing + (rush.past ?? 0) * 100,
      // chiêu đi xuyên qua người chỉ đi vừa đủ qua khỏi họ, không đi hết `dx`
      far = rush.past === undefined ? rush.dx : k < n ? Math.max(0, Math.min(rush.dx, (ahead * n) / (n - k))) : 0;
    [vx, vy, age] = [(far * f.facing) / n / 100, rush.dy / n / 100, Math.min(n, k)];
  }
  const out: Ghost[] = [];
  const hot = f.move === 'ult' && m ? f.actionFrame - m.startup : 0;
  if (m && hot > 0 && hot <= m.active + 8) {
    // tuyệt chiêu: cú trước còn lưu lại sau lưng cú này
    const [first] = m.hitboxes,
      gap = first ? Math.max(3, first.to - first.from + 1) : 4;
    return [1, 2, 3]
      .filter((k) => k * gap < f.actionFrame)
      .map((k) => ({ x: -f.facing * k * 7, y: 0, scale: 1, alpha: 0.4 - 0.1 * k, back: k * gap }));
  }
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
    t = (f.actionFrame - 1) % STEP,
    heavy = f.char === 'doge' && f.form > 0;
  if (f.action !== 'run' || f.y > 0 || t < 0 || t >= PUFF) return null;
  return {
    sprite: `dust${1 + Math.trunc((t * 6) / PUFF)}`,
    x: (f.x - f.vx * t) / 100 - f.facing * 12,
    y: 0,
    dir: f.facing,
    // Swole Doge: bước nào cũng nện sàn
    scale: heavy ? 0.95 : 0.4,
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
export const REST: Shot = { zoom: 1, x: VIEW.width / 2, y: VIEW.height / 2 };
/** Máy quay chồm tới chỗ trúng đòn rồi lùi ra êm. Không bao giờ để lộ ra ngoài mép sàn đấu. */
export function shotAt(frame: number, b: Blow | null): Shot {
  const t = b ? frame - b.at : -1;
  if (!b || t < 0 || t >= 22) return REST;
  const k = t < 3 ? (t + 1) / 3 : t < 7 ? 1 : 1 - easeOut((t - 7) / 15),
    zoom = 1 + 0.025 * Math.min(2, b.power) * k,
    room = (size: number) => (size / 2) * (1 - 1 / zoom),
    pull = (to: number, size: number) => size / 2 + Math.max(-room(size), Math.min(room(size), to - size / 2));
  return { zoom, x: pull(b.x, VIEW.width), y: pull(b.y, VIEW.height) };
}

/** Máy quay muốn đứng ở đâu trong lúc tung tuyệt chiêu; `null` = về chỗ cũ. FightScene cho nó trôi dần tới đó. */
export function pushFor(s: Readonly<GameState>): Shot | null {
  if (s.cinematic || s.freeze > 0) return null; // lúc đứng hình thì chân dung đang chiếm màn hình
  const who = s.fighters.find((f) => {
    const m = moveOf(f);
    return f.action === 'move' && (f.move === 'ult' || f.move === 'airUlt') && !!m && f.actionFrame <= m.startup + m.active + 8;
  });
  if (!who) return null;
  const foe = s.fighters[who === s.fighters[0] ? 1 : 0],
    apart = Math.abs(foe.x - who.x) / 100;
  if (who.y > 0) return { zoom: 1.06, x: (who.x + foe.x) / 200, y: VIEW.height / 2 }; // đang ở trên cao: thấy cả trời lẫn sàn
  return { zoom: Math.max(1, Math.min(1.12, 460 / (apart + 260))), x: (who.x + foe.x) / 200, y: VIEW.floorY - 70 };
}
/** Trôi từ `a` về phía `b` (null = toàn cảnh) trong `ms`. */
export function glide(a: Shot, b: Shot | null, ms: number): Shot {
  const to = b ?? REST,
    k = 1 - Math.exp(-Math.max(0, ms) / 170),
    go = (p: number, q: number) => (Math.abs(q - p) < 0.0005 ? q : p + (q - p) * k);
  return { zoom: go(a.zoom, to.zoom), x: go(a.x, to.x), y: go(a.y, to.y) };
}
/** Gộp hai máy quay thành một, vẫn không để lộ ra ngoài mép sàn đấu. */
export function join(a: Shot, b: Shot): Shot {
  const zoom = a.zoom * b.zoom,
    fit = (to: number, size: number) => {
      const room = (size / 2) * (1 - 1 / zoom);
      return size / 2 + Math.max(-room, Math.min(room, to - size / 2));
    };
  return { zoom, x: fit(a.x + b.x - REST.x, VIEW.width), y: fit(a.y + b.y - REST.y, VIEW.height) };
}

/** Đứng hình để tung tuyệt chiêu, chiêu trợ lực hay biến hình: ai ra đòn, đã qua mấy khung trên tổng bao nhiêu.
 * `portrait`: có chân dung trượt vào không; chiêu trợ lực chỉ có vạch tốc độ và tên chiêu cho gọn. */
export function activation(s: Readonly<GameState>): { who: PlayerIndex; t: number; n: number; portrait: boolean } | null {
  if (s.cinematic || s.freeze <= 0) return null;
  const kind = (k: PlayerIndex) => (s.fighters[k].action === 'move' && s.fighters[k].actionFrame === 1 ? moveOf(s.fighters[k])?.kind : null);
  // hai người bấm cùng lúc: tuyệt chiêu được lên hình trước
  const who = ([0, 1] as const).find((k) => kind(k) === 'super') ?? ([0, 1] as const).find((k) => kind(k) === 'support');
  if (who === undefined) return null;
  const { move } = s.fighters[who],
    n = kind(who) === 'support' ? SUPPORT_FREEZE_FRAMES : move === 'super' ? SUPER_FREEZE_FRAMES : ULT_FREEZE_FRAMES;
  return { who, t: Math.max(0, n - s.freeze), n, portrait: kind(who) === 'super' || move === 'transform' };
}
/** Vạch tốc độ toả ra quanh một điểm: mỗi vạch là một tam giác [x, y] x 3, phóng dần ra ngoài. `t` có thể lẻ. */
export function speedLines(cx: number, cy: number, t: number): (readonly [number, number, number, number, number, number])[] {
  const near = 46 + 60 * (1 - easeOut(t / 8));
  return Array.from({ length: 34 }, (_, k) => {
    const r = Math.abs(Math.sin((k + 1) * 12.9898) * 43758.5453) % 1,
      go = (r * 7 + t * (0.05 + 0.04 * r)) % 1, // 0 lúc vừa sinh, 1 lúc bay mất; hai đầu đều mảnh dần nên không chớp
      a = ((k + r * 0.8) / 34) * Math.PI * 2,
      w = (0.014 + 0.026 * r) * Math.sin(go * Math.PI),
      from = near * (1 + go * 2.2);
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

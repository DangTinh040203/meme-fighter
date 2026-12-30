/** Nhìn vào là biết đang có tác dụng gì: biểu tượng đếm giờ, bóng kéo dài, hào quang, tàng hình, hồi máu. Mọi thứ tính lại từ trạng thái trận, không đụng tới Phaser. */
import { STAGE_LEFT, STAGE_RIGHT, characters, findBehavior, forms, moveOf } from '@meme/sim';
import type { BuffId, CharacterId, FighterState, GameState, PlayerIndex } from '@meme/sim';
import { formLength } from './forms.ts';
import type { Ghost } from './motion.ts';

/** `gains`: số lần Gigachad đã vật trúng; `sealed`: đang bị khoá nút U */
export type StatusId = BuffId | 'form' | 'gains' | 'sealed';
export interface StatusIcon {
  id: StatusId;
  /** phần thời gian còn lại, 0..1 */
  left: number;
  /** số khung từ lúc bắt đầu, và số khung còn lại */
  age: number;
  frames: number;
  /** con số ghi cạnh biểu tượng, chỉ `gains` có */
  count?: number;
}
export const STATUS_COLOR: Readonly<Record<BuffId, number>> = { haste: 0x35d0ff, power: 0xffc24a, stealth: 0xb79cff };
/** Tác dụng này kéo dài bao lâu, lấy từ chính chiêu tạo ra nó. */
export function buffLength(char: CharacterId, id: BuffId): number {
  for (const def of [characters[char], forms[char]])
    for (const m of Object.values(def?.moves ?? {}))
      for (const b of m.behaviors) if (b.type === 'buff' && b.buff === id) return b.duration;
  return 1;
}
/** Khoá nút U lâu nhất bao nhiêu khung, để vòng đếm giờ cạn đúng nhịp. */
const sealLength = (): number =>
  Math.max(1, ...[...Object.values(characters), ...Object.values(forms)].flatMap((d) => Object.values(d?.moves ?? {}).map((m) => m.seal ?? 0)));
const BUFF_IDS = ['haste', 'power', 'stealth'] as const;
/** Dạng biến hình đứng đầu, rồi tới các tác dụng. */
export function statusIcons(f: Readonly<FighterState>): StatusIcon[] {
  const icon = (id: StatusId, frames: number, all: number): StatusIcon => ({
    id,
    left: Math.min(1, frames / all),
    age: Math.max(0, all - frames),
    frames,
  });
  return [
    ...(f.form && f.formLeft ? [icon('form', f.formLeft, formLength(f.char))] : []),
    ...BUFF_IDS.filter((id) => f[id] > 0).map((id) => icon(id, f[id], buffLength(f.char, id))),
    ...(f.sealed > 0 ? [icon('sealed', f.sealed, sealLength())] : []),
    // không đếm giờ: vòng đầy dần theo số lần đã vật trúng, không bao giờ nhấp nháy
    ...(f.gains > 0
      ? [{ id: 'gains' as const, left: f.gains / (characters[f.char].gains?.max ?? f.gains), age: 999, frames: 999, count: f.gains }]
      : []),
  ];
}

const FADE = 14;
/** Độ rõ của người tàng hình: tan dần, rồi chỉ còn một cái bóng rất mờ; sắp hết giờ thì chập chờn. 1 = nhìn thấy bình thường. */
export function visibility(f: Readonly<FighterState>): number {
  if (!f.stealth) return 1;
  const age = buffLength(f.char, 'stealth') - f.stealth,
    faint = 0.1 + (f.stealth < 40 && Math.trunc(f.stealth / 5) % 2 ? 0.1 : 0);
  return age < FADE ? 1 - (1 - faint) * (age / FADE) : faint;
}
/** Đã tan hẳn chưa: khi đó chỉ vẽ một màu, không bóng đổ, không bóng mờ, không hào quang. */
export const vanished = (f: Readonly<FighterState>): boolean => f.stealth > 0 && buffLength(f.char, 'stealth') - f.stealth >= FADE;

/** Zoomies: chạy hay bay tới đâu cũng để lại một dãy bóng màu của mình. Đang lướt thì ghostsAt đã lo. */
export function hasteGhosts(s: Readonly<GameState>, i: PlayerIndex): Ghost[] {
  const f = s.fighters[i];
  if (!f.haste || s.cinematic || (!f.vx && !f.vy) || f.action === 'hitstun' || f.action === 'falling') return [];
  const out: Ghost[] = [];
  for (let k = 1; k <= 4; k++) {
    const x = (-f.vx * k * 3) / 100,
      at = f.x + x * 100;
    if (at < STAGE_LEFT || at > STAGE_RIGHT) continue;
    out.push({ x, y: Math.max(-f.y / 100, (-f.vy * k * 3) / 100), scale: 1, alpha: 0.5 * (1 - k / 5) });
  }
  return out;
}
export interface Halo {
  color: number;
  scale: number;
  alpha: number;
}
/** Vầng sáng ôm theo dáng người, vẽ sau lưng: `aura` là màu của dạng biến hình. */
export function halos(s: Readonly<GameState>, f: Readonly<FighterState>, aura: number | null, calm: boolean): Halo[] {
  if (vanished(f) || f.action === 'ko') return [];
  const beat = calm ? 0.5 : 0.5 + 0.5 * Math.sin(s.frame / 6),
    out: Halo[] = [];
  if (aura !== null) {
    out.push({ color: aura, scale: 1.14 + 0.05 * beat, alpha: 0.26 + 0.1 * beat });
    out.push({ color: aura, scale: 1.07 + 0.02 * beat, alpha: 0.6 + 0.2 * beat });
  }
  if (f.power) {
    const t = calm ? 0.5 : (s.frame % 24) / 24;
    out.push({ color: STATUS_COLOR.power, scale: 1.04 + 0.03 * (1 - beat), alpha: 0.55 });
    out.push({ color: 0xffffff, scale: 1.04 + 0.16 * t, alpha: 0.45 * (1 - t) });
  }
  return out;
}
export interface Flame {
  sprite: string;
  flip: 1 | -1;
  color: number;
  /** màu lạnh thì tô phẳng, nhân với lửa vàng sẽ ra màu xanh lá bẩn */
  flat: boolean;
  scale: number;
  alpha: number;
}
/** Ngọn lửa cháy sau lưng suốt lúc biến hình; đang Sigma Grindset thì là hào quang cẩm thạch vẽ riêng, sáu hình lặp vòng. */
export function flameAt(s: Readonly<GameState>, f: Readonly<FighterState>, aura: number | null, calm: boolean): Flame | null {
  const color = aura;
  if ((color === null && !f.power) || vanished(f) || ['ko', 'knockdown', 'falling', 'grabbed'].includes(f.action)) return null;
  const k = calm ? 0 : Math.trunc(s.frame / 5);
  if (f.power) return { sprite: `g3Aura${1 + (k % 6)}`, flip: 1, color: 0xffffff, flat: false, scale: aura !== null ? 1.15 : 1, alpha: 0.85 };
  return {
    sprite: k % 2 ? 'aura4' : 'aura3',
    flip: k % 4 < 2 ? 1 : -1,
    color: color!,
    flat: (color! & 255) > color! >> 16,
    scale: 0.92,
    alpha: 0.5,
  };
}
/** Người ánh vàng lên theo nhịp khi đang Sigma Grindset; trắng = giữ nguyên màu. */
export function heat(s: Readonly<GameState>, f: Readonly<FighterState>, calm: boolean): number {
  if (!f.power) return 0xffffff;
  const k = calm ? 0.5 : 0.5 + 0.5 * Math.sin(s.frame / 6),
    g = Math.round(246 - 14 * k),
    b = Math.round(225 - 60 * k);
  return 0xff0000 | (g << 8) | b;
}

export interface Mote {
  /** px so với bàn chân, y lên trên */
  x: number;
  y: number;
  size: number;
  alpha: number;
  /** số thứ tự, để chọn hình và màu */
  n: number;
}
const noise = (i: number): number => {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
/** `n` hạt bay lên quanh người rồi tan, mỗi hạt sống `life` khung và lặp lại ở chỗ khác. */
export function rising(frame: number, n: number, life: number, wide: number, tall: number, seed = 0): Mote[] {
  return Array.from({ length: n }, (_, i) => {
    const at = frame + (i * life) / n,
      turn = Math.floor(at / life),
      t = at / life - turn,
      r = noise(i * 31 + turn * 7 + seed),
      q = noise(i * 17 + turn * 13 + seed + 5);
    return {
      x: (r - 0.5) * 2 * wide + Math.sin(t * 6 + r * 9) * 3,
      y: q * tall * 0.35 + t * tall,
      size: 0.6 + 0.4 * q,
      alpha: Math.sin(Math.PI * Math.min(1, t * 1.15)),
      n: i,
    };
  }).filter((m) => m.alpha > 0);
}
/** Đang hồi máu bằng Snack Break. */
export function healing(f: Readonly<FighterState>): boolean {
  const h = findBehavior(moveOf(f as FighterState), 'heal');
  return !!h && f.action === 'move' && f.actionFrame >= h.from && f.actionFrame <= h.to;
}

const BATCH = 14;
/** Gom máu hồi được từng chút thành số bay lên, mỗi `BATCH` khung một số. Tính cả máu hút được nhờ Sigma Grindset. */
export class HealMeter {
  #hp: [number, number] | null = null;
  #sum: [number, number] = [0, 0];
  #since: [number, number] = [0, 0];
  update(s: Readonly<GameState>): { who: PlayerIndex; amount: number }[] {
    const now: [number, number] = [s.fighters[0].hp, s.fighters[1].hp],
      before = this.#hp,
      out: { who: PlayerIndex; amount: number }[] = [];
    this.#hp = now;
    if (!before || s.phase !== 'fight' || s.rules.autoRefill) {
      this.#sum = [0, 0];
      return out;
    }
    for (const i of [0, 1] as const) {
      const got = now[i] - before[i];
      if (got > 0) {
        if (!this.#sum[i]) this.#since[i] = s.frame;
        this.#sum[i] += got;
      }
      if (this.#sum[i] && s.frame - this.#since[i] >= BATCH) {
        out.push({ who: i, amount: this.#sum[i] });
        this.#sum[i] = 0;
      }
    }
    return out;
  }
}

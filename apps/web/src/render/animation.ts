import { KNOCKDOWN_FRAMES, defOf, isActionable } from '@meme/sim';
import type { ActionId, Behavior, CharacterId, FighterState, GameState, MoveId, PlayerIndex } from '@meme/sim';

/** poses = chỉ số ô trong sheet. Có `each` thì lặp vòng, mỗi pose `each` khung; không có thì chia đều cho cả đoạn. */
export interface Clip {
  poses: readonly number[];
  each?: number;
  /** choáng và đỡ: các khung cuối cùng, chọn theo số khung choáng còn lại */
  out?: readonly number[];
}
/** Tâm người bị túm so với chân người túm (px, y lên trên), quay `angle` độ. Mỗi pose của `hold` một mục. */
export interface Victim {
  x: number;
  y: number;
  angle: number;
  /** nằm khuất trong túi của người túm: không vẽ */
  hidden?: boolean;
}
export interface MoveClip {
  startup: Clip;
  active: Clip;
  recovery: Clip;
  hold?: Clip;
  /** đang gồng (giữ nút) thì lặp đoạn này */
  charging?: Clip;
  victim?: readonly Victim[];
  hit?: Clip;
}
export type ActionClip = Exclude<ActionId, 'move'> | 'win';
/** Kích thước tính bằng px của ảnh (`scale` px ảnh = 1 px logic, không ghi là 2). (x, y) = điểm giữa hai bàn chân trong ô. */
export interface SheetInfo {
  scale?: number;
  cell: { w: number; h: number; x: number; y: number };
  /** từng hình đã cắt sát: [x, y, rộng, cao] trong ảnh, [x, y] trong ô, rồi số thứ tự trang ảnh nếu bộ hình có hơn một trang */
  frames: readonly (readonly number[])[];
  poses: readonly string[];
}
export interface CharacterArt extends SheetInfo {
  /** nhân vật bằng ảnh: mỗi dáng là [hình thứ mấy, dời x, dời y (xuống), nghiêng, giãn x, giãn y] quanh bàn chân */
  turns?: readonly (readonly number[])[];
  actions: Record<ActionClip, Clip>;
  /** `j5` và `extra2` chỉ người nào có mới vẽ, xem `clipOf` */
  moves: Record<Exclude<MoveId, 'j5' | 'extra2'>, MoveClip> & Partial<Record<'j5' | 'extra2', MoveClip>>;
}
export interface SpriteState {
  frame: number;
  x: number;
  y: number;
  flip: 1 | -1;
  angle: number;
  flash: boolean;
  hidden?: boolean;
}

export interface Drawn {
  frame: number;
  x: number;
  y: number;
  angle: number;
  sx: number;
  sy: number;
}
/** Dáng `i` vẽ bằng hình nào, dời và nghiêng ra sao. Nhân vật vẽ sẵn từng hình thì không phải biến đổi gì. */
export function drawnAt(art: CharacterArt, i: number): Drawn {
  const [frame = i, x = 0, y = 0, angle = 0, sx = 1, sy = 1] = art.turns?.[i] ?? [];
  return { frame, x, y, angle, sx, sy };
}

/** trong khoảng vận tốc này quanh đỉnh thì chuyển từ dáng bay lên sang dáng rơi */
const APEX_VY = 350;
/** Khung thứ k (từ 0) của một đoạn dài n khung. */
export function pick(c: Clip, k: number, n: number): number {
  const i = c.each
    ? Math.trunc(Math.max(0, k) / c.each) % c.poses.length
    : Math.min(c.poses.length - 1, Math.trunc((Math.max(0, k) * c.poses.length) / n));
  return c.poses[i]!;
}
/** Động tác của một đòn; thiếu hình riêng thì mượn đòn gần giống nhất. */
export const clipOf = (art: CharacterArt, id: MoveId): MoveClip =>
  id === 'j5' ? (art.moves.j5 ?? art.moves.j4) : id === 'extra2' ? (art.moves.extra2 ?? art.moves.extra) : art.moves[id];
const find = <T extends Behavior['type']>(f: FighterState, type: T): Extract<Behavior, { type: T }> | undefined =>
  f.move ? defOf(f).moves[f.move].behaviors.find((b): b is Extract<Behavior, { type: T }> => b.type === type) : undefined;

/** Người túm đang ở đâu trong cảnh giữ: khung thứ k trên n; null = không giữ ai. */
function holding(s: Readonly<GameState>, i: PlayerIndex): { k: number; n: number } | null {
  const f = s.fighters[i];
  if (s.cinematic) return s.cinematic.attacker === i ? { k: s.cinematic.frame, n: find(f, 'cinematic')!.duration } : null;
  const lock = find(f, 'commandGrab')?.lock ?? 0;
  return f.holdLeft > 0 ? { k: lock - f.holdLeft, n: lock } : null;
}
export function poseAt(art: CharacterArt, s: Readonly<GameState>, i: PlayerIndex): number {
  const f = s.fighters[i],
    a = art.actions;
  if (f.action === 'move' && f.move) {
    const m = clipOf(art, f.move),
      d = defOf(f).moves[f.move],
      h = holding(s, i);
    if (h && m.hold) return pick(m.hold, h.k, h.n);
    if (m.charging && f.charge > 0 && f.actionFrame === find(f, 'charge')?.at) return pick(m.charging, f.charge, 1);
    const after = find(f, 'counter') ?? find(f, 'commandGrab');
    if (m.hit && after && f.contact === 'hit') {
      const r = after.recovery;
      return pick(m.hit, r - (f.moveEnd - f.actionFrame), r + 1);
    }
    const k = f.actionFrame - 1;
    if (k < d.startup) return pick(m.startup, k, d.startup);
    if (k < d.startup + d.active) return pick(m.active, k - d.startup, d.active);
    return pick(m.recovery, k - d.startup - d.active, d.recovery);
  }
  if ((s.phase === 'roundEnd' || s.phase === 'matchEnd') && s.roundWinner === i && isActionable(f))
    return pick(a.win, s.phaseFrame, 1);
  // quanh đỉnh nhảy, dáng đổi dần theo vận tốc
  if (f.action === 'jump') return pick(a.jump, Math.trunc(((APEX_VY - f.vy) * 50) / APEX_VY), 100);
  if (f.action === 'dash') {
    const n = Math.max(1, Math.trunc(a.dash.poses.length / 3)); // ba nhóm: lướt ngang, lên, xuống
    return a.dash.poses[
      Math.min(a.dash.poses.length - 1, (f.vy > 0 ? 1 : f.vy < 0 ? 2 : 0) * n + Math.min(n, Math.max(1, f.actionFrame)) - 1)
    ]!;
  }
  const out = f.action === 'hitstun' || f.action === 'blockstun' ? a[f.action].out : undefined;
  if (out?.length && f.y === 0 && f.actionFrame > 0 && f.stun < out.length) return out[out.length - 1 - f.stun]!;
  return pick(
    a[f.action as ActionClip],
    f.action === 'idle' && s.phase === 'intro' ? s.phaseFrame : f.actionFrame - 1,
    KNOCKDOWN_FRAMES,
  );
}
/** Đấu gương thì người 2 dùng bộ ảnh màu khác. Cũng là tên texture trong Phaser. */
export function lookOf(s: Readonly<GameState>, i: PlayerIndex): `${CharacterId}${'' | '-p2'}` {
  const c = s.fighters[i].char;
  return i === 1 && s.fighters[0].char === c ? `${c}-p2` : c;
}
/** Hình của từng nhân vật, hoặc hàm chọn hình theo dạng đang dùng. */
export type Arts = Readonly<Record<CharacterId, CharacterArt>> | ((f: Readonly<FighterState>) => CharacterArt);
export function spriteAt(arts: Arts, s: Readonly<GameState>, i: PlayerIndex): SpriteState {
  const artOf = typeof arts === 'function' ? arts : (f: Readonly<FighterState>) => arts[f.char];
  const f = s.fighters[i],
    o = i === 0 ? 1 : 0,
    by = s.fighters[o],
    frame = poseAt(artOf(f), s, i);
  const flash = s.hitstop >= 5 && f.actionFrame === 0 && (f.action === 'hitstun' || f.action === 'falling');
  const half = (v: number) => Math.round(v / 50) / 2; // bội của 0,5 px logic = đúng một px thật
  const h = f.action === 'grabbed' && by.move ? holding(s, o) : null,
    m = h && by.move ? clipOf(artOf(by), by.move) : null;
  if (h && m?.hold && m.victim) {
    const v =
      m.victim[
        m.hold.poses.length === m.victim.length ? Math.min(m.victim.length - 1, Math.trunc((h.k * m.victim.length) / h.n)) : 0
      ]!;
    const angle = v.angle * by.facing,
      r = (angle * Math.PI) / 180,
      c = (defOf(f).stand.h * 100) / 2; // lùi từ tâm về bàn chân
    return {
      frame,
      x: half(by.x + v.x * 100 * by.facing - Math.sin(r) * c),
      y: half(by.y + v.y * 100 - Math.cos(r) * c),
      flip: f.facing,
      angle,
      flash,
      ...(v.hidden && { hidden: true as const }),
    };
  }
  return { frame, x: half(f.x), y: half(f.y), flip: f.facing, angle: 0, flash };
}

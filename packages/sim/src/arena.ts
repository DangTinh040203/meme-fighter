import { isAirMove, knockDown } from './actions.ts';
import { isInvulnerable } from './behaviors/defense.ts';
import { hurtRect, overlaps } from './boxes.ts';
import type { Rect } from './boxes.ts';
import { loseHp } from './damage.ts';
import { clampX } from './movement.ts';
import { emit } from './state.ts';
import type { FighterState, GameState } from './types.ts';
/** Luật riêng của từng sân. Sân chỉ đụng tới người đang rảnh tay: combo nào đúng ở sân thường thì đúng ở mọi sân. */
export interface Arena {
  /** % tốc độ chạy và lướt */
  speed?: number;
  /** sàn trơn: mỗi khung chỉ đổi được chừng này vận tốc */
  grip?: number;
  /** % trọng lực lúc nhảy; người đang dính đòn và chiêu tự bay lên thì rơi như mọi sân */
  gravity?: number;
  /** sàn tự chạy: đẩy `push` subpixel mỗi khung, cứ `every` khung thì nghỉ `rest` khung rồi đổi chiều */
  belt?: { push: number; every: number; rest: number };
  /** cứ `every` khung mất 1 máu, không bao giờ xuống dưới `floor` */
  drain?: { every: number; floor: number };
  hazard?: Hazard;
}
/** Thứ gây đòn của sân: báo trước `warn` khung rồi mới gây đòn trong `life` khung. Đỡ được bằng S. */
export interface Hazard {
  kind: 'bike' | 'fire';
  first: number;
  every: number;
  warn: number;
  life: number;
  damage: number;
  /** nửa bề ngang và chiều cao vùng trúng, subpixel */
  half: number;
  high: number;
}
export const ARENAS = {
  alley: { hazard: { kind: 'bike', first: 480, every: 840, warn: 75, life: 90, damage: 60, half: 3000, high: 4200 } },
  gym: { belt: { push: 75, every: 420, rest: 90 } },
  launchpad: { gravity: 60 },
  rink: { grip: 18 },
  flood: { speed: 66 },
  fine: { drain: { every: 40, floor: 60 }, hazard: { kind: 'fire', first: 360, every: 420, warn: 60, life: 40, damage: 70, half: 1700, high: 15000 } },
} as const satisfies Record<string, Arena>;
export type ArenaId = keyof typeof ARENAS;
export const arenaIds = Object.keys(ARENAS) as ArenaId[];
const PLAIN: Arena = {};
export const arenaOf = (s: Readonly<Pick<GameState, 'rules'>>): Arena => (s.rules.arena ? ARENAS[s.rules.arena] : PLAIN);
const pct = (v: number, p = 100): number => Math.trunc((v * p) / 100);
export const paced = (s: Readonly<GameState>, v: number): number => pct(v, arenaOf(s).speed);
export const weighted = (s: Readonly<GameState>, f: Readonly<FighterState>, g: number): number =>
  f.action === 'hitstun' || f.action === 'falling' || (f.action === 'move' && !isAirMove(f.move)) ? g : pct(g, arenaOf(s).gravity);
/** Vận tốc khung này khi muốn đạt `want`. Sàn thường thì được ngay. */
export function eased(s: Readonly<GameState>, now: number, want: number): number {
  const { grip } = arenaOf(s);
  return grip === undefined ? want : now + Math.max(-grip, Math.min(grip, want - now));
}
/** Chiều sàn đang chạy: 1, -1, hoặc 0 lúc nghỉ. */
export function beltAt(s: Readonly<GameState>): 1 | -1 | 0 {
  const { belt } = arenaOf(s);
  if (!belt || s.phase !== 'fight') return 0;
  const lap = belt.every + belt.rest;
  if (s.arenaClock % lap < belt.rest) return 0;
  return (Math.trunc(s.arenaClock / lap) + s.round) % 2 ? 1 : -1;
}
export interface HazardSpot {
  /** lần thứ mấy trong hiệp, từ 1 */
  n: number;
  kind: Hazard['kind'];
  x: number;
  dir: 1 | -1;
  /** số khung từ lúc báo trước */
  age: number;
  live: boolean;
}
const EDGE = 9000;
/** Tính thẳng từ đồng hồ của sân nên máy nào cũng ra như nhau. Lửa phụt luôn cân hai bên giữa sân cho công bằng. */
export function hazardsAt(s: Readonly<GameState>): HazardSpot[] {
  const h = arenaOf(s).hazard;
  if (!h || s.phase !== 'fight') return [];
  const t = s.arenaClock - h.first;
  const age = t % h.every;
  if (t < 0 || age >= h.warn + h.life) return [];
  const n = Math.trunc(t / h.every) + 1;
  const dice = Math.imul(n * 7919 + s.round * 104729, 0x9e3779b1) >>> 16;
  const live = age >= h.warn;
  if (h.kind === 'bike') {
    const dir = dice % 2 ? 1 : -1;
    const gone = live ? Math.trunc(((64000 + 2 * EDGE) * (age - h.warn + 1)) / h.life) : 0;
    return [{ n, kind: h.kind, x: dir === 1 ? gone - EDGE : 64000 + EDGE - gone, dir, age, live }];
  }
  const off = 5000 + (dice % 21000);
  return ([1, -1] as const).map((dir) => ({ n, kind: h.kind, x: 32000 + dir * off, dir, age, live }));
}
export const hazardRect = (h: Hazard, p: HazardSpot): Rect => ({ left: p.x - h.half, right: p.x + h.half, bottom: 0, top: h.high });
function strike(s: GameState, i: 0 | 1, h: Hazard, p: HazardSpot): void {
  const f = s.fighters[i];
  if (s.arenaStruck[i] === p.n || isInvulnerable(f) || f.action === 'hitstun' || f.holdLeft > 0) return;
  if (!overlaps(hazardRect(h, p), hurtRect(f))) return;
  s.arenaStruck[i] = p.n;
  if (f.action === 'guard' || f.action === 'blockstun') {
    f.action = 'blockstun';
    f.actionFrame = 0;
    f.stun = 12;
    f.vx = 0;
    emit(s, 'hazardBlock', i);
    return;
  }
  const n = Math.min(h.damage, f.hp - 1); // sân không bao giờ là người kết liễu
  loseHp(s, f, n);
  knockDown(f, p.kind === 'bike' ? p.dir : f.facing === 1 ? -1 : 1);
  f.vy = 700;
  emit(s, 'hazardHit', i, null, n);
}
export function stepArena(s: GameState): void {
  const a = arenaOf(s);
  s.arenaClock++;
  const belt = beltAt(s);
  for (const f of s.fighters) {
    const free = f.action === 'idle' || f.action === 'run' || f.action === 'guard';
    if (a.belt && belt && free && f.y === 0) f.x = clampX(f.x + belt * a.belt.push);
    if (a.drain && s.arenaClock % a.drain.every === 0 && f.hp > a.drain.floor) f.hp--;
  }
  if (!a.hazard) return;
  for (const p of hazardsAt(s)) {
    if (p.age === 0 && (p.kind === 'bike' || p.dir === 1)) emit(s, 'hazardWarn', 0, null, p.dir);
    if (p.live) for (const i of [0, 1] as const) strike(s, i, a.hazard, p);
  }
}

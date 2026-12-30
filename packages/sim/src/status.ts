import { defOf, emit, moveOf, otherPlayer } from './state.ts';
import { stepTeleports } from './behaviors/teleport.ts';
import { placeObject } from './behaviors/objects.ts';
import { healHp } from './damage.ts';
import type { BuffId, FighterState, GameState, MoveDef, PlayerIndex } from './types.ts';
export const BUFFS: readonly BuffId[] = ['haste', 'power', 'stealth'];
/** Động tác này có làm đau ai không: tung ra thì hết tàng hình. */
export const strikes = (m: MoveDef): boolean =>
  m.hitboxes.length > 0 || m.behaviors.some((b) => b.type === 'projectile' || b.type === 'commandGrab' || b.type === 'multiHitField');
export function reveal(s: GameState, i: PlayerIndex): void {
  const f = s.fighters[i];
  if (!f.stealth) return;
  f.stealth = 0;
  emit(s, 'reveal', i);
}
/** Khoá nút U. Đang bị khoá thì không cộng thêm giờ. */
export function seal(s: GameState, i: PlayerIndex, m: MoveDef): void {
  const f = s.fighters[i];
  if (!m.seal || f.sealed || f.hp <= 0) return;
  f.sealed = m.seal;
  emit(s, 'sealed', i);
}
/** Đếm lùi các tác dụng. Hết giờ biến hình mà đang dở đòn thì đợi xong đòn. */
export function tickStatus(s: GameState): void {
  for (const i of [0, 1] as const) {
    const f = s.fighters[i];
    if (f.steal) {
      const got = f.hp > 0 ? healHp(f, f.steal) : 0;
      if (got) emit(s, 'heal', i, null, got);
      f.steal = 0;
    }
    if (f.haste) f.haste--;
    if (f.power) f.power--;
    if (f.sealed) f.sealed--;
    if (f.stealth === 1) reveal(s, i);
    else if (f.stealth) f.stealth--;
    if (f.formLeft) f.formLeft--;
    if (f.form && !f.formLeft && f.action !== 'move') {
      f.form = 0;
      emit(s, 'formEnd', i);
    }
  }
}
const part = (total: number, k: number, n: number): number => Math.trunc((total * k) / n) - Math.trunc((total * (k - 1)) / n);
/** Các hành vi không gây đòn, chạy đúng một lần khi động tác tới khung của nó. */
export function stepSupport(s: GameState): void {
  stepTeleports(s);
  support(s, 0);
  support(s, 1);
}
function support(s: GameState, i: PlayerIndex): void {
  const f: FighterState = s.fighters[i];
  const m = moveOf(f);
  if (!m) return;
  for (const b of m.behaviors) {
    if (b.type === 'heal' && f.actionFrame >= b.from && f.actionFrame <= b.to) {
      const got = healHp(f, part(b.total, f.actionFrame - b.from + 1, b.to - b.from + 1));
      if (got) emit(s, 'heal', i, f.move, got);
    }
    if (b.type === 'crow' && f.actionFrame === b.from && f.charge % b.every === 0 && f.gains < (defOf(f).gains?.max ?? 0)) {
      f.gains++;
      emit(s, 'gains', i, f.move, f.gains);
    }
    if (!('frame' in b) || b.frame !== f.actionFrame) continue;
    if (b.type === 'buff') {
      f[b.buff] = b.duration;
      emit(s, 'buff', i, f.move, BUFFS.indexOf(b.buff));
    } else if (b.type === 'transform') {
      f.form = 1;
      f.formLeft = b.duration;
      emit(s, 'transform', i, f.move);
    } else if (b.type === 'object') placeObject(s, i, b);
  }
}
/** Nhìn thấy đối thủ không: người tàng hình thì đòn không tự quay về phía họ. */
export const sees = (s: GameState, i: PlayerIndex): boolean => !s.fighters[otherPlayer(i)].hidden;

import { AMBUSH_DAMAGE, FORM_METER, METER_MAX, POWER_DAMAGE, POWER_STEAL, SUPER_SCALE_MIN } from './constants.ts';
import { findBehavior } from './behaviors/find.ts';
import { defOf, moveOf, otherPlayer } from './state.ts';
import type { FighterState, GameState, MoveDef, MoveId, ObjectKind, PlayerIndex } from './types.ts';
export interface Contact {
  attacker: PlayerIndex;
  moveId: MoveId;
  move: MoveDef;
  base: number;
  fromX: number;
  melee: boolean;
  countsAsMove: boolean;
  knockdown: boolean;
  launch: number;
  /** nhịp cuối của đòn */
  last: boolean;
  projectileId: number | null;
  /** nhịp này mang đối thủ tới (x, y) trong n khung, xem `MoveDef.carries` */
  carry?: { n: number; x: number; y: number; lifts: boolean } | undefined;
  /** do vật trên sàn gây ra, không phải tay chân */
  object?: ObjectKind;
}
/** Đang gáy mà bị đánh hay bị túm thì mất hết các nấc đã gáy được. */
export const hushCrow = (f: FighterState): void => {
  if (findBehavior(moveOf(f), 'crow')) f.gains = 0;
};
export const loseHp = (s: GameState, f: FighterState, n: number): void => {
  f.hp = Math.max(s.rules.autoRefill ? 1 : 0, f.hp - n);
  if (n > 0) f.hurt = true;
  hushCrow(f); // đòn không mất máu (bung nộ) cũng làm nín
};
export const gainMeter = (f: FighterState, n: number): void => {
  f.meter = Math.min(METER_MAX, f.meter + (f.form ? Math.trunc((n * FORM_METER) / 100) : n));
};
export const healHp = (f: FighterState, n: number): number => {
  const before = f.hp;
  f.hp = Math.min(defOf(f).maxHp, f.hp + n);
  return f.hp - before;
};
export function dealDamage(
  s: GameState,
  attacker: PlayerIndex,
  m: MoveDef,
  base: number,
  mode: 'newMove' | 'sameMove' | 'raw' = 'newMove',
): number {
  const a = s.fighters[attacker];
  const d = s.fighters[otherPlayer(attacker)];
  let n = base;
  if (mode !== 'raw') {
    d.comboHits++;
    if (mode === 'newMove') d.comboMoves++;
    n = Math.trunc((base * Math.max(m.kind === 'super' ? SUPER_SCALE_MIN : 30, 100 - 10 * Math.max(0, d.comboMoves - 2))) / 100);
  }
  // tác dụng kéo dài không cộng vào tuyệt chiêu: tuyệt chiêu đã đau sẵn
  if (m.kind !== 'super' && a.power) n = Math.trunc((n * POWER_DAMAGE) / 100);
  if (m.kind !== 'super' && a.ambush) n = Math.trunc((n * AMBUSH_DAMAGE) / 100);
  n = Math.trunc((n * (100 + a.gains * (defOf(a).gains?.pct ?? 0))) / 100);
  n = Math.trunc((n * (defOf(d).takes ?? 100)) / 100);
  loseHp(s, d, n);
  if (a.power) a.steal += Math.trunc((n * POWER_STEAL) / 100);
  gainMeter(d, Math.trunc(n / 2));
  if (m.kind !== 'super') gainMeter(a, n);
  return n;
}

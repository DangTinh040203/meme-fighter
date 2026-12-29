import { METER_MAX, SUPER_SCALE_MIN } from './constants.ts';
import { otherPlayer } from './state.ts';
import type { FighterState, GameState, MoveDef, MoveId, PlayerIndex } from './types.ts';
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
}
export const loseHp = (s: GameState, f: FighterState, n: number): void => {
  f.hp = Math.max(s.rules.autoRefill ? 1 : 0, f.hp - n);
};
export const gainMeter = (f: FighterState, n: number): void => {
  f.meter = Math.min(METER_MAX, f.meter + n);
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
  loseHp(s, d, n);
  gainMeter(d, Math.trunc(n / 2));
  if (m.kind !== 'super') gainMeter(a, n);
  return n;
}

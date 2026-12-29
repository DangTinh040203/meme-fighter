import type { Contact } from '../damage.ts';
import { PX } from '../constants.ts';
import { moveOf, otherPlayer } from '../state.ts';
import type { GameState, PlayerIndex } from '../types.ts';
import { findBehavior } from './find.ts';
export function fieldContact(s: GameState, i: PlayerIndex): Contact | null {
  const a = s.fighters[i];
  const m = moveOf(a);
  const b = findBehavior(m, 'multiHitField');
  if (!m || !b || !a.move) return null;
  const k = a.actionFrame - b.from;
  if (k < 0 || k % b.interval !== 0) return null;
  if (b.reach !== undefined && Math.abs(s.fighters[otherPlayer(i)].x - a.x) > b.reach * PX) return null;
  const n = Math.trunc(k / b.interval);
  if (n >= b.hits) return null;
  return {
    attacker: i,
    moveId: a.move,
    move: m,
    base: b.damage,
    fromX: a.x,
    melee: false,
    countsAsMove: n === 0,
    knockdown: n === b.hits - 1,
    launch: 0,
    last: n === b.hits - 1,
    projectileId: null,
  };
}

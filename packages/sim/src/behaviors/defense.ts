import { knockDown } from '../actions.ts';
import { dealDamage } from '../damage.ts';
import type { Contact } from '../damage.ts';
import { emit, moveOf, otherPlayer } from '../state.ts';
import type { FighterState, GameState } from '../types.ts';
import { findBehavior } from './find.ts';
const inside = (f: FighterState, w: { from: number; to: number } | undefined): boolean =>
  !!w && f.actionFrame >= w.from && f.actionFrame <= w.to;
export const isInvulnerable = (f: FighterState): boolean =>
  f.action === 'falling' ||
  f.action === 'knockdown' ||
  f.action === 'grabbed' ||
  f.action === 'ko' ||
  inside(f, findBehavior(moveOf(f), 'invuln'));
export const counters = (f: FighterState): boolean => inside(f, findBehavior(moveOf(f), 'counter'));
export function absorbs(f: FighterState): boolean {
  const a = findBehavior(moveOf(f), 'armor');
  return inside(f, a) && f.armorUsed < (a?.hits ?? 0);
}
export function applyArmor(s: GameState, c: Contact): void {
  const v = otherPlayer(c.attacker);
  const d = s.fighters[v];
  d.armorUsed++;
  emit(s, 'armor', v, d.move, dealDamage(s, c.attacker, c.move, c.base, 'raw'));
}
export function applyCounter(s: GameState, c: Contact): void {
  const v = otherPlayer(c.attacker);
  const d = s.fighters[v];
  const a = s.fighters[c.attacker];
  const m = moveOf(d);
  const b = findBehavior(m, 'counter');
  if (!m || !b) return;
  const id = d.move;
  d.contact = 'hit';
  d.hitDone = true;
  d.actionFrame = b.to + 1;
  d.moveEnd = d.actionFrame + b.recovery;
  dealDamage(s, v, m, b.damage, 'raw');
  knockDown(a, a.x === d.x ? (a.facing === 1 ? -1 : 1) : a.x > d.x ? 1 : -1);
  s.hitstop = Math.max(s.hitstop, m.hitstop);
  emit(s, 'counter', v, id, b.damage);
}

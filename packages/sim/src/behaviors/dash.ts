import { moveOf } from '../state.ts';
import type { FighterState, MoveDef } from '../types.ts';
import { findBehavior } from './find.ts';
export function dashStep(f: FighterState): boolean {
  const d = findBehavior(moveOf(f), 'dash');
  if (!d || f.actionFrame < d.from || f.actionFrame > d.to) return false;
  const n = d.to - d.from + 1;
  const k = f.actionFrame - d.from + 1;
  const part = (t: number) => Math.trunc((t * k) / n) - Math.trunc((t * (k - 1)) / n);
  f.x += part(d.dx) * f.facing;
  f.y += part(d.dy);
  f.vx = 0;
  f.vy = 0;
  return true;
}
export function stopDashOnContact(f: FighterState, m: MoveDef): void {
  if (findBehavior(m, 'dash')?.stopOnContact) {
    f.actionFrame = m.startup + m.active;
    f.vx = 0;
  }
}

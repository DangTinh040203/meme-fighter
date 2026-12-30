import { PX } from '../constants.ts';
import { moveOf } from '../state.ts';
import type { FighterState, MoveDef } from '../types.ts';
import { findBehavior } from './find.ts';
export function dashStep(f: FighterState, foeX: number): boolean {
  const d = findBehavior(moveOf(f), 'dash');
  if (!d || f.actionFrame < d.from || f.actionFrame > d.to) return false;
  const n = d.to - d.from + 1;
  const k = f.actionFrame - d.from + 1;
  if (d.laps && k > 1 && Math.trunc(((k - 1) * d.laps) / n) !== Math.trunc(((k - 2) * d.laps) / n)) f.facing = f.facing === 1 ? -1 : 1;
  const part = (t: number) => Math.trunc((t * k) / n) - Math.trunc((t * (k - 1)) / n);
  const left = d.past === undefined ? null : (foeX - f.x) * f.facing + d.past * PX;
  f.x += (left === null ? part(d.dx) : Math.max(0, Math.min(Math.trunc(left / (n - k + 1)), Math.trunc(d.dx / n)))) * f.facing;
  f.y += part(d.dy);
  f.vx = 0;
  f.vy = 0;
  return true;
}
export function stopDashOnContact(f: FighterState, m: MoveDef): void {
  const d = findBehavior(m, 'dash');
  if (d?.stopOnContact || d?.laps) {
    f.actionFrame = m.startup + m.active;
    f.vx = 0;
  }
}
/** Đang chạy qua chạy lại: xuyên qua người, không ai đẩy ai. */
export function runsThrough(f: FighterState): boolean {
  const d = findBehavior(moveOf(f), 'dash');
  return !!d?.laps && f.actionFrame >= d.from && f.actionFrame <= d.to;
}

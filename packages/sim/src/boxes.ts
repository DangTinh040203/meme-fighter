import { PX } from './constants.ts';
import { defOf, moveOf } from './state.ts';
import type { Box, FighterState, HitWindow } from './types.ts';
export interface Rect {
  left: number;
  right: number;
  bottom: number;
  top: number;
}
export function worldRect(b: Box, x: number, y: number, facing: 1 | -1): Rect {
  const a = x + facing * b.x * PX;
  const c = x + facing * (b.x + b.w) * PX;
  return { left: Math.min(a, c), right: Math.max(a, c), bottom: y + b.y * PX, top: y + (b.y + b.h) * PX };
}
export const overlaps = (a: Rect, b: Rect): boolean =>
  a.left < b.right && b.left < a.right && a.bottom < b.top && b.bottom < a.top;
export const hurtRect = (f: FighterState): Rect => {
  const d = defOf(f);
  return worldRect(f.y > 0 ? d.air : d.stand, f.x, f.y, f.facing);
};
export const pushRect = (f: FighterState): Rect => worldRect(defOf(f).push, f.x, f.y, f.facing);
export const hitWindow = (f: FighterState): HitWindow | undefined =>
  moveOf(f)?.hitboxes.find((h) => f.actionFrame >= h.from && f.actionFrame <= h.to);
export function hitRect(f: FighterState): Rect | null {
  const w = hitWindow(f);
  return w ? worldRect(w.box, f.x, f.y, f.facing) : null;
}

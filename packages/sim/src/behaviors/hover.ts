import { HOVER_RISE } from '../constants.ts';
import { moveOf } from '../state.ts';
import type { FighterState } from '../types.ts';
import { findBehavior } from './find.ts';
/** Đang lơ lửng thì không rơi, không trôi; thấp hơn `minY` thì bay dần lên. Trả về true nếu đã lo phần di chuyển của khung này. */
export function hoverStep(f: FighterState): boolean {
  const h = findBehavior(moveOf(f), 'hover');
  if (!h || f.actionFrame < h.from || f.actionFrame > h.to) return false;
  if (f.y < h.minY) f.y = Math.min(h.minY, f.y + HOVER_RISE);
  f.vx = 0;
  f.vy = 0;
  return true;
}
/** Đòn phải chạm đất mới xong mà vẫn còn bay: đứng lại ở khung cuối trước khi chạm đất. */
export function waitsToLand(f: FighterState): boolean {
  const l = findBehavior(moveOf(f), 'landing');
  return !!l && f.y > 0 && f.actionFrame >= l.frame - 1;
}
/** Vừa chạm đất giữa đòn loại đó: nhảy tới phần dưới đất. Trả về false nếu đòn không có phần này. */
export function landMove(f: FighterState): boolean {
  const l = findBehavior(moveOf(f), 'landing');
  if (!l) return false;
  f.actionFrame = Math.max(f.actionFrame, l.frame);
  return true;
}

import { PX } from '../constants.ts';
import { clampX } from '../movement.ts';
import { emit, moveOf, otherPlayer } from '../state.ts';
import type { GameState } from '../types.ts';
import { findBehavior } from './find.ts';
/** Hiện ra sau lưng đối thủ và quay mặt về họ. Sau lưng họ là tường thì đẩy họ ra cho đủ chỗ.
 * Hai người cùng làm một khung thì cả hai nhìn vào chỗ cũ của nhau, không ai được xét trước. */
export function stepTeleports(s: GameState): void {
  const gapOf = (i: 0 | 1): number | null => {
    const f = s.fighters[i];
    const b = findBehavior(moveOf(f), 'teleport');
    return b && b.frame === f.actionFrame ? b.gap * PX : null;
  };
  const gaps = [gapOf(0), gapOf(1)] as const;
  const was = s.fighters.map(({ x, facing }) => ({ x, facing }));
  for (const i of [0, 1] as const) {
    const gap = gaps[i];
    const j = otherPlayer(i);
    const old = was[j];
    if (gap === null || !old) continue;
    const f = s.fighters[i];
    const o = s.fighters[j];
    emit(s, 'teleport', i, f.move, 0);
    f.x = clampX(old.x - old.facing * gap);
    f.y = 0;
    f.vx = 0;
    f.vy = 0;
    f.facing = old.facing;
    if (gaps[j] === null && Math.abs(o.x - f.x) < gap) o.x = clampX(f.x + old.facing * gap);
    emit(s, 'teleport', i, f.move, 1);
  }
}

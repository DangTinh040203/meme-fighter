import { PX } from '../constants.ts';
import { clampX } from '../movement.ts';
import { emit, moveOf, otherPlayer } from '../state.ts';
import type { GameState } from '../types.ts';
import { findBehavior } from './find.ts';
const SHOT_NEAR = 26 * PX;
/** Hiện ra sau lưng đối thủ và quay mặt về họ. Sau lưng họ là tường thì đẩy họ ra cho đủ chỗ.
 * `reach`: xa quá thì chỉ tới được ngần ấy. `to: 'shot'`: tới chỗ viên đạn của mình và cầm lấy nó, không có đạn thì đứng yên.
 * Hai người cùng làm một khung thì cả hai nhìn vào chỗ cũ của nhau, không ai được xét trước. */
export function stepTeleports(s: GameState): void {
  const now = ([0, 1] as const).map((i) => {
    const f = s.fighters[i];
    const b = findBehavior(moveOf(f), 'teleport');
    return b && b.frame === f.actionFrame ? b : null;
  });
  const was = s.fighters.map(({ x, y, facing, action }) => ({ x, y, facing, action }));
  for (const i of [0, 1] as const) {
    const j = otherPlayer(i);
    const b = now[i];
    const me = was[i];
    const foe = was[j];
    if (!b || !me || !foe) continue;
    let gap = b.gap * PX;
    const side = b.to !== 'far' ? foe.facing : foe.x === me.x ? (-me.facing as 1 | -1) : foe.x > me.x ? -1 : 1;
    let x = foe.x - side * gap;
    let y = b.rise === undefined ? 0 : foe.y + b.rise * PX;
    let facing = side;
    const limit = b.reach === undefined ? null : b.reach * PX;
    const shot = b.to === 'shot' ? s.projectiles.find((p) => p.owner === i) : undefined;
    if (b.to === 'shot') {
      if (!shot) continue;
      s.projectiles = s.projectiles.filter((p) => p !== shot);
      // đạn đã trúng ai thì hiện ra sát người đó, phía viên đạn: bấm sớm hay trễ cũng tới nơi
      const off = shot.x - foe.x;
      x = shot.struck && foe.action === 'hitstun' && Math.abs(off) > SHOT_NEAR ? foe.x + Math.sign(off) * SHOT_NEAR : shot.x;
      y = shot.y;
    } else if (limit !== null && Math.abs(x - me.x) > limit) x = me.x + Math.sign(x - me.x) * limit;
    if (shot || x !== foe.x - side * gap) {
      gap = 0; // không đứng sát sau lưng họ: quay mặt về phía họ, không đẩy ai
      facing = foe.x === x ? me.facing : foe.x > x ? 1 : -1;
    }
    const f = s.fighters[i];
    const o = s.fighters[j];
    emit(s, 'teleport', i, f.move, 0);
    f.x = clampX(x);
    f.y = y;
    f.vx = 0;
    f.vy = 0;
    f.facing = facing;
    if (!now[j] && Math.abs(o.x - f.x) < gap) o.x = clampX(f.x + side * gap);
    emit(s, 'teleport', i, f.move, 1);
  }
}

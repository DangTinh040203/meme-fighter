/** Loading... Punch: đang gồng thì vòng tải chạy đầy dần quanh nắm đấm; đầy thì loé lên. */
import { INK } from '../cinematics/brushes.ts';
import type { MovePaint } from '../movePaint.ts';

/** gồng tối đa bao nhiêu khung, khớp với `neutralS` trong packages/sim/src/characters/gigachad.ts */
const FULL = 45;
export const loadingPunch: MovePaint = (_back, front, at) => {
  if (!at.charge || at.f > 12) return; // quá khung gồng là đã tung đấm
  const part = Math.min(1, at.charge / FULL),
    x = at.x - at.facing * 26,
    y = at.y - 58,
    color = part < 1 ? 0xffb930 : !at.calm && Math.trunc(at.charge + at.f) % 8 < 4 ? 0xffffff : 0xff4a2e;
  front.lineStyle(4.5, INK, 0.85).strokeCircle(x, y, 11);
  front.lineStyle(2.5, color, 1);
  front.beginPath();
  front.arc(x, y, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * part, false);
  front.strokePath();
  if (part === 1) front.fillStyle(color, 0.9).fillCircle(x, y, 4);
};

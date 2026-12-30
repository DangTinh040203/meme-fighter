import { isAirMove, toNeutral } from './actions.ts';
import { arenaOf, weighted } from './arena.ts';
import { dashStep, runsThrough } from './behaviors/dash.ts';
import { hoverStep, landMove } from './behaviors/hover.ts';
import { overlaps, pushRect } from './boxes.ts';
import { STAGE_LEFT, STAGE_RIGHT, WALL_BOUNCE_VY } from './constants.ts';
import { findBehavior } from './behaviors/find.ts';
import { defOf, emit, moveOf, otherPlayer } from './state.ts';
import type { GameState, PlayerIndex } from './types.ts';
export const clampX = (x: number): number => Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, x));
/** `foeX`: chỗ đối thủ đứng trước khi ai kịp nhúc nhích trong khung này */
export function moveFighter(s: GameState, i: PlayerIndex, foeX: number): void {
  const f = s.fighters[i];
  // bắt nhau trên không, hay biến hình trên không: treo tại chỗ tới lúc xong
  if (f.y > 0 && (f.action === 'grabbed' || f.holdLeft > 0 || f.move === 'transform')) return;
  if (hoverStep(f)) return;
  if (dashStep(f, foeX)) {
    f.x = clampX(f.x);
    const d = findBehavior(moveOf(f), 'dash');
    if (d && d.dy < 0 && f.y <= 0) {
      f.y = 0; // lao xuống tới đất thì hết đòn, đứng dậy thu thế
      f.actionFrame = d.to + 1;
      emit(s, 'land', i);
    }
    return;
  }
  const drift = f.vx;
  f.x += f.vx;
  if (f.y > 0 || f.vy > 0) {
    f.y += f.vy;
    if (f.action !== 'dash') f.vy -= weighted(s, f, defOf(f).gravity);
    if (f.y <= 0) {
      f.y = 0;
      f.vy = 0;
      f.vx = 0;
      if (f.action === 'hitstun' && f.planted && f.hp > 0) f.planted = false;
      else if (f.action === 'falling' || f.action === 'hitstun') {
        f.actionFrame = 1;
        if (f.hp <= 0) f.action = 'ko';
        else {
          f.action = 'knockdown';
          emit(s, 'knockdown', i);
        }
      } else if (landMove(f)) emit(s, 'land', i);
      else if (f.action === 'jump' || f.action === 'dash' || isAirMove(f.move)) {
        toNeutral(f);
        if (arenaOf(s).grip) f.vx = drift; // sàn trơn: chạm đất vẫn còn đà
        emit(s, 'land', i);
      }
    }
  }
  if (f.pushLeft > 0) {
    f.pushLeft--;
    const want = f.x + f.pushVel;
    f.x = clampX(want);
    const rest = want - f.x;
    const o = s.fighters[otherPlayer(i)];
    if (rest !== 0 && f.pushRebound && o.y === 0) o.x = clampX(o.x - rest);
  }
  const x = clampX(f.x);
  if (x !== f.x && f.action === 'hitstun' && f.y > 0 && f.vx !== 0) {
    f.vx = 0; // văng vào tường: nảy lên một lần, đủ lâu để đánh tiếp
    f.vy = Math.max(f.vy, WALL_BOUNCE_VY);
  }
  f.x = x;
}
export function separate(s: GameState): void {
  const [a, b] = s.fighters;
  if (a.action === 'grabbed' || b.action === 'grabbed') return;
  if (a.action === 'dash' || b.action === 'dash' || runsThrough(a) || runsThrough(b)) return; // lướt thì xuyên qua nhau
  const ra = pushRect(a);
  const rb = pushRect(b);
  if (!overlaps(ra, rb)) return;
  const aLeft = a.x !== b.x ? a.x < b.x : a.facing === 1;
  const depth = aLeft ? ra.right - rb.left : rb.right - ra.left;
  const half = Math.trunc((depth + 1) / 2);
  const da = aLeft ? -half : half;
  const ax = clampX(a.x + da);
  const bx = clampX(b.x - da);
  const lackA = a.x + da - ax;
  const lackB = b.x - da - bx;
  a.x = clampX(ax - lackB);
  b.x = clampX(bx - lackA);
}

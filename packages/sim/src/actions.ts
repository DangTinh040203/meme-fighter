import {
  APPROACH_COST,
  APPROACH_FRAMES,
  APPROACH_GAP,
  APPROACH_SPEED,
  CHAIN_FRAMES,
  DASH_COST,
  DASH_FRAMES,
  DIVE_FRAMES,
  DIVE_VY,
  FALL_VX,
  FALL_VY,
  KNOCKDOWN_FRAMES,
  LENIENCY_FRAMES,
  PREJUMP_FRAMES,
  RISE_VX,
  RISE_VY,
  STAMINA_MAX,
  STAMINA_REGEN,
  SUPER_FREEZE_FRAMES,
} from './constants.ts';
import { bufferedMove, chainedMove, lateDirection, sideOf } from './input.ts';
import { defOf, emit, moveOf, otherPlayer } from './state.ts';
import { Btn } from './types.ts';
import type { ActionId, FighterState, GameState, MoveId, PlayerIndex } from './types.ts';
export const isActionable = (f: FighterState): boolean => f.action === 'idle' || f.action === 'run' || f.action === 'guard';
export const isAirMove = (id: MoveId | null): boolean => id === 'airJ' || id === 'airJ2';
export function toNeutral(f: FighterState): void {
  f.action = 'idle';
  f.actionFrame = 0;
  f.move = null;
  f.stun = 0;
  f.holdLeft = 0;
  f.vx = 0;
  f.vy = 0;
  f.contact = 'none';
  f.airAttackUsed = false;
  f.airJumpUsed = false;
  f.airDashUsed = false;
  f.dashLeft = 0;
  f.comboHits = 0;
  f.comboMoves = 0;
}
export function knockDown(f: FighterState, dir: -1 | 0 | 1): void {
  f.action = 'falling';
  f.actionFrame = 0;
  f.move = null;
  f.stun = 0;
  f.holdLeft = 0;
  f.dashLeft = 0;
  f.vy = FALL_VY;
  f.vx = dir * FALL_VX;
  f.pushLeft = 0;
  if (f.y === 0) f.y = 1;
}
/** Về trạng thái bay tự do, còn đánh, nhảy tầng hai và lướt được nếu chưa dùng. */
export function toAir(f: FighterState): void {
  f.action = 'jump';
  f.actionFrame = 1;
  f.move = null;
  f.contact = 'none';
  f.dashLeft = 0;
}
export function startMove(s: GameState, i: PlayerIndex, id: MoveId): void {
  const f = s.fighters[i];
  const m = defOf(f).moves[id];
  const o = s.fighters[otherPlayer(i)];
  // giữ hướng nào thì đánh hướng đó, không giữ thì tự quay về phía đối thủ
  f.facing = sideOf(f) || (o.x === f.x ? f.facing : o.x > f.x ? 1 : -1);
  f.action = 'move';
  f.move = id;
  f.actionFrame = 1;
  f.moveEnd = m.startup + m.active + m.recovery;
  f.contact = 'none';
  f.hitDone = false;
  f.armorUsed = 0;
  f.holdLeft = 0;
  f.dashLeft = 0;
  f.bufButton = 0;
  f.chainFrom = id;
  f.chainLeft = f.moveEnd + CHAIN_FRAMES;
  if (!isAirMove(id)) {
    f.vx = 0;
    f.vy = 0;
  }
  emit(s, 'moveStart', i, id);
  if (m.kind === 'super') {
    f.meter = 0;
    s.freeze = SUPER_FREEZE_FRAMES;
    emit(s, 'superFreeze', i, id);
  }
}
function setAction(f: FighterState, a: ActionId): void {
  if (f.action !== a) {
    f.action = a;
    f.actionFrame = 1;
  } else f.actionFrame++;
}
/** L: lướt tới. S+L: áp sát đối thủ, trên không thì lao xuống. W+L: lướt chéo lên. Trả về false nếu không đủ sức. */
function startDash(s: GameState, i: PlayerIndex): boolean {
  const f = s.fighters[i];
  const o = s.fighters[otherPlayer(i)];
  const air = f.y > 0;
  const approach = f.bufDir === 3 && !air;
  const cost = approach ? APPROACH_COST : DASH_COST;
  if (f.stamina < cost || (air && f.airDashUsed)) return false;
  f.bufButton = 0;
  f.stamina -= cost;
  f.facing = approach ? (o.x === f.x ? f.facing : o.x > f.x ? 1 : -1) : sideOf(f) || f.facing;
  f.action = 'dash';
  f.actionFrame = 1;
  f.move = null;
  f.contact = 'none';
  f.vx = f.facing * defOf(f).dash;
  f.vy = 0;
  f.dashLeft = DASH_FRAMES;
  f.airDashUsed = air || f.bufDir === 2;
  if (f.bufDir === 2) {
    f.vx = f.facing * RISE_VX;
    f.vy = RISE_VY;
  } else if (approach) {
    f.dashLeft = APPROACH_FRAMES;
    f.vx = approachSpeed(s, i);
  } else if (f.bufDir === 3) {
    f.dashLeft = DIVE_FRAMES;
    f.vx = 0;
    f.vy = DIVE_VY;
  }
  f.approach = approach;
  emit(s, 'dash', i, null, f.bufDir);
  return true;
}
function approachSpeed(s: GameState, i: PlayerIndex): number {
  const f = s.fighters[i];
  const left = (s.fighters[otherPlayer(i)].x - f.x) * f.facing - APPROACH_GAP;
  return left <= 0 ? 0 : f.facing * Math.min(APPROACH_SPEED, left);
}
function startJump(f: FighterState): void {
  f.action = 'prejump';
  f.actionFrame = 1;
  f.move = null;
  f.contact = 'none';
  f.bufButton = 0;
  f.vx = 0;
  f.dashLeft = 0;
}
function takeOff(f: FighterState): void {
  toAir(f);
  f.airAttackUsed = false;
  f.chainFrom = null;
  f.vy = defOf(f).jumpVy;
  drift(f);
}
/** Trên không giữ hướng nào thì bay về hướng đó. */
function drift(f: FighterState): void {
  const side = sideOf(f);
  f.vx = side * defOf(f).jumpVx;
  if (side) f.facing = side;
}
function decide(s: GameState, i: PlayerIndex): void {
  const f = s.fighters[i];
  const id = bufferedMove(s, i);
  if (id) {
    startMove(s, i, id);
    return;
  }
  if (f.bufButton === Btn.DASH && startDash(s, i)) return;
  if (f.bufButton === Btn.JUMP) {
    startJump(f);
    return;
  }
  const side = sideOf(f);
  if (side) f.facing = side;
  f.vx = 0;
  if (f.input & Btn.DOWN) setAction(f, 'guard');
  else if (side) {
    setAction(f, 'run');
    f.vx = defOf(f).run * side;
  } else setAction(f, 'idle');
}
/** Trên không: J, K lần hai, L. Trả về true nếu đã làm gì đó. */
function decideAir(s: GameState, i: PlayerIndex): boolean {
  const f = s.fighters[i];
  if (f.bufButton === Btn.JUMP && !f.airJumpUsed) {
    f.bufButton = 0;
    f.airJumpUsed = true;
    takeOff(f);
    emit(s, 'airJump', i);
    return true;
  }
  if (f.bufButton === Btn.DASH && startDash(s, i)) return true;
  if (f.bufButton === Btn.ATTACK && !f.airAttackUsed) {
    const id = chainedMove(f) ?? 'airJ';
    f.airAttackUsed = id === 'airJ2';
    startMove(s, i, id);
    return true;
  }
  return false;
}
function cancelInto(s: GameState, i: PlayerIndex): MoveId | null {
  const f = s.fighters[i];
  const m = moveOf(f);
  if (!m || f.y > 0) return null;
  const chained = chainedMove(f);
  if (chained && (f.contact !== 'none' || f.actionFrame > m.startup + m.active)) return chained; // đánh hụt vẫn nối được
  if (f.contact === 'none') {
    if (f.actionFrame > LENIENCY_FRAMES || m.kind === 'super') return null;
    return lateDirection(s, i);
  }
  const want = bufferedMove(s, i);
  if (!want) return null;
  const k = defOf(f).moves[want].kind;
  if (m.kind === 'light') return k !== 'light' ? want : null;
  if (m.kind === 'heavy') return k === 'special' || k === 'super' ? want : null;
  return m.kind === 'special' && k === 'super' && f.contact === 'hit' ? want : null;
}
/** Đòn thường đã chạm: S+L huỷ động tác để áp sát lại; hất tung trúng: K để nhảy theo. */
function cancelByMoving(s: GameState, i: PlayerIndex): boolean {
  const f = s.fighters[i];
  const kind = moveOf(f)?.kind;
  if (f.y > 0 || f.contact === 'none' || (kind !== 'light' && kind !== 'heavy')) return false;
  if (f.bufButton === Btn.DASH && f.bufDir === 3) return startDash(s, i);
  if (f.bufButton !== Btn.JUMP || f.move !== 'launch' || f.contact !== 'hit') return false;
  startJump(f);
  return true;
}
export function advanceFighter(s: GameState, i: PlayerIndex): void {
  const f = s.fighters[i];
  if (f.chainLeft > 0) f.chainLeft--;
  if (f.action === 'idle' || f.action === 'run' || f.action === 'jump' || f.action === 'move')
    f.stamina = Math.min(STAMINA_MAX, f.stamina + STAMINA_REGEN);
  if (f.action === 'hitstun' || f.action === 'blockstun' || f.action === 'falling') f.chainFrom = null;
  if (isActionable(f)) {
    decide(s, i);
    return;
  }
  if (f.holdLeft > 0) return;
  switch (f.action) {
    case 'hitstun':
      f.actionFrame++;
      if (f.y > 0) return; // bị hất lên thì bay tới khi chạm đất
      if (f.stun > 0) {
        f.stun--;
        return;
      }
      toNeutral(f);
      decide(s, i);
      return;
    case 'blockstun':
    case 'dizzy':
      if (f.stun > 0) {
        f.stun--;
        f.actionFrame++;
        return;
      }
      toNeutral(f);
      decide(s, i);
      return;
    case 'knockdown':
      if (f.actionFrame < KNOCKDOWN_FRAMES) f.actionFrame++;
      else {
        toNeutral(f);
        decide(s, i);
      }
      return;
    case 'prejump':
      if (f.actionFrame < PREJUMP_FRAMES) f.actionFrame++;
      else {
        takeOff(f);
        f.airJumpUsed = false;
        f.airDashUsed = false;
      }
      return;
    case 'jump':
      f.actionFrame++;
      if (!decideAir(s, i)) drift(f);
      return;
    case 'dash': {
      f.actionFrame++;
      f.dashLeft--;
      if (f.y > 0) {
        if (f.bufButton !== Btn.DASH && decideAir(s, i)) return;
        if (f.dashLeft <= 0) {
          toAir(f);
          f.vy = 0;
        }
        return;
      }
      const id = bufferedMove(s, i);
      if (id) startMove(s, i, id);
      else if (f.bufButton === Btn.JUMP) startJump(f);
      else {
        if (f.approach) f.vx = approachSpeed(s, i);
        if (f.dashLeft <= 0 || f.vx === 0) {
          toNeutral(f);
          decide(s, i);
        }
      }
      return;
    }
    case 'move': {
      const c = cancelInto(s, i);
      if (c) {
        startMove(s, i, c);
        return;
      }
      if (cancelByMoving(s, i)) return;
      if (isAirMove(f.move) && f.contact === 'hit' && f.bufButton && decideAir(s, i)) return; // trúng trên không: nối tiếp ngay
      f.actionFrame++;
      if (f.actionFrame <= f.moveEnd) return;
      if (f.y > 0) {
        if (isAirMove(f.move)) toAir(f);
      } else {
        toNeutral(f);
        decide(s, i);
      }
      return;
    }
    default:
      f.actionFrame++;
  }
}

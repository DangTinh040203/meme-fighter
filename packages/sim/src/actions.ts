import {
  CHAIN_FRAMES,
  FALL_VX,
  FALL_VY,
  KNOCKDOWN_FRAMES,
  LENIENCY_FRAMES,
  METER_MAX,
  PREJUMP_FRAMES,
  SUPER_FREEZE_FRAMES,
} from './constants.ts';
import { SUPER_BUTTON, bufferedMove, chainedMove, lateDirection } from './input.ts';
import { defOf, emit, moveOf, otherPlayer } from './state.ts';
import { Btn } from './types.ts';
import type { ActionId, FighterState, GameState, MoveId, PlayerIndex } from './types.ts';
export const isActionable = (f: FighterState): boolean =>
  f.action === 'idle' ||
  f.action === 'walkF' ||
  f.action === 'walkB' ||
  f.action === 'runF' ||
  f.action === 'runB' ||
  f.action === 'crouch';
const isAirAttack = (id: MoveId | null) => id === 'jumpL' || id === 'jumpH';
export function toNeutral(f: FighterState): void {
  f.action = 'idle';
  f.actionFrame = 0;
  f.move = null;
  f.stun = 0;
  f.holdLeft = 0;
  f.vx = 0;
  f.vy = 0;
  f.crouching = false;
  f.contact = 'none';
  f.airAttackUsed = false;
  f.comboHits = 0;
  f.comboMoves = 0;
}
export function knockDown(f: FighterState, dir: -1 | 0 | 1): void {
  f.action = 'falling';
  f.actionFrame = 0;
  f.move = null;
  f.stun = 0;
  f.holdLeft = 0;
  f.crouching = false;
  f.vy = FALL_VY;
  f.vx = dir * FALL_VX;
  f.pushLeft = 0;
  if (f.y === 0) f.y = 1;
}
export function startMove(s: GameState, i: PlayerIndex, id: MoveId): void {
  const f = s.fighters[i];
  const m = defOf(f).moves[id];
  f.action = 'move';
  f.move = id;
  f.actionFrame = 1;
  f.moveEnd = m.startup + m.active + m.recovery;
  f.contact = 'none';
  f.hitDone = false;
  f.armorUsed = 0;
  f.holdLeft = 0;
  f.bufButton = 0;
  f.run = 0;
  f.chainFrom = id;
  f.chainLeft = f.moveEnd + CHAIN_FRAMES;
  f.crouching = id === 'crouchL' || id === 'crouchH';
  if (f.y === 0) {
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
function decide(s: GameState, i: PlayerIndex): void {
  const f = s.fighters[i];
  const d = defOf(f);
  const o = s.fighters[otherPlayer(i)];
  if (o.x !== f.x) f.facing = o.x > f.x ? 1 : -1;
  const id = bufferedMove(s, i);
  if (id) {
    startMove(s, i, id);
    return;
  }
  const fwd = f.facing === 1 ? Btn.RIGHT : Btn.LEFT;
  const back = f.facing === 1 ? Btn.LEFT : Btn.RIGHT;
  f.vx = 0;
  f.crouching = false;
  if (f.input & Btn.UP) {
    f.action = 'prejump';
    f.actionFrame = 1;
  } else if (f.input & Btn.DOWN) {
    setAction(f, 'crouch');
    f.crouching = true;
  } else if (f.input & fwd) {
    const run = (f.run & fwd) !== 0;
    setAction(f, run ? 'runF' : 'walkF');
    f.vx = (run ? d.runF : d.walkF) * f.facing;
  } else if (f.input & back) {
    const run = (f.run & back) !== 0;
    setAction(f, run ? 'runB' : 'walkB');
    f.vx = (run ? d.runB : d.walkB) * (f.facing === 1 ? -1 : 1);
  } else setAction(f, 'idle');
}
function cancelInto(s: GameState, i: PlayerIndex): MoveId | null {
  const f = s.fighters[i];
  const m = moveOf(f);
  if (!m || f.y > 0 || isAirAttack(f.move)) return null;
  const chained = chainedMove(f);
  if (chained && (f.contact !== 'none' || f.actionFrame > m.startup + m.active)) return chained; // đánh hụt vẫn nối được
  if (f.contact === 'none') {
    if (f.actionFrame > LENIENCY_FRAMES || m.kind === 'super') return null;
    return f.bufButton === SUPER_BUTTON && f.meter >= METER_MAX ? 'super' : lateDirection(s, i);
  }
  const want = bufferedMove(s, i);
  if (!want) return null;
  const k = defOf(f).moves[want].kind;
  if (m.kind === 'light') return k !== 'light' ? want : null;
  if (m.kind === 'heavy') return k === 'special' || k === 'super' ? want : null;
  return m.kind === 'special' && k === 'super' && f.contact === 'hit' ? want : null;
}
export function advanceFighter(s: GameState, i: PlayerIndex): void {
  const f = s.fighters[i];
  const d = defOf(f);
  if (f.chainLeft > 0) f.chainLeft--;
  if (f.action !== 'move' && !isActionable(f)) f.chainFrom = null;
  if (isActionable(f)) {
    decide(s, i);
    return;
  }
  if (f.holdLeft > 0) return;
  switch (f.action) {
    case 'hitstun':
    case 'blockstun':
      if (f.stun > 0) {
        f.stun--;
        f.actionFrame++;
        if (f.action === 'blockstun') f.crouching = (f.input & Btn.DOWN) !== 0;
      } else if (f.y > 0) knockDown(f, 0);
      else {
        toNeutral(f);
        decide(s, i);
      }
      return;
    case 'knockdown':
      if (f.actionFrame < KNOCKDOWN_FRAMES) f.actionFrame++;
      else {
        toNeutral(f);
        decide(s, i);
      }
      return;
    case 'prejump': {
      const id = f.bufButton === Btn.SPECIAL || f.bufButton === SUPER_BUTTON ? bufferedMove(s, i) : null;
      if (id) {
        startMove(s, i, id);
        return;
      }
      if (f.actionFrame < PREJUMP_FRAMES) {
        f.actionFrame++;
        return;
      }
      f.action = 'jump';
      f.actionFrame = 1;
      f.airAttackUsed = false;
      f.vy = d.jumpVy;
      f.vx = f.input & Btn.RIGHT ? d.jumpVx : f.input & Btn.LEFT ? -d.jumpVx : 0;
      return;
    }
    case 'jump':
      f.actionFrame++;
      if (!f.airAttackUsed && (f.bufButton === Btn.LIGHT || f.bufButton === Btn.HEAVY)) {
        f.airAttackUsed = true;
        startMove(s, i, f.bufButton === Btn.LIGHT ? 'jumpL' : 'jumpH');
      }
      return;
    case 'move': {
      const c = cancelInto(s, i);
      if (c) {
        startMove(s, i, c);
        return;
      }
      f.actionFrame++;
      if (f.actionFrame <= f.moveEnd) return;
      if (isAirAttack(f.move)) {
        f.action = 'jump';
        f.move = null;
        f.contact = 'none';
      } else if (f.y === 0) {
        toNeutral(f);
        decide(s, i);
      }
      return;
    }
    default:
      f.actionFrame++;
  }
}

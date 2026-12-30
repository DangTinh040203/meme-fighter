import {
  AIR_SKILL_VY,
  APPROACH_COST,
  APPROACH_FRAMES,
  APPROACH_GAP,
  APPROACH_SPEED,
  BURST_COST,
  CHAIN_FRAMES,
  CHASE_BELOW,
  CHASE_FRAMES,
  CHASE_VY_MAX,
  DASH_COST,
  DASH_FRAMES,
  DIVE_FRAMES,
  DIVE_VY,
  FALL_VX,
  FALL_VY,
  KNOCKDOWN_FRAMES,
  CHORD_FRAMES,
  LENIENCY_FRAMES,
  METER_BAR,
  PREJUMP_FRAMES,
  QUICK_RISE_FRAMES,
  RISE_VX,
  RISE_VY,
  SAME_MOVE_GAP,
  STAMINA_MAX,
  STAMINA_REGEN,
  SUPER_FREEZE_FRAMES,
  SUPPORT_FREEZE_FRAMES,
  ULT_FREEZE_FRAMES,
} from './constants.ts';
import { arenaOf, eased, paced } from './arena.ts';
import { findBehavior } from './behaviors/find.ts';
import { waitsToLand } from './behaviors/hover.ts';
import { lightDecoy } from './behaviors/objects.ts';
import {
  bufferedMove,
  canStart,
  chainedMove,
  costOf,
  followUpMove,
  followsUp,
  lateDirection,
  pressedChord,
  restOf,
  restUntil,
  sideOf,
  wantsFollowUp,
  wantsJump,
} from './input.ts';
import { clearCombo, dashOf, defOf, emit, moveOf, otherPlayer, runOf } from './state.ts';
import { reveal, sees, strikes } from './status.ts';
import { Btn } from './types.ts';
import type { ActionId, FighterState, GameState, MoveDef, MoveId, PlayerIndex } from './types.ts';
export const isActionable = (f: FighterState): boolean => f.action === 'idle' || f.action === 'run' || f.action === 'guard';
export const isAirMove = (id: MoveId | null): boolean => id === 'airJ' || id === 'airJ2' || id === 'airS' || id === 'airUlt';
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
  f.airUltUsed = false;
  f.dashLeft = 0;
  clearCombo(f);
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
  // đòn thứ hai (giữ U) thì luôn quay về phía họ: D + U vừa đưa mình ra sau lưng, hướng đang giữ đã thành hướng quay đi
  const held = id === 'extra' || id === 'extra2' ? 0 : sideOf(f);
  f.facing = held || (o.x === f.x || !sees(s, i) ? f.facing : o.x > f.x ? 1 : -1);
  f.ambush = f.stealth > 0 && strikes(m);
  if (f.ambush) reveal(s, i);
  f.stamina -= m.stamina ?? 0;
  f.action = 'move';
  f.move = id;
  f.actionFrame = 1;
  f.moveEnd = m.startup + m.active + m.recovery;
  f.contact = 'none';
  f.hitDone = false;
  f.armorUsed = 0;
  f.holdLeft = 0;
  f.dashLeft = 0;
  f.charge = 0;
  restUntil(f, id, s.arenaClock + f.moveEnd + SAME_MOVE_GAP);
  f.repeated = f.bufButton !== 0 && f.bufHeld;
  f.bufButton = 0;
  f.chainFrom = id;
  f.chainLeft = f.moveEnd + CHAIN_FRAMES;
  f.jumpGrace = false;
  if (id !== 'airJ' && id !== 'airJ2') {
    f.vx = arenaOf(s).grip && f.y === 0 ? f.vx : 0; // sàn trơn: vừa đánh vừa trôi
    f.vy = id === 'airS' ? AIR_SKILL_VY : 0;
  }
  emit(s, 'moveStart', i, id);
  if (m.kind === 'super' || m.kind === 'support') {
    f.meter -= costOf(id, f.form);
    if (id === 'super' && f.form) f.formLeft = 1; // cú chốt: hết động tác thì trở lại bình thường
    // hai người cùng ra chiêu một khung thì giữ lần dừng dài hơn, không tuỳ ai là P1
    s.freeze = Math.max(s.freeze, m.kind === 'support' ? SUPPORT_FREEZE_FRAMES : id === 'super' ? SUPER_FREEZE_FRAMES : ULT_FREEZE_FRAMES);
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
  const approach = f.bufDir === 3 && !air && sees(s, i);
  const cost = approach ? APPROACH_COST : DASH_COST;
  if (f.stamina < cost || (air && f.airDashUsed)) return false;
  f.bufButton = 0;
  f.stamina -= cost;
  f.facing = approach ? (o.x === f.x ? f.facing : o.x > f.x ? 1 : -1) : sideOf(f) || f.facing;
  f.action = 'dash';
  f.actionFrame = 1;
  f.move = null;
  f.contact = 'none';
  f.vx = f.facing * paced(s, dashOf(f));
  f.vy = 0;
  f.dashLeft = DASH_FRAMES;
  f.airDashUsed = air || f.bufDir === 2;
  if (f.bufDir === 2) {
    f.vx = f.facing * RISE_VX;
    f.vy = RISE_VY;
  } else if (approach) {
    f.dashLeft = APPROACH_FRAMES;
    f.vx = approachSpeed(s, i);
  } else if (f.bufDir === 3 && air) {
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
  if (f.bufButton === Btn.SUPER) f.bufAge = 0; // I đi kèm K: nhớ tiếp tới khi rời đất
  else f.bufButton = 0;
  f.vx = 0;
  f.dashLeft = 0;
}
/** I tới sớm hơn K một hai khung thì vẫn là bấm cùng lúc: trả lại nộ, bỏ tuyệt chiêu mặt đất vừa chớm ra để nhảy. */
export function jumpInstead(s: GameState, i: PlayerIndex): void {
  const f = s.fighters[i];
  if (!f.jumpGrace) return;
  if (f.move !== 'ult' || f.actionFrame > 1 || s.freeze <= ULT_FREEZE_FRAMES - LENIENCY_FRAMES) {
    f.jumpGrace = false;
    return;
  }
  if (f.bufButton !== Btn.JUMP) return;
  f.jumpGrace = false;
  restUntil(f, 'ult', 0);
  f.meter += METER_BAR;
  f.chainFrom = null;
  startJump(f);
  f.bufButton = Btn.SUPER;
  f.bufAge = 0;
  if (moveOf(s.fighters[otherPlayer(i)])?.kind !== 'super') s.freeze = 0;
}
/** Đối thủ đang bị hất lên cao hơn tầm nhảy của mình thì bật mạnh hơn để đuổi kịp họ, đánh tiếp trên trời được. 0 = nhảy thường. */
function chaseVy(s: GameState, i: PlayerIndex): number {
  const o = s.fighters[otherPlayer(i)];
  if (o.action !== 'hitstun' || o.y === 0) return 0;
  const top = (vy: number, g: number): number => Math.trunc((vy * vy) / (2 * g));
  const me = defOf(s.fighters[i]);
  const peak = o.y + (o.vy > 0 ? top(o.vy, defOf(o).gravity) : 0);
  return peak > top(me.jumpVy, me.gravity) ? Math.min(CHASE_VY_MAX, o.vy + Math.trunc((o.y - CHASE_BELOW) / CHASE_FRAMES)) : 0;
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
    f.jumpGrace = id === 'ult';
    return;
  }
  if (f.bufButton === Btn.DASH && startDash(s, i)) return;
  if (wantsJump(f)) {
    startJump(f);
    return;
  }
  const side = sideOf(f);
  if (side) f.facing = side;
  const walks = side && !(f.input & Btn.DOWN);
  f.vx = eased(s, f.vx, walks ? paced(s, runOf(f)) * side : 0);
  setAction(f, walks ? 'run' : f.input & Btn.DOWN ? 'guard' : 'idle');
}
/** Trên không I (có giữ S hay không) là tuyệt chiêu trên không, mỗi lần nhảy một lần. */
function tryAirUlt(s: GameState, i: PlayerIndex): boolean {
  const f = s.fighters[i];
  if (f.bufButton !== Btn.SUPER || f.airUltUsed || !canStart(s, i, 'airUlt')) return false;
  f.airUltUsed = true;
  startMove(s, i, 'airUlt');
  return true;
}
/** Nối đòn trên không: đòn trúng thì nối được mọi thứ; bị đỡ thì chỉ đòn thường nối được sang tuyệt chiêu, như dưới đất. */
/** Bấm U lần hai giữa chiêu, dưới đất hay trên không. `false`: bấm sớm thì chờ tới lúc; `null`: nút đang bấm không phải để ra đòn thứ hai. */
function secondHit(s: GameState, i: PlayerIndex): MoveId | false | null {
  const f = s.fighters[i];
  if (f.bufButton !== Btn.SKILL || !wantsFollowUp(f, f.bufDir)) return null;
  const id = followUpMove(f);
  return followsUp(f, f.bufDir) && canStart(s, i, id) ? id : false;
}
/** Giữ nút của đòn đang ra thì đứng gồng ở khung `at`. */
function charges(f: FighterState, foe: FighterState): boolean {
  const m = moveOf(f);
  const c = findBehavior(m, 'charge');
  if (!m || !c || f.actionFrame !== c.at || f.charge >= c.max || (c.quick && foe.action === 'hitstun')) return false;
  const normal = m.kind === 'light' || m.kind === 'heavy';
  if (!(f.input & (normal ? Btn.ATTACK : m.kind === 'special' ? Btn.SKILL : Btn.SUPER)) || (normal && f.repeated)) return false; // giữ J để đánh cả chuỗi thì không gồng
  f.charge++;
  if (f.move) restUntil(f, f.move, (f.readyAt[f.move] ?? 0) + 1);
  return true;
}
function cancelInAir(s: GameState, i: PlayerIndex): boolean {
  const f = s.fighters[i];
  const m = moveOf(f);
  const second = f.y > 0 ? secondHit(s, i) : null;
  if (second) startMove(s, i, second);
  if (second !== null) return !!second;
  if (!m || f.y === 0 || !f.bufButton || !isAirMove(f.move) || m.kind === 'super' || f.contact === 'none') return false;
  if (f.bufButton === Btn.SUPER) return (f.contact === 'hit' || m.kind !== 'special') && landedAll(f, m) && tryAirUlt(s, i);
  return f.contact === 'hit' && decideAir(s, i);
}
/** Trên không: I, J, K lần hai, L. Trả về true nếu đã làm gì đó. */
function decideAir(s: GameState, i: PlayerIndex): boolean {
  const f = s.fighters[i];
  if (tryAirUlt(s, i)) return true;
  if (f.bufButton === Btn.JUMP && !f.airJumpUsed && !defOf(f).noAirJump) {
    f.bufButton = 0;
    f.airJumpUsed = true;
    takeOff(f);
    emit(s, 'airJump', i);
    return true;
  }
  if (f.bufButton === Btn.DASH && startDash(s, i)) return true;
  if (f.bufButton === Btn.ATTACK && !f.airAttackUsed) {
    const id = f.bufDir === 3 && defOf(f).moves.sweep.air && !restOf(s, f, 'sweep') ? 'sweep' : (chainedMove(f) ?? 'airJ');
    f.airAttackUsed = id !== 'airJ';
    startMove(s, i, id);
    return true;
  }
  const free = !f.sealed && !restOf(s, f, 'airS') && f.stamina >= (defOf(f).moves.airS.stamina ?? 0);
  if (f.bufButton === Btn.SKILL && free && (!f.airAttackUsed || (f.move === 'airJ2' && f.contact === 'hit'))) {
    f.airAttackUsed = true;
    startMove(s, i, 'airS');
    return true;
  }
  return false;
}
/** O khi đang bị đánh: nổ tung, hất đối thủ ra. Không thoát được khi bị vật hay đang ăn tuyệt chiêu. */
function tryBurst(s: GameState, i: PlayerIndex): boolean {
  const f = s.fighters[i];
  if (f.bufButton !== Btn.BURST || f.meter < METER_BAR || f.stamina < BURST_COST) return false;
  if (moveOf(s.fighters[otherPlayer(i)])?.kind === 'super') return false;
  f.meter -= METER_BAR;
  f.stamina -= BURST_COST;
  clearCombo(f);
  f.pushLeft = 0;
  startMove(s, i, 'burst');
  return true;
}
/** Đòn nhiều nhịp thì chờ nhịp cuối rồi mới huỷ, bấm sớm không mất nhịp nào. Nhịp cuối làm ngã hẳn thì được huỷ từ nhịp đầu. */
export function landedAll(f: FighterState, m: MoveDef): boolean {
  if (f.contact === 'none') return false;
  const last = m.hitboxes[m.hitboxes.length - 1];
  if (!last || m.hitboxes.length < 2 || (m.knockdown && !m.juggle)) return true;
  return f.actionFrame > last.to || (f.actionFrame >= last.from && f.hitDone);
}
/** Đánh hụt thì không có lúc khựng hình, nên chờ thêm chừng này cho cùng nhịp với lúc trúng. */
const WHIFF_BEAT = 5;
/** Cú J vừa rồi đã đứng đủ nhịp chưa, tính từ lúc nhịp đánh cuối của nó bắt đầu. */
export const beatPassed = (f: FighterState, m: MoveDef): boolean =>
  f.actionFrame >= (m.hitboxes.at(-1)?.from ?? m.startup + 1) + (defOf(f).beat ?? 0) + (f.contact === 'none' ? WHIFF_BEAT : 0);
function cancelInto(s: GameState, i: PlayerIndex): MoveId | null {
  const f = s.fighters[i];
  const m = moveOf(f);
  if (!m || f.y > 0) return null;
  const chained = chainedMove(f);
  if (chained) return beatPassed(f, m) && (landedAll(f, m) || f.actionFrame > m.startup + m.active) ? chained : null; // đủ nhịp rồi mới nối; đánh hụt vẫn nối được
  const second = secondHit(s, i);
  if (second !== null) return second || null;
  if (m.freeInAir && f.contact === 'hit') return null; // đang bay theo đối thủ: nút tiếp theo là để đánh trên không
  if (f.contact === 'none') {
    if (f.actionFrame > LENIENCY_FRAMES || m.kind === 'super') return null;
    const late = lateDirection(s, i);
    if (late && f.move) restUntil(f, f.move, 0);
    return late;
  }
  const want = landedAll(f, m) ? bufferedMove(s, i) : null;
  if (!want) return null;
  const k = defOf(f).moves[want].kind;
  if (m.kind === 'light') return k !== 'light' ? want : null;
  const skill = k === 'special' || k === 'super' || k === 'support';
  if (m.kind === 'heavy') return skill ? want : null;
  if (m.frees && want === 'launch' && f.contact === 'hit') return want;
  return m.kind === 'special' && skill && want !== f.move && f.contact === 'hit' ? want : null; // chiêu đã trúng thì nối được sang chiêu khác
}
/** Đòn thường đã chạm, hoặc chiêu đã trúng: S+L huỷ động tác để áp sát lại; hất tung trúng: K để nhảy theo. */
function cancelByMoving(s: GameState, i: PlayerIndex): boolean {
  const f = s.fighters[i];
  const m = moveOf(f);
  if (!m || f.y > 0 || !landedAll(f, m) || m.kind === 'super') return false;
  if (m.kind === 'special' && f.contact !== 'hit') return false; // chiêu bị đỡ thì phải chịu hở
  if (f.bufButton === Btn.DASH && f.bufDir === 3) return startDash(s, i);
  if (!wantsJump(f) || (f.move !== 'launch' && !m.frees) || f.contact !== 'hit') return false;
  startJump(f);
  return true;
}
/** J + K, đủ ba vạch, đứng dưới đất: biến hình. Phím nào tới trước một hai khung thì bỏ động tác vừa chớm ra. */
function tryTransform(s: GameState, i: PlayerIndex): boolean {
  const f = s.fighters[i];
  if (!pressedChord(f) || !canStart(s, i, 'transform')) return false;
  const early = f.actionFrame <= CHORD_FRAMES + 1 && f.contact === 'none';
  const slip = f.action === 'prejump' || f.move === 'j1' || f.move === 'throwJ' || f.move === 'airJ';
  if (!isActionable(f) && f.action !== 'jump' && !(early && slip)) return false;
  startMove(s, i, 'transform');
  return true;
}
const HELPLESS: readonly ActionId[] = ['hitstun', 'blockstun', 'dizzy', 'falling', 'knockdown', 'grabbed', 'ko'];
/** S + U lần nữa khi Doge giả còn đó: cho nổ, không tốn động tác nào. */
function tryLight(s: GameState, i: PlayerIndex): void {
  const f = s.fighters[i];
  if (f.bufButton === Btn.SKILL && !f.bufHeld && f.bufDir === 3 && !HELPLESS.includes(f.action) && lightDecoy(s, i)) f.bufButton = 0;
}
export function advanceFighter(s: GameState, i: PlayerIndex): void {
  const f = s.fighters[i];
  tryLight(s, i);
  if (tryTransform(s, i)) return;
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
      if (tryBurst(s, i)) return;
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
      if (
        f.bufButton === Btn.DASH &&
        f.stamina >= DASH_COST &&
        f.hp > 0 &&
        f.actionFrame < KNOCKDOWN_FRAMES - QUICK_RISE_FRAMES
      ) {
        f.bufButton = 0;
        f.stamina -= DASH_COST;
        f.actionFrame = KNOCKDOWN_FRAMES - QUICK_RISE_FRAMES;
        emit(s, 'dash', i);
      } else if (f.actionFrame < KNOCKDOWN_FRAMES) f.actionFrame++;
      else {
        toNeutral(f);
        decide(s, i);
      }
      return;
    case 'prejump':
      if (f.actionFrame < PREJUMP_FRAMES) f.actionFrame++;
      else {
        const vy = chaseVy(s, i);
        takeOff(f);
        f.vy = Math.max(f.vy, vy);
        f.airJumpUsed = false;
        f.airDashUsed = false;
        f.airUltUsed = false;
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
      if (id) {
        startMove(s, i, id);
        f.jumpGrace = id === 'ult';
      } else if (wantsJump(f)) startJump(f);
      else {
        if (f.approach) f.vx = approachSpeed(s, i);
        if (f.dashLeft <= 0 || f.vx === 0) {
          const drift = f.approach || !arenaOf(s).grip ? 0 : Math.trunc(f.vx / 2);
          toNeutral(f);
          f.vx = drift;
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
      if (cancelInAir(s, i)) return;
      if (f.y === 0 && arenaOf(s).grip) f.vx = f.contact === 'none' ? eased(s, f.vx, 0) : 0; // trúng rồi thì thôi trôi, để combo đúng như ở sân thường
      if (waitsToLand(f) || charges(f, s.fighters[otherPlayer(i)])) return;
      f.actionFrame++;
      if (f.hitDone && moveOf(f)?.hitboxes.some((h, k) => k > 0 && h.from === f.actionFrame)) f.hitDone = false; // nhịp kế tiếp
      if (f.actionFrame <= f.moveEnd) return;
      if (f.y > 0) {
        const o = s.fighters[otherPlayer(i)];
        const flies = moveOf(f)?.freeInAir;
        if (flies && f.contact === 'hit' && o.action === 'hitstun' && o.y > 0) f.vy = Math.max(f.vy, o.vy); // bay lên cùng đối thủ, không tụt lại dưới họ
        if (isAirMove(f.move) || flies || f.move === 'transform') toAir(f);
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

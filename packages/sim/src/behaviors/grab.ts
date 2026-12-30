import { knockDown, toAir, toNeutral } from '../actions.ts';
import { AIR_GRAB_HEIGHT, COMBO_MOVES_MAX, PX } from '../constants.ts';
import { dealDamage, hushCrow } from '../damage.ts';
import { isGrabbable } from '../input.ts';
import { clampX } from '../movement.ts';
import { clearCombo, defOf, emit, moveOf, onceBit, otherPlayer } from '../state.ts';
import { reveal, seal } from '../status.ts';
import type { GameState, PlayerIndex } from '../types.ts';
import { isInvulnerable } from './defense.ts';
import { findBehavior } from './find.ts';
function reaches(s: GameState, i: PlayerIndex): boolean {
  const a = s.fighters[i];
  const d = s.fighters[otherPlayer(i)];
  const m = moveOf(a);
  const g = findBehavior(m, 'commandGrab');
  if (!m || !g || a.hitDone || a.actionFrame <= m.startup || a.actionFrame > m.startup + m.active) return false;
  const lifts = g.hoists && d.action === 'hitstun' && d.y === 0;
  const flying = g.catches && isGrabbable(d, true, true);
  if (isInvulnerable(d) || (!lifts && !flying && !isGrabbable(d, g.grabsHitstun, g.air))) return false;
  if ((g.air || flying) && Math.abs(d.y - a.y) > AIR_GRAB_HEIGHT) return false;
  if (d.action === 'hitstun' && a.move && d.comboUsed & onceBit(a.move)) return false; // mỗi kiểu vật một lần mỗi combo
  const dist = (d.x - a.x) * a.facing;
  return dist >= 0 && dist <= g.range;
}
export function resolveGrabs(s: GameState): void {
  const who = ([0, 1] as const).filter((i) => reaches(s, i));
  if (who.length === 2) {
    s.fighters[0].hitDone = true;
    s.fighters[1].hitDone = true;
    return;
  }
  const i = who[0];
  if (i === undefined) return;
  const a = s.fighters[i];
  const d = s.fighters[otherPlayer(i)];
  const m = moveOf(a);
  const g = findBehavior(m, 'commandGrab');
  if (!g) return;
  reveal(s, otherPlayer(i));
  if (d.action !== 'hitstun') clearCombo(d);
  if (a.move) d.comboUsed |= onceBit(a.move);
  if (g.hug && Math.abs(d.x - a.x) > g.hug * PX) d.x = clampX(a.x + a.facing * g.hug * PX);
  a.hitDone = true;
  a.contact = 'hit';
  hushCrow(d);
  d.action = 'grabbed';
  d.actionFrame = 0;
  d.move = null;
  d.stun = 0;
  d.vx = 0;
  d.vy = 0;
  d.pushLeft = 0;
  d.dashLeft = 0;
  emit(s, 'grab', i, a.move);
  if (findBehavior(m, 'cinematic')) {
    s.cinematic = { attacker: i, frame: 0 };
    emit(s, 'cinematicStart', i, a.move);
  } else a.holdLeft = g.lock;
}
function release(s: GameState, i: PlayerIndex): void {
  const a = s.fighters[i];
  const m = moveOf(a);
  const d = s.fighters[otherPlayer(i)];
  const g = findBehavior(m, 'commandGrab');
  const dir = g?.over ? (a.facing === 1 ? -1 : 1) : a.facing;
  a.moveEnd = a.actionFrame + (g?.recovery ?? 0);
  if (g?.over) {
    const gap = dir * (g.hug ?? 0) * PX;
    d.x = clampX(a.x + gap);
    a.x = clampX(d.x - gap); // sau lưng là tường: mình nhích ra cho đủ chỗ
    d.y = 0;
  }
  knockDown(d, dir);
  if (m) seal(s, otherPlayer(i), m);
  if (!defOf(a).gains?.crow && a.gains < (defOf(a).gains?.max ?? 0)) {
    a.gains++;
    emit(s, 'gains', i);
  }
  if (m?.launch && m.launchVx && m.knockdown && !m.juggle) {
    d.vx = dir * m.launchVx; // ném văng hẳn đi, không đánh tiếp được
    d.vy = m.launch;
    return;
  }
  if (!m?.launch || d.hp <= 0 || d.comboMoves >= (defOf(a).comboMoves ?? COMBO_MOVES_MAX)) return;
  d.action = 'hitstun'; // vật nhẹ: tung lên cho đánh tiếp
  d.vx = dir * 60;
  d.vy = m.launch;
}
/** Người ôm bị bẫy, mồi nhử hay đạn đánh bật ra thì người bị ôm được thả, đánh tiếp được ngay. */
export function freeHeld(s: GameState): void {
  for (const i of [0, 1] as const) {
    const d = s.fighters[otherPlayer(i)];
    if (d.action !== 'grabbed' || s.fighters[i].holdLeft > 0 || s.cinematic?.attacker === i) continue;
    if (d.y > 0) toAir(d);
    else toNeutral(d);
  }
}
export function stepHolds(s: GameState): void {
  for (const i of [0, 1] as const) {
    const a = s.fighters[i];
    const m = moveOf(a);
    if (a.holdLeft === 0 || !m) continue;
    a.holdLeft--;
    const g = findBehavior(m, 'commandGrab');
    let pct = 100;
    if (g?.carry) {
      const d = s.fighters[otherPlayer(i)];
      const want = Math.trunc((g.carry * PX) / g.lock) * a.facing;
      const dx = clampX(d.x + want) - d.x;
      d.x += dx;
      a.x = clampX(a.x + dx);
      if (dx !== want) {
        a.holdLeft = 0; // tới tường
        pct = g.wallPct ?? 100;
      }
    }
    if (a.holdLeft === 0) {
      dealDamage(s, i, m, Math.trunc((m.damage * pct) / 100), 'newMove');
      emit(s, 'hit', i, a.move, s.fighters[otherPlayer(i)].comboHits);
      release(s, i);
    }
  }
}
export function stepCinematic(s: GameState): void {
  const c = s.cinematic;
  if (!c) return;
  const a = s.fighters[c.attacker];
  const m = moveOf(a);
  const b = findBehavior(m, 'cinematic');
  if (!m || !b) return;
  c.frame++;
  const k = b.hits.findIndex((h) => h.at === c.frame);
  const h = b.hits[k];
  if (h) {
    dealDamage(s, c.attacker, m, h.damage, k === 0 ? 'newMove' : 'sameMove');
    emit(s, 'cinematicHit', c.attacker, a.move, k + 1);
  }
  if (c.frame >= b.duration) {
    emit(s, 'cinematicEnd', c.attacker, a.move);
    s.cinematic = null;
    release(s, c.attacker);
  }
}

import { knockDown } from '../actions.ts';
import { dealDamage } from '../damage.ts';
import { emit, moveOf, otherPlayer } from '../state.ts';
import type { GameState, PlayerIndex } from '../types.ts';
import { isInvulnerable } from './defense.ts';
import { findBehavior } from './find.ts';
function reaches(s: GameState, i: PlayerIndex): boolean {
  const a = s.fighters[i];
  const d = s.fighters[otherPlayer(i)];
  const m = moveOf(a);
  const g = findBehavior(m, 'commandGrab');
  if (!m || !g || a.hitDone || a.actionFrame <= m.startup || a.actionFrame > m.startup + m.active) return false;
  if (
    isInvulnerable(d) ||
    d.y > 0 ||
    d.action === 'prejump' ||
    d.action === 'blockstun' ||
    (d.action === 'hitstun' && !g.grabsHitstun)
  )
    return false;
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
  if (d.action !== 'hitstun') {
    d.comboHits = 0;
    d.comboMoves = 0;
  }
  a.hitDone = true;
  a.contact = 'hit';
  d.action = 'grabbed';
  d.actionFrame = 0;
  d.move = null;
  d.stun = 0;
  d.vx = 0;
  d.vy = 0;
  d.pushLeft = 0;
  d.crouching = false;
  emit(s, 'grab', i, a.move);
  if (findBehavior(m, 'cinematic')) {
    s.cinematic = { attacker: i, frame: 0 };
    emit(s, 'cinematicStart', i, a.move);
  } else a.holdLeft = g.lock;
}
function release(s: GameState, i: PlayerIndex): void {
  const a = s.fighters[i];
  a.moveEnd = a.actionFrame + (findBehavior(moveOf(a), 'commandGrab')?.recovery ?? 0);
  knockDown(s.fighters[otherPlayer(i)], a.facing);
}
export function stepHolds(s: GameState): void {
  for (const i of [0, 1] as const) {
    const a = s.fighters[i];
    const m = moveOf(a);
    if (a.holdLeft === 0 || !m) continue;
    a.holdLeft--;
    if (a.holdLeft === 0) {
      dealDamage(s, i, m, m.damage, 'newMove');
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

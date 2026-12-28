import { isActionable, knockDown } from './actions.ts';
import { stopDashOnContact } from './behaviors/dash.ts';
import { absorbs, applyArmor, applyCounter, counters, isInvulnerable } from './behaviors/defense.ts';
import { fieldContact } from './behaviors/field.ts';
import { resolveGrabs } from './behaviors/grab.ts';
import { projectileContact } from './behaviors/projectile.ts';
import { hitRect, hurtRect, overlaps } from './boxes.ts';
import { PUSH_FRAMES, PX } from './constants.ts';
import { dealDamage, gainMeter, loseHp } from './damage.ts';
import type { Contact } from './damage.ts';
import { emit, moveOf, otherPlayer } from './state.ts';
import { Btn } from './types.ts';
import type { GameState, PlayerIndex } from './types.ts';
export type Outcome = 'hit' | 'block' | 'armor' | 'counter';
export function outcomeOf(s: GameState, c: Contact): Outcome {
  const d = s.fighters[otherPlayer(c.attacker)];
  if (c.melee && counters(d)) return 'counter';
  if (absorbs(d)) return 'armor';
  if (d.y > 0 || c.move.guard === 'unblockable') return 'hit';
  const stuck = d.action === 'blockstun';
  if (!stuck && !isActionable(d)) return 'hit';
  if (d.action === 'runB') return 'hit'; // chạy lùi thì không đỡ được, đó là cái giá của tốc độ
  const away = c.fromX > d.x || (c.fromX === d.x && d.facing === 1) ? Btn.LEFT : Btn.RIGHT;
  if (!stuck && !(d.input & away)) return 'hit';
  const low = (d.input & Btn.DOWN) !== 0;
  return (c.move.guard === 'low' && !low) || (c.move.guard === 'overhead' && low) ? 'hit' : 'block';
}
function applyContact(s: GameState, c: Contact, outcome: Outcome): void {
  const a = s.fighters[c.attacker];
  const d = s.fighters[otherPlayer(c.attacker)];
  const m = c.move;
  const dir: 1 | -1 = d.x === a.x ? a.facing : d.x > a.x ? 1 : -1;
  s.hitstop = Math.max(s.hitstop, m.hitstop);
  if (c.melee) a.hitDone = true;
  if (c.projectileId !== null) s.projectiles = s.projectiles.filter((p) => p.id !== c.projectileId);
  if (outcome === 'counter') {
    applyCounter(s, c);
    return;
  }
  if (c.projectileId === null) a.contact = outcome === 'block' ? 'block' : 'hit';
  if (outcome === 'armor') {
    applyArmor(s, c);
    return;
  }
  const push = (px: number) => {
    d.pushVel = dir * Math.trunc((px * PX) / PUSH_FRAMES);
    d.pushLeft = px ? PUSH_FRAMES : 0;
    d.pushRebound = c.melee;
  };
  if (outcome === 'block') {
    if (m.kind === 'special' || m.kind === 'super') loseHp(s, d, Math.max(1, Math.trunc(c.base / 10)));
    gainMeter(d, Math.trunc(c.base / 4));
    d.action = 'blockstun';
    d.stun = m.blockstun;
    d.actionFrame = 0;
    d.vx = 0;
    push(m.pushBlock);
    emit(s, 'block', c.attacker, c.moveId, c.base);
  } else {
    if (d.action !== 'hitstun') {
      d.comboHits = 0;
      d.comboMoves = 0;
    }
    dealDamage(s, c.attacker, m, c.base, c.countsAsMove ? 'newMove' : 'sameMove');
    if (c.knockdown || (d.y > 0 && !c.juggle)) knockDown(d, dir);
    else {
      d.action = 'hitstun';
      d.stun = m.hitstun;
      d.actionFrame = 0;
      d.move = null;
      d.holdLeft = 0;
      d.vx = 0;
      d.vy = Math.min(d.vy, 0);
      push(m.pushHit);
    }
    emit(s, 'hit', c.attacker, c.moveId, d.comboHits);
  }
  if (c.melee) stopDashOnContact(a, m);
}
export function strikeContact(s: GameState, i: PlayerIndex): Contact | null {
  const a = s.fighters[i];
  const m = moveOf(a);
  const box = hitRect(a);
  if (!m || !a.move || !box || a.hitDone || !overlaps(box, hurtRect(s.fighters[otherPlayer(i)]))) return null;
  return {
    attacker: i,
    moveId: a.move,
    move: m,
    base: m.damage,
    fromX: a.x,
    melee: true,
    countsAsMove: true,
    knockdown: m.knockdown,
    juggle: false,
    projectileId: null,
  };
}
export function resolveContacts(s: GameState): void {
  const found: [Contact, Outcome][] = [];
  for (const i of [0, 1] as const) {
    if (isInvulnerable(s.fighters[otherPlayer(i)])) continue;
    for (const find of [strikeContact, fieldContact, projectileContact]) {
      const c = find(s, i);
      if (c) found.push([c, outcomeOf(s, c)]);
    }
  }
  for (const [c, o] of found) applyContact(s, c, o);
  resolveGrabs(s);
}

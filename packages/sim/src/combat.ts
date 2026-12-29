import { knockDown } from './actions.ts';
import { stopDashOnContact } from './behaviors/dash.ts';
import { absorbs, applyArmor, applyCounter, counters, isInvulnerable } from './behaviors/defense.ts';
import { fieldContact } from './behaviors/field.ts';
import { resolveGrabs } from './behaviors/grab.ts';
import { projectileContact } from './behaviors/projectile.ts';
import { hitWindow, hurtRect, overlaps, worldRect } from './boxes.ts';
import { BLOCK_METER, COMBO_MAX, DIZZY_FRAMES, GUARD_COST, JUGGLE_VY, PUSH_FRAMES, PX, STAMINA_MAX } from './constants.ts';
import { dealDamage, gainMeter, loseHp } from './damage.ts';
import type { Contact } from './damage.ts';
import { emit, moveOf, otherPlayer } from './state.ts';
import type { GameState, PlayerIndex } from './types.ts';
export type Outcome = 'hit' | 'block' | 'armor' | 'counter';
export function outcomeOf(s: GameState, c: Contact): Outcome {
  const d = s.fighters[otherPlayer(c.attacker)];
  if (c.melee && counters(d)) return 'counter';
  if (absorbs(d)) return 'armor';
  if (d.y > 0 || c.move.guard === 'unblockable') return 'hit';
  if (d.action !== 'blockstun' && d.action !== 'guard') return 'hit';
  return (c.fromX - d.x) * d.facing >= 0 ? 'block' : 'hit'; // chỉ đỡ được phía trước mặt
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
    gainMeter(d, Math.trunc(c.base / 2) + BLOCK_METER);
    d.action = 'blockstun';
    d.stun = m.blockstun;
    d.actionFrame = 0;
    d.vx = 0;
    push(m.pushBlock);
    d.stamina = Math.max(0, d.stamina - c.base * GUARD_COST);
    emit(s, 'block', c.attacker, c.moveId, c.base);
    if (d.stamina === 0) {
      d.action = 'dizzy';
      d.stun = DIZZY_FRAMES;
      d.stamina = Math.trunc(STAMINA_MAX / 2);
      emit(s, 'guardBreak', otherPlayer(c.attacker));
    }
  } else {
    if (d.action !== 'hitstun') {
      d.comboHits = 0;
      d.comboMoves = 0;
    }
    dealDamage(s, c.attacker, m, c.base, c.countsAsMove ? 'newMove' : 'sameMove');
    if (c.knockdown || (d.comboHits >= COMBO_MAX && m.kind !== 'super')) knockDown(d, dir);
    else {
      d.action = 'hitstun';
      d.stun = m.hitstun;
      d.actionFrame = 0;
      d.move = null;
      d.holdLeft = 0;
      d.dashLeft = 0;
      d.vx = 0;
      d.vy = 0;
      push(m.pushHit);
      if (c.launch) {
        d.vy = c.launch;
        if (d.y === 0) d.y = 1;
      } else if (d.y > 0) {
        d.vy = JUGGLE_VY;
        if (a.y > 0 && c.melee) a.vy = JUGGLE_VY; // hai người nảy cùng nhau, đòn sau vẫn với tới
      }
    }
    emit(s, 'hit', c.attacker, c.moveId, d.comboHits);
  }
  if (c.melee && m.hitboxes.length < 2) stopDashOnContact(a, m);
}
export function strikeContact(s: GameState, i: PlayerIndex): Contact | null {
  const a = s.fighters[i];
  const m = moveOf(a);
  const w = hitWindow(a);
  if (!m || !a.move || !w || a.hitDone) return null;
  if (!overlaps(worldRect(w.box, a.x, a.y, a.facing), hurtRect(s.fighters[otherPlayer(i)]))) return null;
  const last = w === m.hitboxes[m.hitboxes.length - 1];
  return {
    attacker: i,
    moveId: a.move,
    move: m,
    base: w.damage ?? m.damage,
    fromX: a.x,
    melee: true,
    countsAsMove: w === m.hitboxes[0],
    knockdown: m.knockdown && last,
    launch: last ? m.launch : 0,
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

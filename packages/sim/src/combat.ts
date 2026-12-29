import { knockDown, toAir } from './actions.ts';
import { stopDashOnContact } from './behaviors/dash.ts';
import { absorbs, applyArmor, applyCounter, counters, isInvulnerable } from './behaviors/defense.ts';
import { findBehavior } from './behaviors/find.ts';
import { fieldContact } from './behaviors/field.ts';
import { resolveGrabs } from './behaviors/grab.ts';
import { objectContact, settleObjects, shutTrap } from './behaviors/objects.ts';
import { projectileContact } from './behaviors/projectile.ts';
import { hitWindow, hurtRect, overlaps, worldRect } from './boxes.ts';
import {
  BLOCK_METER,
  COMBO_MAX,
  COMBO_MOVES_MAX,
  DECAY_FROM,
  DECAY_STUN,
  DECAY_VY,
  DIZZY_FRAMES,
  GUARD_COST,
  JUGGLE_VY,
  LAUNCH_HEIGHT_LOSS,
  PUSH_FRAMES,
  PX,
  STAMINA_MAX,
} from './constants.ts';
import { dealDamage, gainMeter, loseHp } from './damage.ts';
import type { Contact } from './damage.ts';
import { clearCombo, emit, moveOf, onceBit, otherPlayer } from './state.ts';
import { reveal, seal } from './status.ts';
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
  const from = c.object ? c.fromX : a.x;
  const dir: 1 | -1 = d.x === from ? a.facing : d.x > from ? 1 : -1;
  reveal(s, otherPlayer(c.attacker));
  s.hitstop = Math.max(s.hitstop, c.last && outcome === 'hit' ? (m.finishStop ?? m.hitstop) : m.hitstop);
  if (c.melee) a.hitDone = true;
  if (c.projectileId !== null) {
    const shot = s.projectiles.find((p) => p.id === c.projectileId);
    const b = findBehavior(m, 'projectile');
    if (shot && b) {
      shot.struck++;
      if (shot.struck < (b.hits ?? 1)) shot.wait = Math.max(1, b.interval ?? 1);
      else if (!b.returns) s.projectiles = s.projectiles.filter((p) => p !== shot);
    }
    for (const p of s.projectiles) if (p.owner === c.attacker && p.move === c.moveId) p.lead = false; // cả loạt tính là một đòn
  }
  if (outcome === 'counter') {
    applyCounter(s, c);
    return;
  }
  // đạn trúng lúc còn đang ra chiêu thì cũng tính là chạm, để nối tiếp được
  const remote = c.projectileId !== null || c.object !== undefined;
  if (!remote || (a.action === 'move' && a.move === c.moveId)) a.contact = outcome === 'block' ? 'block' : 'hit';
  if (outcome === 'armor') {
    applyArmor(s, c);
    return;
  }
  const push = (px: number) => {
    d.pushVel = px ? dir * Math.trunc((px * PX) / PUSH_FRAMES) : 0; // 0 nhân -1 ra -0, làm lệch hash
    d.pushLeft = px ? PUSH_FRAMES : 0;
    d.pushRebound = c.melee && px > 0;
  };
  const pull = m.pullTo === undefined ? null : Math.min(0, m.pullTo - Math.trunc(Math.abs(d.x - a.x) / PX));
  if (outcome === 'block') {
    if (m.kind === 'special' || m.kind === 'super') loseHp(s, d, Math.max(1, Math.trunc(c.base / 10)));
    gainMeter(d, Math.trunc(c.base / 2) + BLOCK_METER);
    d.action = 'blockstun';
    d.stun = m.blockstun;
    d.actionFrame = 0;
    d.vx = 0;
    push(pull === null ? m.pushBlock : Math.trunc(pull / 2));
    d.stamina = Math.max(0, d.stamina - c.base * GUARD_COST);
    emit(s, 'block', c.attacker, c.moveId, c.base);
    if (d.stamina === 0 || m.guardBreak) {
      d.action = 'dizzy';
      d.stun = DIZZY_FRAMES;
      d.stamina = Math.trunc(STAMINA_MAX / 2);
      emit(s, 'guardBreak', otherPlayer(c.attacker));
    }
  } else {
    if (d.action !== 'hitstun') clearCombo(d);
    const bit = onceBit(c.moveId);
    const repeated = c.countsAsMove && (d.comboUsed & bit) !== 0; // đòn nặng hay chiêu nào cũng chỉ dùng một lần mỗi combo
    d.comboUsed |= bit;
    dealDamage(s, c.attacker, m, c.base, c.countsAsMove ? 'newMove' : 'sameMove');
    const spent = d.comboHits >= COMBO_MAX || (d.comboMoves >= COMBO_MOVES_MAX && c.last);
    const decay = Math.max(0, d.comboMoves - DECAY_FROM + 1);
    if (c.knockdown || repeated || (spent && m.kind !== 'super')) {
      const high = d.y > 0;
      knockDown(d, dir);
      if (high && m.spike) d.vy = -m.spike;
    } else {
      d.action = 'hitstun';
      d.stun = Math.max(0, m.hitstun - decay * DECAY_STUN);
      d.actionFrame = 0;
      d.move = null;
      d.holdLeft = 0;
      d.dashLeft = 0;
      d.vx = 0;
      d.vy = 0;
      push(pull ?? m.pushHit);
      if (c.launch) {
        // đang ở cao thì hất thêm ít thôi, để người đánh nhảy theo còn với tới
        d.vy = Math.max(0, c.launch - decay * DECAY_VY - Math.trunc(d.y / LAUNCH_HEIGHT_LOSS));
        d.vx = m.launchVx ? dir * m.launchVx : 0;
        if (d.y === 0) d.y = 1;
      } else if (d.y > 0) {
        d.vy = Math.max(0, (m.bounce ?? JUGGLE_VY) - decay * DECAY_VY);
        if (a.y > 0 && c.melee) a.vy = d.vy; // hai người nảy cùng nhau, đòn sau vẫn với tới
      }
    }
    emit(s, 'hit', c.attacker, c.moveId, d.comboHits);
    seal(s, otherPlayer(c.attacker), m);
  }
  if (c.melee && m.bounceUp && a.y > 0 && outcome === 'hit') {
    toAir(a);
    a.airAttackUsed = false;
    a.vy = m.bounceUp;
  } else if (c.melee && m.hitboxes.length < 2) stopDashOnContact(a, m);
}
export function strikeContact(s: GameState, i: PlayerIndex): Contact | null {
  const a = s.fighters[i];
  const m = moveOf(a);
  const w = hitWindow(a);
  if (!m || !a.move || !w || a.hitDone) return null;
  if (!overlaps(worldRect(w.box, a.x, a.y, a.facing), hurtRect(s.fighters[otherPlayer(i)]))) return null;
  const last = w === m.hitboxes[m.hitboxes.length - 1];
  const c = findBehavior(m, 'charge');
  const pct = c ? 100 + Math.trunc(((c.pct - 100) * a.charge) / c.max) : 100;
  return {
    attacker: i,
    moveId: a.move,
    move: m,
    base: Math.trunc(((w.damage ?? m.damage) * pct) / 100),
    fromX: a.x,
    melee: true,
    countsAsMove: a.contact === 'none',
    knockdown: m.knockdown && !m.juggle && last,
    launch: !last ? 0 : c && a.charge >= c.max ? (c.fullLaunch ?? m.launch) : m.launch,
    last,
    projectileId: null,
  };
}
export function resolveContacts(s: GameState): void {
  const found: [Contact, Outcome][] = [];
  for (const i of [0, 1] as const) {
    if (isInvulnerable(s.fighters[otherPlayer(i)])) continue;
    for (const find of [strikeContact, fieldContact, projectileContact, objectContact]) {
      const c = find(s, i);
      if (c) found.push([c, outcomeOf(s, c)]);
    }
  }
  for (const [c, o] of found) {
    applyContact(s, c, o);
    if (c.object === 'trap') shutTrap(s, c.attacker);
  }
  settleObjects(s);
  resolveGrabs(s);
}

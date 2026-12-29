import type { Contact } from '../damage.ts';
import { hurtRect, overlaps, worldRect } from '../boxes.ts';
import type { Rect } from '../boxes.ts';
import { defFor, emit, moveOf, otherPlayer } from '../state.ts';
import type { GameState, PlayerIndex, Projectile } from '../types.ts';
import { findBehavior } from './find.ts';
const moveOfShot = (s: GameState, p: Projectile) => defFor(s.fighters[p.owner].char, p.form).moves[p.move];
const dataOf = (s: GameState, p: Projectile) => {
  const b = findBehavior(moveOfShot(s, p), 'projectile');
  if (!b) throw new Error('projectile move without data');
  return b;
};
export const projectileRect = (s: GameState, p: Projectile): Rect => worldRect(dataOf(s, p).box, p.x, p.y, p.dir);
export function stepProjectiles(s: GameState): void {
  for (const p of s.projectiles) {
    const b = dataOf(s, p);
    p.x += b.speed * p.dir;
    p.traveled += b.speed;
  }
  for (const i of [0, 1] as const) {
    const f = s.fighters[i];
    const b = findBehavior(moveOf(f), 'projectile');
    if (!b || !f.move) continue;
    const k = f.actionFrame - b.frame;
    const every = b.every ?? 1;
    if (k < 0 || k % every !== 0 || k >= every * (b.shots ?? 1)) continue;
    if (k === 0) s.projectiles = s.projectiles.filter((p) => p.owner !== i);
    s.projectiles.push({
      id: s.nextProjectileId++,
      owner: i,
      move: f.move,
      x: f.x,
      y: 0,
      dir: f.facing,
      traveled: 0,
      form: f.form,
      lead: k === 0 || s.projectiles.every((p) => p.owner !== i || p.lead),
    });
    emit(s, 'projectileSpawn', i, f.move);
  }
  s.projectiles = s.projectiles.filter((p) => {
    const b = dataOf(s, p);
    const r = projectileRect(s, p);
    return r.right > 0 && r.left < 64000 && (b.range === null || p.traveled <= b.range);
  });
  for (const mine of s.projectiles.filter((p) => p.owner === 0)) {
    const theirs = s.projectiles.find((p) => p.owner === 1 && overlaps(projectileRect(s, mine), projectileRect(s, p)));
    if (!theirs) continue;
    s.projectiles = s.projectiles.filter((p) => p !== mine && p !== theirs);
    emit(s, 'projectileClash', 0, mine.move);
  }
}
export function projectileContact(s: GameState, i: PlayerIndex): Contact | null {
  const foe = hurtRect(s.fighters[otherPlayer(i)]);
  const p = s.projectiles.find((q) => q.owner === i && overlaps(projectileRect(s, q), foe));
  if (!p) return null;
  const m = moveOfShot(s, p);
  return {
    attacker: i,
    moveId: p.move,
    move: m,
    base: m.damage,
    fromX: p.x,
    melee: false,
    countsAsMove: p.lead,
    knockdown: m.knockdown,
    launch: m.launch,
    last: true,
    projectileId: p.id,
  };
}

import type { Contact } from '../damage.ts';
import { hurtRect, overlaps, worldRect } from '../boxes.ts';
import type { Rect } from '../boxes.ts';
import { defOf, emit, moveOf, otherPlayer } from '../state.ts';
import type { GameState, PlayerIndex, Projectile } from '../types.ts';
import { findBehavior } from './find.ts';
const dataOf = (s: GameState, p: Projectile) => {
  const b = findBehavior(defOf(s.fighters[p.owner]).moves[p.move], 'projectile');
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
    if (b && f.move && f.actionFrame === b.frame) {
      s.projectiles = s.projectiles.filter((p) => p.owner !== i);
      s.projectiles.push({ id: s.nextProjectileId++, owner: i, move: f.move, x: f.x, y: 0, dir: f.facing, traveled: 0 });
      emit(s, 'projectileSpawn', i, f.move);
    }
  }
  s.projectiles = s.projectiles.filter((p) => {
    const b = dataOf(s, p);
    const r = projectileRect(s, p);
    return r.right > 0 && r.left < 64000 && (b.range === null || p.traveled <= b.range);
  });
  const mine = s.projectiles.find((p) => p.owner === 0);
  const theirs = s.projectiles.find((p) => p.owner === 1);
  if (mine && theirs && overlaps(projectileRect(s, mine), projectileRect(s, theirs))) {
    // đạn tuyệt chiêu xuyên qua đạn thường, còn lại thì cùng tan
    s.projectiles =
      mine.move === theirs.move || (mine.move !== 'ult' && theirs.move !== 'ult') ? [] : [mine.move === 'ult' ? mine : theirs];
    emit(s, 'projectileClash', 0, mine.move);
  }
}
export function projectileContact(s: GameState, i: PlayerIndex): Contact | null {
  const p = s.projectiles.find((q) => q.owner === i);
  if (!p || !overlaps(projectileRect(s, p), hurtRect(s.fighters[otherPlayer(i)]))) return null;
  const m = defOf(s.fighters[i]).moves[p.move];
  return {
    attacker: i,
    moveId: p.move,
    move: m,
    base: m.damage,
    fromX: p.x,
    melee: false,
    countsAsMove: true,
    knockdown: m.knockdown,
    launch: m.launch,
    last: true,
    projectileId: p.id,
  };
}

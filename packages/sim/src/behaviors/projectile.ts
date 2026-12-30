import type { Contact } from '../damage.ts';
import { hurtRect, overlaps, worldRect } from '../boxes.ts';
import type { Rect } from '../boxes.ts';
import { PX } from '../constants.ts';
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
/** Phân thân đã đánh xong: chỉ còn để nhìn. */
export const isSpent = (s: GameState, p: Projectile): boolean => { const b = dataOf(s, p); return b.lingers === true && p.struck >= (b.hits ?? 1); };
type ShotData = ReturnType<typeof dataOf>;
const landed = (b: ShotData, p: Projectile): boolean => (b.vy ?? 0) < 0 && p.y === 0;
function fly(s: GameState, p: Projectile): void {
  const b = dataOf(s, p);
  p.age++;
  if (p.wait > 0) {
    p.wait--; // đang khoan vào người: đứng yên tới nhịp sau, nhịp sau hụt thì bay tiếp
    if (b.drops && b.vy) p.y = Math.max(0, p.y + b.vy);
    return;
  }
  if (landed(b, p)) return;
  if (p.back) {
    const gap = s.fighters[p.owner].x - p.x;
    p.dir = gap >= 0 ? 1 : -1;
    p.x += p.dir * Math.min(b.speed, Math.abs(gap));
    return;
  }
  p.x += b.speed * p.dir;
  p.traveled += b.speed;
  if (b.vy) p.y = Math.max(0, p.y + b.vy);
  if (b.returns && ((b.range !== null && p.traveled >= b.range) || p.x <= 0 || p.x >= 64000)) {
    p.back = true;
    p.struck = 1; // lượt đi hụt cũng không được dồn thành hai lần trúng ở lượt về
  }
}
export function stepProjectiles(s: GameState): void {
  for (const p of s.projectiles) fly(s, p);
  for (const i of [0, 1] as const) {
    const f = s.fighters[i];
    const b = findBehavior(moveOf(f), 'projectile');
    if (!b || !f.move) continue;
    const k = f.actionFrame - b.frame;
    const every = b.every ?? 1;
    if (k < 0 || k % every !== 0 || k >= every * (b.shots ?? 1)) continue;
    if (k === 0) s.projectiles = s.projectiles.filter((p) => p.owner !== i || (p.move !== f.move && dataOf(s, p).blocksSkill === false));
    s.projectiles.push({
      id: s.nextProjectileId++,
      owner: i,
      move: f.move,
      x: f.x + (b.x ?? 0) * PX * f.facing,
      y: b.y === undefined ? 0 : Math.max(0, f.y + b.y * PX),
      dir: f.facing,
      traveled: 0,
      age: 0,
      struck: 0,
      wait: 0,
      back: false,
      form: f.form,
      // viên đầu đã trúng và biến mất trước khi viên sau bay ra: vẫn là cùng một loạt
      lead: k === 0 || (f.contact === 'none' && s.projectiles.every((p) => p.owner !== i || p.move !== f.move || p.lead)),
    });
    emit(s, 'projectileSpawn', i, f.move);
  }
  s.projectiles = s.projectiles.filter((p) => {
    const b = dataOf(s, p);
    if (b.life !== undefined ? p.age > b.life : landed(b, p)) return false;
    if (b.returns) return !p.back || p.x !== s.fighters[p.owner].x;
    const r = projectileRect(s, p);
    return r.right > 0 && r.left < 64000 && (b.range === null || p.traveled <= b.range);
  });
  for (const mine of s.projectiles.filter((p) => p.owner === 0 && !isSpent(s, p))) {
    const theirs = s.projectiles.find((p) => p.owner === 1 && !isSpent(s, p) && overlaps(projectileRect(s, mine), projectileRect(s, p)));
    if (!theirs) continue;
    s.projectiles = s.projectiles.filter((p) => p !== mine && p !== theirs);
    emit(s, 'projectileClash', 0, mine.move);
  }
}
export function projectileContact(s: GameState, i: PlayerIndex): Contact | null {
  const foe = hurtRect(s.fighters[otherPlayer(i)]);
  const ready = (q: Projectile): boolean => q.wait === 0 && !isSpent(s, q) && (!dataOf(s, q).returns || q.struck === (q.back ? 1 : 0));
  const p = s.projectiles.find((q) => q.owner === i && ready(q) && overlaps(projectileRect(s, q), foe));
  if (!p) return null;
  const m = moveOfShot(s, p);
  const last = p.struck + 1 >= (dataOf(s, p).hits ?? 1);
  return {
    attacker: i,
    moveId: p.move,
    move: m,
    base: m.damage,
    fromX: p.x,
    melee: false,
    countsAsMove: p.lead,
    knockdown: m.knockdown && !m.juggle && last,
    launch: last ? m.launch : 0,
    last,
    projectileId: p.id,
  };
}

import { PREJUMP_FRAMES, PX, findBehavior } from '@meme/sim';
import type { CharacterDef, MoveDef, MoveId } from '@meme/sim';

export interface Spot {
  gap: number;
  y: number;
} // subpixel; gap > 0 là ở phía trước mặt

/** actionFrame đầu tiên mà đòn chạm được người đứng ở `at` (khoảng cách cố định, hoặc vị trí theo khung); 0 = không chạm. */
export function contactFrame(
  attacker: CharacterDef,
  id: MoveId,
  defender: CharacterDef,
  at: number | ((frame: number) => Spot),
): number {
  const m = attacker.moves[id],
    half = (defender.stand.w * PX) / 2;
  const spot = typeof at === 'number' ? () => ({ gap: at, y: 0 }) : at;
  const grab = findBehavior(m, 'commandGrab'),
    field = findBehavior(m, 'multiHitField'),
    shot = findBehavior(m, 'projectile'),
    dash = findBehavior(m, 'dash');
  if (grab) {
    const o = spot(m.startup + 1);
    return o.y === 0 && o.gap >= 0 && o.gap <= grab.range ? m.startup + 1 : 0;
  }
  if (field) return field.from;
  if (shot) {
    const free = spot(0).gap - half - (shot.box.x + shot.box.w) * PX,
      flight = free < 0 ? 0 : Math.trunc(free / shot.speed) + 1;
    return shot.range !== null && flight * shot.speed > shot.range ? 0 : shot.frame + flight;
  }
  for (const h of m.hitboxes)
    for (let f = h.from; f <= h.to; f++) {
      const o = spot(f),
        part = dash && f >= dash.from ? (Math.min(f, dash.to) - dash.from + 1) / (dash.to - dash.from + 1) : 0;
      const dx = (dash?.dx ?? 0) * part,
        dy = (dash?.dy ?? 0) * part,
        top = o.y + (o.y > 0 ? defender.air.h : defender.stand.h) * PX;
      if (
        dx + (h.box.x + h.box.w) * PX > o.gap - half &&
        dx + h.box.x * PX < o.gap + half &&
        dy + h.box.y * PX < top &&
        o.y < dy + (h.box.y + h.box.h) * PX
      )
        return f;
    }
  return 0;
}
/** actionFrame cuối cùng mà đòn còn gây được gì (đạn: lúc ra đạn, hoặc nhịp đánh gần cuối cùng; phản đòn: hết thế; mưa: đòn cuối). */
export function lastActive(m: MoveDef): number {
  const field = findBehavior(m, 'multiHitField'),
    shot = findBehavior(m, 'projectile');
  return (
    (shot && Math.max(shot.frame, m.hitboxes.at(-1)?.to ?? 0)) ??
    findBehavior(m, 'counter')?.to ??
    (field ? field.from + field.interval * (field.hits - 1) : m.startup + m.active)
  );
}
/** Số khung từ lúc bấm nhảy tới khi chân cao hơn `height`. */
export function framesToRise(c: CharacterDef, height: number): number {
  let y = 0,
    vy = c.jumpVy,
    n = PREJUMP_FRAMES + 1;
  while (y < height && n < 40) {
    y += vy;
    vy -= c.gravity;
    n++;
  }
  return n;
}
/** Số khung tới lúc chạm đất. */
export function framesToLand(y: number, vy: number, gravity: number): number {
  let n = 0;
  while (y > 0 && n < 90) {
    y += vy;
    vy -= gravity;
    n++;
  }
  return n;
}

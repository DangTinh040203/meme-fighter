import { AIR_GRAB_HEIGHT, DECOY_FUSE, HOVER_RISE, PREJUMP_FRAMES, PX, findBehavior } from '@meme/sim';
import type { CharacterDef, MoveDef, MoveId } from '@meme/sim';

export interface Spot {
  gap: number;
  y: number;
} // subpixel; gap > 0 là ở phía trước mặt

/** Đòn phải chạm đất mới xong (tuyệt chiêu trên không): số khung kể từ lúc ra đòn ở độ cao `height` tới khi chạm; 0 = không chạm. */
function fallingContact(
  attacker: CharacterDef,
  m: MoveDef,
  landing: number,
  defender: CharacterDef,
  spot: (n: number) => Spot,
  height: number,
): number {
  const hover = findBehavior(m, 'hover'),
    dash = findBehavior(m, 'dash'),
    n = dash ? dash.to - dash.from + 1 : 1,
    half = (defender.stand.w * PX) / 2,
    last = m.hitboxes.at(-1)?.to ?? 0;
  for (let t = 1, frame = 1, x = 0, y = Math.max(1, height), vy = 0; t < 200 && frame <= last; t++) {
    if (y > 0) {
      if (hover && frame >= hover.from && frame <= hover.to) y = Math.max(y, Math.min(hover.minY, y + HOVER_RISE));
      else if (dash && frame >= dash.from && frame <= dash.to) {
        x += dash.dx / n;
        y += dash.dy / n;
      } else {
        y += vy;
        vy -= attacker.gravity;
      }
      if (y <= 0) {
        y = 0;
        frame = Math.max(frame, landing);
      }
    }
    const o = spot(t),
      top = o.y + (o.y > 0 ? defender.air.h : defender.stand.h) * PX;
    for (const h of m.hitboxes)
      if (
        frame >= h.from &&
        frame <= h.to &&
        x + (h.box.x + h.box.w) * PX > o.gap - half &&
        x + h.box.x * PX < o.gap + half &&
        y + h.box.y * PX < top &&
        o.y < y + (h.box.y + h.box.h) * PX
      )
        return t;
    if (y === 0 || frame < landing - 1) frame++;
  }
  return 0;
}
/** actionFrame đầu tiên mà đòn chạm được người đứng ở `at` (khoảng cách cố định, hoặc vị trí theo khung); 0 = không chạm. `height`: người đánh đang cao chừng nào, chỉ dùng cho tuyệt chiêu trên không. `caught`: người kia đang khựng vì trúng đòn, két bập họ ngay. */
export function contactFrame(
  attacker: CharacterDef,
  id: MoveId,
  defender: CharacterDef,
  at: number | ((frame: number) => Spot),
  height = 0,
  caught = false,
): number {
  const m = attacker.moves[id],
    half = (defender.stand.w * PX) / 2;
  const spot = typeof at === 'number' ? () => ({ gap: at, y: 0 }) : at;
  const grab = findBehavior(m, 'commandGrab'),
    field = findBehavior(m, 'multiHitField'),
    shot = findBehavior(m, 'projectile'),
    dash = findBehavior(m, 'dash'),
    object = findBehavior(m, 'object');
  if (grab) {
    const o = spot(m.startup + 1);
    const level = grab.air ? o.y > 0 && Math.abs(o.y - height) <= AIR_GRAB_HEIGHT : o.y === 0; // vật trên không chỉ bắt người đang bay
    return level && o.gap >= 0 && o.gap <= grab.range ? m.startup + 1 : 0;
  }
  // đòn hiện ngay trên người họ: ngoài tầm thì hụt
  if (field) return field.reach !== undefined && Math.abs(spot(field.from).gap) > field.reach * PX ? 0 : field.from;
  if (object) {
    // vật đặt xuống ngay chỗ này: Doge giả bị chạm thì châm ngòi, két thì sập luôn
    const lit = object.frame + (caught ? object.arm : object.wary) - 1,
      hit = object.kind === 'decoy' ? lit + DECOY_FUSE : lit;
    const inside = (n: number, zone: typeof object.touch): boolean => {
      const o = spot(n),
        x = (object.x + zone.x) * PX;
      return x < o.gap + half && x + zone.w * PX > o.gap - half && o.y < (zone.y + zone.h) * PX;
    };
    if (object.kind === 'trap') return spot(lit).y === 0 && inside(lit, object.touch) ? lit : 0;
    return inside(lit, object.touch) && inside(hit, object.blast) ? hit : 0;
  }
  if (shot?.vy) {
    // ném chéo xuống từ trên không: theo viên đạn tới lúc chạm sàn
    const from = Math.max(height, findBehavior(m, 'hover')?.minY ?? 0) + (shot.y ?? 0) * PX,
      { x, y, w, h } = shot.box;
    for (let n = 0; from + shot.vy * (n - 1) > 0; n++) {
      const o = spot(shot.frame + n),
        px = ((shot.x ?? 0) + x) * PX + shot.speed * n,
        py = Math.max(0, from + shot.vy * n) + y * PX,
        top = o.y + (o.y > 0 ? defender.air.h : defender.stand.h) * PX;
      if (px + w * PX > o.gap - half && px < o.gap + half && py < top && py + h * PX > o.y) return shot.frame + n;
    }
    return 0;
  }
  const landing = findBehavior(m, 'landing');
  if (landing) return fallingContact(attacker, m, landing.frame, defender, spot, height);
  if (shot) {
    const free = spot(0).gap - half - (shot.box.x + shot.box.w) * PX,
      flight = free < 0 ? 0 : Math.trunc(free / shot.speed) + 1;
    // xương bay về còn đánh được ở đúng nhịp nó vừa quá tầm rồi mới quay đầu
    const spent = shot.returns ? flight - 1 : flight;
    return shot.range !== null && (shot.returns ? spent * shot.speed >= shot.range : spent * shot.speed > shot.range) ? 0 : shot.frame + flight;
  }
  // bước qua cửa: sau khung đó thì luôn đứng ngay sau lưng họ, xa mấy cũng vậy
  const step = findBehavior(m, 'teleport'),
    door = step && !step.to && step.rise === undefined && step.reach === undefined ? step : null;
  for (const h of m.hitboxes)
    for (let f = h.from; f <= h.to; f++) {
      const o = door && f >= door.frame ? { gap: door.gap * PX, y: spot(f).y } : spot(f),
        part = dash && f >= dash.from ? (Math.min(f, dash.to) - dash.from + 1) / (dash.to - dash.from + 1) : 0;
      const laps = dash?.laps ?? 1,
        lap = Math.min(laps - 1, Math.max(0, Math.ceil(part * laps - 1e-9) - 1)), // vòng thứ mấy; hết một vòng là quay đầu
        way = lap % 2 ? -1 : 1,
        dx = ((dash?.dx ?? 0) / laps) * (lap % 2 ? lap + 1 - part * laps : part * laps - lap),
        near = way > 0 ? h.box.x : -h.box.x - h.box.w,
        dy = (dash?.dy ?? 0) * part,
        top = o.y + (o.y > 0 ? defender.air.h : defender.stand.h) * PX;
      if (
        dx + (near + h.box.w) * PX > o.gap - half &&
        dx + near * PX < o.gap + half &&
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

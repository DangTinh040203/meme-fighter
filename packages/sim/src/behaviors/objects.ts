import { hitRect, hurtRect, overlaps, worldRect } from '../boxes.ts';
import type { Rect } from '../boxes.ts';
import { DECOY_FUSE, PX } from '../constants.ts';
import type { Contact } from '../damage.ts';
import { clampX } from '../movement.ts';
import { defFor, otherPlayer } from '../state.ts';
import type { Behavior, GameEventType, GameState, PlayerIndex, StageObject } from '../types.ts';
import { findBehavior } from './find.ts';
import { isSpent, projectileRect } from './projectile.ts';
type ObjectData = Extract<Behavior, { type: 'object' }>;
const moveOfObject = (s: GameState, o: StageObject) => defFor(s.fighters[o.owner].char, o.form).moves[o.move];
function dataOf(s: GameState, o: StageObject): ObjectData {
  const b = findBehavior(moveOfObject(s, o), 'object');
  if (!b) throw new Error('object move without data');
  return b;
}
export const objectRect = (s: GameState, o: StageObject, zone: 'touch' | 'blast'): Rect =>
  worldRect(dataOf(s, o)[zone], o.x, 0, o.facing);
const tell = (s: GameState, type: GameEventType, o: StageObject): void => {
  s.events.push({ frame: s.frame, type, fighter: o.owner, move: o.move, x: o.x, y: 0, value: o.kind === 'trap' ? 1 : 0 });
};
export const ownObject = (s: GameState, i: PlayerIndex): StageObject | undefined => s.objects.find((o) => o.owner === i);
export function placeObject(s: GameState, i: PlayerIndex, b: ObjectData): void {
  const f = s.fighters[i];
  if (!f.move) return;
  s.objects = s.objects.filter((o) => o.owner !== i);
  const o: StageObject = {
    owner: i,
    kind: b.kind,
    move: f.move,
    form: f.form,
    x: clampX(f.x + f.facing * b.x * PX),
    facing: f.facing,
    left: b.life,
    age: 0,
    fuse: 0,
  };
  s.objects.push(o);
  tell(s, 'objectSpawn', o);
}
/** Châm ngòi Doge giả. Trả về false nếu không có con nào để nổ. */
export function lightDecoy(s: GameState, i: PlayerIndex): boolean {
  const o = ownObject(s, i);
  if (o?.kind !== 'decoy') return false;
  if (!o.fuse) o.fuse = DECOY_FUSE + 1;
  return true;
}
/** Đếm giờ, đạn đối thủ bắn vỡ, đối thủ chạm hay đánh vào Doge giả. Chạy trước khi xét va chạm. */
export function stepObjects(s: GameState): void {
  s.objects = s.objects.filter((o) => {
    const foe = s.fighters[otherPlayer(o.owner)];
    o.age++;
    o.left--;
    if (o.kind === 'trap' && o.fuse) {
      o.fuse--;
      o.x = foe.x;
      const held = foe.action === 'hitstun' && foe.y === 0 && foe.stun === o.fuse; // ăn thêm đòn khác là bung két
      if (held && o.fuse) return true;
      if (held) {
        foe.vy = moveOfObject(s, o).spitUp ?? 0;
        foe.y = 1;
      }
      tell(s, 'objectGone', o);
      return false;
    }
    if (o.fuse > 1) {
      o.fuse--;
      return true;
    }
    const touch = objectRect(s, o, 'touch');
    const shot = s.projectiles.find((p) => p.owner !== o.owner && !isSpent(s, p) && overlaps(projectileRect(s, p), touch));
    if (shot) s.projectiles = s.projectiles.filter((p) => p !== shot);
    if (shot || o.left <= 0) {
      tell(s, 'objectGone', o);
      return false;
    }
    if (o.kind === 'decoy' && !o.fuse && o.age >= dataOf(s, o).arm) {
      const hit = hitRect(foe);
      if (overlaps(touch, hurtRect(foe)) || (hit && overlaps(touch, hit))) o.fuse = DECOY_FUSE + 1;
    }
    return true;
  });
}
/** Vật của người `i` chạm vào đối thủ khung này: Doge giả tới lúc nổ, hoặc két đang há miệng. */
export function objectContact(s: GameState, i: PlayerIndex): Contact | null {
  const o = ownObject(s, i);
  const foe = s.fighters[otherPlayer(i)];
  if (!o) return null;
  if (o.kind === 'decoy') {
    if (o.fuse !== 1) return null;
  } else {
    const b = dataOf(s, o);
    // người vừa đỡ đòn thì két không bập: không thì đỡ cũng dính trọn combo
    if (o.fuse || foe.y > 0 || foe.action === 'blockstun' || o.age < (foe.action === 'hitstun' ? b.arm : b.wary)) return null;
  }
  if (!overlaps(objectRect(s, o, o.kind === 'decoy' ? 'blast' : 'touch'), hurtRect(foe))) return null;
  const m = moveOfObject(s, o);
  return {
    attacker: i,
    moveId: o.move,
    move: m,
    base: m.damage,
    fromX: o.x,
    melee: false,
    countsAsMove: true,
    knockdown: m.knockdown,
    launch: m.launch,
    last: true,
    projectileId: null,
    object: o.kind,
  };
}
/** Sau khi xét va chạm: két vừa bập thì đóng cửa, Doge giả tới giờ thì nổ dù trúng hay không. */
export function settleObjects(s: GameState): void {
  s.objects = s.objects.filter((o) => {
    if (o.kind !== 'decoy' || o.fuse !== 1) return true;
    tell(s, 'objectBlow', o);
    return false;
  });
}
export function shutTrap(s: GameState, i: PlayerIndex): void {
  const o = ownObject(s, i);
  const foe = s.fighters[otherPlayer(i)];
  if (!o) return;
  if (foe.action !== 'hitstun' || foe.y > 0) {
    tell(s, 'objectGone', o); // giáp chịu được, hoặc đã dùng rồi nên đối thủ ngã luôn
    s.objects = s.objects.filter((x) => x !== o);
    return;
  }
  o.fuse = foe.stun;
  o.x = foe.x;
  tell(s, 'trapShut', o);
}

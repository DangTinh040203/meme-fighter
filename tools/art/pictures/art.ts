/** Nhân vật bằng ảnh: mỗi dáng một tấm, chuyển động sinh ra từ dời, nghiêng, co giãn quanh bàn chân lúc chạy game. */
import type { CharacterDef, MoveId } from '@meme/sim';
import type { CharacterArt, Clip } from '../../../apps/web/src/render/animation.ts';
import type { Pose, Rig, Vec } from '../rig.ts';
import type { Bounds, CharacterSource } from '../sheet.ts';
import { tween } from '../tween.ts';
import type { NamedClip } from '../tween.ts';

/** px ảnh cho 1 px logic */
export const PX = 4;
/** tên dáng -> [x, y, rộng, cao] trong ảnh, chỗ bàn chân [x, y] trong khung đó, rồi số trang nếu không phải trang đầu */
export type Cuts = Readonly<Record<string, readonly number[]>>;
/** `clones`: dáng không động tác nào dùng, chỉ để vẽ phân thân. */
export type PictureSource = Omit<CharacterSource, 'p2' | 'portrait'> & { readonly clones?: readonly string[] };
/** Bỏ những dáng không động tác nào dùng tới. */
export function keepUsed(s: PictureSource): PictureSource {
  const used = new Set([...Object.values(s.actions), ...Object.values(s.moves).flatMap((m) => [m.startup, m.active, m.recovery, m.hold ?? [], m.charging ?? [], m.hit ?? []])].flatMap((c) => ('poses' in c ? c.poses : c)));
  return { ...s, poses: Object.fromEntries(Object.entries(s.poses).filter(([name]) => used.has(name))) };
}
export const pictureRig = (cuts: Cuts): Rig => ({ ink: '', line: 0, picture: true, limbs: {}, parts: { body: { at: [0, 0], z: 0, art: Object.fromEntries(Object.keys(cuts).map((k) => [k, { shape: '' }])) } } });
export const pic = (art: string, move: Vec = [0, 0], rot = 0, scale: number | Vec = 1): Pose => ({ body: { art }, root: { move, rot, scale } });
export const cutOf = (cuts: Cuts, pose: Pose) => { const c = cuts[pose.body!.art!]; if (!c) throw new Error(`chưa cắt dáng "${pose.body!.art}"`); return c as [number, number, number, number, number, number]; };
/** Mép khung hình sau khi nghiêng và co giãn, px logic, y hướng lên. */
export function boundsOf(cuts: Cuts, pose: Pose): Bounds {
  const [, , w, h, ox, oy] = cutOf(cuts, pose), { move = [0, 0], rot = 0, scale = 1 } = pose.root ?? {}, [sx, sy] = typeof scale === 'number' ? [scale, scale] : scale, a = (rot * Math.PI) / 180;
  const at = [[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => { const X = ((x! - ox) / PX) * sx, Y = ((y! - oy) / PX) * sy; return [X * Math.cos(a) - Y * Math.sin(a) + move[0], -(X * Math.sin(a) + Y * Math.cos(a) + move[1])] as const; });
  return { left: Math.min(...at.map((p) => p[0])), right: Math.max(...at.map((p) => p[0])), bottom: Math.min(...at.map((p) => p[1])), top: Math.max(...at.map((p) => p[1])) };
}
/** Dáng ra đòn: bước tới (hoặc lùi) vừa đủ để thấy tới đâu thì đánh tới đó, nhưng không trượt quá `most` px. */
export function strike(cuts: Cuts, def: CharacterDef, move: MoveId, pose: Pose, most = 18): Pose {
  const d = def.moves[move], grab = d.behaviors.find((b) => b.type === 'commandGrab'), far = grab ? grab.range / 100 - 6 : Math.max(...d.hitboxes.slice(0, 1).map((h) => h.box.x + h.box.w)), by = far - boundsOf(cuts, pose).right;
  const m = pose.root?.move ?? [0, 0]; return { ...pose, root: { ...pose.root, move: [m[0] + Math.max(-most, Math.min(most, Math.round(by))), m[1]] } };
}
/** Một đòn vẽ sẵn thành chuỗi khung `art_0`, `art_1`...: khung `peak` bước tới vừa tầm đánh, các khung trước tiến dần tới đó, các khung sau lùi dần về. */
export function sequence<K extends string>(cuts: Cuts, def: CharacterDef, move: MoveId, art: K, frames: readonly number[], peak: number, most?: number): Record<`${K}${number}`, Pose> {
  const top = strike(cuts, def, move, pic(`${art}_${peak}`), most), by = top.root!.move![0], n = frames.indexOf(peak);
  return Object.fromEntries(frames.map((f, i) => [`${art}${f}`, f === peak ? top : pic(`${art}_${f}`, [Math.round(by * (i < n ? (i + 1) / (n + 1) : 1 - (i - n) / (frames.length - n))), 0])])) as Record<`${K}${number}`, Pose>;
}
export function buildPictures(src: PictureSource, def: CharacterDef, cuts: Cuts): CharacterArt {
  const named = tween(src, def, 4), names = Object.keys(named.poses), index = new Map(names.map((k, i) => [k, i])), used = Object.keys(cuts), all = used.map((k) => cuts[k]!);
  const at = (k: string) => { const i = index.get(k); if (i === undefined) throw new Error(`chưa có dáng "${k}"`); return i; }, r3 = (v: number) => Math.round(v * 1000) / 1000;
  const room = 40, x = room + Math.max(...all.map((c) => c[4]!)), y = room + Math.max(...all.map((c) => c[5]!)), clip = (c: NamedClip): Clip => ({ poses: c.poses.map(at), ...(c.each && { each: c.each }), ...(c.out && { out: c.out.map(at) }) });
  const map = <K extends string, A, B>(o: Readonly<Record<K, A>>, f: (a: A) => B) => Object.fromEntries(Object.entries<A>(o).map(([k, v]) => [k, f(v)])) as Record<K, B>;
  return {
    scale: PX, cell: { w: x + room + Math.max(...all.map((c) => c[2]! - c[4]!)), h: y + room + Math.max(...all.map((c) => c[3]! - c[5]!)), x, y }, poses: names, frames: all.map((c) => [c[0]!, c[1]!, c[2]!, c[3]!, x - c[4]!, y - c[5]!, ...(c[6] ? [c[6]] : [])]),
    turns: names.map((k) => { const p = named.poses[k]!, { move = [0, 0], rot = 0, scale = 1 } = p.root ?? {}, [sx, sy] = typeof scale === 'number' ? [scale, scale] : scale; cutOf(cuts, p); return [used.indexOf(p.body!.art!), r3(move[0]), r3(move[1]), r3(rot), r3(sx), r3(sy)]; }),
    actions: map(named.actions, clip),
    moves: map(named.moves, (m) => ({ startup: clip(m.startup), active: clip(m.active), recovery: clip(m.recovery), ...(m.hold && { hold: clip(m.hold) }), ...(m.charging && { charging: clip(m.charging) }), ...(m.victim && { victim: m.victim }), ...(m.hit && { hit: clip(m.hit) }) })),
  };
}

import { Resvg } from '@resvg/resvg-js';
import type { RenderedImage } from '@resvg/resvg-js';
import type { ActionClip, CharacterArt, Clip, MoveClip, SheetInfo, Victim } from '../../apps/web/src/render/animation.ts';
import type { MoveId } from '@meme/sim';
import { drawPose } from './rig.ts';
import type { Pose, Rig } from './rig.ts';

export const SCALE = 2;                       // px ảnh cho 1 px logic
export type Poses = Readonly<Record<string, Pose>>;
/** Tên pose; viết lại một tên hai lần thì pose đó chiếm gấp đôi thời gian. */
export type ClipSource = readonly string[] | { poses: readonly string[]; each: number };
export interface MoveSource { startup: ClipSource; active: ClipSource; recovery: ClipSource; hold?: ClipSource; victim?: readonly Victim[]; hit?: ClipSource }
/** p2: màu gốc -> màu của người chơi 2 khi đấu gương (chữ thường, đủ 6 số).
 * portrait: pose riêng và khung ảnh vuông [x, y, cạnh] px logic, y hướng xuống. Chỉ mép DƯỚI được phép cắt ngang hình. */
export interface CharacterSource { rig: Rig; poses: Poses; p2: Readonly<Record<string, string>>; portrait: { pose: Pose; view: readonly [number, number, number] }; actions: Readonly<Record<ActionClip, ClipSource>>; moves: Readonly<Record<MoveId, MoveSource>> }
/** Mép ngoài cùng của phần có màu, px logic, y hướng LÊN như trong sim. */
export interface Bounds { left: number; right: number; bottom: number; top: number }
export interface Sheet { info: SheetInfo; png: Buffer; bounds: Readonly<Record<string, Bounds>> }
export interface Character extends Sheet { art: CharacterArt; p2: Buffer; portrait: Buffer; portraitP2: Buffer }

const PAD = 4, COLUMNS = 8, BIG = { w: 560, h: 420, x: 280, y: 300 }; // khung nháp để đo, px logic
export const render = (body: string, w: number, h: number, view: string, fonts = false): RenderedImage =>
  new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="${view}">${body}</svg>`, { font: { loadSystemFonts: fonts } }).render();

/** PNG -> điểm ảnh RGBA. Để resvg tự giải mã, khỏi cần thêm thư viện. */
export function decode(png: Buffer): { width: number; height: number; pixels: Buffer } {
  const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
  return { width: w, height: h, pixels: render(`<image width="${w}" height="${h}" xlink:href="data:image/png;base64,${png.toString('base64')}"/>`, w, h, `0 0 ${w} ${h}`).pixels };
}
export function measure(rig: Rig, pose: Pose, from = -Infinity, to = Infinity): Bounds {
  const img = render(drawPose(rig, pose), BIG.w * SCALE, BIG.h * SCALE, `${-BIG.x} ${-BIG.y} ${BIG.w} ${BIG.h}`), px = img.pixels, W = img.width;
  let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
  for (let y = 0; y < img.height; y++) {
    const up = BIG.y - (y + 0.5) / SCALE; if (up < from || up > to) continue;
    for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3]! > 0) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; b = y; }
  }
  if (r < 0 || l === 0 || r === W - 1 || t === 0 || b === img.height - 1) throw new Error('hình trống hoặc vượt khung nháp');
  return { left: l / SCALE - BIG.x, right: (r + 1) / SCALE - BIG.x, top: BIG.y - t / SCALE, bottom: BIG.y - (b + 1) / SCALE };
}
export function buildSheet(rig: Rig, poses: Poses, p2: Readonly<Record<string, string>> = {}): Sheet & { p2: Buffer } {
  const names = Object.keys(poses), bounds = Object.fromEntries(names.map((k) => [k, measure(rig, poses[k]!)])), all = Object.values(bounds);
  const x = -Math.min(...all.map((b) => b.left)) * SCALE + PAD, y = Math.max(...all.map((b) => b.top)) * SCALE + PAD;
  const w = x + Math.max(...all.map((b) => b.right)) * SCALE + PAD, h = y - Math.min(...all.map((b) => b.bottom)) * SCALE + PAD;
  const columns = Math.min(COLUMNS, names.length), W = columns * w, H = Math.ceil(names.length / columns) * h;
  const body = names.map((k, i) => `<g transform="translate(${(i % columns) * w + x} ${Math.trunc(i / columns) * h + y}) scale(${SCALE})">${drawPose(rig, poses[k]!)}</g>`).join('');
  const png = (svg: string) => render(svg, W, H, `0 0 ${W} ${H}`).asPng();
  return { info: { cell: { w, h, x, y }, columns, poses: names }, png: png(body), p2: png(recolor(body, p2)), bounds };
}
const recolor = (svg: string, map: Readonly<Record<string, string>>) => svg.replace(/#[0-9a-f]{6}(?![0-9a-f])/g, (c) => map[c] ?? c);
export const PORTRAIT = 480;
export function buildCharacter(src: CharacterSource): Character {
  const sheet = buildSheet(src.rig, src.poses, src.p2), at = (k: string) => { const i = sheet.info.poses.indexOf(k); if (i < 0) throw new Error(`chưa vẽ pose "${k}"`); return i; };
  const clip = (c: ClipSource): Clip => ('poses' in c ? { poses: c.poses.map(at), each: c.each } : { poses: c.map(at) });
  const move = (m: MoveSource): MoveClip => ({ startup: clip(m.startup), active: clip(m.active), recovery: clip(m.recovery),
    ...(m.hold && { hold: clip(m.hold) }), ...(m.victim && { victim: m.victim }), ...(m.hit && { hit: clip(m.hit) }) });
  const map = <K extends string, A, B>(o: Readonly<Record<K, A>>, f: (a: A) => B) => Object.fromEntries(Object.entries<A>(o).map(([k, v]) => [k, f(v)])) as Record<K, B>;
  const [vx, vy, vs] = src.portrait.view, face = drawPose(src.rig, src.portrait.pose), portrait = (svg: string) => render(svg, PORTRAIT, PORTRAIT, `${vx} ${vy} ${vs} ${vs}`).asPng();
  return { ...sheet, portrait: portrait(face), portraitP2: portrait(recolor(face, src.p2)), art: { ...sheet.info, actions: map(src.actions, clip), moves: map(src.moves, move) } };
}

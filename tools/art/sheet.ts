import { Resvg } from '@resvg/resvg-js';
import type { RenderedImage } from '@resvg/resvg-js';
import type { ActionClip, CharacterArt, Clip, SheetInfo, Victim } from '../../apps/web/src/render/animation.ts';
import type { CharacterDef, MoveId } from '@meme/sim';
import { encodePair } from './png.ts';
import { drawPose } from './rig.ts';
import type { Pose, Rig } from './rig.ts';
import { tween } from './tween.ts';
import type { NamedClip } from './tween.ts';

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
export interface Character extends Sheet { art: CharacterArt; p2: Buffer; portrait: Buffer; portraitP2: Buffer; px: number }

export const LIMIT = 4096; // cạnh ảnh lớn nhất mà card đồ hoạ nào cũng mở được
const PAD = 4, BIG = { w: 560, h: 420, x: 280, y: 300 }; // khung nháp để đo, px logic
export const render = (body: string, w: number, h: number, view: string, fonts = false): RenderedImage =>
  new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="${view}">${body}</svg>`, { font: { loadSystemFonts: fonts } }).render();

/** PNG -> điểm ảnh RGBA. Để resvg tự giải mã, khỏi cần thêm thư viện. */
export function decode(png: Buffer): { width: number; height: number; pixels: Buffer } {
  const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
  return { width: w, height: h, pixels: render(`<image width="${w}" height="${h}" xlink:href="data:image/png;base64,${png.toString('base64')}"/>`, w, h, `0 0 ${w} ${h}`).pixels };
}
interface Rect { l: number; t: number; r: number; b: number } // px ảnh trong khung nháp, r và b không tính
const draft = (body: string) => render(body, BIG.w * SCALE, BIG.h * SCALE, `${-BIG.x} ${-BIG.y} ${BIG.w} ${BIG.h}`);
function inked(px: Buffer, W: number, H: number, y0 = 0, y1 = H): Rect {
  const row = new Uint32Array(px.buffer, px.byteOffset, W * H); let l = W, r = -1, t = -1, b = -1; // điểm trong suốt hẳn luôn là 0
  for (let y = y0; y < y1; y++) {
    const o = y * W; let x = 0; while (x < W && !row[o + x]) x++; if (x === W) continue;
    let e = W - 1; while (!row[o + e]) e--; if (x < l) l = x; if (e > r) r = e; if (t < 0) t = y; b = y;
  }
  if (r < 0 || l === 0 || r === W - 1 || t === 0 || b === H - 1) throw new Error('hình trống hoặc vượt khung nháp');
  return { l, t, r: r + 1, b: b + 1 };
}
const toBounds = (r: Rect): Bounds => ({ left: r.l / SCALE - BIG.x, right: r.r / SCALE - BIG.x, top: BIG.y - r.t / SCALE, bottom: BIG.y - r.b / SCALE });
export function measure(rig: Rig, pose: Pose, from = -Infinity, to = Infinity): Bounds {
  const img = draft(drawPose(rig, pose)), px = img.pixels, row = (up: number) => (BIG.y - up) * SCALE - 0.5; // hàng có tâm ở độ cao `up`
  return toBounds(inked(px, img.width, img.height, Math.max(0, Math.ceil(row(to))), Math.min(img.height, Math.floor(row(from)) + 1)));
}
interface Shot { rect: Rect; one: Uint8Array; two: Uint8Array | null } // đã cắt sát hình, thêm lề 1 px trong suốt
const GAP = 1;
function shoot(svg: string, p2: Readonly<Record<string, string>> | null): Shot {
  const cut = (body: string, r?: Rect) => {
    const px = draft(body).pixels, W = BIG.w * SCALE, box = r ?? inked(px, W, BIG.h * SCALE), rect = { l: box.l - (r ? 0 : GAP), t: box.t - (r ? 0 : GAP), r: box.r + (r ? 0 : GAP), b: box.b + (r ? 0 : GAP) }, w = (rect.r - rect.l) * 4;
    const out = new Uint8Array(w * (rect.b - rect.t));
    for (let y = rect.t; y < rect.b; y++) out.set(px.subarray((y * W + rect.l) * 4, (y * W + rect.l) * 4 + w), (y - rect.t) * w);
    return { rect, out };
  };
  const a = cut(svg); return { rect: a.rect, one: a.out, two: p2 && cut(recolor(svg, p2), a.rect).out };
}
/** Xếp kệ: hình cao trước, hết hàng thì xuống kệ mới. Trả về null nếu không vừa một ảnh. */
function pack(shots: readonly Shot[]): { width: number; height: number; at: Map<Shot, readonly [number, number]> } | null {
  const size = (s: Shot) => [s.rect.r - s.rect.l, s.rect.b - s.rect.t] as const, order = shots.map((s, i) => ({ s, i })).sort((a, b) => size(b.s)[1] - size(a.s)[1] || size(b.s)[0] - size(a.s)[0] || a.i - b.i);
  for (const width of [1024, 2048, 3072, LIMIT]) {
    const at = new Map<Shot, readonly [number, number]>(), shelves: { y: number; h: number; x: number }[] = []; let height = 0;
    for (const { s } of order) {
      const [w, h] = size(s); if (w > width) { height = Infinity; break; }
      let shelf = shelves.find((k) => k.x + w <= width); if (!shelf) { shelf = { y: height, h, x: 0 }; shelves.push(shelf); height += h; }
      at.set(s, [shelf.x, shelf.y]); shelf.x += w;
    }
    if (height <= Math.min(LIMIT, width * 1.5)) return { width, height, at };
  }
  return null;
}
/** Chụp mọi dáng, bỏ hình trùng, xếp sát nhau. null = quá nhiều hình cho một ảnh 4096 px. */
function assemble(rig: Rig, poses: Poses, p2: Readonly<Record<string, string>> | null, seen = new Map<string, Shot>()): (Sheet & { p2: Buffer }) | null {
  const names = Object.keys(poses), svgs = names.map((k) => drawPose(rig, poses[k]!));
  const shots = svgs.map((svg) => { let s = seen.get(svg); if (!s) { s = shoot(svg, p2); seen.set(svg, s); } return s; });
  const page = pack([...new Set(shots)]); if (!page) return null;
  const { width, height, at } = page, blank = () => ({ width, height, pixels: new Uint8Array(width * height * 4) }), one = blank(), two = p2 ? blank() : one;
  for (const [s, [x, y]] of at) for (const [to, from] of p2 ? [[one, s.one], [two, s.two!]] as const : [[one, s.one]] as const) {
    const w = (s.rect.r - s.rect.l) * 4; for (let k = 0; k * w < from.length; k++) to.pixels.set(from.subarray(k * w, (k + 1) * w), ((y + k) * width + x) * 4);
  }
  // ô chung cho mọi dáng: Phaser coi mỗi hình như nằm trong ô này, nên gốc toạ độ luôn là một điểm
  const l = Math.min(...shots.map((s) => s.rect.l)) - PAD, t = Math.min(...shots.map((s) => s.rect.t)) - PAD, r = Math.max(...shots.map((s) => s.rect.r)) + PAD, b = Math.max(...shots.map((s) => s.rect.b)) + PAD;
  const [png, second] = encodePair(one, two);
  return { png, p2: second, bounds: Object.fromEntries(names.map((k, i) => { const q = shots[i]!.rect; return [k, toBounds({ l: q.l + GAP, t: q.t + GAP, r: q.r - GAP, b: q.b - GAP })]; })),
    info: { cell: { w: r - l, h: b - t, x: BIG.x * SCALE - l, y: BIG.y * SCALE - t }, poses: names, frames: shots.map((s) => [...at.get(s)!, s.rect.r - s.rect.l, s.rect.b - s.rect.t, s.rect.l - l, s.rect.t - t]) } };
}
export function buildSheet(rig: Rig, poses: Poses, p2: Readonly<Record<string, string>> | null = null): Sheet & { p2: Buffer } {
  const sheet = assemble(rig, poses, p2); if (!sheet) throw new Error(`${Object.keys(poses).length} hình không vừa một ảnh ${LIMIT} px`); return sheet;
}
const recolor = (svg: string, map: Readonly<Record<string, string>>) => svg.replace(/#[0-9a-f]{6}(?![0-9a-f])/g, (c) => map[c] ?? c);
export const PORTRAIT = 480;
/** Dịch chừng này px thì có một hình xen giữa. Nhân vật nhiều chiêu quá, không vừa một ảnh thì tự thưa bớt. */
const DENSITY = [4, 5, 6.5, 8, 11, 15, 22, 40];
export function buildCharacter(src: CharacterSource, def: CharacterDef): Character {
  const seen = new Map<string, Shot>();
  for (const px of DENSITY) {
    const named = tween(src, def, px), sheet = assemble(src.rig, named.poses, src.p2, seen); if (!sheet) continue;
    const index = new Map(sheet.info.poses.map((k, i) => [k, i])), at = (k: string) => { const i = index.get(k); if (i === undefined) throw new Error(`chưa vẽ pose "${k}"`); return i; };
    const clip = (c: NamedClip): Clip => ({ poses: c.poses.map(at), ...(c.each && { each: c.each }), ...(c.out && { out: c.out.map(at) }) });
    const map = <K extends string, A, B>(o: Readonly<Record<K, A>>, f: (a: A) => B) => Object.fromEntries(Object.entries<A>(o).map(([k, v]) => [k, f(v)])) as Record<K, B>;
    const [vx, vy, vs] = src.portrait.view, face = drawPose(src.rig, src.portrait.pose), portrait = (svg: string) => render(svg, PORTRAIT, PORTRAIT, `${vx} ${vy} ${vs} ${vs}`).asPng();
    return { ...sheet, px, portrait: portrait(face), portraitP2: portrait(recolor(face, src.p2)), art: { ...sheet.info, actions: map(named.actions, clip),
      moves: map(named.moves, (m) => ({ startup: clip(m.startup), active: clip(m.active), recovery: clip(m.recovery), ...(m.hold && { hold: clip(m.hold) }), ...(m.victim && { victim: m.victim }), ...(m.hit && { hit: clip(m.hit) }) })) } };
  }
  throw new Error('quá nhiều dáng chính cho một ảnh');
}

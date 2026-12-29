// node tools/art/pictures/import.ts [bộ hình...]: art-input/*.png -> ảnh nhân vật cho game + <bộ>.cuts.json.
// Chạy tay mỗi khi đổi ảnh gốc hoặc `<bộ>.look.ts`, vì ảnh gốc không nằm trên GitHub. Cần Chrome để thu nhỏ và nén webp.
// Trang đầu là sprites.webp, hết chỗ thì sang page1.webp, page2.webp; bản có đuôi -p2 là màu của người 2.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import type { Page } from 'playwright';
import { grid, keyGreen, lift, pieces } from '../cutout.ts';
import type { Piece, Pixels } from '../cutout.ts';
import { decode } from '../sheet.ts';
import { PX } from './art.ts';
import type { Cuts } from './art.ts';
import { FIRST, GRID } from './look.ts';
import type { Look } from './look.ts';
import { loadLook, setIds } from './sets.ts';
import type { SetId } from './sets.ts';

const root = fileURLToPath(new URL('../../../', import.meta.url)), from = process.env.ART_INPUT ?? `${root}art-input`, only = process.argv.slice(2) as SetId[], SIDE = 4096;
for (const id of only) if (!setIds.includes(id)) throw new Error(`không có bộ "${id}", chọn: ${setIds.join(', ')}`);
const b64 = (p: Uint8Array) => Buffer.from(p.buffer, p.byteOffset, p.byteLength).toString('base64');
/** giữa hai bàn chân: trung bình mép trái, mép phải của dải thấp nhất */
function feet(p: Pixels): number {
  let l = p.width, r = 0; for (let y = Math.trunc(p.height * 0.93); y < p.height; y++) for (let x = 0; x < p.width; x++) if (p.pixels[(y * p.width + x) * 4 + 3]! > 150) { l = Math.min(l, x); r = Math.max(r, x); }
  return (l + r) / 2 / p.width;
}
interface Cut { name: string; /** cùng mảnh, cùng cách cắt thì dùng chung chỗ trong ảnh */ same: string; data: string; W: number; H: number; w: number; h: number; flip: boolean; ox: number; oy: number }
/** Cắt mọi dáng của một bộ, và ảnh chân dung nếu có. */
function cutAll(id: SetId, look: Look): { poses: Cut[]; face: Pixels | null } {
  interface Opened { img: Pixels; list: Piece[]; label: Int32Array; ground: number[]; row: number[] }
  const sheets = new Map<string, Opened>();
  const open = (n: string, lattice: boolean): Opened => {
    let s = sheets.get(n); if (s) return s;
    const raw = decode(readFileSync(`${from}/${n}.png`)), img = keyGreen(raw, look.edge);
    try { s = { img, ...(lattice ? grid(img, GRID.cols, GRID.rows) : { ...pieces(img, raw.width * raw.height * 0.002), ground: [], row: [] }) }; } catch (e) { throw new Error(`${n}: ${(e as Error).message}`, { cause: e }); }
    if (lattice && s.list.length !== GRID.cols * GRID.rows) console.warn(`${id}: ${n} có ${s.list.length} người, số mảnh đếm theo từng hàng`);
    s.list.forEach((q, i) => { if (lattice && (q.l <= 1 || q.t <= 1 || q.r >= img.width - 1 || q.b >= img.height - 1)) console.warn(`${id}: ${n} mảnh ${i} chạm mép ảnh, có thể bị cắt`); });
    sheets.set(n, s); return s;
  };
  const cut = (n: string, i: number, lattice = GRID.name.test(n)) => { const { img, list, label, ground, row } = open(n, lattice), q = list[i]; if (!q) throw new Error(`${n} không có mảnh ${i}`); return { p: lift(img, label, q), up: lattice ? ground[row[i]!]! - q.b : 0 }; };
  const poses = Object.entries(look.poses).map(([name, [n, i, px, take]]) => {
    const { p, up } = cut(n, i), k = PX / px, x = take?.x ?? feet(p), w = Math.ceil(p.width * k), h = Math.ceil(p.height * k);
    return { name, same: JSON.stringify([n, i, px, take ?? {}]), data: b64(p.pixels), W: p.width, H: p.height, w, h, flip: !!take?.flip, ox: Math.round((take?.flip && take.x === undefined ? 1 - x : x) * w), oy: h - Math.round(3 * k) + (take?.air ? Math.round(up * k) : 0) };
  });
  return { poses, face: look.portrait ? cut(look.portrait.sheet, look.portrait.piece ?? 0, look.portrait.piece !== undefined).p : null };
}
/** Xếp kệ, hình cao trước. Hình của dáng đứng và ăn mừng luôn vào trang đầu. */
function arrange(id: SetId, poses: readonly Cut[], tall: number): { spot: Map<string, readonly [x: number, y: number, page: number]>; heights: number[] } {
  const spot = new Map<string, readonly [number, number, number]>(), pages: { height: number; shelves: { y: number; h: number; x: number }[] }[] = [], done = new Map<string, readonly [number, number, number]>(), first = (p: Cut) => (FIRST.test(p.name) ? 0 : 1);
  for (const p of [...poses].sort((a, b) => first(a) - first(b) || b.h - a.h)) {
    const twin = done.get(p.same); if (twin) { spot.set(p.name, twin); continue; }
    const w = p.w + 2, h = p.h + 2; if (w > SIDE || h > SIDE) throw new Error(`${id}: ${p.name} to quá, ${w}x${h}`);
    for (let n = 0; ; n++) {
      const page = (pages[n] ??= { height: 0, shelves: [] }); let shelf = page.shelves.filter((s) => s.h >= h && s.x + w <= SIDE).sort((a, b) => a.h - b.h)[0];
      if (!shelf) { if (page.height + h > tall) continue; shelf = { y: page.height, h, x: 0 }; page.shelves.push(shelf); page.height += h; }
      const at = [shelf.x + 1, shelf.y + 1, n] as const; spot.set(p.name, at); done.set(p.same, at); shelf.x += w; break;
    }
  }
  if (poses.some((p) => !first(p) && spot.get(p.name)![2])) throw new Error(`${id}: dáng đứng và ăn mừng không vừa trang đầu`);
  return { spot, heights: pages.map((p) => p.height) };
}
/** Vẽ một trang rồi nén: [bản thường, bản đổi màu]. */
async function paint(page: Page, look: Look, poses: readonly Cut[], at: (p: Cut) => readonly [number, number], height: number): Promise<[string, string]> {
  // gửi từng dáng: gộp một lần thì quá nặng, Chrome tự đóng trang
  await page.setContent(`<canvas id="sheet" width="${SIDE}" height="${height}"></canvas>`);
  for (const p of poses) await page.evaluate(({ p, at }) => {
    const s = atob(p.data), u = new Uint8ClampedArray(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    const c = document.createElement('canvas'); c.width = p.W; c.height = p.H; c.getContext('2d')!.putImageData(new ImageData(u, p.W, p.H), 0, 0);
    const x = document.querySelector<HTMLCanvasElement>('#sheet')!.getContext('2d', { willReadFrequently: true })!; x.imageSmoothingQuality = 'high';
    x.save(); x.translate(at[0] + (p.flip ? p.w : 0), at[1]); if (p.flip) x.scale(-1, 1); x.drawImage(c, 0, 0, p.w, p.h); x.restore();
  }, { p, at: at(p) });
  return encode(page, look);
}
/** Nén canvas #sheet, cùng bản đổi màu của người 2. */
const encode = (page: Page, look: Look): Promise<[string, string]> => page.evaluate(({ tint, tone }) => {
  const c = document.querySelector<HTMLCanvasElement>('#sheet')!, d = document.createElement('canvas'); d.width = c.width; d.height = c.height;
  const from = c.getContext('2d', { willReadFrequently: true })!;
  const repaint = (how: string, to: CanvasRenderingContext2D, im: ImageData) => {
    const f = new Function(`return (${how})`)() as (r: number, g: number, b: number) => readonly number[], a = im.data;
    for (let i = 0; i < a.length; i += 4) if (a[i + 3]) { const [r, g, b] = f(a[i]!, a[i + 1]!, a[i + 2]!); a[i] = r!; a[i + 1] = g!; a[i + 2] = b!; }
    to.putImageData(im, 0, 0);
  };
  const raw = () => from.getImageData(0, 0, c.width, c.height); repaint(tint, d.getContext('2d')!, raw()); if (tone) repaint(tone, from, raw());
  const pack = (x: HTMLCanvasElement) => x.toDataURL('image/webp', 0.85).split(',')[1]!; return [pack(c), pack(d)] as [string, string];
}, { tint: look.p2.toString(), tone: look.p1?.toString() ?? '' });
async function portrait(page: Page, look: Look, face: Pixels, view: NonNullable<Look['portrait']>): Promise<[string, string]> {
  await page.setContent('<canvas id="sheet" width="720" height="720"></canvas>');
  await page.evaluate(({ data, W, H, view }) => {
    const s = atob(data), u = new Uint8ClampedArray(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d')!.putImageData(new ImageData(u, W, H), 0, 0);
    const N = 720, z = N / (view.size * H), y = document.querySelector<HTMLCanvasElement>('#sheet')!.getContext('2d', { willReadFrequently: true })!; y.imageSmoothingQuality = 'high';
    y.drawImage(c, N / 2 - view.x * W * z, view.y * N + N * 0.03, W * z, H * z);
  }, { data: b64(face.pixels), W: face.width, H: face.height, view });
  return encode(page, look);
}
const browser = await chromium.launch({ channel: 'chrome' });
for (const id of only.length ? only : setIds) {
  const look = await loadLook(id), { poses, face } = cutAll(id, look), { spot, heights } = arrange(id, poses, look.tall ?? SIDE), dir = `${root}apps/web/src/art/${id}`, page = await browser.newPage(), sizes: string[] = [];
  mkdirSync(dir, { recursive: true }); for (const f of readdirSync(dir)) if (/^page\d+/.test(f)) rmSync(`${dir}/${f}`);
  const save = (name: string, [one, two]: readonly [string, string]) => { writeFileSync(`${dir}/${name}.webp`, Buffer.from(one, 'base64')); writeFileSync(`${dir}/${name}-p2.webp`, Buffer.from(two, 'base64')); sizes.push(`${name} ${Math.round((one.length * 0.75) / 1024)} + ${Math.round((two.length * 0.75) / 1024)} KB`); };
  for (const [n, height] of heights.entries()) save(n ? `page${n}` : 'sprites', await paint(page, look, poses.filter((p) => spot.get(p.name)![2] === n), (p) => [spot.get(p.name)![0], spot.get(p.name)![1]], height));
  if (face && look.portrait) save('portrait', await portrait(page, look, face, look.portrait));
  const cuts: Cuts = Object.fromEntries(poses.map((p) => { const [x, y, n] = spot.get(p.name)!; return [p.name, [x, y, p.w, p.h, p.ox, p.oy, ...(n ? [n] : [])]]; }));
  writeFileSync(`${root}tools/art/pictures/${id}.cuts.json`, '{\n' + Object.entries(cuts).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
  console.log(id, `${poses.length} dáng, ${heights.length} trang cao ${heights.join(' + ')}`, sizes.join(', ')); await page.close();
}
await browser.close();

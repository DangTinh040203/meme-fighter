// node tools/art/pictures/import.ts [doge|gigachad]: art-input/*.png -> ảnh nhân vật cho game + cuts/<tên>.json.
// Chạy tay mỗi khi đổi ảnh gốc hoặc list.ts, vì ảnh gốc không nằm trên GitHub. Cần Chrome để thu nhỏ và nén webp.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import type { CharacterId } from '@meme/sim';
import { keyGreen, lift, pieces } from '../cutout.ts';
import type { Pixels } from '../cutout.ts';
import { decode } from '../sheet.ts';
import { PX } from './art.ts';
import type { Cuts } from './art.ts';
import { looks } from './list.ts';

const root = fileURLToPath(new URL('../../../', import.meta.url)), from = process.env.ART_INPUT ?? `${root}art-input`, only = process.argv.slice(2) as CharacterId[];
const b64 = (p: Uint8Array) => Buffer.from(p.buffer, p.byteOffset, p.byteLength).toString('base64');
/** giữa hai bàn chân: trung bình mép trái, mép phải của dải thấp nhất */
function feet(p: Pixels): number {
  let l = p.width, r = 0; for (let y = Math.trunc(p.height * 0.93); y < p.height; y++) for (let x = 0; x < p.width; x++) if (p.pixels[(y * p.width + x) * 4 + 3]! > 150) { l = Math.min(l, x); r = Math.max(r, x); }
  return (l + r) / 2 / p.width;
}
const browser = await chromium.launch({ channel: 'chrome' });
await Promise.all((Object.keys(looks) as CharacterId[]).filter((id) => !only.length || only.includes(id)).map(async (id) => {
  const look = looks[id], page = await browser.newPage(), sheets = new Map<string, { img: Pixels; at: ReturnType<typeof pieces> }>();
  const open = (n: string) => { let s = sheets.get(n); if (!s) { const raw = decode(readFileSync(`${from}/${n}.png`)), img = keyGreen(raw); s = { img, at: pieces(img, raw.width * raw.height * 0.002) }; sheets.set(n, s); } return s; };
  const cut = (n: string, i: number) => { const { img, at } = open(n), q = at.list[i]; if (!q) throw new Error(`${n} không có mảnh ${i}`); return lift(img, at.label, q); };
  const poses = Object.entries(look.poses).map(([name, [n, i, px, take]]) => {
    const p = cut(n, i), k = PX / px, x = take?.x ?? feet(p), w = Math.ceil(p.width * k), h = Math.ceil(p.height * k);
    return { name, data: b64(p.pixels), W: p.width, H: p.height, w, h, flip: !!take?.flip, ox: Math.round((take?.flip && take.x === undefined ? 1 - x : x) * w), oy: h - Math.round(3 * k) };
  });
  const order = [...poses].sort((a, b) => b.h - a.h), side = 4096, spot = new Map<string, [number, number]>(); let X = 0, Y = 0, row = 0;
  for (const p of order) { if (X + p.w + 2 > side) { X = 0; Y += row; row = 0; } spot.set(p.name, [X + 1, Y + 1]); X += p.w + 2; row = Math.max(row, p.h + 2); }
  const height = Y + row; if (height > 4096) throw new Error(`${id}: ảnh cao ${height} px`);
  // gửi từng dáng: gộp một lần thì quá nặng, Chrome tự đóng trang
  await page.setContent(`<canvas id="sheet" width="${side}" height="${height}"></canvas>`);
  for (const p of poses) await page.evaluate(({ p, at }) => {
    const s = atob(p.data), u = new Uint8ClampedArray(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    const c = document.createElement('canvas'); c.width = p.W; c.height = p.H; c.getContext('2d')!.putImageData(new ImageData(u, p.W, p.H), 0, 0);
    const x = document.querySelector<HTMLCanvasElement>('#sheet')!.getContext('2d', { willReadFrequently: true })!; x.imageSmoothingQuality = 'high';
    x.save(); x.translate(at[0] + (p.flip ? p.w : 0), at[1]); if (p.flip) x.scale(-1, 1); x.drawImage(c, 0, 0, p.w, p.h); x.restore();
  }, { p, at: spot.get(p.name)! });
  const face = cut(look.portrait.sheet, 0), out = await page.evaluate(({ id, face, view }) => {
    const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true })!; x.imageSmoothingQuality = 'high'; return [c, x] as const; };
    const load = (data: string, W: number, H: number) => { const s = atob(data), u = new Uint8ClampedArray(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); const [c, x] = canvas(W, H); x.putImageData(new ImageData(u, W, H), 0, 0); return c; };
    const sheet = document.querySelector<HTMLCanvasElement>('#sheet')!;
    const N = 720, [port, y] = canvas(N, N), z = N / (view.size * face.H); y.drawImage(load(face.data, face.W, face.H), N / 2 - view.x * face.W * z, view.y * N + N * 0.03, face.W * z, face.H * z);
    /** Màu của người 2: Doge lông đen quần xanh; Gigachad áo đỏ quần đen. */
    const second = (c: HTMLCanvasElement) => {
      const [d, q] = canvas(c.width, c.height); q.drawImage(c, 0, 0); const im = q.getImageData(0, 0, c.width, c.height), a = im.data;
      for (let i = 0; i < a.length; i += 4) {
        if (!a[i + 3]) continue; const r = a[i]!, g = a[i + 1]!, b = a[i + 2]!, max = Math.max(r, g, b), min = Math.min(r, g, b), sat = max ? (max - min) / max : 0;
        if (id === 'locksmith') { // áo xám than và mũ thành đỏ rượu, đồ đỏ thành xanh, da giữ nguyên
          if (sat > 0.6 && r > g * 2 && r > b * 1.8) { a[i] = b; a[i + 1] = r * 0.45; a[i + 2] = r; }
          else if (b >= r && sat > 0.08 && max > 38 && max < 120) { a[i] = Math.min(255, max * 1.55); a[i + 1] = min * 0.55; a[i + 2] = max * 0.62; }
          continue;
        }
        if (id === 'gigachad') { // áo xanh và giày đỏ đổi màu cho nhau, quần bò thành đen, da và tóc giữ nguyên
          if (b > r * 1.15 && b >= g) { const k = Math.min(1, Math.max(0, (sat - 0.5) / 0.2)), l = (0.3 * r + 0.59 * g + 0.11 * b) * 0.55; a[i] = l + (b - l) * k; a[i + 1] = l + (r * 0.9 - l) * k; a[i + 2] = l * 1.1 + (r - l * 1.1) * k; }
          else if (sat > 0.72 && r > g * 2.6 && r > b * 2 && r > 110) { a[i] = b; a[i + 1] = r * 0.42; a[i + 2] = r; }
          continue;
        }
        if (sat > 0.6 && r > g * 1.9 && r > b * 1.7) { a[i] = b * 0.8; a[i + 1] = (g + r) * 0.38; a[i + 2] = Math.min(255, r * 1.1); continue; } // đồ đỏ thành xanh
        if (b > r * 1.4 && sat > 0.45) { a[i] = b; a[i + 1] = g * 0.6; a[i + 2] = r; continue; }
        const warm = Math.min(1, Math.max(0, (sat - 0.18) / 0.22)), l = 0.3 * r + 0.59 * g + 0.11 * b, dark = l * 0.42; // lông vàng thành đen, chỗ kem giữ sáng
        a[i] = r + (dark * 1.02 - r) * warm; a[i + 1] = g + (dark - g) * warm; a[i + 2] = b + (dark * 1.1 - b) * warm;
      }
      q.putImageData(im, 0, 0); return d;
    };
    const pack = (c: HTMLCanvasElement) => c.toDataURL('image/webp', 0.85).split(',')[1]!;
    return { 'sprites.webp': pack(sheet), 'sprites-p2.webp': pack(second(sheet)), 'portrait.webp': pack(port), 'portrait-p2.webp': pack(second(port)) };
  }, { id, view: look.portrait, face: { data: b64(face.pixels), W: face.width, H: face.height } });
  for (const [name, data] of Object.entries(out)) writeFileSync(`${root}apps/web/src/art/${id}/${name}`, Buffer.from(data, 'base64'));
  const cuts: Cuts = Object.fromEntries(poses.map((p) => [p.name, [...spot.get(p.name)!, p.w, p.h, p.ox, p.oy]]));
  writeFileSync(`${root}tools/art/pictures/${id}.cuts.json`, '{\n' + Object.entries(cuts).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
  console.log(id, `${poses.length} dáng, ${side}x${height}`, Object.entries(out).map(([k, v]) => `${k} ${Math.round(v.length * 0.75 / 1024)} KB`).join(', '));
}));
await browser.close();

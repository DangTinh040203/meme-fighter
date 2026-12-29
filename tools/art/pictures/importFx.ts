// node tools/art/pictures/importFx.ts: art-input/fx-*.png + hình phẳng của fx.ts -> apps/web/src/art/fx/{sprites.webp,sheet.json}. Chạy tay, cần Chrome.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { poses, rig } from '../fx.ts';
import { drawPose } from '../rig.ts';
import { decode, measure, render } from '../sheet.ts';
import { FRAMES, flat, painted } from './effects.ts';

const PX = 3, root = fileURLToPath(new URL('../../../', import.meta.url)), from = process.env.ART_INPUT ?? `${root}art-input`, b64 = (p: Uint8Array) => Buffer.from(p.buffer, p.byteOffset, p.byteLength).toString('base64');
/** l, t: mép trái, mép trên so với gốc toạ độ, px ảnh */
interface Item { name: string; data: string; W: number; H: number; w: number; h: number; l: number; t: number }
const items: Item[] = [];
for (const [name, sheet, wide, origin, fix] of painted) {
  const file = `${from}/${sheet}.png`; if (!existsSync(file)) throw new Error(`chưa có ${sheet}`);
  const { width, height, pixels } = decode(readFileSync(file)), cw = Math.trunc(width / 3), ch = Math.trunc(height / (fix?.rows ?? 2)), k = (wide * PX) / cw;
  const cells = Array.from({ length: FRAMES }, (_, i) => {
    const X = (i % 3) * cw, Y = Math.trunc(i / 3) * ch; let l = cw, t = ch, r = 0, b = 0; const out = new Uint8Array(cw * ch * 4);
    for (let y = 0; y < ch * (fix?.until ?? 1); y++) for (let x = 0; x < cw; x++) {
      const s = ((Y + y) * width + X + (fix?.flip ? cw - 1 - x : x)) * 4, a = Math.max(pixels[s]!, pixels[s + 1]!, pixels[s + 2]!); if (a < 14) continue; // nền đen: sáng bao nhiêu thì đục bấy nhiêu
      const o = (y * cw + x) * 4, z = Math.min(255, Math.round((a - 13) * 1.12)); for (const c of [0, 1, 2]) out[o + c] = Math.min(255, Math.round((pixels[s + c]! * 255) / a)); out[o + 3] = z;
      if (z > 24) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
    }
    return r ? { out, l, t, r, b } : { out, l: 0, t: 0, r: 4, b: 4 };
  });
  const oy = origin === 'center' ? ch / 2 : origin === 'bottom' ? Math.max(...cells.map((c) => c.b)) : Math.min(...cells.map((c) => c.t));
  cells.forEach((c, i) => {
    const W = c.r - c.l, H = c.b - c.t, data = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) data.set(c.out.subarray(((c.t + y) * cw + c.l) * 4, ((c.t + y) * cw + c.r) * 4), y * W * 4);
    items.push({ name: `${name}${i + 1}`, data: b64(data), W, H, w: Math.ceil(W * k), h: Math.ceil(H * k), l: Math.round((c.l - cw / 2) * k), t: Math.round((c.t - oy) * k) });
  });
}
for (const name of flat) {
  const b = measure(rig, poses[name]!), l = Math.floor(b.left) - 1, t = Math.floor(-b.top) - 1, w = Math.ceil(b.right) + 1 - l, h = Math.ceil(-b.bottom) + 1 - t, img = render(drawPose(rig, poses[name]!), w * PX, h * PX, `${l} ${t} ${w} ${h}`), p = decode(img.asPng());
  const px = new Uint8Array(p.pixels); for (let i = 0; i < px.length; i += 4) { const a = px[i + 3]!; if (a && a < 255) for (const c of [0, 1, 2]) px[i + c] = Math.min(255, Math.round((px[i + c]! * 255) / a)); }
  items.push({ name, data: b64(px), W: w * PX, H: h * PX, w: w * PX, h: h * PX, l: l * PX, t: t * PX });
}
const side = 2048, spot = new Map<string, readonly [number, number]>(); let x = 0, y = 0, row = 0;
for (const i of [...items].sort((a, b) => b.h - a.h)) { if (x + i.w + 2 > side) { x = 0; y += row; row = 0; } spot.set(i.name, [x + 1, y + 1]); x += i.w + 2; row = Math.max(row, i.h + 2); }
const height = y + row; if (height > 4096) throw new Error(`ảnh hiệu ứng cao ${height} px`);
const browser = await chromium.launch({ channel: 'chrome' }), page = await browser.newPage();
// gửi từng hình: gộp một lần thì quá nặng, Chrome tự đóng trang
await page.setContent(`<canvas id="sheet" width="${side}" height="${height}"></canvas>`);
for (const i of items) await page.evaluate(({ i, at }) => {
  const g = document.querySelector<HTMLCanvasElement>('#sheet')!.getContext('2d')!, s = atob(i.data), u = new Uint8ClampedArray(s.length); for (let k = 0; k < s.length; k++) u[k] = s.charCodeAt(k);
  const c = document.createElement('canvas'); c.width = i.W; c.height = i.H; c.getContext('2d')!.putImageData(new ImageData(u, i.W, i.H), 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(c, at[0], at[1], i.w, i.h);
}, { i, at: spot.get(i.name)! });
const webp = await page.evaluate(() => document.querySelector<HTMLCanvasElement>('#sheet')!.toDataURL('image/webp', 0.88).split(',')[1]!);
await browser.close();
const cx = 4 - Math.min(...items.map((i) => i.l)), cy = 4 - Math.min(...items.map((i) => i.t));
writeFileSync(`${root}apps/web/src/art/fx/sprites.webp`, Buffer.from(webp, 'base64'));
writeFileSync(`${root}apps/web/src/art/fx/sheet.json`, JSON.stringify({ scale: PX, cell: { w: cx + 4 + Math.max(...items.map((i) => i.l + i.w)), h: cy + 4 + Math.max(...items.map((i) => i.t + i.h)), x: cx, y: cy }, poses: items.map((i) => i.name), frames: items.map((i) => [...spot.get(i.name)!, i.w, i.h, i.l + cx, i.t + cy]) }) + '\n');
console.log(`${items.length} hình, ${side}x${height}, ${Math.round((webp.length * 0.75) / 1024)} KB`);

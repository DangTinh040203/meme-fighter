// node tools/art/pictures/importFx.ts: art-input/fx-*.png + hình phẳng của fx.ts -> apps/web/src/art/fx/{sprites.webp,sheet.json}.
// node tools/art/pictures/importFx.ts more: hiệu ứng của mèo xoay và của các sân -> more.webp, more.json.
// node tools/art/pictures/importFx.ts arena: cột lửa, sương, xe, đèn lồng, băng chuyền của các sân -> arena.webp, arena.json.
// node tools/art/pictures/importFx.ts doge|gigachad|locksmith|oiia|cocky: hiệu ứng riêng của một người, khai trong fx/<tên>.ts -> <tên>.webp, <tên>.json.
// node tools/art/pictures/importFx.ts super: hiệu ứng khổng lồ -> super.webp, super.json, và art-input/sc-*.png -> apps/web/src/art/scenes/*.webp. Chạy tay, cần Chrome.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { poses, rig } from '../fx.ts';
import { drawPose } from '../rig.ts';
import { grid, keyGreen, lift } from '../cutout.ts';
import { decode, measure, render } from '../sheet.ts';
import { FRAMES, arenaFx, arenaProps, arenaStrips, drawn, gild, huge, painted, props, swirls } from './effects.ts';
import type { Sheet } from './effects.ts';

const big = process.argv[2] === 'super', more = process.argv[2] === 'more', arena = process.argv[2] === 'arena', hero = ['doge', 'gigachad', 'locksmith', 'oiia', 'cocky'].find((id) => id === process.argv[2]), PX = big ? 2 : 3, root = fileURLToPath(new URL('../../../', import.meta.url)), from = process.env.ART_INPUT ?? `${root}art-input`, b64 = (p: Uint8Array) => Buffer.from(p.buffer, p.byteOffset, p.byteLength).toString('base64');
/** l, t: mép trái, mép trên so với gốc toạ độ, px ảnh */
interface Item { name: string; data: string; W: number; H: number; w: number; h: number; l: number; t: number }
/** Vạch sàn mà máy vẽ kẻ suốt bề ngang tấm ảnh: hàng đầu tiên sáng ở cả chín phần mười bề ngang, tính trong hàng ô bắt đầu từ `top`. Không có thì trả cả chiều cao ô. */
const lineOf = (pixels: Uint8Array, width: number, top: number, ch: number): number => {
  for (let y = Math.trunc(ch * 0.5); y < ch; y++) { let lit = 0; for (let x = 0; x < width; x += 2) if (pixels[((top + y) * width + x) * 4]! > 110) lit++; if (lit > width * 0.42) return Math.max(1, y - 2); }
  return ch;
};
const items: Item[] = [], mine = hero ? ((await import(`./fx/${hero}.ts`)) as { sheets: readonly Sheet[]; quality?: number }) : null, own: readonly Sheet[] = mine?.sheets ?? [];
for (const [name, sheet, wide, origin, fix] of hero ? own : big ? huge : more ? swirls : arena ? arenaFx : painted) {
  const file = `${from}/${sheet}.png`; if (!existsSync(file)) throw new Error(`chưa có ${sheet}`);
  const { width, height, pixels } = decode(readFileSync(file)), cols = fix?.cols ?? 3, cw = Math.trunc(width / cols), ch = Math.trunc(height / (fix?.rows ?? 2)), k = (wide * PX) / cw;
  const lines = Array.from({ length: fix?.rows ?? 2 }, (_, row) => row).map((row) => (fix?.line ? lineOf(pixels, width, row * ch, ch) : ch));
  const cells = Array.from({ length: fix?.take ?? FRAMES }, (_, i) => {
    const cell = fix?.cells?.[i] ?? i, X = (cell % cols) * cw, Y = Math.trunc(cell / cols) * ch; let l = cw, t = ch, r = 0, b = 0; const out = new Uint8Array(cw * ch * 4);
    for (let y = 0; y < Math.min(ch * (fix?.until ?? 1), lines[Math.trunc(cell / cols)] ?? ch); y++) for (let x = 0; x < cw; x++) {
      const trim = fix?.trim ? Math.min(1, (Math.min(x, y, cw - 1 - x, ch - 1 - y) - fix.trim) / (cw * 0.09)) : 1; if (trim <= 0) continue;
      const s = ((Y + y) * width + X + (fix?.flip ? cw - 1 - x : x)) * 4, a = Math.max(pixels[s]!, pixels[s + 1]!, pixels[s + 2]!); if (a < 14 || (fix?.edge && Math.min(x, y, cw - 1 - x, ch - 1 - y) < cw * fix.edge) || (fix?.clean && a - Math.min(pixels[s]!, pixels[s + 1]!, pixels[s + 2]!) < 32)) continue; // nền đen: sáng bao nhiêu thì đục bấy nhiêu
      const low = fix?.dim ?? (fix?.crisp && i > 2 ? fix.crisp : 13); if (a <= low) continue;
      const o = (y * cw + x) * 4, z = Math.round(Math.min(255, ((a - low) * 271) / (255 - low)) * trim * (fix?.edge ? Math.min(1, (Math.min(y, cw - 1 - x, ch - 1 - y) - cw * fix.edge) / (cw * 0.06)) : 1) * (fix?.tall ? Math.min(1, y / (ch * 0.16)) : 1) * (fix?.fade ? Math.min(1, Math.min(x, cw - 1 - x) / (cw * 0.12)) : fix?.round ? Math.max(0, Math.min(1, (0.5 - Math.hypot(x - cw / 2, y - ch / 2) / cw) / 0.09)) : 1)); for (const c of [0, 1, 2]) out[o + c] = Math.min(255, Math.round((pixels[s + c]! * 255) / a)); out[o + 3] = z; if (fix?.solid) { const low = Math.min(pixels[s]!, pixels[s + 1]!, pixels[s + 2]!), g = 1 + 0.45 * Math.min(1, Math.max(0, (a - 80) / 60)) * Math.max(0, 1 - ((a - low) / a) * 3); out[o + 3] = Math.min(255, Math.round(z * g)); for (const c of [0, 1, 2]) out[o + c] = Math.round(out[o + c]! * Math.max(a / 255, 1 / g)); } if (fix?.deep) { const v = Math.min(1, Math.max(0, 1 - out[o]! / 235) * 2.2); out[o] = Math.round(out[o]! * (1 - 0.62 * v)); out[o + 1] = Math.round(out[o + 1]! * (1 - 0.2 * v)); } if (fix?.gold) out.set(gild(out[o]!, out[o + 1]!, out[o + 2]!), o);
      if (z > 24) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
    }
    return r ? { out, l, t, r, b: fix?.line ? lines[Math.trunc(cell / cols)]! : b } : { out, l: 0, t: 0, r: 4, b: 4 };
  });
  const floor = (c: { b: number }) => (fix?.line ? c.b : oy);
  const oy = origin === 'center' ? ch / 2 : origin === 'bottom' ? Math.max(...cells.map((c) => c.b)) : Math.min(...cells.map((c) => c.t));
  cells.forEach((c, i) => {
    const W = c.r - c.l, H = c.b - c.t, data = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) data.set(c.out.subarray(((c.t + y) * cw + c.l) * 4, ((c.t + y) * cw + c.r) * 4), y * W * 4);
    items.push({ name: `${name}${i + 1}`, data: b64(data), W, H, w: Math.ceil(W * k), h: Math.ceil(H * k), l: Math.round((c.l - cw / 2) * k), t: Math.round((c.t - floor(c)) * k) });
  });
}
for (const name of big || more || arena || hero ? [] : drawn) {
  const b = measure(rig, poses[name]!), l = Math.floor(b.left) - 1, t = Math.floor(-b.top) - 1, w = Math.ceil(b.right) + 1 - l, h = Math.ceil(-b.bottom) + 1 - t, img = render(drawPose(rig, poses[name]!), w * PX, h * PX, `${l} ${t} ${w} ${h}`), p = decode(img.asPng());
  const px = new Uint8Array(p.pixels); for (let i = 0; i < px.length; i += 4) { const a = px[i + 3]!; if (a && a < 255) for (const c of [0, 1, 2]) px[i + c] = Math.min(255, Math.round((px[i + c]! * 255) / a)); }
  items.push({ name, data: b64(px), W: w * PX, H: h * PX, w: w * PX, h: h * PX, l: l * PX, t: t * PX });
}
for (const { sheet, px, take } of big || more || hero ? [] : arena ? arenaProps : props) {
  const img = keyGreen(decode(readFileSync(`${from}/${sheet}.png`)), 'plain'), { list, label, ground } = grid(img, 4, 2), k = PX / px;
  for (const [name, cell] of take) {
    const q = list[cell]!, p = lift(img, label, q), w = Math.ceil(p.width * k), h = Math.ceil(p.height * k);
    items.push({ name, data: b64(p.pixels), W: p.width, H: p.height, w, h, l: -Math.round(w / 2), t: Math.round((q.t - ground[Math.trunc(cell / 4)]!) * k) });
  }
}
// dải cuộn: phần thừa bên phải hoà dần vào đầu trái nên hai đầu khớp nhau; thêm 1 px logic lặp lại đầu trái để hai đoạn kê nhau không hở
for (const { name, sheet, cut, blend, wide, high } of arena ? arenaStrips : []) {
  const { width, height, pixels } = decode(readFileSync(`${from}/${sheet}.png`)), [l, t, r, b] = cut.map((v, i) => Math.round(v * (i % 2 ? height : width))) as [number, number, number, number], S = r - l, over = Math.round(S / wide), W = S + over, H = b - t, far = Math.min(Math.round(blend * width), width - r), data = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x % S, a = ((t + y) * width + l + u) * 4, mix = u < far ? 1 - u / far : 0, o = (y * W + x) * 4; for (const c of [0, 1, 2]) data[o + c] = Math.round(pixels[a + c]! * (1 - mix) + pixels[a + c + (mix ? S * 4 : 0)]! * mix); data[o + 3] = 255; }
  items.push({ name, data: b64(data), W, H, w: (wide + 1) * PX, h: high * PX, l: 0, t: 0 });
}
const side = big || more || hero ? 4096 : 2048, spot = new Map<string, readonly [number, number]>(); let x = 0, y = 0, row = 0;
for (const i of [...items].sort((a, b) => b.h - a.h)) { if (x + i.w + 2 > side) { x = 0; y += row; row = 0; } spot.set(i.name, [x + 1, y + 1]); x += i.w + 2; row = Math.max(row, i.h + 2); }
const height = y + row; if (height > 4096) throw new Error(`ảnh hiệu ứng cao ${height} px`);
const browser = await chromium.launch({ channel: 'chrome' }), page = await browser.newPage();
// gửi từng hình: gộp một lần thì quá nặng, Chrome tự đóng trang
await page.setContent(`<canvas id="sheet" width="${side}" height="${height}"></canvas>`);
for (const i of items) await page.evaluate(({ i, at }) => {
  const g = document.querySelector<HTMLCanvasElement>('#sheet')!.getContext('2d')!, s = atob(i.data), u = new Uint8ClampedArray(s.length); for (let k = 0; k < s.length; k++) u[k] = s.charCodeAt(k);
  const c = document.createElement('canvas'); c.width = i.W; c.height = i.H; c.getContext('2d')!.putImageData(new ImageData(u, i.W, i.H), 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(c, at[0], at[1], i.w, i.h);
}, { i, at: spot.get(i.name)! });
const webp = await page.evaluate((q) => document.querySelector<HTMLCanvasElement>('#sheet')!.toDataURL('image/webp', q).split(',')[1]!, mine?.quality ?? 0.86);
if (big) {
  mkdirSync(`${root}apps/web/src/art/scenes`, { recursive: true });
  for (const name of ['sky', 'space', 'moon', 'gym', 'temple', 'crater', 'catstorm', 'catorbit', 'cateyes', 'catboom', 'catcrater']) {
    const out = await page.evaluate(async (data) => { const i = new Image(); i.src = 'data:image/png;base64,' + data; await i.decode(); const c = document.createElement('canvas'); c.width = 1600; c.height = Math.round((1600 * i.height) / i.width); const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/webp', 0.84).split(',')[1]!; }, readFileSync(`${from}/sc-${name}.png`).toString('base64'));
    writeFileSync(`${root}apps/web/src/art/scenes/${name}.webp`, Buffer.from(out, 'base64')); console.log(name, `${Math.round((out.length * 0.75) / 1024)} KB`);
  }
}
await browser.close();
const cx = 4 - Math.min(...items.map((i) => i.l)), cy = 4 - Math.min(...items.map((i) => i.t));
writeFileSync(`${root}apps/web/src/art/fx/${hero ?? (big ? 'super' : more ? 'more' : arena ? 'arena' : 'sprites')}.webp`, Buffer.from(webp, 'base64'));
writeFileSync(`${root}apps/web/src/art/fx/${hero ?? (big ? 'super' : more ? 'more' : arena ? 'arena' : 'sheet')}.json`, JSON.stringify({ scale: PX, cell: { w: cx + 4 + Math.max(...items.map((i) => i.l + i.w)), h: cy + 4 + Math.max(...items.map((i) => i.t + i.h)), x: cx, y: cy }, poses: items.map((i) => i.name), frames: items.map((i) => [...spot.get(i.name)!, i.w, i.h, i.l + cx, i.t + cy]) }) + '\n');
console.log(`${items.length} hình, ${side}x${height}, ${Math.round((webp.length * 0.75) / 1024)} KB`);

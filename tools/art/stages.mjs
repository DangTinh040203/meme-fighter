// node tools/art/stages.mjs: art-input/map-*.png -> ảnh sân nén sẵn cho game (ảnh gốc không nằm trên GitHub nên bước này chạy tay)
/* global URL, console, Image, document, Buffer, process */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const root = fileURLToPath(new URL('../../', import.meta.url)), maps = { 'map-1': 'alley', 'map-2': 'gym', 'map-3': 'launchpad', 'map-4': 'rink', 'map-5': 'flood', 'map-6': 'fine' };
const from = process.env.ART_INPUT ?? `${root}art-input`, only = process.argv.slice(2); // tên sân cần làm; không ghi thì làm hết
const browser = await chromium.launch({ channel: 'chrome' }), page = await browser.newPage();
for (const [map, to] of Object.entries(maps)) {
  if (only.length && !only.includes(to)) continue;
  const src = `${from}/${map}.png`; if (!existsSync(src)) { console.log('chưa có', map); continue; }
  const data = readFileSync(src).toString('base64');
  for (const [name, w, h, q] of [[to, 1600, 900, 0.86], [`${to}-thumb`, 320, 180, 0.8]]) {
    const out = await page.evaluate(async ({ data, w, h, q }) => {
      const i = new Image(); i.src = 'data:image/png;base64,' + data; await i.decode();
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
      const z = Math.max(w / i.width, h / i.height); x.drawImage(i, (w - i.width * z) / 2, h - i.height * z, i.width * z, i.height * z);
      return c.toDataURL('image/webp', q).split(',')[1];
    }, { data, w, h, q });
    const b = Buffer.from(out, 'base64'); writeFileSync(`${root}apps/web/src/art/stages/${name}.webp`, b); console.log(name, Math.round(b.length / 1024) + ' KB');
  }
}
await browser.close();

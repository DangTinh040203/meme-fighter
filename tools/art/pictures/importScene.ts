// node tools/art/pictures/importScene.ts <tên> [<tên>...]: art-input/sc-<tên>.png -> apps/web/src/art/scenes/<tên>.webp, rộng 1600 px. Chạy tay, cần Chrome.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../../../', import.meta.url)),
  from = process.env.ART_INPUT ?? `${root}art-input`,
  names = process.argv.slice(2);
if (!names.length) throw new Error('ghi tên cảnh, ví dụ: catstorm');
const browser = await chromium.launch({ channel: 'chrome' }),
  page = await browser.newPage();
mkdirSync(`${root}apps/web/src/art/scenes`, { recursive: true });
for (const name of names) {
  const out = await page.evaluate(
    async (data) => {
      const i = new Image();
      i.src = 'data:image/png;base64,' + data;
      await i.decode();
      const c = document.createElement('canvas');
      c.width = 1600;
      c.height = Math.round((1600 * i.height) / i.width);
      const x = c.getContext('2d')!;
      x.imageSmoothingQuality = 'high';
      x.drawImage(i, 0, 0, c.width, c.height);
      return c.toDataURL('image/webp', 0.84).split(',')[1]!;
    },
    readFileSync(`${from}/sc-${name}.png`).toString('base64'),
  );
  writeFileSync(`${root}apps/web/src/art/scenes/${name}.webp`, Buffer.from(out, 'base64'));
  console.log(name, `${Math.round((out.length * 0.75) / 1024)} KB`);
}
await browser.close();

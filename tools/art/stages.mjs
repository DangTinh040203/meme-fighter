// node tools/art/stages.mjs [<tên sân>...]: art-input/vn-*.png -> ảnh sân nén sẵn cho game, kèm ảnh nhỏ cho màn chọn. Ảnh gốc và câu lệnh vẽ (`vn-jobs-*.json`) không nằm trên GitHub nên bước này chạy tay.
// launchpad.webp là sân cũ, phim của Doge còn dùng nên vẫn để đó dù không còn ở đây.
/* global URL, console, Image, document, Buffer, process */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const root = fileURLToPath(new URL('../../', import.meta.url)),
  from = process.env.ART_INPUT ?? `${root}art-input`,
  only = process.argv.slice(2);
/** `feet`: hàng (tỉ lệ chiều cao) trong tranh gốc phải nằm đúng chỗ nhân vật đứng (5/6): phần trên ép lại, phần sàn trống bên dưới giãn ra. `shade`: tối bớt khoảng giữa, sau lưng nhân vật. */
const maps = {
  alley: { src: 'vn-alley', feet: 0.872 },
  gym: { src: 'vn-gym' },
  banyan: { src: 'vn-moon2' },
  rink: { src: 'vn-rink', shade: 0.2 },
  flood: { src: 'vn-flood2' },
  fine: { src: 'vn-fine2' },
};
const browser = await chromium.launch({ channel: 'chrome' }),
  page = await browser.newPage();
for (const [to, { src, feet = 5 / 6, shade = 0 }] of Object.entries(maps)) {
  if (only.length && !only.includes(to)) continue;
  const file = `${from}/${src}.png`;
  if (!existsSync(file)) {
    console.log('chưa có', src);
    continue;
  }
  const data = readFileSync(file).toString('base64');
  for (const [name, w, h, q] of [
    [to, 1600, 900, 0.86],
    [`${to}-thumb`, 320, 180, 0.8],
  ]) {
    const out = await page.evaluate(
      async ({ data, w, h, q, feet, shade }) => {
        const i = new Image();
        i.src = 'data:image/png;base64,' + data;
        await i.decode();
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const x = c.getContext('2d');
        x.imageSmoothingQuality = 'high';
        const z = Math.max(w / i.width, h / i.height),
          left = (i.width - w / z) / 2,
          top = i.height - h / z,
          tall = h / z,
          line = Math.round((h * 5) / 6);
        x.drawImage(i, left, top, w / z, tall * feet, 0, 0, w, line);
        x.drawImage(i, left, top + tall * feet, w / z, tall * (1 - feet), 0, line, w, h - line);
        if (shade) {
          const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
          g.addColorStop(0, `rgba(18,28,58,${shade})`);
          g.addColorStop(0.55, `rgba(18,28,58,${shade * 0.85})`);
          g.addColorStop(1, 'rgba(18,28,58,0)');
          x.translate(w / 2, h * 0.72);
          x.scale(w * 0.62, h * 0.42);
          x.fillStyle = g;
          x.fillRect(-1, -1, 2, 2);
        }
        return c.toDataURL('image/webp', q).split(',')[1];
      },
      { data, w, h, q, feet, shade },
    );
    const b = Buffer.from(out, 'base64');
    writeFileSync(`${root}apps/web/src/art/stages/${name}.webp`, b);
    console.log(name, Math.round(b.length / 1024) + ' KB');
  }
}
await browser.close();

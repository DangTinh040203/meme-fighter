// node tools/art/pictures/fx/doge.recut.ts: vài tấm máy vẽ không chia đúng lưới 3x2 (thừa hình, lệch sàn). Cắt lại từng hình,
// xếp thành lưới đúng, chân cùng một sàn: art-input/fx-d3-<tên>.png -> art-input/fx-d3b-<tên>.png. Chạy tay trước importFx.ts, cần Chrome.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

/** l, t, r, b: khung cắt; x, y: điểm nằm đúng giữa ô (`center`) hoặc giữa đáy ô (`floor`). Tính bằng phần nghìn bề rộng tấm gốc. */
type Cut = readonly [l: number, t: number, r: number, b: number, x: number, y: number];
interface Recut {
  anchor: 'floor' | 'center';
  /** bề rộng và cao của một ô mới, phần nghìn bề rộng tấm gốc */
  cell: readonly [number, number];
  cuts: readonly Cut[];
}
const sheets: Readonly<Record<string, Recut>> = {
  wave: {
    anchor: 'floor',
    cell: [560, 190],
    cuts: [
      [2, 60, 325, 223, 167, 222],
      [333, 60, 660, 223, 500, 222],
      [664, 55, 995, 223, 833, 222],
      [2, 245, 490, 421, 244, 420],
      [508, 250, 995, 421, 789, 420],
      [2, 445, 490, 611, 311, 609],
    ],
  },
  slam: {
    anchor: 'floor',
    cell: [336, 222],
    cuts: [
      [60, 130, 260, 224, 167, 223],
      [334, 0, 667, 224, 500, 223],
      [667, 0, 1000, 224, 834, 223],
      [0, 446, 332, 634, 167, 633],
      [333, 446, 668, 628, 500, 626],
      [668, 446, 1000, 622, 834, 620],
    ],
  },
  liftoff: {
    anchor: 'floor',
    cell: [336, 300],
    cuts: [
      [334, 20, 667, 212, 494, 211],
      [667, 20, 1000, 212, 832, 211],
      [0, 336, 334, 640, 165, 638],
      [332, 336, 668, 640, 500, 638],
      [668, 336, 1000, 640, 838, 638],
    ],
  },
  zoom: {
    anchor: 'center',
    cell: [470, 166],
    cuts: [
      [502, 4, 1000, 166, 771, 86],
      [2, 172, 498, 334, 266, 254],
      [502, 172, 1000, 334, 771, 254],
      [2, 340, 498, 502, 266, 421],
      [2, 508, 498, 670, 266, 590],
      [502, 508, 1000, 670, 771, 590],
    ],
  },
  fists: {
    anchor: 'center',
    cell: [330, 210],
    cuts: [
      [10, 232, 322, 434, 166, 334],
      [346, 232, 660, 434, 501, 334],
      [690, 232, 1000, 434, 838, 334],
      [10, 458, 324, 660, 167, 559],
      [690, 458, 1000, 660, 838, 559],
    ],
  },
};

const root = fileURLToPath(new URL('../../../../', import.meta.url)),
  from = process.env.ART_INPUT ?? `${root}art-input`;
const browser = await chromium.launch({ channel: 'chrome' }),
  page = await browser.newPage();
for (const [name, sheet] of Object.entries(sheets)) {
  const out = await page.evaluate(
    async ({ data, sheet }) => {
      const i = new Image();
      i.src = 'data:image/png;base64,' + data;
      await i.decode();
      const k = i.width / 1000,
        W = Math.round(sheet.cell[0] * k),
        H = Math.round(sheet.cell[1] * k),
        c = document.createElement('canvas');
      [c.width, c.height] = [W * 3, H * 2];
      const g = c.getContext('2d')!;
      g.fillStyle = '#000';
      g.fillRect(0, 0, c.width, c.height);
      sheet.cuts.forEach(([l, t, r, b, x, y], n) => {
        const X = (n % 3) * W + W / 2,
          Y = Math.trunc(n / 3) * H + (sheet.anchor === 'floor' ? H - 2 : H / 2);
        g.save();
        g.beginPath();
        g.rect((n % 3) * W, Math.trunc(n / 3) * H, W, H);
        g.clip();
        g.drawImage(i, l * k, t * k, (r - l) * k, (b - t) * k, X + (l - x) * k, Y + (t - y) * k, (r - l) * k, (b - t) * k);
        g.restore();
      });
      return c.toDataURL('image/png').split(',')[1]!;
    },
    { data: readFileSync(`${from}/fx-d3-${name}.png`).toString('base64'), sheet },
  );
  writeFileSync(`${from}/fx-d3b-${name}.png`, Buffer.from(out, 'base64'));
  console.log(name);
}
await browser.close();

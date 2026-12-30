/** Tải hình cho trận. Ảnh lớn được giải nén ở luồng nền (createImageBitmap), nên vào trận không bị khựng. */
import Phaser from 'phaser';
import type { CharacterId } from '@meme/sim';
import arenaSheet from '../art/fx/arena.json' with { type: 'json' };
import arenaSprites from '../art/fx/arena.webp';
import dogeFxSheet from '../art/fx/doge.json' with { type: 'json' };
import dogeFx from '../art/fx/doge.webp';
import chadFxSheet from '../art/fx/gigachad.json' with { type: 'json' };
import chadFx from '../art/fx/gigachad.webp';
import lockFxSheet from '../art/fx/locksmith.json' with { type: 'json' };
import lockFx from '../art/fx/locksmith.webp';
import cockyFxSheet from '../art/fx/cocky.json' with { type: 'json' };
import cockyFx from '../art/fx/cocky.webp';
import catFxSheet from '../art/fx/oiia.json' with { type: 'json' };
import catFx from '../art/fx/oiia.webp';
import fxSheet from '../art/fx/sheet.json' with { type: 'json' };
import fxSprites from '../art/fx/sprites.webp';
import moreSheet from '../art/fx/more.json' with { type: 'json' };
import moreSprites from '../art/fx/more.webp';
import superSheet from '../art/fx/super.json' with { type: 'json' };
import superSprites from '../art/fx/super.webp';
import { skins } from '../characters/skins.ts';
import type { Stage } from '../stages.ts';
import type { SheetInfo } from './animation.ts';
const ownFx: Record<CharacterId, { url: string; sheet: SheetInfo }> = {
  doge: { url: dogeFx, sheet: dogeFxSheet },
  gigachad: { url: chadFx, sheet: chadFxSheet },
  locksmith: { url: lockFx, sheet: lockFxSheet },
  oiia: { url: catFx, sheet: catFxSheet },
  cocky: { url: cockyFx, sheet: cockyFxSheet },
};
interface Art {
  key: string;
  url: string;
  /** các trang sau của bộ hình; mọi trang nằm chung một texture, khung nào ở trang nào ghi trong `sheet.frames` */
  more?: readonly string[];
  sheet?: SheetInfo;
}
const extra = import.meta.glob<string>('../art/*/page*.webp', { eager: true, query: '?url', import: 'default' });
/** Trang thứ hai trở đi của một bộ hình: `art/<bộ>/page1.webp`, bản người 2 là `page1-p2.webp`. */
export function morePages(set: string, mirror: boolean): string[] {
  const list: string[] = [];
  for (let n = 1; ; n++) {
    const url = extra[`../art/${set}/page${n}${mirror ? '-p2' : ''}.webp`];
    if (!url) return list;
    list.push(url);
  }
}
/** Mọi hình một trận cần, không trùng tên. */
export function artFor(chars: readonly [CharacterId, CharacterId], stage: Stage): Art[] {
  const all: Art[] = [{ key: `map-${stage.id}`, url: stage.image }];
  chars.forEach((char, i) => {
    const mirror = i === 1 && chars[0] === char,
      key = mirror ? `${char}-p2` : char,
      skin = skins[char],
      look = skin.looks[mirror ? 1 : 0];
    all.push(
      { key, url: look.sprites, more: morePages(char, mirror), sheet: skin.art },
      { key: `${key}-portrait`, url: look.portrait },
      { key: `fx-${char}`, ...ownFx[char] },
    );
    const form = skin.form;
    if (form?.art && form.sprites)
      all.push({
        key: `${key}-form`,
        url: form.sprites[mirror ? 1 : 0],
        more: morePages(`${char}-form`, mirror),
        sheet: form.art,
      });
    if (form?.portraits) all.push({ key: `${key}-form-portrait`, url: form.portraits[mirror ? 1 : 0] });
    for (const [name, url] of Object.entries(skin.scenery)) all.push({ key: name, url });
  });
  all.push(
    { key: 'fx', url: fxSprites, sheet: fxSheet },
    { key: 'fx-super', url: superSprites, sheet: superSheet },
    { key: 'fx-more', url: moreSprites, sheet: moreSheet },
    { key: 'fx-arena', url: arenaSprites, sheet: arenaSheet },
  );
  return [...new Map(all.map((a) => [a.key, a])).values()];
}
const bitmaps = new Map<string, Promise<ImageBitmap>>();
function bitmapOf(url: string, webgl: boolean): Promise<ImageBitmap> {
  let p = bitmaps.get(url);
  if (!p) {
    // WebGL bỏ qua cờ lật và nhân alpha với ImageBitmap, nên phải làm sẵn hai việc đó ở đây
    p = fetch(url)
      .then((r) => r.blob())
      .then((b) => createImageBitmap(b, { premultiplyAlpha: 'premultiply', imageOrientation: webgl ? 'flipY' : 'from-image' }));
    p.catch(() => bitmaps.delete(url)); // mất mạng: lần sau thử lại
    bitmaps.set(url, p);
  }
  return p;
}
const isWebgl = (game: Phaser.Game): boolean => game.renderer.type === Phaser.WEBGL;
/** Bắt đầu giải nén từ lúc hiện thẻ VS. */
export function warmArt(game: Phaser.Game, list: readonly Art[]): void {
  for (const a of list)
    if (!game.textures.exists(a.key))
      for (const url of [a.url, ...(a.more ?? [])]) void bitmapOf(url, isWebgl(game)).catch(() => undefined);
}
const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
/** Đưa hình lên card đồ hoạ, mỗi khung một tấm. Bộ hình nhiều trang vẫn là một texture, nên nơi vẽ chỉ cần `setFrame`. */
export async function installArt(game: Phaser.Game, list: readonly Art[]): Promise<void> {
  warmArt(game, list);
  for (const { key, url, more = [], sheet } of list) {
    if (game.textures.exists(key)) continue;
    const urls = [url, ...more],
      pages = await Promise.all(urls.map((u) => bitmapOf(u, isWebgl(game))));
    await nextFrame();
    if (game.textures.exists(key)) continue;
    const texture = game.textures.addImage(key, pages as unknown as HTMLImageElement);
    for (const u of urls) bitmaps.delete(u);
    /** Ảnh đã xếp sát nhau: khai lại từng hình kèm lề đã cắt, để mọi hình vẫn chung một gốc toạ độ là chân nhân vật. */
    sheet?.frames.forEach(([x, y, w, h, dx, dy, page = 0], i) =>
      texture?.add(i, page, x!, y!, w!, h!)?.setTrim(sheet.cell.w, sheet.cell.h, dx!, dy!, w!, h!),
    );
  }
}

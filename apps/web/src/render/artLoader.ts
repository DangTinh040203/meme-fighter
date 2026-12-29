/** Tải hình cho trận. Ảnh lớn được giải nén ở luồng nền (createImageBitmap), nên vào trận không bị khựng. */
import Phaser from 'phaser';
import type { CharacterId } from '@meme/sim';
import fxSheet from '../art/fx/sheet.json' with { type: 'json' };
import fxSprites from '../art/fx/sprites.webp';
import superSheet from '../art/fx/super.json' with { type: 'json' };
import superSprites from '../art/fx/super.webp';
import { skins } from '../characters/skins.ts';
import type { Stage } from '../stages.ts';
import type { SheetInfo } from './animation.ts';
interface Art {
  key: string;
  url: string;
  sheet?: SheetInfo;
}
/** Mọi hình một trận cần, không trùng tên. */
export function artFor(chars: readonly [CharacterId, CharacterId], stage: Stage): Art[] {
  const all: Art[] = [{ key: `stage-${stage.id}`, url: stage.image }];
  chars.forEach((char, i) => {
    const mirror = i === 1 && chars[0] === char,
      key = mirror ? `${char}-p2` : char,
      skin = skins[char],
      look = skin.looks[mirror ? 1 : 0];
    all.push({ key, url: look.sprites, sheet: skin.art }, { key: `${key}-portrait`, url: look.portrait });
    for (const [name, url] of Object.entries(skin.scenery)) all.push({ key: name, url });
  });
  all.push({ key: 'fx', url: fxSprites, sheet: fxSheet }, { key: 'fx-super', url: superSprites, sheet: superSheet });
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
  for (const a of list) if (!game.textures.exists(a.key)) void bitmapOf(a.url, isWebgl(game)).catch(() => undefined);
}
const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
/** Đưa hình lên card đồ hoạ, mỗi khung một tấm. */
export async function installArt(game: Phaser.Game, list: readonly Art[]): Promise<void> {
  warmArt(game, list);
  for (const { key, url, sheet } of list) {
    if (game.textures.exists(key)) continue;
    const bitmap = await bitmapOf(url, isWebgl(game));
    await nextFrame();
    if (game.textures.exists(key)) continue;
    const texture = game.textures.addImage(key, bitmap as unknown as HTMLImageElement);
    bitmaps.delete(url);
    /** Ảnh đã xếp sát nhau: khai lại từng hình kèm lề đã cắt, để mọi hình vẫn chung một gốc toạ độ là chân nhân vật. */
    sheet?.frames.forEach(([x, y, w, h, dx, dy], i) =>
      texture?.add(i, 0, x!, y!, w!, h!)?.setTrim(sheet.cell.w, sheet.cell.h, dx!, dy!, w!, h!),
    );
  }
}

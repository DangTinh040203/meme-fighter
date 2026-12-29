import Phaser from 'phaser';
import type { GameState, PlayerIndex } from '@meme/sim';
import fxSheet from '../art/fx/sheet.json' with { type: 'json' };
import fxSprites from '../art/fx/sprites.webp';
import superSheet from '../art/fx/super.json' with { type: 'json' };
import superSprites from '../art/fx/super.webp';
import { skins } from '../characters/skins.ts';
import type { Stage } from '../stages.ts';
import { drawnAt, lookOf, poseAt, spriteAt } from './animation.ts';
import type { SheetInfo } from './animation.ts';
import { VIEW } from './coords.ts';
import { ghostsAt, warpAt } from './motion.ts';

const arts = { doge: skins.doge.art, gigachad: skins.gigachad.art };
/** Ảnh đã xếp sát nhau: khai lại từng hình kèm lề đã cắt, để mọi hình vẫn chung một gốc toạ độ là chân nhân vật. */
const sheet = (scene: Phaser.Scene, key: string, url: string, { cell, frames }: SheetInfo) => {
  if (scene.textures.exists(key)) return;
  scene.load.image(key, url);
  scene.load.once(`filecomplete-image-${key}`, () => {
    const texture = scene.textures.get(key);
    frames.forEach(([x, y, w, h, dx, dy], i) => texture.add(i, 0, x!, y!, w!, h!)?.setTrim(cell.w, cell.h, dx!, dy!, w!, h!));
  });
};
const image = (scene: Phaser.Scene, key: string, url: string) => {
  if (!scene.textures.exists(key)) scene.load.image(key, url);
};
export function preloadArt(scene: Phaser.Scene, s: Readonly<GameState>, stage: Stage): void {
  for (const i of [0, 1] as const) {
    const key = lookOf(s, i),
      skin = skins[s.fighters[i].char],
      look = skin.looks[key.endsWith('-p2') ? 1 : 0];
    sheet(scene, key, look.sprites, skin.art);
    image(scene, `${key}-portrait`, look.portrait);
    for (const [name, url] of Object.entries(skin.scenery)) image(scene, name, url);
  }
  sheet(scene, 'fx', fxSprites, fxSheet);
  sheet(scene, 'fx-super', superSprites, superSheet);
  image(scene, `stage-${stage.id}`, stage.image);
}
export function fxFrame(name: string): number {
  const i = fxSheet.poses.indexOf(name);
  if (i < 0) throw new Error(`fx không có "${name}"`);
  return i;
}
/** px logic cho 1 px ảnh hiệu ứng */
export const FX = 1 / fxSheet.scale;
export const fxImage = (scene: Phaser.Scene): Phaser.GameObjects.Image =>
  scene.add
    .image(0, 0, 'fx', 0)
    .setOrigin(fxSheet.cell.x / fxSheet.cell.w, fxSheet.cell.y / fxSheet.cell.h)
    .setScale(FX);

/** Trận đấu với người `i` lùi lại `back` khung trong động tác của mình: để vẽ bóng của dáng cũ. */
const rewound = (s: Readonly<GameState>, i: PlayerIndex, back: number): GameState => {
  const [a, b] = s.fighters,
    f = { ...s.fighters[i], actionFrame: Math.max(1, s.fighters[i].actionFrame - back) };
  return { ...s, fighters: i === 0 ? [f, b] : [a, f] };
};
const GHOSTS = 4;
export class FighterView {
  #img: Phaser.GameObjects.Image;
  #shadow: Phaser.GameObjects.Ellipse;
  #ghosts: Phaser.GameObjects.Image[];
  #i: PlayerIndex;
  #key = '';
  set visible(on: boolean) {
    this.#img.setVisible(on);
    this.#shadow.setVisible(on);
    if (!on) for (const g of this.#ghosts) g.setVisible(false);
  }
  constructor(scene: Phaser.Scene, i: PlayerIndex) {
    this.#i = i;
    this.#shadow = scene.add.ellipse(0, VIEW.floorY, 46, 7, 0x000000, 0.28);
    this.#ghosts = Array.from({ length: GHOSTS }, () => scene.add.image(0, 0, 'fx', 0).setDepth(9.5).setVisible(false));
    this.#img = scene.add.image(0, 0, 'fx', 0);
  }
  /** `landed`: số khung từ lúc chạm đất gần nhất, để bẹp người xuống rồi nảy lại. */
  update(s: Readonly<GameState>, landed: number, slip = { x: 0, y: 0 }): void {
    const f = s.fighters[this.#i],
      art = arts[f.char],
      c = art.cell,
      px = 1 / (art.scale ?? 2),
      at = spriteAt(arts, s, this.#i),
      v = { ...at, x: at.x + slip.x, y: at.y + slip.y }, // slip: vị trí vẽ lùi lại giữa hai nhịp
      w = warpAt(s, this.#i, landed),
      d = drawnAt(art, at.frame),
      key = lookOf(s, this.#i);
    if (this.#key !== key) {
      this.#key = key;
      for (const img of [this.#img, ...this.#ghosts]) img.setTexture(key).setOrigin(c.x / c.w, c.y / c.h);
      const { color } = skins[f.char].looks[key.endsWith('-p2') ? 1 : 0];
      for (const g of this.#ghosts) g.setTintMode(Phaser.TintModes.FILL).setTint(color);
    }
    this.#img
      .setFrame(d.frame, false, false)
      .setPosition(v.x + w.dx + d.x * v.flip, VIEW.floorY - v.y + d.y)
      .setScale(v.flip * px * w.sx * d.sx, px * w.sy * d.sy)
      .setAngle(v.angle + d.angle * v.flip);
    this.#img.setTintMode(v.flash ? Phaser.TintModes.FILL : Phaser.TintModes.MULTIPLY).setTint(0xffffff);
    this.#img.setDepth(f.action === 'move' ? 11 : 10);
    const ghosts = ghostsAt(s, this.#i);
    this.#ghosts.forEach((img, k) => {
      const g = ghosts[k];
      img.setVisible(!!g);
      if (!g) return;
      const p = g.back ? drawnAt(art, poseAt(art, rewound(s, this.#i, g.back), this.#i)) : d;
      img
        .setFrame(p.frame, false, false)
        .setPosition(v.x + g.x + p.x * v.flip, VIEW.floorY - v.y - g.y + p.y)
        .setScale(v.flip * px * g.scale * p.sx, px * g.scale * p.sy)
        .setAngle(v.angle + p.angle * v.flip)
        .setAlpha(g.alpha);
    });
    this.#shadow
      .setPosition(v.x, VIEW.floorY)
      .setScale(Math.max(0.4, 1 - v.y / 200) * w.sx, 1)
      .setDepth(5);
  }
}

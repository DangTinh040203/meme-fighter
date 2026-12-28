import Phaser from 'phaser';
import type { GameState, PlayerIndex } from '@meme/sim';
import fxSheet from '../art/fx/sheet.json' with { type: 'json' };
import fxSprites from '../art/fx/sprites.png';
import stage from '../art/stage.png';
import { skins } from '../characters/skins.ts';
import { lookOf, spriteAt } from './animation.ts';
import type { SheetInfo } from './animation.ts';
import { VIEW } from './coords.ts';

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
export function preloadArt(scene: Phaser.Scene, s: Readonly<GameState>): void {
  for (const i of [0, 1] as const) {
    const key = lookOf(s, i),
      skin = skins[s.fighters[i].char],
      look = skin.looks[key.endsWith('-p2') ? 1 : 0];
    sheet(scene, key, look.sprites, skin.art);
    image(scene, `${key}-portrait`, look.portrait);
  }
  sheet(scene, 'fx', fxSprites, fxSheet);
  image(scene, 'stage', stage);
}
export function fxFrame(name: string): number {
  const i = fxSheet.poses.indexOf(name);
  if (i < 0) throw new Error(`fx không có "${name}"`);
  return i;
}
export const fxImage = (scene: Phaser.Scene): Phaser.GameObjects.Image =>
  scene.add
    .image(0, 0, 'fx', 0)
    .setOrigin(fxSheet.cell.x / fxSheet.cell.w, fxSheet.cell.y / fxSheet.cell.h)
    .setScale(0.5);

export class FighterView {
  #img: Phaser.GameObjects.Image;
  #shadow: Phaser.GameObjects.Ellipse;
  #i: PlayerIndex;
  #key = '';
  set visible(on: boolean) {
    this.#img.setVisible(on);
    this.#shadow.setVisible(on);
  }
  constructor(scene: Phaser.Scene, i: PlayerIndex) {
    this.#i = i;
    this.#shadow = scene.add.ellipse(0, VIEW.floorY, 46, 7, 0x000000, 0.28);
    this.#img = scene.add.image(0, 0, 'fx', 0);
  }
  update(s: Readonly<GameState>): void {
    const f = s.fighters[this.#i],
      c = arts[f.char].cell,
      v = spriteAt(arts, s, this.#i),
      key = lookOf(s, this.#i);
    if (this.#key !== key) {
      this.#key = key;
      this.#img.setTexture(key).setOrigin(c.x / c.w, c.y / c.h);
    }
    this.#img
      .setFrame(v.frame, false, false)
      .setPosition(v.x, VIEW.floorY - v.y)
      .setScale(v.flip * 0.5, 0.5)
      .setAngle(v.angle);
    this.#img.setTintMode(v.flash ? Phaser.TintModes.FILL : Phaser.TintModes.MULTIPLY).setTint(0xffffff);
    this.#img.setDepth(f.action === 'move' ? 11 : 10);
    this.#shadow
      .setPosition(v.x, VIEW.floorY)
      .setScale(Math.max(0.4, 1 - v.y / 200), 1)
      .setDepth(5);
  }
}

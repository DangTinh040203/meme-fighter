import Phaser from 'phaser';
import type { ArenaId } from '@meme/sim';
import { VIEW } from './coords.ts';
import { fxAt } from './fxSheets.ts';
import { SCENERY, lanternAt, mistAt, rippleAt } from './scenery.ts';
import type { Scenery } from './scenery.ts';

/** Mặt nước cắt thành từng hàng cao chừng này, px */
const ROW = 4;
/** từ đỉnh dây tới giữa thân đèn, px ở cỡ 1 */
const BODY = 26;
/** Ngay trên tranh nền, dưới mọi thứ của trận đấu; riêng nước có thêm một lớp che cổ chân. */
const DEPTH = { water: 0.5, mist: 1, lantern: 2, motes: 3, ankle: 11.4 } as const;
/** từ hàng này xuống thì nước che bàn chân */
const ANKLE = VIEW.floorY - 7;

/** Vẽ phong cảnh cử động nhẹ trên tranh nền của sân. Người chơi muốn ít chuyển động thì mọi thứ đứng yên. */
export class SceneryView {
  #look: Scenery;
  #lanterns: Phaser.GameObjects.Image[];
  #mist: Phaser.GameObjects.Image[];
  #rows: { img: Phaser.GameObjects.Image; y: number }[] = [];
  #lines: Phaser.GameObjects.Graphics;
  #glow: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, id: ArenaId) {
    this.#look = SCENERY[id];
    this.#lines = scene.add.graphics().setDepth(DEPTH.motes);
    this.#glow = scene.add
      .graphics()
      .setDepth(DEPTH.lantern - 0.1)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.#mist = (this.#look.mist ?? []).map((m) => {
      const look = fxAt(m.name);
      return scene.add
        .image(0, 0, look.texture, look.frame)
        .setOrigin(look.ox, look.oy)
        .setScale(look.px * m.size)
        .setTint(m.tint)
        .setAlpha(m.alpha)
        .setDepth(DEPTH.mist);
    });
    this.#lanterns = (this.#look.lanterns ?? []).map((l) => {
      const look = fxAt(l.name),
        img = scene.add
          .image(0, 0, look.texture, look.frame)
          .setScale(look.px * l.size)
          .setDepth(DEPTH.lantern),
        cut = img.frame; // gốc là đỉnh dây của đèn, đèn treo thì kéo gốc lên tận mép trên màn hình
      return img.setOrigin(look.ox, (cut.y - (l.rise ? 0 : l.y / img.scaleY)) / cut.realHeight);
    });
    const top = this.#look.water;
    if (top === undefined) return;
    const key = `map-${id}`,
      sheet = scene.textures.get(key).getSourceImage(),
      k = sheet.height / VIEW.height;
    for (let y = top; y < VIEW.height; y += ROW)
      for (const depth of y < ANKLE ? [DEPTH.water] : [DEPTH.water, DEPTH.ankle])
        this.#rows.push({
          y,
          img: scene.add
            .image(VIEW.width / 2, 0, key)
            .setOrigin(0.5, 0)
            .setScale((VIEW.width / sheet.width) * 1.008, 1 / k)
            .setCrop(0, y * k, sheet.width, ROW * k)
            .setDepth(depth)
            .setAlpha(depth === DEPTH.ankle ? 0.74 : 1),
        });
  }

  update(t: number, hidden: boolean, calm: boolean): void {
    const at = calm ? 0 : t,
      { lanterns = [], mist = [], motes = 0, water = 0 } = this.#look;
    for (const o of [...this.#lanterns, ...this.#mist, ...this.#rows.map((r) => r.img)]) o.setVisible(!hidden);
    this.#lines.clear();
    this.#glow.clear();
    if (hidden) return;
    this.#mist.forEach((img, i) => {
      const { x, y } = mistAt(mist[i]!, at);
      img.setPosition(x, y);
    });
    this.#lanterns.forEach((img, i) => {
      const l = lanterns[i]!,
        { x, y, angle, alpha } = lanternAt(l, i, at),
        lean = (angle * Math.PI) / 180;
      img.setPosition(x, y).setAngle(angle).setAlpha(alpha);
      // quầng sáng: tâm nằm giữa thân đèn, thở rất nhẹ
      const far = (l.rise ? 0 : l.y) + BODY * l.size,
        wide = 26 * l.size * (1 + 0.05 * Math.sin(at / 34 + i * 2));
      for (let k = 1; k <= 14; k++)
        this.#glow
          .fillStyle(l.glow, 0.022 * alpha)
          .fillCircle(x - Math.sin(lean) * far, y + Math.cos(lean) * far, (wide * (k + 2)) / 14);
      if (!l.rise) this.#lines.lineStyle(1, 0x1a1420, 0.9).lineBetween(x, 0, x - Math.sin(lean) * l.y, Math.cos(lean) * l.y);
    });
    for (const { img, y } of this.#rows) img.x = VIEW.width / 2 + rippleAt(y, water, at);
    for (let i = 0; i < (calm ? motes / 2 : motes); i++) {
      const x = (i * 149 + at * (0.05 + (i % 3) * 0.03) + Math.sin(at / 80 + i) * 9) % VIEW.width,
        y = 60 + ((i * 61 + at * (0.04 + (i % 4) * 0.03)) % 190);
      this.#lines.fillStyle(0xffe9a8, 0.25 + 0.2 * Math.sin(at / 40 + i * 2)).fillCircle(x, y, 0.7 + (i % 3) * 0.35);
    }
  }
}

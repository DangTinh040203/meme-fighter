import Phaser from 'phaser';
import type { GameState, PlayerIndex } from '@meme/sim';
import fxSheet from '../art/fx/sheet.json' with { type: 'json' };
import { calm } from '../ui/dom.ts';
import { drawnAt, poseAt, spriteAt } from './animation.ts';
import type { Drawn } from './animation.ts';
import { VIEW } from './coords.ts';
import { outfitOf } from './forms.ts';
import type { Outfit } from './forms.ts';
import { fxAt } from './fxSheets.ts';
import { ghostsAt, warpAt } from './motion.ts';
import { trapped } from './objects.ts';
import { flameAt, halos, hasteGhosts, heat, vanished, visibility } from './status.ts';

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
const GHOSTS = 4,
  HALOS = 4,
  /** giáp đỡ được đòn thì người chớp trắng chừng này khung */
  ARMOR_FLASH = 5;
export class FighterView {
  #scene: Phaser.Scene;
  #img: Phaser.GameObjects.Image;
  #shadow: Phaser.GameObjects.Ellipse;
  #ghosts: Phaser.GameObjects.Image[];
  #halos: Phaser.GameObjects.Image[];
  #flame: Phaser.GameObjects.Image;
  #i: PlayerIndex;
  #key = '';
  /** bộ hình đang mặc: FightScene dùng để đặt hiệu ứng cho vừa người */
  outfit!: Outfit;
  /** đang ở trong túi: đừng vẽ gì quanh người này */
  hidden = false;
  set visible(on: boolean) {
    this.#img.setVisible(on);
    this.#shadow.setVisible(on);
    if (!on) for (const g of [...this.#ghosts, ...this.#halos, this.#flame]) g.setVisible(false);
  }
  constructor(scene: Phaser.Scene, i: PlayerIndex) {
    this.#scene = scene;
    this.#i = i;
    const pool = (n: number, depth: number) =>
      Array.from({ length: n }, () =>
        scene.add.image(0, 0, 'fx', 0).setDepth(depth).setVisible(false).setTintMode(Phaser.TintModes.FILL),
      );
    this.#shadow = scene.add.ellipse(0, VIEW.floorY, 46, 7, 0x000000, 0.28);
    this.#flame = fxImage(scene).setDepth(9.3).setVisible(false);
    this.#halos = pool(HALOS, 9.4);
    this.#ghosts = pool(GHOSTS, 9.5);
    this.#img = scene.add.image(0, 0, 'fx', 0);
  }
  /** `landed`: số khung từ lúc chạm đất gần nhất, để bẹp người xuống rồi nảy lại; `armored`: từ lúc giáp đỡ đòn gần nhất. */
  update(s: Readonly<GameState>, landed: number, armored: number, slip = { x: 0, y: 0 }): void {
    const f = s.fighters[this.#i],
      foe = s.fighters[this.#i === 0 ? 1 : 0],
      has = (key: string) => this.#scene.textures.exists(key),
      mine = outfitOf(s, this.#i, has),
      theirs = outfitOf(s, this.#i === 0 ? 1 : 0, has),
      { art } = mine,
      c = art.cell,
      px = mine.scale / (art.scale ?? 2),
      at = spriteAt((x) => (x === f ? art : theirs.art), s, this.#i),
      held = f.action === 'grabbed' ? theirs.scale : 1, // người túm to hơn thì tay cũng ở xa và cao hơn
      v = {
        ...at,
        x: foe.x / 100 + (at.x - foe.x / 100) * held + slip.x,
        y: foe.y / 100 + (at.y - foe.y / 100) * held + slip.y, // slip: vị trí vẽ lùi lại giữa hai nhịp
      },
      w = warpAt(s, this.#i, landed),
      d = drawnAt(art, at.frame),
      gone = vanished(f),
      still = calm();
    this.outfit = mine;
    this.hidden = !!at.hidden;
    if (this.#key !== mine.key) {
      this.#key = mine.key;
      for (const img of [this.#img, ...this.#ghosts, ...this.#halos]) img.setTexture(mine.key).setOrigin(c.x / c.w, c.y / c.h);
    }
    /** Đặt một hình vào đúng dáng `p`, to thêm `grow` lần, lệch (x, y). */
    const place = (img: Phaser.GameObjects.Image, p: Drawn, grow = 1, x = 0, y = 0, warp = { sx: 1, sy: 1, lean: 0 }) =>
      img
        .setVisible(true)
        .setFrame(p.frame, false, false)
        .setPosition(v.x + x + p.x * mine.scale * v.flip, VIEW.floorY - v.y - y + p.y * mine.scale)
        .setScale(v.flip * px * grow * warp.sx * p.sx, px * grow * warp.sy * p.sy)
        .setAngle(v.angle + (p.angle + warp.lean) * v.flip);
    const white = v.flash || armored < ARMOR_FLASH;
    place(this.#img, d, 1, w.dx + trapped(s, this.#i), 0, w)
      .setAlpha(at.hidden ? 0 : visibility(f))
      .setTintMode(white || gone ? Phaser.TintModes.FILL : Phaser.TintModes.MULTIPLY)
      .setTint(white ? 0xffffff : gone ? 0xd8d0ff : heat(s, f, still))
      .setDepth(f.action === 'move' ? 11 : 10);
    const ring = at.hidden ? [] : halos(s, f, mine.aura, still);
    this.#halos.forEach((img, k) => {
      const h = ring[k];
      img.setVisible(!!h);
      if (h) place(img, d, h.scale, w.dx, -(h.scale - 1) * 16 * mine.scale, w).setAlpha(h.alpha * visibility(f)).setTint(h.color);
    });
    const fire = at.hidden ? null : flameAt(s, f, mine.aura, still);
    this.#flame.setVisible(!!fire);
    if (fire)
      this.#flame
        .setTexture(fxAt(fire.sprite).texture)
        .setFrame(fxAt(fire.sprite).frame, false, false)
        .setOrigin(fxAt(fire.sprite).ox, fxAt(fire.sprite).oy)
        .setPosition(v.x, VIEW.floorY - v.y + 3)
        .setScale(fire.flip * fxAt(fire.sprite).px * fire.scale * mine.scale, fxAt(fire.sprite).px * fire.scale * mine.scale)
        .setTintMode(fire.flat ? Phaser.TintModes.FILL : Phaser.TintModes.MULTIPLY)
        .setTint(fire.color)
        .setAlpha(fire.alpha * visibility(f));
    const moving = gone ? [] : ghostsAt(s, this.#i),
      ghosts = moving.length || gone ? moving : hasteGhosts(s, this.#i);
    this.#ghosts.forEach((img, k) => {
      const g = ghosts[k];
      img.setVisible(!!g);
      if (g)
        place(img, g.back ? drawnAt(art, poseAt(art, rewound(s, this.#i, g.back), this.#i)) : d, g.scale, g.x, g.y)
          .setAlpha(g.alpha)
          .setTint(mine.color);
    });
    this.#shadow
      .setPosition(v.x, VIEW.floorY)
      .setScale(Math.max(0.4, 1 - v.y / 200) * w.sx * mine.scale, 1)
      .setAlpha(gone || at.hidden ? 0 : 1)
      .setDepth(5);
  }
}

/** Vẽ Doge giả, cái két và bản vẽ đang bay. Hình nào chưa có tranh thì vẽ bằng nét. */
import type Phaser from 'phaser';
import type { GameState, StageObject } from '@meme/sim';
import { skins } from '../characters/skins.ts';
import { drawnAt, lookOf } from './animation.ts';
import { INK, points } from './cinematics/brushes.ts';
import type { Pen } from './cinematics/engine.ts';
import { VIEW } from './coords.ts';
import { fxAt, hasFx } from './fxSheets.ts';
import { PROP_SPRITES, propLook } from './objects.ts';
import type { PropLook } from './objects.ts';

const STEEL = 0x39404d,
  LIGHT = 0x77839a,
  DARK = 0x20242d,
  GOLD = 0xffcf4a,
  HUNGRY = 0xff3b30;
/** Két có răng: thân dưới đứng yên, nắp quay quanh bản lề phía sau; `open` 0..1; `armed`: mắt đỏ rực, đụng vào là dính. Gốc toạ độ ở giữa đáy. */
function safe(g: Pen, open: number, armed: boolean): void {
  const w = 22;
  g.fillStyle(INK, 1).fillRoundedRect(-w - 2, -24, 2 * w + 4, 26, 4);
  g.fillStyle(STEEL, 1).fillRoundedRect(-w, -22, 2 * w, 22, 3);
  g.fillStyle(LIGHT, 1).fillRect(-w + 3, -20, 2 * w - 6, 2.4);
  g.fillStyle(INK, 1).fillCircle(0, -10, 7.4);
  g.fillStyle(0xd5dbe6, 1).fillCircle(0, -10, 6);
  g.lineStyle(1.6, DARK, 1).lineBetween(0, -10, 3, -14).strokeCircle(0, -10, 3.4);
  for (const x of [-w + 3, w - 8]) g.fillStyle(DARK, 1).fillRect(x, 0, 6, 2);
  if (open > 0.05) {
    g.fillStyle(0x0b0c10, 1).fillEllipse(0, -23, 2 * w - 4, 9);
    g.fillStyle(GOLD, 0.35 + 0.35 * open).fillEllipse(0, -23, 2 * w - 14, 5);
    for (let k = 0; k < 5; k++) g.fillStyle(0xffffff, 1).fillTriangle(-w + 4 + k * 8, -22, -w + 11 + k * 8, -22, -w + 7.5 + k * 8, -28);
  }
  g.save();
  g.translateCanvas(-w, -23);
  g.rotateCanvas(-1.25 * open);
  g.fillStyle(INK, 1).fillRoundedRect(-2, -18, 2 * w + 4, 19, 4);
  g.fillStyle(STEEL, 1).fillRoundedRect(0, -16, 2 * w, 16, 3);
  g.fillStyle(LIGHT, 1).fillRect(3, -14, 2 * w - 6, 2.4);
  // hai mắt đinh ốc cho có vẻ đói
  for (const x of [12, 32]) {
    if (armed) g.fillStyle(HUNGRY, 0.35).fillCircle(x, -7, 5.4);
    g.fillStyle(armed ? HUNGRY : GOLD, 1).fillCircle(x, -7, armed ? 3.2 : 2.6);
  }
  if (open > 0.05)
    for (let k = 0; k < 5; k++) g.fillStyle(0xffffff, 1).fillTriangle(4 + k * 8, 0, 11 + k * 8, 0, 7.5 + k * 8, 6);
  g.restore();
}
/** Bản vẽ cuộn tròn đang lộn vòng. */
export function blueprint(g: Pen, x: number, y: number, turn: number): void {
  const c = Math.cos(turn),
    s = Math.sin(turn),
    at = (u: number, v: number) => [x + c * u - s * v, y + s * u + c * v] as const,
    bar = (w: number, h: number, color: number) =>
      g.fillStyle(color, 1).fillPoints(points([at(-w, -h), at(w, -h), at(w, h), at(-w, h)]), true);
  bar(19, 6.6, INK);
  bar(17, 4.8, 0x2f7de0);
  bar(17, 1.6, 0x9fd0ff);
  bar(3, 5.6, 0xffffff);
  const [ex, ey] = at(17, 0);
  g.fillStyle(0xeaf5ff, 1).fillCircle(ex, ey, 4.4);
  g.lineStyle(1.2, 0x2f7de0, 1).strokeCircle(ex, ey, 2.2);
}
const SLOTS = 2;
export class PropView {
  #img: Phaser.GameObjects.Image[];
  #ink: Phaser.GameObjects.Graphics[];
  constructor(scene: Phaser.Scene) {
    this.#img = Array.from({ length: SLOTS }, () => scene.add.image(0, 0, 'fx', 0).setVisible(false));
    this.#ink = Array.from({ length: SLOTS }, () => scene.add.graphics());
  }
  update(s: Readonly<GameState>, calm: boolean): void {
    for (let k = 0; k < SLOTS; k++) {
      const o = s.cinematic ? undefined : s.objects.find((x) => x.owner === k),
        img = this.#img[k]!,
        ink = this.#ink[k]!.clear();
      img.setVisible(false);
      if (!o) continue;
      const look = propLook(s, o, calm),
        depth = look.front ? 12.5 : 8.5,
        names = PROP_SPRITES[look.pose];
      ink.setDepth(depth);
      ink.fillStyle(0x000000, 0.26 * look.alpha).fillEllipse(look.x, VIEW.floorY, 46, 7);
      if (names.every(hasFx)) {
        const f = fxAt(names[Math.min(names.length - 1, Math.trunc(look.at * names.length))]!);
        img
          .setTexture(f.texture)
          .setFrame(f.frame, false, false)
          .setOrigin(f.ox, f.oy)
          .setPosition(look.x, VIEW.floorY - look.y)
          .setScale(o.facing * f.px * look.sx, f.px * look.sy);
      } else if (o.kind === 'decoy') this.#doge(img, s, o, look);
      else {
        ink.save();
        ink.translateCanvas(look.x, VIEW.floorY - look.y);
        ink.rotateCanvas((look.angle * Math.PI) / 180);
        ink.scaleCanvas(o.facing * look.sx, look.sy);
        safe(ink, look.pose === 'trapShut' ? 0 : Math.min(1, look.at), look.armed);
        ink.restore();
        ink.setAlpha(look.alpha);
        continue;
      }
      ink.setAlpha(1);
      img
        .setVisible(true)
        .setDepth(depth)
        .setAngle(look.angle)
        .setAlpha(look.alpha)
        .setTintMode(look.flash ? 1 : 0)
        .setTint(look.flash ? 0xffffff : o.kind === 'decoy' ? 0xffe9c8 : 0xffffff);
    }
  }
  /** Doge giả chính là hình Doge đứng yên của chủ nó: nhìn thoáng qua thì không biết con nào thật. */
  #doge(img: Phaser.GameObjects.Image, s: Readonly<GameState>, o: Readonly<StageObject>, look: PropLook): void {
    const { art } = skins[s.fighters[o.owner].char],
      { poses, each = 8 } = art.actions.idle,
      d = drawnAt(art, poses[Math.trunc(s.frame / each) % poses.length]!),
      px = 1 / (art.scale ?? 2),
      c = art.cell;
    img
      .setTexture(lookOf(s, o.owner))
      .setFrame(d.frame, false, false)
      .setOrigin(c.x / c.w, c.y / c.h)
      .setPosition(look.x + d.x * o.facing, VIEW.floorY - look.y + d.y)
      .setScale(o.facing * px * d.sx * look.sx, px * d.sy * look.sy);
  }
}

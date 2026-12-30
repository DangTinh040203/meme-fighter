import Phaser from 'phaser';
import { VIEW } from './coords.ts';
import { easeOut } from './motion.ts';
import type { Shot } from './motion.ts';
import { skins } from '../characters/skins.ts';
import { lookOf } from './animation.ts';
import { METER_BARS } from '@meme/sim';
import type { GameState } from '@meme/sim';
import { cutInOf, nameOf } from './forms.ts';
import type { HudView } from './hudModel.ts';
import { statusIcons } from './status.ts';
import { drawIcon } from './statusIcons.ts';
export const HUD_FONT = '"Lilita One"';
const INK = 0x1b1030,
  EMPTY = 0x43233f,
  CREAM = 0xfff4dc,
  MANGO = 0xffb930,
  JADE = 0x38d39f,
  RED = 0xf0413a,
  BLUE = 0x2f86ff,
  SUPER = 0x3fc4ff;
/** Mọi toạ độ viết cho bên trái, bên phải là ảnh gương. */
const HP = { x: 46, y: 10, w: 244, h: 15, cut: 6 },
  STAMINA = { x: 52, y: 29.5, w: 150, h: 4, cut: 2 },
  METER = { x: 12, y: 338, w: 41, h: 11, cut: 5, gap: 4 },
  FACE = { x: 6, y: 6, size: 36 };
/** trộn hai màu, k = 0..1 */
function mix(a: number, b: number, k: number): number {
  const one = (sh: number) => Math.round(((a >> sh) & 255) + (((b >> sh) & 255) - ((a >> sh) & 255)) * k) << sh;
  return one(16) | one(8) | one(0);
}
const vec = (points: readonly (readonly [number, number])[]) => points.map(([x, y]) => new Phaser.Math.Vector2(x, y));
const css = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
export class HudDraw {
  #all: Phaser.GameObjects.Container;
  #g: Phaser.GameObjects.Graphics;
  #top: Phaser.GameObjects.Graphics;
  #faces: Phaser.GameObjects.Image[];
  #names: Phaser.GameObjects.Text[];
  #clock: Phaser.GameObjects.Text;
  #band: Phaser.GameObjects.Graphics;
  #banner: Phaser.GameObjects.Text;
  #over: Phaser.GameObjects.Text;
  #combo: Phaser.GameObjects.Text[];
  #damage: Phaser.GameObjects.Text[];
  #ready: Phaser.GameObjects.Text[];
  #count: Phaser.GameObjects.Text[];
  constructor(sc: Phaser.Scene) {
    const t = (x: number, y: number, size: number, o: number, c: number, stroke = 3) =>
      sc.add
        .text(x, y, '', {
          fontFamily: HUD_FONT,
          fontSize: size,
          color: css(c),
          stroke: css(INK),
          strokeThickness: stroke,
          resolution: 3,
          padding: { x: 4, y: 4 },
        })
        .setOrigin(o, 0.5);
    this.#g = sc.add.graphics();
    this.#top = sc.add.graphics();
    this.#faces = [0, 1].map(() => sc.add.image(0, 0, 'fx', 0).setVisible(false));
    this.#names = [t(46, 42, 12, 0, CREAM), t(594, 42, 12, 1, CREAM)];
    this.#clock = t(320, 22, 24, 0.5, CREAM, 0);
    this.#band = sc.add.graphics();
    this.#banner = t(320, 135, 60, 0.5, MANGO, 10);
    this.#over = t(320, 88, 20, 0.5, CREAM, 5);
    this.#combo = [t(12, 84, 27, 0, MANGO, 6), t(628, 84, 27, 1, MANGO, 6)];
    this.#damage = [t(13, 108, 12, 0, CREAM, 4), t(627, 108, 12, 1, CREAM, 4)];
    this.#ready = [t(12, 327, 11, 0, SUPER), t(628, 327, 11, 1, SUPER)];
    this.#count = [t(0, 50, 10, 0.5, CREAM), t(0, 50, 10, 0.5, CREAM)];
    // đổ bóng cứng cho chữ to, giống chữ ở menu
    this.#banner.setShadow(3, 4, '#ff4f8b', 0, true, false);
    this.#all = sc.add
      .container(0, 0, [
        this.#g,
        ...this.#faces,
        this.#top,
        ...this.#names,
        this.#clock,
        ...this.#ready,
        ...this.#combo,
        ...this.#damage,
        ...this.#count,
        this.#band,
        this.#over,
        this.#banner,
      ])
      .setDepth(49);
  }
  /** `shot`: máy quay đang phóng tới đâu, để bảng máu đứng yên trên màn hình. */
  draw(v: HudView, s: Readonly<GameState>, shot: Shot): void {
    this.#all.setScale(1 / shot.zoom).setPosition(shot.x - VIEW.width / 2 / shot.zoom, shot.y - VIEW.height / 2 / shot.zoom);
    const g = this.#g.clear(),
      top = this.#top.clear();
    const beat = 0.5 + 0.5 * Math.sin(s.frame / 5); // nhịp đập, tính từ số khung nên tua lại vẫn đúng
    for (const i of [0, 1] as const) {
      /** Thanh xiên; đoạn từ `from` tới `to` (0..1) của thanh dài w, tính từ mép ngoài vào giữa màn hình. */
      const bar = (
        on: Phaser.GameObjects.Graphics,
        c: number,
        b: { x: number; y: number; w: number; h: number; cut: number },
        from = 0,
        to = 1,
        grow = 0,
        alpha = 1,
      ) => {
        if (to <= from && grow === 0) return;
        const X = (x: number) => (i === 0 ? x : VIEW.width - x);
        const a = b.x + b.w * from - grow,
          z = b.x + b.w * to + grow;
        on.fillStyle(c, alpha).fillPoints(
          vec([
            [X(a), b.y - grow],
            [X(z), b.y - grow],
            [X(z - b.cut), b.y + b.h + grow],
            [X(a - b.cut), b.y + b.h + grow],
          ]),
          true,
        );
      };
      const strip = <T extends { y: number; h: number; x: number; cut: number }>(b: T, y0: number, h: number): T => ({
        ...b,
        y: b.y + y0,
        h,
        x: b.x - (b.cut * y0) / b.h,
        cut: (b.cut * h) / b.h,
      });
      const side = i === 0 ? RED : BLUE;
      // máu: đầy tính từ giữa ra, nên hết dần từ mép ngoài
      const hp = v.hp[i],
        low = hp > 0 && hp <= 0.25,
        fill = v.hurtAge[i] < 5 ? 0xffffff : low ? mix(RED, MANGO, beat) : MANGO;
      bar(g, INK, HP, 0, 1, 3);
      bar(g, EMPTY, HP);
      bar(g, 0xff6a3d, HP, 1 - v.trail[i], 1 - hp);
      bar(g, fill, HP, 1 - hp);
      bar(g, mix(fill, 0xffffff, 0.55), strip(HP, 1.5, 3), 1 - hp);
      bar(g, mix(fill, 0x8a2b1a, 0.35), strip(HP, HP.h - 4, 4), 1 - hp);
      // thể lực: đỏ nhấp nháy khi sắp cạn
      const st = v.stamina[i];
      bar(g, INK, STAMINA, 0, 1, 2);
      bar(g, st < 0.3 ? mix(RED, 0xffffff, beat * 0.5) : JADE, STAMINA, 0, st);
      // bốn vạch nộ, vạch đầy thì sáng lên theo nhịp; đủ ba là tung được đại chiêu
      for (let k = 0; k < METER_BARS; k++) {
        const box = { ...METER, x: METER.x + k * (METER.w + METER.gap) },
          part = Math.max(0, Math.min(1, v.meter[i] * METER_BARS - k)),
          full = part >= 1;
        if (full) bar(g, v.mega[i] ? MANGO : SUPER, box, 0, 1, 3.5 + beat * 1.5, 0.55);
        bar(g, INK, box, 0, 1, 2.2);
        bar(g, EMPTY, box);
        const c = full ? mix(v.mega[i] ? MANGO : SUPER, 0xffffff, beat * 0.55) : 0x2b7fc4;
        bar(g, c, box, 0, part);
        bar(g, mix(c, 0xffffff, 0.5), strip(box, 1.5, 2), 0, part);
      }
      const ready = this.#ready[i]!;
      ready
        .setText(v.mega[i] ? 'MEGA SUPER READY!' : v.bars[i] ? `SUPER ×${v.bars[i]}` : 'SUPER')
        .setColor(v.mega[i] ? css(MANGO) : v.bars[i] ? css(SUPER) : '#bfb0d8')
        .setAlpha(v.bars[i] ? 1 : 0.85);
      // khung mặt
      const key = lookOf(s, i),
        look = skins[s.fighters[i].char].looks[key.endsWith('-p2') ? 1 : 0],
        fx = i === 0 ? FACE.x : VIEW.width - FACE.x - FACE.size,
        shake = v.hurtAge[i] < 8 ? (s.frame % 2 ? 1.5 : -1.5) : 0;
      g.fillStyle(INK, 1).fillRoundedRect(fx - 3, FACE.y - 3, FACE.size + 6, FACE.size + 6, 8);
      g.fillStyle(side, 1).fillRoundedRect(fx, FACE.y, FACE.size, FACE.size, 5);
      const face = this.#faces[i]!;
      const mug = cutInOf(s, i, (k) => face.scene.textures.exists(k)); // biến hình thì khung mặt cũng đổi mặt
      if (face.texture.key !== mug) face.setTexture(mug);
      const full = face.width,
        crop = full * 0.72; // lấy phần đầu ở giữa phía trên của chân dung
      face
        .setVisible(true)
        .setOrigin(0.5, 0)
        .setCrop((full - crop) / 2, 0, crop, crop)
        .setScale(((i === 0 ? 1 : -1) * FACE.size) / crop, FACE.size / crop)
        .setPosition(fx + FACE.size / 2 + shake, FACE.y);
      face.setTint(hp <= 0 ? 0x777788 : 0xffffff);
      top.lineStyle(2.5, INK, 1).strokeRoundedRect(fx, FACE.y, FACE.size, FACE.size, 5);
      const f = s.fighters[i],
        aura = skins[f.char].form?.aura ?? MANGO,
        name = this.#names[i]!;
      const called = nameOf(f).toUpperCase();
      // chữ trong Phaser vẽ lại từ đầu mỗi lần đổi, nên chỉ đổi khi cần
      if (name.text !== called || !name.getData('look')) name.setText(called);
      const tone = css(mix(f.form ? aura : look.color, 0xffffff, 0.35));
      if (name.getData('look') !== tone) name.setColor(tone).setData('look', tone);
      // tác dụng đang có: xếp ngay sau tên, dưới thanh máu
      const count = this.#count[i]!.setVisible(false);
      statusIcons(f).forEach((icon, k) => {
        const along = HP.x + name.width + 8 + k * 21,
          x = i === 0 ? along : VIEW.width - along;
        drawIcon(top, icon, x, 46, 8, aura, s.frame);
        if (icon.count) count.setText(`${icon.count}`).setPosition(x + 6, 51).setVisible(true);
      });
      // hiệp đã thắng
      for (let k = 0; k < 2; k++) {
        const x = i === 0 ? 280 - k * 15 : 360 + k * 15,
          on = k < v.pips[i];
        const gem = (r: number, c: number) =>
          top.fillStyle(c, 1).fillPoints(
            vec([
              [x, 37 - r],
              [x + r, 37],
              [x, 37 + r],
              [x - r, 37],
            ]),
            true,
          );
        gem(7.5, INK);
        gem(4.8, on ? MANGO : 0x6d5a8c);
        if (on) gem(2, 0xffffff);
      }
      const on = v.combo?.side === i ? v.combo : null,
        pop = 1 + 0.5 * (1 - easeOut(v.comboAge / 9)),
        hits = this.#combo[i]!;
      hits
        .setText(on ? `${on.hits} HITS` : '')
        .setScale(pop)
        .setAngle(i === 0 ? -4 : 4)
        .setColor(css(on && on.hits >= 8 ? 0xff4f8b : MANGO));
      this.#damage[i]!.setText(on ? `${on.damage} damage` : '').setAngle(i === 0 ? -4 : 4);
    }
    // đồng hồ
    const hurry = !s.rules.infiniteTime && s.timer <= 600;
    top.fillStyle(INK, 1).fillRoundedRect(297, 3, 46, 38, 8);
    top.fillStyle(hurry ? mix(0x8f1f3d, RED, beat) : 0x43306b, 1).fillRoundedRect(300, 6, 40, 32, 6);
    this.#clock.setText(v.clock);
    this.#words(v, s);
  }
  #words(v: HudView, s: Readonly<GameState>): void {
    const text = v.banner ?? '',
      count = /^\d$/.test(text),
      k = easeOut(v.bannerAge / 10),
      band = this.#band.clear();
    this.#over.setText(v.over ?? '');
    this.#banner
      .setText(text)
      .setColor(css(text === 'K.O.' ? 0xff5a48 : MANGO))
      .setAngle(count ? 0 : -4);
    const fit = Math.min(1, 560 / Math.max(1, this.#banner.width)); // tên dài cũng không tràn màn hình
    this.#banner.setScale((count ? 1.25 : text === 'K.O.' ? 1.4 : 1) * fit * (1 + 0.9 * (1 - k)));
    if (!text || count || s.phase === 'fight') return;
    // dải băng chéo sau chữ kết hiệp
    const half = 340 * k,
      line = (dy: number, th: number, c: number, a: number) =>
        band.fillStyle(c, a).fillPoints(
          vec([
            [320 - half, 135 + dy + half * 0.07],
            [320 + half, 135 + dy - half * 0.07],
            [320 + half, 135 + dy + th - half * 0.07],
            [320 - half, 135 + dy + th + half * 0.07],
          ]),
          true,
        );
    line(-36, 72, INK, 0.82);
    line(-40, 4, 0xff4f8b, 1);
    line(36, 4, MANGO, 1);
  }
}

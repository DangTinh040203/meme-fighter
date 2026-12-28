import Phaser from 'phaser';
import { characters } from '@meme/sim';
import { VIEW } from './coords.ts';
import { easeOut } from './motion.ts';
import type { Shot } from './motion.ts';
import { skins } from '../characters/skins.ts';
import { lookOf } from './animation.ts';
import type { GameState } from '@meme/sim';
import type { HudView } from './hudModel.ts';
const font = 'Arial, sans-serif';
export class HudDraw {
  #all: Phaser.GameObjects.Container;
  #g: Phaser.GameObjects.Graphics;
  #names: Phaser.GameObjects.Text[];
  #clock: Phaser.GameObjects.Text;
  #banner: Phaser.GameObjects.Text;
  #combo: Phaser.GameObjects.Text[];
  constructor(sc: Phaser.Scene) {
    const t = (x: number, y: number, size: number, o: number, c = '#fff') =>
      sc.add
        .text(x, y, '', {
          fontFamily: font,
          fontSize: size,
          fontStyle: 'bold',
          color: c,
          stroke: '#241712',
          strokeThickness: 3,
          resolution: 2,
        })
        .setOrigin(o, 0.5);
    this.#g = sc.add.graphics();
    this.#names = [t(20, 33, 10, 0), t(620, 33, 10, 1)];
    this.#clock = t(320, 20, 22, 0.5, '#ffe27a');
    this.#banner = t(320, 130, 44, 0.5, '#ffe27a');
    this.#combo = [t(24, 90, 20, 0, '#ff8a1f'), t(616, 90, 20, 1, '#ff8a1f')];
    this.#all = sc.add.container(0, 0, [this.#g, ...this.#names, this.#clock, this.#banner, ...this.#combo]).setDepth(49);
  }
  /** `shot`: máy quay đang phóng tới đâu, để bảng máu đứng yên trên màn hình. */
  draw(v: HudView, s: Readonly<GameState>, shot: Shot): void {
    this.#all.setScale(1 / shot.zoom).setPosition(shot.x - VIEW.width / 2 / shot.zoom, shot.y - VIEW.height / 2 / shot.zoom);
    const g = this.#g.clear();
    for (const i of [0, 1] as const) {
      const bar = (y: number, w: number, h: number, k: number, c: number, anchor: number) =>
        g.fillStyle(c, 1).fillRect(i === 0 ? anchor - w * k : 640 - anchor, y, w * k, h);
      g.fillStyle(0x241712, 1)
        .fillRect(i === 0 ? 18 : 348, 12, 274, 16)
        .fillRect(i === 0 ? 18 : 460, 340, 162, 10)
        .fillRect(i === 0 ? 18 : 510, 331, 112, 8);
      bar(14, 270, 12, v.trail[i], 0xd8343f, 290);
      bar(14, 270, 12, v.hp[i], v.hurtAge[i] < 5 ? 0xffffff : 0xffd23f, 290);
      g.fillStyle(v.meter[i] >= 1 && s.frame % 16 < 8 ? 0xffffff : 0x37a8ff, 1).fillRect(
        i === 0 ? 20 : 620 - 158 * v.meter[i],
        342,
        158 * v.meter[i],
        6,
      );
      // 3 vạch nộ, phía trên là thanh thể lực (đỏ khi sắp cạn)
      g.fillStyle(0xc9b8b0, 1);
      for (const k of [1, 2]) g.fillRect((i === 0 ? 20 : 462) + Math.round((158 * k) / 3) - 1, 341, 2, 8);
      const st = v.stamina[i];
      g.fillStyle(st < 0.3 ? 0xff5a3c : 0x6fdc5a, 1).fillRect(i === 0 ? 20 : 620 - 108 * st, 333, 108 * st, 4);
      for (let k = 0; k < 2; k++) {
        const x = i === 0 ? 284 - k * 12 : 356 + k * 12;
        g.fillStyle(0x241712, 1)
          .fillCircle(x, 35, 5)
          .fillStyle(k < v.pips[i] ? 0xffe27a : 0x6b5b56, 1)
          .fillCircle(x, 35, 3.4);
      }
      const look = skins[s.fighters[i].char].looks[lookOf(s, i).endsWith('-p2') ? 1 : 0];
      const name = this.#names[i]!;
      name.setText(characters[s.fighters[i].char].name.toUpperCase()).setColor(`#${look.color.toString(16).padStart(6, '0')}`);
      const combo = this.#combo[i]!;
      combo.setText(v.combo?.side === i ? `${v.combo.hits} HIT COMBO` : '').setScale(1 + 0.45 * (1 - easeOut(v.comboAge / 9)));
    }
    this.#clock.setText(v.clock);
    this.#banner.setText(v.banner ?? '').setScale(1 + 0.6 * (1 - easeOut(v.bannerAge / 10)));
  }
}

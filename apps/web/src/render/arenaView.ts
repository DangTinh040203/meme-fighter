import Phaser from 'phaser';
import { ARENAS, beltAt, hazardsAt, hurtRect } from '@meme/sim';
import type { GameState, HazardSpot } from '@meme/sim';
import { VIEW } from './coords.ts';
import { fxFrame, fxImage } from './fighterView.ts';
import { fxAt } from './fxSheets.ts';
import { pillarAt } from './pillar.ts';

/** Bề ngang một bước mũi tên trên băng chuyền, px */
const STEP = 40;
/** Sâu: hạt trang trí nằm sau nhân vật và dưới màn tối, xe với lửa ngay sau lưng nhân vật, nước che cổ chân. */
const DEPTH = { floor: 4, sign: 9.2, prop: 9.4, water: 11.5 } as const;
const wrap = (v: number, n: number): number => ((v % n) + n) % n;

/** Đặt một hình của ảnh `fx-arena` lên, đúng gốc và đúng cỡ; `flip` -1 là quay sang trái. */
function show(img: Phaser.GameObjects.Image, name: string, flip: number): void {
  const look = fxAt(name);
  img
    .setTexture(look.texture)
    .setFrame(look.frame, false, false)
    .setOrigin(look.ox, look.oy)
    .setScale(flip * look.px, look.px);
}
/** Vẽ luật riêng của sân. Mọi thứ tính từ trạng thái trận; chỉ nhớ lúc chạm đất để té nước. */
export class ArenaView {
  #floor: Phaser.GameObjects.Graphics;
  #sign: Phaser.GameObjects.Graphics;
  #water: Phaser.GameObjects.Graphics;
  #props: Phaser.GameObjects.Image[];
  #splash: Phaser.GameObjects.Image[];
  #marks: Phaser.GameObjects.Text[];
  #rule: Phaser.GameObjects.Text;
  #air: [boolean, boolean] = [false, false];
  #landed: [number, number] = [-99, -99];

  constructor(scene: Phaser.Scene) {
    this.#floor = scene.add.graphics().setDepth(DEPTH.floor);
    this.#sign = scene.add.graphics().setDepth(DEPTH.sign);
    this.#water = scene.add.graphics().setDepth(DEPTH.water);
    this.#props = [0, 1].map(() => fxImage(scene).setDepth(DEPTH.prop).setVisible(false));
    this.#splash = [0, 1].map(() =>
      fxImage(scene)
        .setDepth(DEPTH.water + 0.1)
        .setVisible(false),
    );
    const style = {
      fontFamily: '"Comic Sans MS", cursive',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#241712',
      strokeThickness: 5,
      resolution: 2,
    };
    this.#marks = [0, 1].map(() =>
      scene.add
        .text(0, 0, '!', { ...style, fontSize: 18, color: '#241712', strokeThickness: 0 })
        .setOrigin(0.5)
        .setDepth(DEPTH.sign + 0.1)
        .setVisible(false),
    );
    this.#rule = scene.add
      .text(320, 172, '', { ...style, fontSize: 15 })
      .setOrigin(0.5)
      .setDepth(29)
      .setVisible(false);
  }

  update(s: Readonly<GameState>, rule: string, calm: boolean): void {
    const id = s.rules.arena,
      g = this.#floor.clear(),
      sign = this.#sign.clear(),
      water = this.#water.clear();
    for (const o of [...this.#props, ...this.#splash, ...this.#marks]) o.setVisible(false);
    this.#rule.setVisible(!!id && s.phase === 'intro' && s.round === 1);
    if (this.#rule.visible) this.#rule.setText(rule);
    if (!id || s.cinematic) return;
    const t = calm ? 0 : s.frame,
      floor = VIEW.floorY;
    if (id === 'gym') this.#belt(g, s);
    if (id === 'launchpad') {
      for (let i = 0; i < (calm ? 8 : 18); i++) {
        const x = wrap(i * 149 + Math.sin(t / 90 + i) * 14, VIEW.width),
          y = floor - wrap(i * 67 + t * (0.12 + (i % 4) * 0.05), 230);
        g.fillStyle(0xe8e4ff, 0.22 + (i % 3) * 0.1).fillCircle(x, y, 0.8 + (i % 3) * 0.5);
      }
    }
    if (id === 'rink') this.#ice(g, sign, s, t);
    if (id === 'flood') this.#flood(water, s, t);
    if (id === 'fine') {
      for (let i = 0; i < (calm ? 8 : 20); i++) {
        const up = wrap(i * 43 + t * (0.5 + (i % 5) * 0.14), 220),
          x = wrap(i * 131 + Math.sin(t / 30 + i) * 9, VIEW.width);
        g.fillStyle(i % 3 ? 0xff8a2a : 0xffd24a, 0.75 * (1 - up / 220)).fillCircle(x, floor + 6 - up, 1.1 + (i % 2) * 0.6);
      }
      this.#burning(sign, s);
    }
    hazardsAt(s).forEach((p, i) => (p.kind === 'bike' ? this.#bike(sign, p, calm) : this.#fire(sign, p, i, calm)));
  }

  #belt(g: Phaser.GameObjects.Graphics, s: Readonly<GameState>): void {
    const dir = beltAt(s),
      y = VIEW.floorY - 3,
      offset = wrap(Math.trunc(s.arenaClock * (ARENAS.gym.belt.push / 100) * (dir || 1)), STEP);
    g.fillStyle(0x15121c, 0.72).fillRect(0, y, VIEW.width, 24);
    g.fillStyle(0xb8a8d8, 0.55)
      .fillRect(0, y, VIEW.width, 1.5)
      .fillRect(0, y + 22.5, VIEW.width, 1.5);
    for (let x = offset - STEP; x < VIEW.width + STEP; x += STEP) {
      g.lineStyle(1.5, 0x6a5f86, 0.7).lineBetween(x, y + 2, x, y + 22);
      if (!dir) continue; // đang nghỉ: không có mũi tên
      const m = x + STEP / 2;
      g.lineStyle(3, 0xffd23f, 0.8)
        .beginPath()
        .moveTo(m - 4 * dir, y + 6)
        .lineTo(m + 4 * dir, y + 12)
        .lineTo(m - 4 * dir, y + 18)
        .strokePath();
    }
  }

  #ice(g: Phaser.GameObjects.Graphics, near: Phaser.GameObjects.Graphics, s: Readonly<GameState>, t: number): void {
    for (let i = 0; i < 22; i++) {
      const y = wrap(i * 53 + t * (0.35 + (i % 4) * 0.12), 300),
        x = wrap(i * 97 + t * 0.12 + Math.sin(t / 40 + i) * 8, VIEW.width);
      g.fillStyle(0xffffff, 0.55).fillCircle(x, y, 0.8 + (i % 3) * 0.45);
    }
    s.fighters.forEach((f, i) => {
      const x = f.x / 100,
        feet = VIEW.floorY - f.y / 100;
      // hơi thở lạnh, thỉnh thoảng một cụm nhỏ trước mặt
      const age = wrap(s.frame + i * 55, 110);
      if (age < 30 && f.action !== 'knockdown' && f.action !== 'ko') {
        const head = VIEW.floorY - hurtRect(f).top / 100 + 14;
        near
          .fillStyle(0xeaf8ff, 0.4 * (1 - age / 30))
          .fillCircle(x + f.facing * (16 + age * 0.4), head - age * 0.15, 2 + age * 0.12);
      }
      // vệt trượt sau chân
      if (f.y === 0 && Math.abs(f.vx) > 40) {
        const back = f.vx > 0 ? -1 : 1;
        for (let k = 0; k < 3; k++)
          near
            .lineStyle(1.5, 0xffffff, 0.75 - k * 0.2)
            .lineBetween(x + back * (10 + k * 9), feet + 1 + k, x + back * (22 + k * 11), feet + 1 + k);
      }
    });
  }

  #flood(g: Phaser.GameObjects.Graphics, s: Readonly<GameState>, t: number): void {
    const top = VIEW.floorY - 6;
    g.fillGradientStyle(0x4a86c8, 0x4a86c8, 0x14233f, 0x14233f, 0.38, 0.38, 0.55, 0.55).fillRect(
      0,
      top,
      VIEW.width,
      VIEW.height - top,
    );
    // mép nước gợn liền một đường, và vài vệt sáng trôi
    g.lineStyle(1.2, 0xcfe4ff, 0.6).beginPath().moveTo(0, top);
    for (let x = 0; x <= VIEW.width; x += 16) g.lineTo(x, top + Math.sin(t / 18 + x / 23) * 1.4);
    g.strokePath();
    for (let i = 0; i < 7; i++) {
      const x = wrap(i * 101 + t * 0.15, VIEW.width + 40) - 20,
        y = VIEW.floorY + 10 + ((i * 17) % 40);
      g.lineStyle(1, 0xbfd8ff, 0.22).lineBetween(x, y, x + 22, y);
    }
    s.fighters.forEach((f, k) => {
      const i = k as 0 | 1,
        air = f.y > 0;
      if (this.#air[i] && !air) this.#landed[i] = s.frame;
      this.#air[i] = air;
      if (air) return;
      const x = f.x / 100,
        moving = f.action === 'run' || f.action === 'dash';
      for (let r = 0; r < 2; r++) {
        const p = wrap(t + i * 17 + r * 24, 48) / 48;
        g.lineStyle(1.4, 0xdcecff, (moving ? 0.85 : 0.5) * (1 - p)).strokeEllipse(x, VIEW.floorY - 2, 24 + p * 34, 4 + p * 6);
      }
      if (moving)
        for (let r = 0; r < 4; r++) {
          const p = wrap(s.frame + r * 4, 16) / 16;
          g.fillStyle(0xdcecff, 0.8 * (1 - p)).fillCircle(
            x - f.facing * (6 + p * 18 + r * 3),
            VIEW.floorY - 5 - Math.sin(p * Math.PI) * 9,
            1.4,
          );
        }
      const age = s.frame - this.#landed[i];
      const splash = this.#splash[i]!;
      if (age >= 0 && age < 18)
        splash
          .setVisible(true)
          .setTexture('fx')
          .setFrame(fxFrame(`water${1 + Math.trunc(age / 3)}`), false, false)
          .setPosition(x, VIEW.floorY - 3)
          .setScale(0.2, 0.08)
          .setAlpha(0.9);
    });
  }

  /** Máu vừa bị lửa ăn: vài đốm cam bốc lên từ người. */
  #burning(g: Phaser.GameObjects.Graphics, s: Readonly<GameState>): void {
    const { every, floor } = ARENAS.fine.drain,
      age = s.arenaClock % every;
    if (s.phase !== 'fight' || s.arenaClock < every || age >= 18) return;
    for (const f of s.fighters) {
      if (f.hp <= floor) continue;
      for (let k = 0; k < 3; k++)
        g.fillStyle(0xff7a1a, 0.9 * (1 - age / 18)).fillCircle(
          f.x / 100 + (k - 1) * 9,
          VIEW.floorY - f.y / 100 - 30 - k * 9 - age * 0.8,
          1.6,
        );
    }
  }

  /** Báo trước: đèn pha và bụi ở mép xe sẽ vào, kèm biển "!". Sau đó xe chạy ngang, nhún nhẹ. */
  #bike(g: Phaser.GameObjects.Graphics, p: HazardSpot, calm: boolean): void {
    const floor = VIEW.floorY;
    if (!p.live) {
      const edge = p.dir === 1 ? 0 : VIEW.width,
        grow = Math.min(1, p.age / 40),
        at = edge + p.dir * 26;
      g.fillStyle(0xfff2a8, 0.16 + 0.12 * grow).fillTriangle(
        edge,
        floor - 34,
        edge + p.dir * (60 + 70 * grow),
        floor,
        edge,
        floor,
      );
      for (let i = 0; i < 4; i++) {
        const k = wrap(p.age + i * 9, 36) / 36;
        g.fillStyle(0xd8c8b0, 0.6 * (1 - k)).fillCircle(edge + p.dir * (6 + k * 38), floor - 4 - k * 12 - i, 3 + k * 6);
      }
      this.#warning(g, 0, at, floor - 66, calm || Math.trunc(p.age / 10) % 2 === 0);
      return;
    }
    const bob = calm ? 0 : Math.abs(Math.sin(p.age * 0.7)) * 2;
    this.#props[0]!.setVisible(true).setPosition(p.x / 100, floor - bob);
    show(this.#props[0]!, Math.trunc(p.age / 6) % 2 ? 'bike2' : 'bike1', p.dir);
    for (let i = 0; i < 3; i++) {
      const k = wrap(p.age + i * 5, 15) / 15;
      g.fillStyle(0xd8c8b0, 0.5 * (1 - k)).fillCircle(p.x / 100 - p.dir * (38 + k * 26), floor - 5 - k * 8, 2 + k * 5);
    }
  }

  #warning(g: Phaser.GameObjects.Graphics, i: number, x: number, y: number, on: boolean): void {
    if (!on) return;
    g.fillStyle(0x241712, 1).fillTriangle(x, y - 17, x - 17, y + 12, x + 17, y + 12);
    g.fillStyle(0xffd23f, 1).fillTriangle(x, y - 12, x - 12, y + 9, x + 12, y + 9);
    this.#marks[i]!.setVisible(true).setPosition(x, y + 1);
  }

  /** Chỗ sắp phụt lửa sáng dần lên đúng bằng bề ngang vùng trúng, rồi cột lửa bốc. */
  #fire(g: Phaser.GameObjects.Graphics, p: HazardSpot, i: number, calm: boolean): void {
    const h = ARENAS.fine.hazard,
      x = p.x / 100,
      wide = (h.half / 100) * 2,
      floor = VIEW.floorY;
    if (!p.live) {
      const k = p.age / h.warn,
        pulse = calm ? 1 : 0.75 + 0.25 * Math.sin(p.age * (0.2 + k * 0.4));
      g.fillStyle(0xff5a1a, (0.25 + 0.4 * k) * pulse).fillEllipse(x, floor, wide + 8, 11);
      g.fillStyle(0xffe27a, (0.3 + 0.6 * k) * pulse).fillEllipse(x, floor, wide * (0.3 + 0.7 * k), 6);
      g.lineStyle(1.5, 0xffd24a, 0.9).strokeEllipse(x, floor, wide + 8, 11);
      for (let n = 0; n < 4; n++) {
        const up = wrap(p.age + n * 8, 30) / 30;
        g.fillStyle(0xffb53a, (1 - up) * k).fillCircle(x + (n - 1.5) * 8, floor - up * 30 * (0.4 + k), 1.4);
      }
      return;
    }
    const t = p.age - h.warn;
    g.fillStyle(0xff7a1a, 0.45).fillEllipse(x, floor, wide + 12, 12);
    const pillar = this.#props[i]!;
    pillar
      .setVisible(true)
      .setPosition(x, floor + 3)
      .setAlpha(0.92);
    show(pillar, pillarAt(t, h.life), i ? -1 : 1);
  }
}

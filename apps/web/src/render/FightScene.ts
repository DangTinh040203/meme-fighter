import Phaser from 'phaser';
import { SUPER_FREEZE_FRAMES, characters, hitRect, hurtRect, projectileRect } from '@meme/sim';
import { skins } from '../characters/skins.ts';
import { FixedTicker } from '../loop/fixedTicker.ts';
import type { Match } from '../match/match.ts';
import { lookOf } from './animation.ts';
import type { CinematicView } from './cinematics/types.ts';
import { VIEW } from './coords.ts';
import { effectsFor } from './effects.ts';
import { FighterView, fxFrame, fxImage, preloadArt } from './fighterView.ts';
import { HudModel } from './hudModel.ts';
import { HudDraw } from './hudView.ts';

interface Live {
  obj: Phaser.GameObjects.Image | Phaser.GameObjects.Text;
  born: number;
  frames: number;
  kind: string;
}
export class FightScene extends Phaser.Scene {
  #match!: Match;
  #ticker = new FixedTicker();
  #views: FighterView[] = [];
  #hud = new HudModel();
  #draw!: HudDraw;
  #dark!: Phaser.GameObjects.Rectangle;
  #cut!: Phaser.GameObjects.Image;
  #grey: Phaser.Filters.ColorMatrix | null = null;
  #shots: Phaser.GameObjects.Image[] = [];
  #coins: Phaser.GameObjects.Image[] = [];
  #live: Live[] = [];
  #scene: CinematicView | null = null;
  #fx: [Phaser.GameObjects.Image[], Phaser.GameObjects.Image[]] = [[], []];
  #boxes!: Phaser.GameObjects.Graphics;
  showBoxes = false;
  paused = false;
  constructor() {
    super('fight');
  }
  /** Phaser dùng lại đúng một scene cho mọi trận, nên trạng thái cũ phải bỏ hết ở đây. */
  init(d: { match: Match }): void {
    this.#match = d.match;
    this.#ticker = new FixedTicker();
    this.#hud = new HudModel();
    this.#live = [];
    this.#grey = null;
    this.#scene = null;
    this.#fx = [[], []];
    this.paused = false;
  }
  preload(): void {
    preloadArt(this, this.#match.state);
  }
  create(): void {
    this.cameras.main.setZoom(VIEW.zoom).centerOn(320, 180);
    this.add.image(0, 0, 'stage').setOrigin(0).setScale(0.5).setDepth(0);
    this.#dark = this.add.rectangle(320, 180, 660, 380, 0x000000, 0.6).setDepth(6).setVisible(false);
    this.#cut = this.add.image(0, 0, 'fx').setOrigin(0.5, 1).setDepth(8).setVisible(false);
    this.#views = [new FighterView(this, 0), new FighterView(this, 1)];
    this.#shots = [fxImage(this).setDepth(20), fxImage(this).setDepth(20)];
    this.#coins = Array.from({ length: 24 }, () => fxImage(this).setDepth(21));
    this.#draw = new HudDraw(this);
    this.#boxes = this.add.graphics().setDepth(60);
    if (this.renderer.type === Phaser.WEBGL) {
      this.#grey = this.cameras.main.filters.internal.addColorMatrix();
      this.#grey.colorMatrix.grayscale(1);
      this.#grey.setActive(false);
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'F1') return;
      e.preventDefault();
      if (!e.repeat) this.showBoxes = !this.showBoxes;
    };
    window.addEventListener('keydown', onKey);
    this.events.once('shutdown', () => window.removeEventListener('keydown', onKey));
  }
  override update(time: number): void {
    this.#ticker.pump(time, () => {
      if (!this.paused) this.#match.tick();
    });
    this.render();
  }
  render(): void {
    const s = this.#match.state,
      pair = [skins[s.fighters[0].char], skins[s.fighters[1].char]] as const;
    for (const e of this.#match.drainEvents()) {
      // sim ghi chỗ đứng của người ra đòn; tia lửa và chữ phải nổ trên người ăn đòn
      const onVictim = e.type === 'hit' || e.type === 'block' || e.type === 'cinematicHit';
      const at = onVictim ? s.fighters[e.fighter === 0 ? 1 : 0] : e;
      for (const x of effectsFor(e, pair)) {
        const crowded = x.kind === 'word' && this.#live.some((l) => l.kind === 'word' && s.frame - l.born < 24);
        if (!crowded) this.#spawn(x.kind, at.x / 100, at.y / 100, x.frames, s.frame, x.text);
        if (x.shake) this.cameras.main.shake(x.frames * 12, x.shake / 4000, true);
        if (x.kind === 'flash') this.cameras.main.flash(x.frames * 16, 255, 255, 255, true);
      }
    }
    for (const v of this.#views) v.update(s);
    this.#shots.forEach((img, i) => {
      const p = s.projectiles[i];
      img.setVisible(!!p);
      if (!p) return;
      const kind = characters[s.fighters[p.owner].char].moves[p.move].behaviors.find((b) => b.type === 'projectile'),
        n = Math.trunc(p.traveled / 1800) % 3;
      img
        .setFrame(fxFrame(`${kind?.range === null ? 'wow' : 'wave'}${n + 1}`), false, false)
        .setPosition(Math.round(p.x / 50) / 2, VIEW.floorY + (p.move === 'ult' ? 30 : 0)) // đạn tuyệt chiêu to gấp 1,8
        .setScale(p.dir * (p.move === 'ult' ? 0.9 : 0.5), p.move === 'ult' ? 0.9 : 0.5);
    });
    const rain = s.fighters.find(
      (f) => f.action === 'move' && characters[f.char].moves[f.move!].behaviors.some((b) => b.type === 'multiHitField'),
    );
    this.#coins.forEach((c, i) => {
      const t = (rain?.actionFrame ?? 0) - 1 - i * 3,
        y = t * 9 - 20,
        on = !!rain && t > 0 && y < 300;
      c.setVisible(on);
      if (on) c.setPosition((i * 263 + 40) % 640, y).setFrame(fxFrame(`coin${(Math.trunc((t + i) / 3) % 4) + 1}`), false, false);
    });
    this.#dark.setVisible(s.freeze > 0 || !!s.cinematic);
    this.#cutIn();
    this.#cinema();
    this.#moveFx();
    this.#live = this.#live.filter((l) => {
      const t = s.frame - l.born,
        k = t / l.frames;
      if (k >= 1 || k < 0) {
        l.obj.destroy();
        return false;
      }
      if (l.kind === 'word') l.obj.setY(l.obj.getData('y') - t * 0.7);
      else if (l.kind !== 'shield')
        (l.obj as Phaser.GameObjects.Image).setFrame(fxFrame(`${l.kind}${k < 0.5 ? 1 : 2}`), false, false);
      return true;
    });
    this.#draw.draw(this.#hud.update(s), s);
    const g = this.#boxes.clear();
    if (this.showBoxes) {
      const r = (b: { left: number; right: number; bottom: number; top: number }, c: number) =>
        g.lineStyle(1, c, 1).strokeRect(b.left / 100, 300 - b.top / 100, (b.right - b.left) / 100, (b.top - b.bottom) / 100);
      for (const f of s.fighters) {
        r(hurtRect(f), 0x00a000);
        const h = hitRect(f);
        if (h) r(h, 0xff0000);
      }
      for (const p of s.projectiles) r(projectileRect(s, p), 0xff0000);
    }
  }
  /** Cảnh đại chiêu của riêng nhân vật. */
  #cinema(): void {
    const s = this.#match.state,
      c = s.cinematic;
    if (!c) {
      this.#scene?.destroy();
      this.#scene = null;
    } else {
      this.#scene ??= skins[s.fighters[c.attacker].char].cinematic(this, s, c.attacker);
      this.#scene.update(s, c.frame);
    }
    for (const v of this.#views) v.visible = !this.#scene?.fullScreen;
    this.#grey?.setActive(this.#scene?.grey ?? false);
  }
  /** Mỗi hiệu ứng tính lại từ actionFrame mỗi lần vẽ, nên không cần nhớ gì và tua lại vẫn đúng. */
  #moveFx(): void {
    const s = this.#match.state;
    this.#fx.forEach((pool, i) => {
      const f = s.fighters[i as 0 | 1],
        list = f.action === 'move' && f.move && !s.cinematic ? (skins[f.char].fx[f.move] ?? []) : [];
      while (pool.length < list.length) pool.push(fxImage(this));
      pool.forEach((img, k) => {
        const x = list[k],
          t = x ? f.actionFrame - x.at : -1;
        if (!x || t < 0 || t >= x.frames) {
          img.setVisible(false);
          return;
        }
        if (t === 0 || !img.visible) img.setData({ x: f.x / 100, y: f.y / 100, facing: f.facing });
        const from = x.follow
          ? { x: f.x / 100, y: f.y / 100, facing: f.facing }
          : { x: img.getData('x') as number, y: img.getData('y') as number, facing: img.getData('facing') as number };
        const n = x.each ? Math.trunc(t / x.each) % x.sprites.length : Math.trunc((t * x.sprites.length) / x.frames),
          p = t / x.frames,
          z = (x.scale ?? 1) + ((x.scaleTo ?? x.scale ?? 1) - (x.scale ?? 1)) * p;
        if (t === 0 && x.shake && !img.visible) this.cameras.main.shake(150, x.shake / 4000, true);
        img
          .setVisible(true)
          .setFrame(fxFrame(x.sprites[n]!), false, false)
          .setPosition(from.x + from.facing * (x.x + (x.vx ?? 0) * t), VIEW.floorY - from.y - x.y - (x.vy ?? 0) * t)
          .setScale(from.facing * 0.5 * z, 0.5 * z)
          .setAngle(from.facing * ((x.angle ?? 0) + (x.spin ?? 0) * t))
          .setAlpha(x.fade ? 1 - p : 1)
          .setDepth(x.behind ? 9 : 22);
      });
    });
  }
  #cutIn(): void {
    const s = this.#match.state,
      big = (k: 0 | 1) =>
        s.fighters[k].action === 'move' && s.fighters[k].actionFrame === 1 && ['super', 'ult'].includes(s.fighters[k].move ?? ''),
      i = !s.cinematic && s.freeze > 0 ? (big(0) ? 0 : 1) : null;
    this.#cut.setVisible(i !== null);
    if (i === null) return;
    const side = i === 0 ? 1 : -1,
      k = Math.min(2, Math.trunc((SUPER_FREEZE_FRAMES - s.freeze) / 3));
    this.#cut
      .setTexture(`${lookOf(s, i)}-portrait`)
      .setPosition(320 - side * [270, 200, 180][k]!, 362)
      .setScale(side * 0.6, 0.6);
  }
  #spawn(kind: string, x: number, y: number, frames: number, born: number, text?: string): void {
    if (kind === 'flash') return;
    const obj =
      kind === 'word'
        ? this.add
            .text(x, 210 - y, text ?? '', {
              fontFamily: '"Comic Sans MS", cursive',
              fontSize: 20,
              fontStyle: 'bold',
              color: '#ff4fd8',
              stroke: '#241712',
              strokeThickness: 4,
              resolution: 2,
            })
            .setOrigin(0.5)
        : fxImage(this)
            .setFrame(fxFrame(`${kind}1`), false, false)
            .setPosition(x, kind === 'dust' ? 300 : 250 - y);
    obj.setDepth(30).setData('y', 210 - y);
    this.#live.push({ obj, born, frames, kind });
  }
}

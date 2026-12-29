import Phaser from 'phaser';
import { sound } from '../audio/sound.ts';
import { characters, hitRect, hurtRect, projectileRect } from '@meme/sim';
import { skins } from '../characters/skins.ts';
import { FixedTicker } from '../loop/fixedTicker.ts';
import type { Match } from '../match/match.ts';
import type { Stage } from '../stages.ts';
import { calm } from '../ui/dom.ts';
import { lookOf } from './animation.ts';
import type { CinematicView } from './cinematics/types.ts';
import { VIEW } from './coords.ts';
import { SPRITES, effectsFor, impactOf } from './effects.ts';
import type { EffectSpec } from './effects.ts';
import { FighterView, fxFrame, FX, fxImage } from './fighterView.ts';
import { fxAt } from './fxSheets.ts';
import { HudModel } from './hudModel.ts';
import { HudDraw } from './hudView.ts';
import { REST, activation, easeOut, glide, join, pushFor, runDust, shotAt, speedLines } from './motion.ts';
import type { Blow, Shot } from './motion.ts';

interface Live {
  obj: Phaser.GameObjects.Image | Phaser.GameObjects.Text;
  born: number;
  frames: number;
  spec: EffectSpec;
}
interface Spot {
  x: number;
  y: number;
}
const spot = (f: { x: number; y: number }): Spot => ({ x: f.x / 100, y: f.y / 100 });
export class FightScene extends Phaser.Scene {
  #match!: Match;
  #stage!: Stage;
  #ticker = new FixedTicker();
  #views: FighterView[] = [];
  #hud = new HudModel();
  #draw!: HudDraw;
  #dark!: Phaser.GameObjects.Rectangle;
  #cut!: Phaser.GameObjects.Image;
  #grey: Phaser.Filters.ColorMatrix | null = null;
  #shots: Phaser.GameObjects.Image[] = [];
  #before: { frame: number; at: readonly [Spot, Spot]; moves: readonly [number, number] } | null = null;
  #live: Live[] = [];
  #scene: CinematicView | null = null;
  #fx: [Phaser.GameObjects.Image[], Phaser.GameObjects.Image[]] = [[], []];
  /** nét vẽ của chiêu, một lớp sau và một lớp trước nhân vật */
  #ink!: readonly [Phaser.GameObjects.Graphics, Phaser.GameObjects.Graphics];
  #boxes!: Phaser.GameObjects.Graphics;
  #dust: Phaser.GameObjects.Image[] = [];
  #rays!: Phaser.GameObjects.Graphics;
  #title!: Phaser.GameObjects.Text;
  /** khung chạm đất gần nhất của mỗi người, và cú đánh nặng gần nhất: chỉ dùng để vẽ */
  #landed: [number, number] = [-99, -99];
  #blow: Blow | null = null;
  /** máy quay đang trôi tới tuyệt chiêu; `#now` là giờ của lần vẽ trước */
  #push: Shot = REST;
  #now = 0;
  showBoxes = false;
  paused = false;
  constructor() {
    super('fight');
  }
  /** Phaser dùng lại đúng một scene cho mọi trận, nên trạng thái cũ phải bỏ hết ở đây. */
  init(d: { match: Match; stage: Stage }): void {
    this.#stage = d.stage;
    this.#match = d.match;
    this.#ticker = new FixedTicker();
    this.#hud = new HudModel();
    this.#live = [];
    this.#grey = null;
    this.#scene = null;
    this.#fx = [[], []];
    this.#landed = [-99, -99];
    this.#blow = null;
    this.#push = REST;
    this.paused = false;
  }
  create(): void {
    this.cameras.main.setZoom(VIEW.zoom).centerOn(320, 180);
    this.add.image(0, 0, `stage-${this.#stage.id}`).setOrigin(0).setDisplaySize(VIEW.width, VIEW.height).setDepth(0);
    this.#dark = this.add.rectangle(320, 180, 660, 380, 0x000000, 0.6).setDepth(6).setVisible(false);
    this.#cut = this.add.image(0, 0, 'fx').setOrigin(0.5, 1).setDepth(8).setVisible(false);
    this.#views = [new FighterView(this, 0), new FighterView(this, 1)];
    this.#shots = [fxImage(this).setDepth(20), fxImage(this).setDepth(20)];
    this.#dust = [fxImage(this).setDepth(12), fxImage(this).setDepth(12)];
    this.#rays = this.add.graphics().setDepth(7);
    this.#ink = [this.add.graphics().setDepth(7.5), this.add.graphics().setDepth(21)];
    this.#title = this.add
      .text(0, 0, '', {
        fontFamily: '"Comic Sans MS", cursive',
        fontSize: 30,
        fontStyle: 'bold italic',
        color: '#ffffff',
        stroke: '#241712',
        strokeThickness: 7,
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(31)
      .setVisible(false);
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
    sound.begin(this.#match.state, this.#stage.id);
    this.events.once('shutdown', () => {
      window.removeEventListener('keydown', onKey);
      sound.music('menu');
    });
  }
  override update(time: number): void {
    this.#ticker.pump(time, () => {
      if (this.paused) return;
      const s = this.#match.state;
      this.#before = {
        frame: s.frame,
        at: [spot(s.fighters[0]), spot(s.fighters[1])],
        moves: [s.fighters[0].actionFrame, s.fighters[1].actionFrame],
      };
      this.#match.tick();
    });
    const s = this.#match.state;
    if (s.cinematic) this.#push = REST;
    else if (!this.paused) this.#push = glide(this.#push, calm() ? null : pushFor(s), Math.min(50, time - this.#now));
    this.#now = time;
    this.render();
  }
  /** Màn hình nhanh hơn 60 Hz: vẽ nhân vật trượt dần từ chỗ của nhịp trước tới chỗ của nhịp này. */
  #slip(i: 0 | 1): { x: number; y: number } {
    const s = this.#match.state,
      b = this.#before,
      now = spot(s.fighters[i]);
    if (!b || this.paused || s.cinematic || s.frame !== b.frame + 1) return { x: 0, y: 0 };
    const dx = b.at[i].x - now.x,
      dy = b.at[i].y - now.y,
      k = 1 - this.#ticker.alpha;
    return Math.abs(dx) + Math.abs(dy) > 40 ? { x: 0, y: 0 } : { x: dx * k, y: dy * k }; // nhảy xa là bị đặt chỗ mới, không phải đang đi
  }
  /** Khung của động tác, có phần lẻ khi vẽ giữa hai nhịp. Đang khựng hay vừa đổi động tác thì đứng đúng khung. */
  #at(i: 0 | 1): number {
    const s = this.#match.state,
      b = this.#before,
      now = s.fighters[i].actionFrame;
    return b && !this.paused && s.frame === b.frame + 1 && now === b.moves[i] + 1 ? b.moves[i] + this.#ticker.alpha : now;
  }
  render(): void {
    const s = this.#match.state,
      pair = [skins[s.fighters[0].char], skins[s.fighters[1].char]] as const;
    for (const e of this.#match.drainEvents()) {
      // sim ghi chỗ đứng của người ra đòn; tia lửa và chữ phải nổ trên người ăn đòn
      const onVictim = e.type === 'hit' || e.type === 'block' || e.type === 'cinematicHit';
      const at = onVictim ? s.fighters[e.fighter === 0 ? 1 : 0] : e;
      if (e.type === 'land') this.#landed[e.fighter] = e.frame;
      const impact = onVictim ? impactOf(s, e) : { strength: 1 as const, dir: s.fighters[e.fighter].facing, up: 45, angle: 0 };
      sound.hear(e, s, impact.strength);
      for (const x of effectsFor(e, pair, impact)) {
        if (s.frame - e.frame >= x.frames) continue; // vừa nhảy cóc nhiều khung: chuyện đã qua thì thôi
        const gap = x.kind === 'word' ? 24 : x.kind === 'ring' ? 8 : 0; // đòn nhiều nhịp thì đừng chồng chữ và vòng sóng
        const crowded = gap > 0 && this.#live.some((l) => l.spec.kind === x.kind && e.frame - l.born < gap && l.born < e.frame);
        if (!crowded) this.#spawn(x, at.x / 100, at.y / 100, e.frame);
        if (x.shake) this.cameras.main.shake(x.frames * 12, x.shake / 4000, true);
        if (x.kind === 'flash') this.cameras.main.flash(x.frames * 16, 255, 255, 255, true);
        if (x.punch) this.#blow = { at: e.frame, x: at.x / 100, y: VIEW.floorY - at.y / 100 - 45, power: x.punch };
      }
    }
    sound.watch(s, this.#stage.id);
    const shot = join(this.#push, shotAt(s.frame, s.cinematic ? null : this.#blow));
    this.cameras.main.setZoom(VIEW.zoom * shot.zoom).centerOn(shot.x, shot.y);
    this.#views.forEach((v, i) => v.update(s, s.frame - this.#landed[i as 0 | 1], this.#slip(i as 0 | 1)));
    this.#dust.forEach((img, i) => {
      const p = runDust(s, i as 0 | 1);
      img.setVisible(!!p);
      if (p)
        img
          .setFrame(fxFrame(p.sprite), false, false)
          .setPosition(p.x, VIEW.floorY - p.y)
          .setScale(p.dir * FX * p.scale, FX * p.scale)
          .setAlpha(p.alpha);
    });
    this.#shots.forEach((img, i) => {
      const p = s.projectiles[i];
      img.setVisible(!!p);
      if (!p) return;
      const kind = characters[s.fighters[p.owner].char].moves[p.move].behaviors.find((b) => b.type === 'projectile'),
        shot = s.fighters[p.owner].char === 'locksmith' ? 'locksmithLock' : kind?.range === null ? 'wow' : 'wave',
        n = Math.trunc(p.traveled / 1800) % 3;
      img
        .setFrame(fxFrame(`${shot}${n + 1}`), false, false)
        .setPosition(Math.round(p.x / 50) / 2, VIEW.floorY + (p.move === 'ult' ? 30 : 0)) // đạn tuyệt chiêu to gấp 1,8
        .setScale(p.dir * FX * (p.move === 'ult' ? 1.8 : 1), FX * (p.move === 'ult' ? 1.8 : 1));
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
      const x = l.spec;
      if (x.kind === 'word') {
        const pop = 1 + 0.7 * (1 - easeOut(t / 7)); // chữ đập vào rồi thu lại
        l.obj
          .setY(l.obj.getData('y') - t * 0.7)
          .setScale(pop)
          .setAlpha(Math.min(1, (1 - k) * 4));
        return true;
      }
      if (x.kind === 'flash') return true;
      const list = SPRITES[x.kind],
        z = FX * ((x.scale ?? 1) + ((x.grow ?? x.scale ?? 1) - (x.scale ?? 1)) * easeOut(k)),
        dir = x.dir ?? 1;
      (l.obj as Phaser.GameObjects.Image)
        .setFrame(fxFrame(list[Math.min(list.length - 1, Math.trunc(k * list.length))]!), false, false)
        .setScale(dir * z, z * (x.flat ?? 1))
        .setAngle(dir * (x.angle ?? 0))
        .setAlpha(k < 0.6 ? 1 : (1 - k) / 0.4);
      return true;
    });
    this.#draw.draw(this.#hud.update(s), s, shot);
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
      if (this.#scene && !calm()) this.cameras.main.flash(220, 255, 255, 255, true); // cảnh kết ở màn trắng, trận đấu hiện ra từ đó
      this.#scene?.destroy();
      this.#scene = null;
    } else {
      this.#scene ??= skins[s.fighters[c.attacker].char].cinematic(this, s, c.attacker, `stage-${this.#stage.id}`);
      // cũng như #slip: vẽ từ nhịp trước trôi dần tới nhịp này
      if (!this.paused) this.#scene.update(c.frame - 1 + this.#ticker.alpha);
    }
    for (const v of this.#views) v.visible = !this.#scene;
    this.#grey?.setActive(this.#scene?.grey ?? false);
  }
  /** Mỗi hiệu ứng tính lại từ actionFrame mỗi lần vẽ, nên không cần nhớ gì và tua lại vẫn đúng. */
  #moveFx(): void {
    const s = this.#match.state,
      [back, front] = this.#ink;
    back.clear();
    front.clear();
    if (!s.cinematic)
      for (const i of [0, 1] as const) {
        const f = s.fighters[i],
          paint = f.action === 'move' && f.move ? skins[f.char].paint?.[f.move] : undefined,
          slip = this.#slip(i);
        paint?.(back, front, {
          f: this.#at(i),
          x: f.x / 100 + slip.x,
          y: VIEW.floorY - f.y / 100 - slip.y,
          floor: VIEW.floorY,
          facing: f.facing,
          calm: calm(),
        });
      }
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
          ? { x: f.x / 100 + this.#slip(i as 0 | 1).x, y: f.y / 100 + this.#slip(i as 0 | 1).y, facing: f.facing }
          : { x: img.getData('x') as number, y: img.getData('y') as number, facing: img.getData('facing') as number };
        const n = x.each ? Math.trunc(t / x.each) % x.sprites.length : Math.trunc((t * x.sprites.length) / x.frames),
          look = fxAt(x.sprites[n]!),
          p = t / x.frames,
          flip = x.text ? 1 : from.facing,
          z = (x.scale ?? 1) + ((x.scaleTo ?? x.scale ?? 1) - (x.scale ?? 1)) * p;
        if (t === 0 && !img.visible) {
          if (x.shake) this.cameras.main.shake(150, (x.shake / 4000) * (calm() ? 0.3 : 1), true);
          if (x.sfx) sound.play(x.sfx, 0.8);
          if (x.voice) void sound.say(x.voice, true);
        }
        img
          .setVisible(true)
          .setTexture(look.texture)
          .setFrame(look.frame, false, false)
          .setOrigin(look.ox, look.oy)
          .setPosition(
            from.x + from.facing * (x.x + (x.vx ?? 0) * t),
            VIEW.floorY - (x.ground ? 0 : from.y) - x.y - (x.vy ?? 0) * t,
          )
          .setScale(flip * look.px * z, look.px * z)
          .setAngle(flip * ((x.angle ?? 0) + (x.spin ?? 0) * t))
          .setAlpha(x.fade ? 1 - p : 1)
          .setDepth(x.behind ? 9 : 22);
      });
    });
  }
  /** Tung tuyệt chiêu: vạch tốc độ toả ra từ người ra đòn, chân dung trượt vào, tên chiêu đập xuống. */
  #cutIn(): void {
    const s = this.#match.state,
      act = activation(s),
      g = this.#rays.clear();
    this.#cut.setVisible(!!act);
    this.#title.setVisible(!!act);
    if (!act) return;
    const on = { ...act, t: Math.max(0, act.t - (this.paused ? 0 : 1 - this.#ticker.alpha)) }; // trượt mượt giữa hai nhịp
    const f = s.fighters[on.who],
      look = skins[f.char].looks[lookOf(s, on.who).endsWith('-p2') ? 1 : 0],
      side = on.who === 0 ? 1 : -1,
      out = Math.max(0, 1 - (on.n - on.t) / 4), // 4 khung cuối trượt ra
      slide = easeOut(on.t / 7);
    speedLines(f.x / 100, VIEW.floorY - f.y / 100 - 42, on.t).forEach((p, k) =>
      g.fillStyle(k % 3 ? 0xffffff : look.color, k % 3 ? 0.5 : 0.85).fillTriangle(...p),
    );
    // dải màu chéo sau lưng chân dung
    const w = 230 * slide * (1 - out),
      x = on.who === 0 ? 0 : 640;
    g.fillStyle(0x241712, 0.9).fillPoints(this.#band(x, side, w + 12), true);
    g.fillStyle(look.color, 1).fillPoints(this.#band(x, side, w), true);
    this.#cut
      .setTexture(`${lookOf(s, on.who)}-portrait`)
      .setPosition(320 - side * (480 - 280 * slide - on.t * 0.8 + 260 * out), 362)
      .setScale(side * (0.43 + 0.0018 * on.t), 0.43 + 0.0018 * on.t);
    const pop = easeOut(on.t / 6);
    this.#title
      .setText(characters[f.char].moves[f.move!].name.toUpperCase())
      .setPosition(320 + side * 80, 92)
      .setScale(1.8 - 0.8 * pop)
      .setAngle(-side * 4)
      .setAlpha(pop * (1 - out));
  }
  #band(x: number, side: number, w: number): Phaser.Math.Vector2[] {
    return (
      [
        [x - side * 40, -10],
        [x + side * w, -10],
        [x + side * (w - 70), 370],
        [x - side * 40, 370],
      ] as const
    ).map(([a, b]) => new Phaser.Math.Vector2(a, b));
  }
  #spawn(spec: EffectSpec, x: number, y: number, born: number): void {
    if (spec.kind === 'flash') return;
    const wordY = Math.max(110, 210 - y); // người ăn đòn đang ở trên cao thì chữ vẫn nằm dưới thanh máu
    const obj =
      spec.kind === 'word'
        ? this.add
            .text(Math.max(70, Math.min(570, x)), wordY, spec.text ?? '', {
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
            .setFrame(fxFrame(SPRITES[spec.kind][0]!), false, false)
            .setPosition(x + (spec.side ?? 0), VIEW.floorY - y - (spec.up ?? 0));
    obj.setDepth(spec.kind === 'streak' ? 29 : 30).setData('y', wordY);
    this.#live.push({ obj, born, frames: spec.frames, spec });
  }
}

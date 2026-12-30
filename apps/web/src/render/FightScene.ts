import Phaser from 'phaser';
import { sound } from '../audio/sound.ts';
import { ArenaView } from './arenaView.ts';
import { SceneryView } from './sceneryView.ts';
import { defOf, hitRect, hurtRect, objectRect, projectileRect } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import { skins } from '../characters/skins.ts';
import { FixedTicker } from '../loop/fixedTicker.ts';
import type { Match } from '../match/match.ts';
import type { Stage } from '../stages.ts';
import { calm } from '../ui/dom.ts';
import { drawnAt, lookOf } from './animation.ts';
import type { CinematicView } from './cinematics/types.ts';
import { VIEW } from './coords.ts';
import { SPRITES, effectsFor, impactOf } from './effects.ts';
import type { EffectSpec } from './effects.ts';
import { FighterView, fxFrame, FX, fxImage } from './fighterView.ts';
import { cutInOf, fxOf, wordsOf } from './forms.ts';
import { anchorOf, fxTime, lingers, starts, tailTime } from './moveFx.ts';
import type { MoveFx, Showing } from './moveFx.ts';
import { fxAt, hasFx } from './fxSheets.ts';
import type { FxLook } from './fxSheets.ts';
import { HudModel } from './hudModel.ts';
import { HudDraw } from './hudView.ts';
import { REST, activation, easeOut, glide, join, pushFor, runDust, shotAt, speedLines } from './motion.ts';
import type { Blow, Shot } from './motion.ts';
import { shotLook } from './objects.ts';
import { PropView, blueprint } from './propView.ts';
import { HealMeter } from './status.ts';
import { paintStatus } from './statusPaint.ts';

interface Live {
  obj: Phaser.GameObjects.Image | Phaser.GameObjects.Text;
  born: number;
  frames: number;
  spec: EffectSpec;
  /** người ăn đòn, cho thứ đội trên đầu họ */
  who: 0 | 1;
}
interface Spot {
  x: number;
  y: number;
}
/** Hiệu ứng còn dở của đòn vừa bị huỷ: tới khung `t` lúc trận ở khung `frame`, nằm yên ở `place`. */
interface Tail extends NonNullable<Showing> {
  img: Phaser.GameObjects.Image;
  frame: number;
  place: Spot & { facing: number };
  big: number;
  who: 0 | 1;
}
const spot = (f: { x: number; y: number }): Spot => ({ x: f.x / 100, y: f.y / 100 });
export class FightScene extends Phaser.Scene {
  #match!: Match;
  #stage!: Stage;
  #ticker = new FixedTicker();
  #views: FighterView[] = [];
  #hud = new HudModel();
  #heal = new HealMeter();
  #props!: PropView;
  #arena!: ArenaView;
  #scenery!: SceneryView;
  #draw!: HudDraw;
  #dark!: Phaser.GameObjects.Rectangle;
  #cut!: Phaser.GameObjects.Image;
  #grey: Phaser.Filters.ColorMatrix | null = null;
  #shots: Phaser.GameObjects.Image[] = [];
  #before: { frame: number; at: readonly [Spot, Spot]; moves: readonly [number, number] } | null = null;
  #live: Live[] = [];
  /** Vật ném ra từ dạng nào: hết biến hình giữa chừng thì cái nón vẫn là nón, không hoá ra cái túi trùm đầu. */
  #thrown: [Partial<Record<MoveId, 0 | 1>>, Partial<Record<MoveId, 0 | 1>>] = [{}, {}];
  #scene: CinematicView | null = null;
  #fx: [Phaser.GameObjects.Image[], Phaser.GameObjects.Image[]] = [[], []];
  /** hiệu ứng của đòn thường đã bị huỷ, còn diễn nốt tại chỗ */
  #tails: Tail[] = [];
  #lastMove: [MoveId | null, MoveId | null] = [null, null];
  /** nét vẽ của chiêu, một lớp sau và một lớp trước nhân vật */
  #ink!: readonly [Phaser.GameObjects.Graphics, Phaser.GameObjects.Graphics];
  #boxes!: Phaser.GameObjects.Graphics;
  #dust: Phaser.GameObjects.Image[] = [];
  #rays!: Phaser.GameObjects.Graphics;
  #title!: Phaser.GameObjects.Text;
  /** khung chạm đất gần nhất của mỗi người, và cú đánh nặng gần nhất: chỉ dùng để vẽ */
  #landed: [number, number] = [-99, -99];
  #armored: [number, number] = [-99, -99];
  #blow: Blow | null = null;
  /** khung rung máy gần nhất */
  #shaken = -999;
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
    this.#heal = new HealMeter();
    this.#live = [];
    this.#thrown = [{}, {}];
    this.#shots = [];
    this.#before = null;
    this.#grey = null;
    this.#scene = null;
    this.#fx = [[], []];
    this.#tails = [];
    this.#lastMove = [null, null];
    this.#landed = [-99, -99];
    this.#armored = [-99, -99];
    this.#blow = null;
    this.#push = REST;
    this.paused = false;
  }
  create(): void {
    this.cameras.main.setZoom(VIEW.zoom).centerOn(320, 180);
    this.add.image(0, 0, `map-${this.#stage.id}`).setOrigin(0).setDisplaySize(VIEW.width, VIEW.height).setDepth(0);
    this.#dark = this.add.rectangle(320, 180, 660, 380, 0x000000, 0.6).setDepth(6).setVisible(false);
    this.#cut = this.add.image(0, 0, 'fx').setOrigin(0.5, 1).setDepth(8).setVisible(false);
    this.#views = [new FighterView(this, 0), new FighterView(this, 1)];
    this.#props = new PropView(this);
    this.#arena = new ArenaView(this);
    this.#scenery = new SceneryView(this, this.#stage.id);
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
    sound.begin(this.#match.state, this.#stage.music ?? this.#stage.id);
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
  /** Rung máy: chỉ cú thật mạnh, rung nhỏ và ngắn, và mỗi giây rưỡi nhiều nhất một lần, để combo dài không chóng mặt. */
  #quake(power: number, frame: number): void {
    const since = frame - this.#shaken;
    if (power < 4 || (since >= 0 && since < 90)) return;
    this.#shaken = frame;
    this.cameras.main.shake(130, (Math.min(10, power) / 9000) * (calm() ? 0.3 : 1), true);
  }
  render(): void {
    const s = this.#match.state,
      pair = [wordsOf(s.fighters[0]), wordsOf(s.fighters[1])] as const;
    const still = calm();
    for (const e of this.#match.drainEvents()) {
      // sim ghi chỗ đứng của người ra đòn; tia lửa và chữ phải nổ trên người ăn đòn
      const onVictim = e.type === 'hit' || e.type === 'block' || e.type === 'cinematicHit';
      const at = onVictim ? s.fighters[e.fighter === 0 ? 1 : 0] : e;
      if (e.type === 'land') this.#landed[e.fighter] = e.frame;
      if (e.type === 'armor') this.#armored[e.fighter] = e.frame;
      const impact = onVictim ? impactOf(s, e) : { strength: 1 as const, dir: s.fighters[e.fighter].facing, up: 45, angle: 0 };
      sound.hear(e, s, impact.strength);
      const who = (onVictim ? 1 - e.fighter : e.fighter) as 0 | 1;
      // trúng đòn khác là cái túi đang đội văng ra
      if (e.type === 'hit') this.#live = this.#live.filter((l) => !l.spec.worn || l.who !== who || (l.obj.destroy(), false));
      if (e.type === 'projectileSpawn' && e.move) this.#thrown[e.fighter][e.move] = s.fighters[e.fighter].form ? 1 : 0;
      const from = onVictim && e.move ? this.#thrown[e.fighter][e.move] : undefined,
        own = from === undefined ? pair[e.fighter] : wordsOf({ char: s.fighters[e.fighter].char, form: from }),
        words = e.fighter ? ([pair[0], own] as const) : ([own, pair[1]] as const);
      for (const x of effectsFor(e, words, impact)) {
        if (s.frame - e.frame >= x.frames) continue; // vừa nhảy cóc nhiều khung: chuyện đã qua thì thôi
        const gap = x.kind === 'word' ? 45 : x.kind === 'ring' ? 8 : 0; // đòn nhiều nhịp thì đừng chồng chữ và vòng sóng
        const crowded = gap > 0 && this.#live.some((l) => l.spec.kind === x.kind && e.frame - l.born < gap && l.born < e.frame);
        if (!crowded) this.#spawn(x, at.x / 100, at.y / 100, e.frame, who);
        if (x.shake) this.#quake(x.shake, e.frame);
        // chớp cả màn hình chỉ dành cho lúc ra tuyệt chiêu, biến hình và KO
        if (x.kind === 'flash' && x.frames >= 8 && !still) this.cameras.main.flash(x.frames * 12, 255, 255, 255, true);
        if (x.punch) this.#blow = { at: e.frame, x: at.x / 100, y: VIEW.floorY - at.y / 100 - 45, power: x.punch };
      }
    }
    for (const { who, amount } of this.#heal.update(s)) {
      const f = s.fighters[who];
      this.#spawn({ kind: 'word', x: f.x, y: f.y, frames: 40, text: `+${amount}`, size: 19, color: '#4dea7d' }, f.x / 100, f.y / 100, s.frame, who);
    }
    sound.watch(s, this.#stage.music ?? this.#stage.id);
    const shot = join(this.#push, shotAt(s.frame, s.cinematic ? null : this.#blow));
    this.cameras.main.setZoom(VIEW.zoom * shot.zoom).centerOn(shot.x, shot.y);
    this.#views.forEach((v, i) => v.update(s, s.frame - this.#landed[i as 0 | 1], s.frame - this.#armored[i as 0 | 1], this.#slip(i as 0 | 1)));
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
    this.#props.update(s, still);
    this.#arena.update(s, this.#stage.rule, still);
    this.#scenery.update(s.frame, !!s.cinematic, still);
    this.#dark.setVisible(s.freeze > 0 || !!s.cinematic);
    this.#cutIn();
    this.#cinema();
    this.#moveFx();
    this.#fly();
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
      if (x.worn) {
        const v = s.fighters[l.who],
          slip = this.#slip(l.who);
        if (v.action !== 'hitstun' && v.action !== 'falling') {
          l.obj.destroy();
          return false;
        }
        // lúc khựng thì đầu ngả ra sau
        l.obj.setPosition(v.x / 100 + slip.x - v.facing * 11, VIEW.floorY - v.y / 100 - slip.y - (defOf(v).stand.h - 22)).setAngle(-v.facing * 14);
      }
      const list = SPRITES[x.kind],
        look = fxAt(list[Math.min(list.length - 1, Math.trunc(k * list.length))]!),
        z = look.px * ((x.scale ?? 1) + ((x.grow ?? x.scale ?? 1) - (x.scale ?? 1)) * easeOut(k)),
        dir = x.dir ?? 1;
      (l.obj as Phaser.GameObjects.Image)
        .setTexture(look.texture)
        .setFrame(look.frame, false, false)
        .setOrigin(look.ox, look.oy)
        .setTint(x.tint ?? 0xffffff)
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
      for (const o of s.objects) r(objectRect(s, o, 'touch'), 0xffa000);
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
      this.#scene ??= skins[s.fighters[c.attacker].char].cinematic?.(this, s, c.attacker, `map-${this.#stage.id}`) ?? null;
      // cũng như #slip: vẽ từ nhịp trước trôi dần tới nhịp này
      if (!this.paused) this.#scene?.update(c.frame - 1 + this.#ticker.alpha);
    }
    for (const v of this.#views) v.visible = !this.#scene;
    this.#grey?.setActive(this.#scene?.grey ?? false);
  }
  /** Đạn đang bay, bao nhiêu viên cũng vẽ đủ. Chạy sau #moveFx vì vẽ chung lớp nét phía trước. */
  #fly(): void {
    const s = this.#match.state;
    while (this.#shots.length < s.projectiles.length) this.#shots.push(fxImage(this).setDepth(20));
    this.#shots.forEach((img, i) => {
      const p = s.projectiles[i],
        shot = p && shotLook(s, p);
      img.setVisible(!!shot && (shot.self || hasFx(shot.sprite)) && !s.cinematic);
      if (!shot || s.cinematic) return;
      const x = Math.round(p.x / 50) / 2,
        y = VIEW.floorY - shot.y;
      if (!shot.self && !hasFx(shot.sprite)) {
        blueprint(this.#ink[1], x, VIEW.floorY - 36, (p.dir * p.traveled) / 2600);
        return;
      }
      const look = this.#look(p.owner, shot.sprite, shot.self);
      img
        .setTexture(look.texture)
        .setFrame(look.frame, false, false)
        .setOrigin(look.ox, look.oy)
        .setPosition(x + p.dir * (look.dx + (shot.dx ?? 0)), y + look.dy)
        .setAngle(p.dir * (look.angle + shot.angle))
        .setScale(p.dir * look.px * shot.scale * look.sx, look.px * shot.scale * look.sy);
    });
  }
  /** Một hình hiệu ứng, hoặc một dáng của chính người chơi `i` khi là phân thân. */
  #look(i: 0 | 1, name: string, self?: true): FxLook & { dx: number; dy: number; sx: number; sy: number; angle: number } {
    if (!self) return { ...fxAt(name), dx: 0, dy: 0, sx: 1, sy: 1, angle: 0 };
    const { art, key } = this.#views[i]!.outfit,
      d = drawnAt(art, Math.max(0, art.poses.indexOf(name)));
    return {
      texture: key,
      frame: d.frame,
      px: 1 / (art.scale ?? 2),
      ox: art.cell.x / art.cell.w,
      oy: art.cell.y / art.cell.h,
      dx: d.x,
      dy: d.y,
      sx: d.sx,
      sy: d.sy,
      angle: d.angle,
    };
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
          table = (f.form && skins[f.char].form?.paint) || skins[f.char].paint,
          paint = f.action === 'move' && f.move ? table?.[f.move] : undefined,
          slip = this.#slip(i),
          foe = s.fighters[i ? 0 : 1];
        paint?.(back, front, {
          f: this.#at(i),
          x: f.x / 100 + slip.x,
          y: VIEW.floorY - f.y / 100 - slip.y,
          floor: VIEW.floorY,
          facing: f.facing,
          calm: calm(),
          charge: f.charge,
          foe: { x: foe.x / 100, y: VIEW.floorY - foe.y / 100 },
        });
        if (this.#views[i]!.hidden) continue; // đang ở trong túi
        paintStatus(back, front, s, f, {
          x: f.x / 100 + slip.x,
          y: VIEW.floorY - f.y / 100 - slip.y,
          floor: VIEW.floorY,
          scale: this.#views[i]!.outfit.scale,
          aura: this.#views[i]!.outfit.aura,
          calm: calm(),
        });
      }
    this.#fx.forEach((pool, i) => {
      const f = s.fighters[i as 0 | 1],
        big = this.#views[i]!.outfit.scale, // người to thì hiệu ứng của họ cũng to
        list = f.action === 'move' && f.move && !s.cinematic ? fxOf(f, f.move) : [];
      const move = f.action === 'move' ? f.move : null;
      if (lingers(this.#lastMove[i]!, move) && !s.cinematic)
        for (const img of pool) {
          const was = img.getData('showing') as Showing | undefined;
          if (!was || !img.visible || was.fx.clock) continue;
          const place = { x: img.getData('x') as number, y: img.getData('y') as number, facing: img.getData('facing') as number };
          this.#tails.push({ img: fxImage(this), ...was, frame: s.frame, place, big, who: i as 0 | 1 });
        }
      this.#lastMove[i] = move;
      while (pool.length < list.length) pool.push(fxImage(this));
      pool.forEach((img, k) => {
        const x = list[k],
          t = x ? fxTime(f, x) : -1;
        // tên hình sai thì bộ test báo; trong trận chỉ bỏ qua hình đó chứ không làm đứng cả game
        if (!x || t < 0 || t >= x.frames || !(x.self || x.sprites.every(hasFx))) {
          img.setVisible(false).setData('showing', null);
          return;
        }
        const fresh = starts((img.getData('showing') as Showing | undefined) ?? null, x, t);
        const foe = s.fighters[i ? 0 : 1],
          base = anchorOf(x, { x: f.x / 100, y: f.y / 100 }, f.facing, { x: foe.x / 100, y: foe.y / 100 }),
          slip = this.#slip((x.foe === undefined ? i : 1 - i) as 0 | 1);
        // hiệu ứng bám theo người thì nhớ luôn chỗ mới nhất, để lúc đòn bị huỷ nó nằm lại đúng đó
        if (fresh || x.follow) img.setData({ ...base, facing: f.facing });
        img.setData('showing', { fx: x, t } satisfies Showing);
        const from = x.follow
          ? { x: base.x + slip.x, y: base.y + slip.y, facing: f.facing }
          : { x: img.getData('x') as number, y: img.getData('y') as number, facing: img.getData('facing') as number };
        // trễ vài khung thì vẫn kêu và rung, trễ quá thì thôi
        if (fresh && t < 5) {
          if (x.shake) this.#quake(x.shake, s.frame);
          if (x.sfx) sound.play(x.sfx, 0.8);
          if (x.voice) void sound.say(x.voice, true);
        }
        this.#drawFx(img, x, t, from, big, i as 0 | 1);
      });
    });
    this.#tails = this.#tails.filter((x) => {
      const t = s.cinematic ? null : tailTime(x, s.frame);
      if (t === null) x.img.destroy();
      else this.#drawFx(x.img, x.fx, t, x.place, x.big, x.who);
      return t !== null;
    });
  }
  /** Vẽ khung thứ `t` của một hiệu ứng, neo ở `from`. */
  #drawFx(img: Phaser.GameObjects.Image, x: MoveFx, t: number, from: { x: number; y: number; facing: number }, big: number, who: 0 | 1): void {
    const n = x.each ? Math.trunc(t / x.each) % x.sprites.length : Math.trunc((t * x.sprites.length) / x.frames),
      look = this.#look(who, x.sprites[n]!, x.self),
      p = t / x.frames,
      flip = x.text ? 1 : x.back ? -from.facing : from.facing,
      z = big * ((x.scale ?? 1) + ((x.scaleTo ?? x.scale ?? 1) - (x.scale ?? 1)) * p);
    img
      .setVisible(true)
      .setTexture(look.texture)
      .setFrame(look.frame, false, false)
      .setOrigin(look.ox, look.oy)
      .setPosition(
        from.x + from.facing * (x.x * big + (x.vx ?? 0) * t + look.dx),
        VIEW.floorY - (x.ground ? 0 : from.y) - x.y * big - (x.vy ?? 0) * t + look.dy,
      )
      .setScale(flip * look.px * z * look.sx, look.px * z * look.sy)
      .setAngle(flip * ((x.angle ?? 0) + (x.spin ?? 0) * t + look.angle))
      .setAlpha((x.alpha ?? 1) * (x.fade ? 1 - p : 1))
      .setBlendMode(x.glow ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL)
      .setDepth(x.behind ? 9 : 22);
  }
  /** Tung tuyệt chiêu: vạch tốc độ toả ra từ người ra đòn, chân dung trượt vào, tên chiêu đập xuống. */
  #cutIn(): void {
    const s = this.#match.state,
      act = activation(s),
      g = this.#rays.clear();
    this.#cut.setVisible(!!act?.portrait);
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
    const pop = easeOut(on.t / (on.portrait ? 6 : 4)),
      name = defOf(f).moves[f.move!].name.toUpperCase();
    this.#title
      .setText(name)
      .setPosition(320 + side * (on.portrait ? 80 : 0), 92)
      .setScale((on.portrait ? 1 : 0.8) * (1.8 - 0.8 * pop))
      .setAngle(-side * 4)
      .setAlpha(pop * (1 - out));
    if (!on.portrait) return;
    // dải màu chéo sau lưng chân dung
    const w = 230 * slide * (1 - out),
      x = on.who === 0 ? 0 : 640;
    g.fillStyle(0x241712, 0.9).fillPoints(this.#band(x, side, w + 12), true);
    g.fillStyle(look.color, 1).fillPoints(this.#band(x, side, w), true);
    this.#cut
      .setTexture(cutInOf(s, on.who, (key) => this.textures.exists(key)))
      .setPosition(320 - side * (480 - 280 * slide - on.t * 0.8 + 260 * out), 362)
      .setScale(side * (0.43 + 0.0018 * on.t), 0.43 + 0.0018 * on.t);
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
  #spawn(spec: EffectSpec, x: number, y: number, born: number, who: 0 | 1): void {
    if (spec.kind === 'flash') return;
    if (spec.kind !== 'word' && !SPRITES[spec.kind].every(hasFx)) return; // hình chưa vẽ xong thì thôi
    const wordY = Math.max(110, 210 - y - (spec.kind === 'word' ? (spec.up ?? 0) : 0)); // người ăn đòn đang ở trên cao thì chữ vẫn nằm dưới thanh máu
    const obj =
      spec.kind === 'word'
        ? this.add
            .text(x, wordY, spec.text ?? '', {
              fontFamily: '"Comic Sans MS", cursive',
              fontSize: spec.size ?? 20,
              fontStyle: 'bold',
              color: spec.color ?? '#ff4fd8',
              stroke: '#241712',
              strokeThickness: spec.size && spec.size > 24 ? 7 : 4,
              resolution: 2,
            })
            .setOrigin(0.5)
        : fxImage(this).setPosition(x + (spec.side ?? 0), VIEW.floorY - (spec.floor ? 0 : y) - (spec.up ?? 0));
    // chữ dài cỡ nào cũng nằm trọn trong màn hình
    if (spec.kind === 'word') obj.setX(Math.max(obj.width / 2 + 6, Math.min(634 - obj.width / 2, x)));
    obj.setDepth(spec.behind ? 9 : spec.kind === 'streak' ? 29 : 30).setData('y', wordY);
    this.#live.push({ obj, born, frames: spec.frames, spec, who });
  }
}

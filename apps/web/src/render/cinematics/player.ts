import type Phaser from 'phaser';
import type { CharacterId } from '@meme/sim';
import fxSheet from '../../art/fx/sheet.json' with { type: 'json' };
import { skins } from '../../characters/skins.ts';
import { calm } from '../../ui/dom.ts';
import { lookOf } from '../animation.ts';
import type { CharacterArt, SheetInfo } from '../animation.ts';
import dogeCuts from '../../../../../tools/art/pictures/doge.cuts.json' with { type: 'json' };
import chadCuts from '../../../../../tools/art/pictures/gigachad.cuts.json' with { type: 'json' };
import { cameraOf, compose, frameAt, isOn, pictureAt, shotAt, spotOf } from './engine.ts';
import type { Cast, Layer, Scene, Shot, Spot } from './engine.ts';
import { FX_ART } from './fxArt.ts';
import type { MakeCinematic } from './types.ts';

const fx: SheetInfo = fxSheet,
  FX = 1 / fxSheet.scale; // không lấy từ fighterView: file đó kéo theo Phaser thật
/** Tên các tấm ảnh, cùng thứ tự với `frames` của nhân vật (xem buildPictures). */
export const PICTURES: Readonly<Record<CharacterId, readonly string[]>> = {
  doge: Object.keys(dogeCuts),
  gigachad: Object.keys(chadCuts),
};
export type WriteScene = (c: Cast) => Scene;
type Image = Phaser.GameObjects.Image;
/** Vẽ một lớp ở thời điểm f; `null` = giấu đi. */
type Draw = (f: number | null, scene: Scene, shot: Shot) => void;

/** Dựng một cảnh thành hình. Người ra đòn đứng bên phải thì cả cảnh lật ngược, riêng chữ thì không. */
export function play(write: WriteScene): MakeCinematic {
  return (phaser, s, attacker, stage) => {
    const foe = attacker === 0 ? 1 : 0,
      still = calm(),
      side = s.fighters[attacker].facing,
      cast = { me: s.fighters[attacker].char, foe: s.fighters[foe].char, calm: still },
      scene = write(cast),
      keys = { me: lookOf(s, attacker), foe: lookOf(s, foe) };
    const root = phaser.add
      .container(side === 1 ? 0 : 640, 0)
      .setScale(side, 1)
      .setDepth(40);
    const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => {
      root.add(o);
      return o;
    };
    const set = (o: Image | Phaser.GameObjects.Text | Phaser.GameObjects.Graphics, p: Spot, base = 1, mirror = 1) =>
      o
        .setPosition(p.x, p.y)
        .setScale(p.sx * base * mirror, p.sy * base)
        .setAngle(p.angle)
        .setAlpha(p.alpha)
        .setVisible(p.alpha > 0.003);

    const make = (l: Layer): Draw => {
      const at = (sc: Scene, shot: Shot, f: number) => compose(cameraOf(sc, shot, f, l.near ?? 1, still), spotOf(shot, l, f));
      if (l.kind === 'actor') {
        const art: CharacterArt = skins[cast[l.who]].art,
          { cell, frames } = art,
          px = 1 / (art.scale ?? 2),
          image = () => add(phaser.add.image(0, 0, keys[l.who]).setVisible(false));
        const ghosts = (still ? [] : (l.trail ?? [])).map((back) => ({ back, img: image() })),
          old = image(),
          now = image();
        const show = (img: Image, name: string, p: Spot) => {
          const i = PICTURES[cast[l.who]].indexOf(name),
            [, , w, h, dx, dy] = frames[i]!;
          img.setFrame(i, false, false);
          if (l.pivot === 'feet') img.setOrigin(cell.x / cell.w, cell.y / cell.h);
          else img.setOrigin((dx! + w! / 2) / cell.w, (dy! + h! / 2) / cell.h);
          set(img, p, px, l.flip ? -1 : 1);
        };
        return (f, sc, shot) => {
          for (const img of [old, now]) img.setVisible(false);
          for (const g of ghosts) g.img.setVisible(false);
          if (f === null) return;
          const p = at(sc, shot, f),
            pic = pictureAt(l, f);
          if (pic.old) show(old, pic.old, { ...p, alpha: p.alpha * pic.oldAlpha });
          show(now, pic.name, { ...p, alpha: p.alpha * pic.alpha });
          ghosts.forEach(({ back, img }, k) => {
            const t = Math.max(f - back, shot.from, l.from ?? 0),
              q = at(sc, shot, t),
              gone = Math.hypot(q.x - p.x, q.y - p.y); // đứng yên thì không có bóng
            show(img, pictureAt(l, t).name, { ...q, alpha: p.alpha * Math.min(1, gone / 40) * (0.4 - 0.1 * k) });
          });
        };
      }
      if (l.kind === 'fx') {
        const names = FX_ART[l.art],
          image = () => add(phaser.add.image(0, 0, 'fx').setOrigin(fx.cell.x / fx.cell.w, fx.cell.y / fx.cell.h)),
          img = image(),
          over = names.length > 1 ? image() : null;
        return (f, sc, shot) => {
          img.setVisible(false);
          over?.setVisible(false);
          if (f === null) return;
          const t = frameAt(l, names.length, l.from ?? shot.from, l.to ?? shot.to, f),
            p = at(sc, shot, f);
          img.setFrame(fx.poses.indexOf(names[t.now]!), false, false);
          set(img, { ...p, alpha: p.alpha * t.alpha }, FX);
          over?.setFrame(fx.poses.indexOf(names[t.next]!), false, false);
          if (over) set(over, { ...p, alpha: p.alpha * t.nextAlpha }, FX);
        };
      }
      if (l.kind === 'plate') {
        const key = l.image === 'stage' ? stage : l.image === 'me' || l.image === 'foe' ? `${keys[l.image]}-portrait` : `stage-${l.image}`,
          img = add(phaser.add.image(0, 0, key)),
          level = l.image === 'stage' || l.image === 'gym' ? side : 1; // hai sàn này có chữ và phải khớp với trận đấu: không lật
        return (f, sc, shot) => (f === null ? img.setVisible(false) : set(img, at(sc, shot, f), l.width / img.width, level));
      }
      if (l.kind === 'words') {
        const text = add(
          phaser.add
            .text(0, 0, l.text, {
              fontFamily: l.font === 'block' ? 'Arial Black, Arial, sans-serif' : '"Comic Sans MS", cursive',
              fontSize: l.size,
              fontStyle: l.font === 'block' ? 'italic 900' : 'bold',
              color: l.color,
              stroke: '#1b120e',
              strokeThickness: Math.max(4, l.size * 0.2),
              padding: { x: 6, y: 4 },
              resolution: 3,
            })
            .setOrigin(0.5),
        );
        return (f, sc, shot) => (f === null ? text.setVisible(false) : set(text, at(sc, shot, f), 1, side));
      }
      const pen = add(phaser.add.graphics());
      return (f, sc, shot) => {
        pen.clear();
        if (f === null) return;
        set(pen, at(sc, shot, f));
        l.draw(pen, f, (id) => {
          const other = shot.layers.find((o) => o.id === id);
          if (!other) throw new Error(`không có lớp "${id}" trong cảnh`);
          return spotOf(shot, other, f);
        });
      };
    };
    const parts = [...scene.shots.map((shot) => ({ shot, layers: shot.layers })), { shot: null, layers: scene.over }].map(
      ({ shot, layers }) => ({ shot, layers: layers.map((l) => ({ l, draw: make(l) })) }),
    );
    let now = 0;
    return {
      get grey() {
        return now < (scene.greyUntil ?? 0);
      },
      update(time) {
        now = Math.max(0, Math.min(scene.length, time));
        const shot = shotAt(scene, now);
        for (const p of parts)
          for (const { l, draw } of p.layers) draw((!p.shot || p.shot === shot) && isOn(l, now) ? now : null, scene, p.shot ?? shot);
      },
      destroy: () => root.destroy(true),
    };
  };
}

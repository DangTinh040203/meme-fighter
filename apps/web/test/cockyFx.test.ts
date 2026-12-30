import { describe, expect, test } from 'vitest';
import { characters, createMatch, forms, projectileRect, step } from '@meme/sim';
import type { GameState, MoveId } from '@meme/sim';
import sheet from '../src/art/fx/cocky.json' with { type: 'json' };
import { cockyFx, oldMasterFx } from '../src/characters/cockyFx.ts';
import { skins } from '../src/characters/skins.ts';
import { SPRITES } from '../src/render/effects.ts';
import { fxAt } from '../src/render/fxSheets.ts';
import type { MoveFx } from '../src/render/moveFx.ts';
import { ghostsAt } from '../src/render/motion.ts';
import { shotLook } from '../src/render/objects.ts';

const skin = skins.cocky,
  SETS = [
    ['Cocky', cockyFx, characters.cocky],
    ['lão gà', { ...cockyFx, ...oldMasterFx }, forms.cocky!],
  ] as const;
/** đòn nào dạng lão gà không có thì dùng bảng thường, và ngược lại */
const FREE: readonly MoveId[] = ['j5', 'j4', 'extra', 'extra2'];
describe.each(SETS)('%s', (name, table, def) => {
  test('chiêu nào cũng có hiệu ứng, hình nào cũng có thật, bắt đầu trước khi hết động tác', () => {
    expect((Object.keys(def.moves) as MoveId[]).filter((m) => m !== 'j5' && !table[m]?.length)).toEqual([]);
    for (const [m, all] of Object.entries(table) as [MoveId, readonly MoveFx[]][]) {
      const { startup, active, recovery } = def.moves[m];
      if (name === 'lão gà' && FREE.includes(m)) continue;
      for (const x of all) {
        for (const n of x.sprites) expect(() => fxAt(n), `${m}: ${n}`).not.toThrow();
        if (!x.clock) expect(x.at, `${m}: ${x.sprites[0]}`).toBeLessThanOrEqual(startup + active + recovery);
      }
    }
  });
  test('đạn nào bay ra cũng có hình suốt đời viên đạn, và hình nằm đúng chỗ hitbox', () => {
    const form = def === characters.cocky ? 0 : 1;
    for (const move of ['neutralS', 'downS', 'airS', 'airUlt'] as const) {
      if (!def.moves[move].behaviors.some((b) => b.type === 'projectile')) continue;
      const s: GameState = createMatch('cocky', 'doge', { infiniteTime: true });
      while (s.phase !== 'fight' && s.frame < 600) step(s, 0, 0);
      Object.assign(s.fighters[0], {
        x: 12000,
        y: move.startsWith('air') ? 11000 : 0,
        form,
        formLeft: form ? 600 : 0,
        action: 'move',
        move,
        actionFrame: 0,
        moveEnd: 80,
      });
      s.fighters[1].x = 61000;
      let seen = 0;
      for (let k = 0; k < 110; k++) {
        step(s, 0, 0);
        for (const p of s.projectiles.filter((q) => q.owner === 0)) {
          const look = shotLook(s, p),
            r = projectileRect(s, p);
          expect(() => fxAt(look.sprite), look.sprite).not.toThrow();
          expect(look.y, `${move} cao`).toBeLessThanOrEqual(r.top / 100 + 4);
          expect(look.y, `${move} thấp`).toBeGreaterThanOrEqual(r.bottom / 100 - 4);
          seen++;
        }
      }
      expect(seen, move).toBeGreaterThan(5);
    }
  });
});
test('túi trùm đầu, trứng vỡ, túi bay: hình nào cũng có trong sheet; cái túi trùm lâu bằng lúc choáng', () => {
  for (const k of ['feather', 'featherChip', 'river', 'riverChip', 'bagHead', 'yolk', 'sackPop'] as const) for (const n of SPRITES[k]) expect(() => fxAt(n), n).not.toThrow();
  expect(skin.bursts!.neutralS!.find((b) => b.worn)!.frames).toBeGreaterThanOrEqual(characters.cocky.moves.neutralS.hitstun);
});
test('dưới mắt người xem người trong túi không được vẽ, ra khỏi túi thì hiện lại', () => {
  const v = skin.art.moves.ult!.victim!,
    shut = v.findIndex((p) => p.hidden);
  expect(shut).toBeGreaterThan(0); // lúc bị chụp thì còn thấy
  expect(shut).toBeLessThan(v.length / 4);
  expect(v.slice(shut).every((p) => p.hidden)).toBe(true);
});

/** Mép trái và mép phải của mọi hình đang hiện ở khung `f`, px logic tính từ chân người ra đòn. */
const span = (list: readonly MoveFx[], f: number): [left: number, right: number] => {
  const now = list.filter((x) => !x.clock && x.at <= f && f < x.at + x.frames);
  const edges = now.map((x) => {
    const t = f - x.at,
      n = x.each ? Math.trunc(t / x.each) % x.sprites.length : Math.trunc((t * x.sprites.length) / x.frames),
      [, , w, , ox] = sheet.frames[sheet.poses.indexOf(x.sprites[n]!)]!,
      from = x.scale ?? 1,
      z = (from + ((x.scaleTo ?? from) - from) * (t / x.frames)) / sheet.scale;
    return [x.x + (ox! - sheet.cell.x) * z, x.x + (ox! + w! - sheet.cell.x) * z] as const;
  });
  return [Math.min(...edges.map((e) => e[0])), Math.max(...edges.map((e) => e[1]))];
};
test.each(['j2', 'j3'] as const)('lão gà %s: khăn và nước vẽ ra tới đâu thì đánh tới đó', (move) => {
  const { from, box } = forms.cocky!.moves[move].hitboxes[0]!,
    right = span(oldMasterFx[move]!, from + 1)[1];
  expect(Math.abs(right - (box.x + box.w)), `${right}`).toBeLessThanOrEqual(26);
});
test('Walk It Off: nước nổ trùm đúng người vừa bị đi xuyên qua', () => {
  const { hitboxes, behaviors } = forms.cocky!.moves.forwardS,
    { from, box } = hitboxes[0]!,
    past = behaviors.find((b) => b.type === 'dash')!.past!,
    [left, right] = span(oldMasterFx.forwardS!, from + 1);
  expect(left).toBeLessThan(-past - 30);
  expect(right).toBeGreaterThan(-past + 30);
  // tầm đánh lấn ra trước mặt là để dành cho người bị dồn góc, lão gà không đi qua hẳn được
  expect(Math.abs(left - box.x), `${left}`).toBeLessThanOrEqual(30);
});
test('Gone Fishing: luồng nước chạm tới người ở xa nhất còn bắt được', () => {
  const m = forms.cocky!.moves.super,
    range = m.behaviors.find((b) => b.type === 'commandGrab')!.range / 100;
  expect(Math.abs(span(oldMasterFx.super!, m.startup + 1)[1] - range)).toBeLessThanOrEqual(17);
});
test('Just the One: lúc khựng vì trúng, luồng nước đã dài hết tầm đánh', () => {
  const w = forms.cocky!.moves.ult.hitboxes[0]!;
  expect(span(oldMasterFx.ult!, w.from)[1]).toBeGreaterThanOrEqual(Math.min(640, w.box.x + w.box.w) - 40);
});
test('Scratch Ticket: đám bụi phủ hết tầm đánh', () => {
  for (const h of characters.cocky.moves.downS.hitboxes) {
    const right = span(cockyFx.downS!, h.from)[1];
    expect(Math.abs(right - (h.box.x + h.box.w)), `khung ${h.from}: ${right}`).toBeLessThanOrEqual(34);
  }
});
test('Walk It Off đi vừa đủ qua khỏi người thì bóng mờ cũng không lùi quá chỗ xuất phát', () => {
  const s = createMatch('cocky', 'doge', { infiniteTime: true });
  while (s.phase !== 'fight' && s.frame < 600) step(s, 0, 0);
  const [me, foe] = s.fighters;
  Object.assign(me, { x: 20000, form: 1, formLeft: 600, action: 'move', move: 'forwardS', actionFrame: 0, moveEnd: 80 });
  foe.x = 27000;
  let seen = 0;
  for (let k = 0; k < 30; k++) {
    step(s, 0, 0);
    for (const g of ghostsAt(s, 0).filter((q) => q.back === undefined)) {
      expect(me.x / 100 + g.x).toBeGreaterThanOrEqual(198);
      seen++;
    }
  }
  expect(seen).toBeGreaterThan(4);
});

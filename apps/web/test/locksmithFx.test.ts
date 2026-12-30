import { describe, expect, test } from 'vitest';
import { characters, forms } from '@meme/sim';
import { dayJobFx, locksmithFx } from '../src/characters/locksmithFx.ts';
import { anchorOf } from '../src/render/moveFx.ts';
import type { MoveFx } from '../src/render/moveFx.ts';
import sheet from '../src/art/fx/locksmith.json' with { type: 'json' };

/** Mép phải của hình, px logic tính từ gốc hình. */
const rightOf = (name: string): number => {
  const [, , w, , ox] = sheet.frames[sheet.poses.indexOf(name)]!;
  return (ox! + w! - sheet.cell.x) / sheet.scale;
};
const covers = (list: readonly MoveFx[], sprite: RegExp, f: number): boolean =>
  list.some((x) => x.at <= f && f < x.at + x.frames && x.sprites.some((s) => sprite.test(s)));

test.each(['j1', 'j2', 'j3', 'airJ', 'sweep', 'forwardS'] as const)('Day Job %s: thước vẽ ra tới mép hitbox đúng lúc đánh trúng', (move) => {
  const hit = forms.locksmith!.moves[move].hitboxes[0]!,
    x = dayJobFx[move]!.find((e) => e.at <= hit.from && hit.from < e.at + e.frames && /^ruler/.test(e.sprites[0]!))!;
  expect(x).toBeDefined();
  expect(Math.abs(x.x + rightOf(x.sprites[0]!) * x.scale! - (hit.box.x + hit.box.w))).toBeLessThanOrEqual(12);
});

describe('hiệu ứng nổ đúng khung sim đánh trúng', () => {
  const base = characters.locksmith.moves,
    form = forms.locksmith!.moves;
  test('Triple Lock: ba lần vặn núm rồi ổ khoá khổng lồ', () => {
    const [a, b, c, last] = base.ult.hitboxes;
    for (const w of [a!, b!, c!]) expect(locksmithFx.ult!.some((x) => x.at === w.from && x.sprites[0] === 'chainLock4')).toBe(true);
    expect(covers(locksmithFx.ult!, /^bigLock[23]/, last!.from)).toBe(true);
  });
  test('Make It Rain, Deadline, Falling Prices, Load-Bearing Wall: nhịp chốt có hình to nhất', () => {
    for (const [list, w, art] of [
      [locksmithFx.airUlt!, base.airUlt.hitboxes.at(-1)!, /^jackpot/],
      [dayJobFx.ult!, form.ult.hitboxes.at(-1)!, /^inkStamp3/],
      [dayJobFx.airUlt!, form.airUlt.hitboxes.at(-1)!, /^tower/],
      [dayJobFx.super!, form.super.hitboxes.at(-1)!, /^tower2/],
    ] as const) {
      const big = list.filter((x) => art.test(x.sprites[0]!) && x.at === w.from);
      expect(big).toHaveLength(1);
      expect(big[0]!.frames).toBeGreaterThanOrEqual(20);
    }
  });
});

test('hiệu ứng bám đối thủ: trong tầm thì theo họ, ngoài tầm hay sau lưng thì dừng ở cuối tầm', () => {
  const fx = { at: 1, frames: 9, sprites: [], x: 0, y: 0, foe: 200 } satisfies MoveFx,
    me = { x: 300, y: 0 };
  expect(anchorOf(fx, me, 1, { x: 420, y: 50 })).toEqual({ x: 420, y: 50 });
  expect(anchorOf(fx, me, -1, { x: 180, y: 0 })).toEqual({ x: 180, y: 0 });
  expect(anchorOf(fx, me, 1, { x: 600, y: 0 })).toEqual({ x: 500, y: 0 });
  expect(anchorOf(fx, me, 1, { x: 100, y: 0 })).toEqual({ x: 500, y: 0 });
  expect(anchorOf({ ...fx, foe: undefined }, me, 1, { x: 420, y: 50 })).toEqual(me);
});

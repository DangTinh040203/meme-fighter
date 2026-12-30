import { expect, test } from 'vitest';
import { characters, createMatch } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import { gigachadBursts, gigachadFx, gigachadPower } from '../src/characters/gigachadFx.ts';
import { SPRITES } from '../src/render/effects.ts';
import chadSheet from '../src/art/fx/gigachad.json' with { type: 'json' };
import { fxOf } from '../src/render/forms.ts';
import { fxAt } from '../src/render/fxSheets.ts';
import { fxTime } from '../src/render/moveFx.ts';

const moves = characters.gigachad.moves;
test('mọi hình trong bảng hiệu ứng đều có trong sheet fx, và bắt đầu trước khi đòn kết thúc', () => {
  for (const [id, list] of [...Object.entries(gigachadFx), ...Object.entries(gigachadPower)]) {
    const m = moves[id as MoveId];
    for (const x of list) {
      for (const s of x.sprites) expect(() => fxAt(s), id).not.toThrow();
      if (!x.clock) expect(x.at, id).toBeLessThanOrEqual(m.startup + m.active + m.recovery);
    }
  }
  for (const [id, list] of Object.entries(gigachadBursts))
    for (const x of list) for (const s of SPRITES[x.kind as keyof typeof SPRITES]) expect(() => fxAt(s), id).not.toThrow();
});
test('chiêu nào cũng có hiệu ứng vẽ tay của riêng Gigachad', () => {
  for (const id of [
    'neutralS',
    'forwardS',
    'upS',
    'extra',
    'downS',
    'airS',
    'launch',
    'sweep',
    'support',
    'ult',
    'airUlt',
    'super',
  ] as const)
    expect(
      gigachadFx[id]!.some((x) => fxAt(x.sprites[0]!).texture === 'fx-gigachad'),
      id,
    ).toBe(true);
});
test('đang Sigma Grindset thì đòn thường kéo thêm một luồng khí', () => {
  const f = createMatch('gigachad', 'doge').fighters[0];
  for (const id of ['j1', 'j2', 'j3', 'launch', 'neutralS'] as const)
    expect(fxOf({ ...f, power: 100 }, id).length, id).toBeGreaterThan(fxOf(f, id).length);
});
test('hiệu ứng lúc ôm người và lúc gồng chạy theo đồng hồ riêng, vì actionFrame đang đứng yên', () => {
  const f = createMatch('gigachad', 'doge').fighters[0],
    lock = 28;
  const holding = { ...f, action: 'move' as const, move: 'forwardS' as const, actionFrame: 9, holdLeft: lock - 5 };
  expect(fxTime(holding, { at: 1, clock: 'hold' })).toBe(4);
  expect(fxTime({ ...holding, holdLeft: 0 }, { at: 1, clock: 'hold' })).toBeLessThan(0);
  const loading = { ...f, action: 'move' as const, move: 'neutralS' as const, actionFrame: 12, charge: 20 };
  expect(fxTime(loading, { at: 1, clock: 'charge' })).toBe(19);
  expect(fxTime({ ...loading, actionFrame: 15 }, { at: 1, clock: 'charge' })).toBeLessThan(0);
});
test('gồng cơ: khí nổ vẽ ra tới đâu thì đánh tới đó, cả lúc thường lẫn lúc Sigma Grindset', () => {
  const span = (name: string) => {
    const [, , w, , ox] = chadSheet.frames[chadSheet.poses.indexOf(name)]!;
    return [(ox! - chadSheet.cell.x) / chadSheet.scale, (ox! + w! - chadSheet.cell.x) / chadSheet.scale] as const;
  };
  for (const [def, fx] of [
    [characters.gigachad, gigachadFx.downS![0]!],
    [characters.gigachad.powered!, gigachadPower.downS![0]!],
  ] as const) {
    const { from, box } = def.moves.downS.hitboxes[0]!;
    const [left, right] = span(fx.sprites[Math.trunc((Math.max(0, from - fx.at) * fx.sprites.length) / fx.frames)]!).map(
      (v) => v * (fx.scale ?? 1) + (fx.x ?? 0),
    ) as [number, number];
    expect(Math.abs(right - box.x - box.w)).toBeLessThanOrEqual(17);
    expect(left).toBeLessThanOrEqual(box.x + 17); // sau lưng: hình phủ hết vùng đánh
  }
});

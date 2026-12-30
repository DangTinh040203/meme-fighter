import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { characters } from '@meme/sim';
import { SPRITES } from '../../apps/web/src/render/effects.ts';
import { frames } from '../../apps/web/src/render/moveFx.ts';
import { flat, huge, painted, swirls } from './pictures/effects.ts';
import type { Sheet } from './pictures/effects.ts';

const dir = new URL('../../apps/web/src/art/fx/', import.meta.url), sheet = JSON.parse(readFileSync(new URL('sheet.json', dir), 'utf8')) as { poses: string[]; frames: number[][] };
test('vòng sáng quanh khúc xương của doge to bằng hitbox', () => {
  const { w, h } = characters.doge.moves.neutralS.behaviors.find((b) => b.type === 'projectile')!.box;
  const own = JSON.parse(readFileSync(new URL('doge.json', dir), 'utf8')) as typeof sheet & { scale: number };
  for (const name of frames('d3bone')) {
    const [, , W, H] = own.frames[own.poses.indexOf(name)]!, wide = W! / own.scale, high = H! / own.scale;
    expect(wide, name).toBeGreaterThanOrEqual(w); expect(wide, name).toBeLessThanOrEqual(w * 1.5); expect(Math.abs(high - h), name).toBeLessThanOrEqual(12);
  }
});
test('ảnh hiệu ứng đã commit đủ mọi hình, nằm gọn trong 4096 px, không quá nặng', () => {
  expect(sheet.poses).toEqual([...painted.flatMap(([name]) => frames(name)), ...flat]); 
  const more = JSON.parse(readFileSync(new URL('more.json', dir), 'utf8')) as typeof sheet, own = ['doge', 'gigachad', 'locksmith', 'oiia', 'cocky'].flatMap((id) => (JSON.parse(readFileSync(new URL(`${id}.json`, dir), 'utf8')) as typeof sheet).poses); expect([...sheet.poses, ...more.poses, ...own]).toEqual(expect.arrayContaining(Object.values(SPRITES).flat()));
  expect(more.poses).toEqual(swirls.flatMap(([name]) => frames(name))); expect(readFileSync(new URL('more.webp', dir)).length).toBeLessThan(3_500_000);
  for (const [x, y, w, h] of more.frames) expect(Math.max(x! + w!, y! + h!)).toBeLessThanOrEqual(4096);
  for (const [x, y, w, h] of sheet.frames) expect(Math.max(x! + w!, y! + h!)).toBeLessThanOrEqual(4096);
  expect(readFileSync(new URL('sprites.webp', dir)).length).toBeLessThan(2_500_000);
});
test.each(['doge', 'gigachad', 'locksmith', 'oiia', 'cocky'])('hiệu ứng riêng của %s: khớp bảng khai, không quá 4096 px, không quá 3,5 MB', async (id) => {
  const { sheets } = (await import(`./pictures/fx/${id}.ts`)) as { sheets: readonly Sheet[] }, own = JSON.parse(readFileSync(new URL(`${id}.json`, dir), 'utf8')) as typeof sheet;
  expect(own.poses).toEqual(sheets.flatMap(([name, , , , fix]) => frames(name).slice(0, fix?.take))); expect(readFileSync(new URL(`${id}.webp`, dir)).length).toBeLessThan(3_500_000);
  for (const [x, y, w, h] of own.frames) expect(Math.max(x! + w!, y! + h!)).toBeLessThanOrEqual(4096);
});
test('hiệu ứng khổng lồ của tuyệt chiêu: đủ khung, không quá 4096 px, không quá 3 MB', () => {
  const big = JSON.parse(readFileSync(new URL('super.json', dir), 'utf8')) as typeof sheet; expect(big.poses).toEqual(huge.flatMap(([name]) => frames(name)));
  for (const [x, y, w, h] of big.frames) expect(Math.max(x! + w!, y! + h!)).toBeLessThanOrEqual(4096);
  expect(readFileSync(new URL('super.webp', dir)).length).toBeLessThan(3_000_000);
});

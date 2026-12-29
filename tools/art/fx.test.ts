import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { characters } from '@meme/sim';
import { SPRITES } from '../../apps/web/src/render/effects.ts';
import { frames } from '../../apps/web/src/render/moveFx.ts';
import { poses, rig } from './fx.ts';
import { flat, huge, painted, swirls } from './pictures/effects.ts';
import { measure } from './sheet.ts';

const dir = new URL('../../apps/web/src/art/fx/', import.meta.url), sheet = JSON.parse(readFileSync(new URL('sheet.json', dir), 'utf8')) as { poses: string[]; frames: number[][] };
test('xương của doge to bằng hitbox', () => {
  const { w, h } = characters.doge.moves.neutralS.behaviors.find((b) => b.type === 'projectile')!.box;
  const b = measure(rig, poses['dogeBone']!);
  expect(Math.abs(b.right - b.left - w)).toBeLessThanOrEqual(3); expect(Math.abs(b.top - b.bottom - h)).toBeLessThanOrEqual(6);
});
test.each([['gigachad', 'wave']] as const)('đạn của %s vẽ khớp hitbox', (who, name) => {
  const { x, y, w, h } = characters[who].moves.neutralS.behaviors.find((b) => b.type === 'projectile')!.box;
  for (const n of [1, 2, 3]) { const b = measure(rig, poses[`${name}${n}`]!); expect(Math.max(...[b.left - x, b.right - x - w, b.bottom - y, b.top - y - h].map(Math.abs)), `${name}${n}`).toBeLessThanOrEqual(3); }
});
test('ảnh hiệu ứng đã commit đủ mọi hình, nằm gọn trong 4096 px, không quá nặng', () => {
  expect(sheet.poses).toEqual([...painted.flatMap(([name]) => frames(name)), ...flat]); 
  const more = JSON.parse(readFileSync(new URL('more.json', dir), 'utf8')) as typeof sheet; expect([...sheet.poses, ...more.poses]).toEqual(expect.arrayContaining(Object.values(SPRITES).flat()));
  expect(more.poses).toEqual(swirls.flatMap(([name]) => frames(name))); expect(readFileSync(new URL('more.webp', dir)).length).toBeLessThan(3_500_000);
  for (const [x, y, w, h] of more.frames) expect(Math.max(x! + w!, y! + h!)).toBeLessThanOrEqual(4096);
  for (const [x, y, w, h] of sheet.frames) expect(Math.max(x! + w!, y! + h!)).toBeLessThanOrEqual(4096);
  expect(readFileSync(new URL('sprites.webp', dir)).length).toBeLessThan(2_500_000);
});
test('hiệu ứng khổng lồ của tuyệt chiêu: đủ khung, không quá 4096 px, không quá 3 MB', () => {
  const big = JSON.parse(readFileSync(new URL('super.json', dir), 'utf8')) as typeof sheet; expect(big.poses).toEqual(huge.flatMap(([name]) => frames(name)));
  for (const [x, y, w, h] of big.frames) expect(Math.max(x! + w!, y! + h!)).toBeLessThanOrEqual(4096);
  expect(readFileSync(new URL('super.webp', dir)).length).toBeLessThan(3_000_000);
});

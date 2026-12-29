// tools/art/pipeline.test.ts
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { characters } from '@meme/sim';
import { sync } from './build.ts';
import type { SheetInfo } from '../../apps/web/src/render/animation.ts';
import { source } from './pictures/gigachad.ts';
import { drawPose } from './rig.ts';
import type { Art, Pose, Rig, Vec } from './rig.ts';
import { encodePair, unpacked } from './png.ts';
import { buildSheet, decode, measure } from './sheet.ts';
import { between, tween } from './tween.ts';

/** Tên các dáng chạm viền ô của mình, tức là bị cắt. */
function cropped(png: Buffer, { frames, poses }: SheetInfo): string[] {
  const { width, height, pixels } = decode(png), solid = (x: number, y: number) => x < 0 || y < 0 || x >= width || y >= height || pixels[(y * width + x) * 4 + 3]! > 0;
  return poses.filter((_, i) => {
    const [x, y, w, h] = frames[i] as [number, number, number, number];
    for (let k = 0; k < w; k++) if (solid(x + k, y) || solid(x + k, y + h - 1)) return true;
    for (let k = 0; k < h; k++) if (solid(x, y + k) || solid(x + w - 1, y + k)) return true;
    return false;
  });
}
const box = (x: number, y: number, w: number, h: number): Art => ({ shape: `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#ff0000"/>` }), bone = (n: number) => box(0, -1, n, 2);
const rig: Rig = { ink: '#000000', line: 2, parts: { body: { at: [0, -20], z: 10, art: { thin: box(-10, -10, 20, 20) } } },
  limbs: { arm: { in: 'body', at: [10, 0], z: 30, len: [12, 12], bend: 1, bones: [bone, bone], end: { fist: box(0, -2, 4, 4) }, flat: true } } };
const reach = (x: number): Pose => ({ arm: { to: [x, -20] } });

test('bàn tay tới đúng đích dù gần hay xa; sai tên hoặc vượt khung đo thì báo lỗi ngay', () => {
  for (const x of [14, 20, 60]) expect(measure(rig, reach(x)).right).toBe(x + 6); // bàn tay 4 px + viền 2 px
  for (const bad of [{ leg: {} }, { body: { art: 'fat' } }, { arm: {} }] as Pose[]) expect(() => drawPose(rig, { ...reach(20), ...bad })).toThrow();
  expect(() => measure(rig, reach(900))).toThrow();
});
test('ô ảnh không cắt dáng nào; hàm `cropped` nhận ra được dáng bị cắt', () => {
  const { png, info } = buildSheet(rig, { near: reach(20), far: reach(90) });
  expect(cropped(png, info)).toEqual([]); expect(cropped(png, { ...info, frames: info.frames.map(([x, y, w, ...r]) => [x!, y!, w! - 9, ...r]) })).toEqual(['near', 'far']);
});
test('hình trùng nhau dùng chung một ô; quá nhiều hình cho một ảnh thì báo lỗi', () => {
  const { info } = buildSheet(rig, { a: reach(20), b: reach(20), c: reach(90) }); expect(info.frames[0]).toEqual(info.frames[1]); expect(info.frames[2]).not.toEqual(info.frames[1]);
});
test('PNG 256 màu: màu phẳng và độ trong giữ nguyên, hai bản màu dùng chung một hình', () => {
  const fill = (c: number[]) => ({ width: 4, height: 2, pixels: Uint8Array.from(Array.from({ length: 8 }, (_, i) => (i % 3 ? c : [0, 0, 0, 0])).flat()) });
  const [a, b] = encodePair(fill([200, 30, 40, 255]), fill([10, 200, 90, 255]));
  expect([...decode(a).pixels]).toEqual([...fill([200, 30, 40, 255]).pixels]); expect([...decode(b).pixels]).toEqual([...fill([10, 200, 90, 255]).pixels]);
  expect(unpacked(a).equals(unpacked(b))).toBe(false);
});
test('dáng xen giữa: số nội suy đều, hình và lớp đổi ở giữa đường, đồ cầm tay phình ra, vệt gió chỉ có ở dáng chính', () => {
  const r: Rig = { ...rig, parts: { ...rig.parts, bat: { at: [0, 0], z: 5, hidden: true, art: { bat: box(0, 0, 9, 3) } }, wind: { at: [0, 0], z: 1, hidden: true, art: { a: box(0, 0, 9, 1) } } } };
  const a = { ...reach(20), body: { rot: 10 } } as Pose, b = { arm: { to: [40, -10], z: 7, size: 2 }, body: { rot: 30, art: 'thin' }, bat: { move: [4, 4] }, wind: {} } as Pose;
  expect(between(r, a, b, 0.25)).toMatchObject({ arm: { to: [25, -17.5], size: 1.25 }, body: { rot: 15 }, bat: { hide: true }, wind: { hide: true } });
  expect(between(r, a, b, 0.25).arm!.z).toBeUndefined(); expect(between(r, a, b, 0.75)).toMatchObject({ arm: { z: 7 }, body: { art: 'thin' }, wind: { hide: true } });
  const s = between(r, a, b, 0.75).bat!; expect(s.hide).toBeUndefined(); expect((s.scale as Vec)[0]).toBeGreaterThan(0.4);
  expect(between(r, a, b, 1.1).arm!.to![0]).toBeCloseTo(42);
  const turn = { ...a, root: { scale: [-1, 1] } } as Pose; expect((between(r, a, turn, 0.5).root!.scale as Vec)[0]).toBeCloseTo(-0.8);
});
test('tween cho ra đúng một kết quả mỗi lần chạy, thưa hơn thì ít hình hơn', () => {
  const names = (px: number) => Object.keys(tween(source, characters.gigachad, px).poses);
  expect(names(4)).toEqual(names(4)); expect(names(15).length).toBeLessThan(names(4).length); expect(names(15)).toEqual(expect.arrayContaining(Object.keys(source.poses)));
});
test('--check báo tên file lệch mà không ghi', () => {
  const dir = mkdtempSync(join(tmpdir(), 'art-')), v1 = { 'doge/sprites.png': Buffer.from([1]), 'doge/animations.json': '{}' }, all = Object.keys(v1);
  try {
    expect([sync(v1, dir, true), sync(v1, dir, false), sync(v1, dir, true)]).toEqual([all, all, []]);
    expect(sync({ ...v1, 'doge/sprites.png': Buffer.from([2]) }, dir, true)).toEqual(['doge/sprites.png']); expect([...readFileSync(join(dir, 'doge/sprites.png'))]).toEqual([1]);
  } finally { rmSync(dir, { recursive: true }); }
});
test('đổi tấm thân thì không trộn khớp: nửa đầu nguyên dáng cũ, nửa sau nguyên dáng mới', () => {
  const r: Rig = { ...rig, parts: { body: { at: [0, -20], z: 10, art: { thin: box(-10, -10, 20, 20), low: box(-20, -5, 40, 10) } } } };
  const a = { ...reach(20), body: { art: 'thin' } } as Pose, b = { ...reach(60), body: { art: 'low' } } as Pose;
  for (const [t, near] of [[0.4, a], [0.6, b]] as const) { const mid = between(r, a, b, t); expect([mid.arm, mid.body]).toEqual([near.arm, near.body]); }
});

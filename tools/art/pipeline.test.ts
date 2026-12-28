// tools/art/pipeline.test.ts
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { sync } from './build.ts';
import { cropped } from './characterSuite.ts';
import { drawPose } from './rig.ts';
import type { Art, Pose, Rig } from './rig.ts';
import { buildSheet, measure } from './sheet.ts';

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
  expect(cropped(png, info)).toEqual([]); expect(cropped(png, { ...info, cell: { ...info.cell, w: info.cell.w - 60 } })).not.toEqual([]);
});
test('--check báo tên file lệch mà không ghi', () => {
  const dir = mkdtempSync(join(tmpdir(), 'art-')), v1 = { 'doge/sprites.png': Buffer.from([1]), 'doge/animations.json': '{}' }, all = Object.keys(v1);
  try {
    expect([sync(v1, dir, true), sync(v1, dir, false), sync(v1, dir, true)]).toEqual([all, all, []]);
    expect(sync({ ...v1, 'doge/sprites.png': Buffer.from([2]) }, dir, true)).toEqual(['doge/sprites.png']); expect([...readFileSync(join(dir, 'doge/sprites.png'))]).toEqual([1]);
  } finally { rmSync(dir, { recursive: true }); }
});

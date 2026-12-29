import { expect, test } from 'vitest';
import { characterIds } from '@meme/sim';
import { skins } from '../src/characters/skins.ts';
import { DEFAULTS, rebind } from '../src/settings/settings.ts';
import { stages } from '../src/stages.ts';
import { boundsOf } from '../src/ui/components/fighterCanvas.ts';
import { navOf, nearest } from '../src/ui/nav.ts';
import type { NavAction } from '../src/ui/nav.ts';
import { SelectModel } from '../src/ui/selectModel.ts';
import type { Mode } from '../src/ui/selectModel.ts';

const make = (mode: Mode, cells = 3, stageCount = 3) =>
  new SelectModel({ mode, cells, stages: stageCount, start: { cursor: [0, 1], stage: 0, level: 'easy' } });
const press = (m: SelectModel, p: 0 | 1, ...list: NavAction[]) => list.map((a) => m.act({ p, a })).at(-1);

test('2 người chọn cùng lúc, mỗi người một con trỏ; chốt rồi thì con trỏ đứng yên', () => {
  const m = make('versus');
  press(m, 1, 'right', 'right');
  press(m, 0, 'right', 'ok', 'right');
  expect(m.cursor).toEqual([1, 2]);
  expect(m.locked).toEqual([true, false]);
  expect(press(m, 1, 'ok')).toBeNull();
  expect(m.ready).toBe(true);
  expect(press(m, 0, 'ok')).toBe('fight');
});
test('đánh máy: một người chọn lần lượt cho cả hai, rồi đổi sân và mức', () => {
  const m = make('cpu');
  press(m, 0, 'ok');
  expect(m.active).toBe(1);
  press(m, 0, 'left', 'ok');
  expect(m).toMatchObject({ cursor: [0, 0], ready: true });
  press(m, 0, 'left', 'up', 'up', 'up');
  expect(m).toMatchObject({ stage: 2, level: 'hard' });
  press(m, 0, 'right', 'down');
  expect(m).toMatchObject({ stage: 0, level: 'normal' });
});
test('quay lại: bỏ chốt từng bước, hết thứ để bỏ mới rời màn hình', () => {
  const m = make('cpu');
  press(m, 0, 'ok', 'ok');
  expect(press(m, 0, 'back')).toBeNull();
  expect(m).toMatchObject({ locked: [true, false], active: 1 });
  expect(press(m, 0, 'back')).toBeNull();
  expect(m).toMatchObject({ locked: [false, false], active: 0 });
  expect(press(m, 0, 'back')).toBe('leave');
  const two = make('versus');
  press(two, 0, 'ok');
  expect(press(two, 1, 'back')).toBeNull(); // người kia chốt rồi thì không ai kéo cả hai ra ngoài
});
test('lên xuống nhảy đúng một hàng và không rơi vào ô trống', () => {
  const m = make('versus', 6);
  press(m, 0, 'down');
  expect(m.cursor[0]).toBe(4);
  press(m, 1, 'right', 'down');
  expect(m.cursor[1]).toBe(2);
  press(m, 0, 'up', 'up');
  expect(m.cursor[0]).toBe(0);
});
test('chuột: bấm ô chốt cho bên đang chọn, bấm bảng thì chọn lại bên đó', () => {
  const m = make('training');
  m.choose(1);
  m.choose(0);
  expect(m).toMatchObject({ cursor: [1, 0], ready: true });
  m.edit(0);
  m.choose(2);
  expect(m).toMatchObject({ cursor: [2, 0], ready: true });
});
test('phím trong menu theo cài đặt, mũi tên luôn đi được', () => {
  expect(navOf(DEFAULTS.keys, 'KeyJ')).toEqual({ p: 0, a: 'ok' });
  expect(navOf(DEFAULTS.keys, 'Comma')).toEqual({ p: 1, a: 'ok' });
  expect(navOf(DEFAULTS.keys, 'KeyU')).toBeNull();
  const keys = rebind(rebind(DEFAULTS.keys, 0, 'attack', 'KeyP'), 1, 'left', 'KeyF');
  expect(navOf(keys, 'KeyP')).toEqual({ p: 0, a: 'ok' });
  expect(navOf(keys, 'KeyJ')).toBeNull();
  expect(navOf(keys, 'ArrowLeft')).toEqual({ p: 1, a: 'left' });
});
test('chuyển ô chọn theo hướng: gần nhất, không nhảy chéo khi đi ngang', () => {
  const at = (left: number, top: number) => ({ left, top, width: 40, height: 20 });
  const all = [at(0, 0), at(50, 0), at(0, 40), at(50, 40)];
  expect(nearest(all[0]!, all, 'right')).toBe(1);
  expect(nearest(all[0]!, all, 'down')).toBe(2);
  expect(nearest(all[3]!, all, 'up')).toBe(1);
  expect(nearest(all[1]!, all, 'right')).toBe(-1);
  // nút rộng, dưới là hai nút, dưới nữa là ba nút: xuống một lần chỉ xuống một hàng
  const wide = { left: 0, top: -40, width: 90, height: 20 };
  expect(nearest(wide, [wide, ...all, { left: 25, top: 40, width: 40, height: 20 }], 'down')).toBe(1);
});
test('mỗi sân một id, và khung vẽ nhân vật ở menu nằm gọn trong ô ảnh', () => {
  expect(new Set(stages.map((s) => s.id)).size).toBe(stages.length);
  for (const id of characterIds) {
    const { art } = skins[id],
      b = boundsOf(art, ['idle', 'win']);
    expect(b.w).toBeGreaterThan(20);
    expect(b.x >= 0 && b.y >= 0 && b.x + b.w <= art.cell.w && b.y + b.h <= art.cell.h).toBe(true);
  }
});

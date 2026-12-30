import { readFileSync } from 'node:fs';
import { ARENAS, arenaIds, createMatch } from '@meme/sim';
import type { GameState } from '@meme/sim';
import { expect, test } from 'vitest';
import { skins } from '../src/characters/skins.ts';
import { fxAt } from '../src/render/fxSheets.ts';
import { SCENERY, beltRide, lanternAt, mistAt, rippleAt } from '../src/render/scenery.ts';
import { stages } from '../src/stages.ts';

test('mọi thứ cử động của phong cảnh đều có hình trong ảnh riêng của sân', () => {
  for (const id of arenaIds)
    for (const { name } of [...(SCENERY[id].lanterns ?? []), ...(SCENERY[id].mist ?? [])])
      expect(fxAt(name).texture).toBe('fx-arena');
  expect(fxAt('belt').texture).toBe('fx-arena');
});
test('cảnh cử động êm: mỗi khung xê dịch chưa tới nửa px, trừ lúc vòng lại khi đã khuất', () => {
  for (const id of arenaIds) {
    const { lanterns = [], mist = [], water } = SCENERY[id];
    for (let t = 1; t < 3600; t++) {
      lanterns.forEach((l, i) => {
        const a = lanternAt(l, i, t - 1),
          b = lanternAt(l, i, t);
        if (Math.abs(a.y - b.y) > 100) return expect(Math.max(a.alpha, b.alpha)).toBeLessThan(0.02);
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(0.5);
        expect(Math.abs(a.angle - b.angle)).toBeLessThan(0.2);
      });
      for (const m of mist) {
        const a = mistAt(m, t - 1),
          b = mistAt(m, t),
          half = 50 * m.size;
        if (Math.abs(a.x - b.x) > 100) expect(Math.max(a.x, b.x) - half).toBeGreaterThan(640);
        else expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(0.5);
      }
      if (water !== undefined) expect(Math.abs(rippleAt(356, water, t) - rippleAt(356, water, t - 1))).toBeLessThan(0.5);
    }
  }
});
test('băng chuyền trong hình chạy đúng tốc độ đẩy người, lúc nghỉ thì chỉ sẵn chiều sắp chạy', () => {
  const s = createMatch('doge', 'gigachad', { arena: 'gym' }) as GameState,
    { push, every, rest } = ARENAS.gym.belt;
  s.phase = 'fight';
  const at = (clock: number) => beltRide({ ...s, arenaClock: clock });
  expect(at(rest).travel).toBe(0);
  expect(at(rest + 100).travel - at(rest).travel).toBe(push);
  expect(at(10)).toMatchObject({ moving: false, dir: at(rest).dir });
  expect(at(every + rest + 10)).toMatchObject({ moving: false, dir: -at(rest).dir });
});
test('tranh sân có tên riêng (`map-`), không trùng với tranh cảnh phim, kể cả khi Doge đấu trên mặt trăng', () => {
  const loader = readFileSync(new URL('../src/render/artLoader.ts', import.meta.url), 'utf8');
  expect(loader).toContain('key: `map-${stage.id}`, url: stage.image');
  for (const skin of Object.values(skins)) for (const key of Object.keys(skin.scenery)) expect(key).not.toMatch(/^map-/);
  for (const stage of stages) expect(stage.image, stage.id).not.toContain('launchpad');
});

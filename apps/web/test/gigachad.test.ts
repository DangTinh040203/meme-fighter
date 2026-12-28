import { expect, test, vi } from 'vitest';
import { characters, findBehavior } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import fxSheet from '../src/art/fx/sheet.json' with { type: 'json' };
import { gigachadFx } from '../src/characters/gigachadFx.ts';
vi.mock('phaser', () => ({ default: {} }));

test('mọi hình trong bảng hiệu ứng đều có trong sheet fx, và bắt đầu trước khi đòn kết thúc', () => {
  for (const [id, list] of Object.entries(gigachadFx)) {
    const m = characters.gigachad.moves[id as MoveId];
    for (const x of list) {
      for (const s of x.sprites) expect(fxSheet.poses, id).toContain(s);
      expect(x.at, id).toBeLessThanOrEqual(m.startup + m.active + m.recovery);
    }
  }
});
test('cảnh Gigachad Mode khớp nhịp với các cú đánh trong sim', async () => {
  const { BEATS, FLICK, SPLAT } = await import('../src/render/cinematics/gigachad.ts');
  const c = findBehavior(characters.gigachad.moves.super, 'cinematic')!;
  expect(c.hits.map((h) => h.at)).toEqual([...BEATS, FLICK]);
  expect(c.hits.reduce((n, h) => n + h.damage, 0)).toBe(400);
  expect(SPLAT).toBeLessThan(c.duration);
  expect(c.duration).toBeGreaterThanOrEqual(150);
  expect(c.duration).toBeLessThanOrEqual(210);
});

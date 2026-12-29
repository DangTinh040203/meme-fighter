import { expect, test } from 'vitest';
import { characters } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import { gigachadFx } from '../src/characters/gigachadFx.ts';
import { fxAt } from '../src/render/fxSheets.ts';

test('mọi hình trong bảng hiệu ứng đều có trong sheet fx, và bắt đầu trước khi đòn kết thúc', () => {
  for (const [id, list] of Object.entries(gigachadFx)) {
    const m = characters.gigachad.moves[id as MoveId];
    for (const x of list) {
      for (const s of x.sprites) expect(() => fxAt(s), id).not.toThrow();
      expect(x.at, id).toBeLessThanOrEqual(m.startup + m.active + m.recovery);
    }
  }
});

import { expect, test } from 'vitest';
import { characters } from '../src/index.ts';
import type { MoveId } from '../src/index.ts';
const { doge, gigachad } = characters;
const reach = (c: typeof doge, id: MoveId) => Math.max(...c.moves[id].hitboxes.map((h) => h.box.x + h.box.w));

test('chậm hơn Doge nhưng với xa hơn', () => {
  expect([gigachad.run < doge.run, gigachad.dash < doge.dash]).toEqual([true, true]);
  for (const id of ['j1', 'j2', 'j3', 'j4', 'launch', 'sweep', 'dashJ'] as const) {
    expect(gigachad.moves[id].startup, id).toBeGreaterThan(doge.moves[id].startup);
    expect(reach(gigachad, id), id).toBeGreaterThan(reach(doge, id));
  }
});

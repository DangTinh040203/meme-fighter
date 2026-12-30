// apps/web/test/art.test.ts
import { expect, test } from 'vitest';
import { createMatch, step } from '@meme/sim';
import type { CharacterId } from '@meme/sim';
import { skins } from '../src/characters/skins.ts';
import { spriteAt } from '../src/render/animation.ts';
import type { SpriteState } from '../src/render/animation.ts';

const arts = {
  doge: skins.doge.art,
  gigachad: skins.gigachad.art,
  locksmith: skins.locksmith.art,
  oiia: skins.oiia.art,
  cocky: skins.cocky.art,
};
/** Bấm loạn 9.000 khung, chỉ hỏi hình mỗi `every` khung. */
function play(a: CharacterId, b: CharacterId, every: number): Map<number, [SpriteState, SpriteState]> {
  const s = createMatch(a, b, { infiniteTime: true, autoRefill: true }),
    out = new Map<number, [SpriteState, SpriteState]>();
  let x = 7,
    p = 0,
    q = 0;
  const next = () => {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    return x;
  };
  for (let i = 1; i <= 9000; i++) {
    if (next() % 6 === 0) p = next() & 127;
    if (next() % 6 === 0) q = next() & 127;
    step(s, p, q);
    if (i % every === 0) out.set(i, [spriteAt(arts, s, 0), spriteAt(arts, s, 1)]);
  }
  return out;
}
test.each([
  ['doge', 'gigachad'],
  ['doge', 'doge'],
  ['gigachad', 'gigachad'],
  ['locksmith', 'locksmith'],
  ['locksmith', 'doge'],
  ['oiia', 'oiia'],
  ['oiia', 'gigachad'],
  ['cocky', 'cocky'],
  ['cocky', 'locksmith'],
] as const)('%s gặp %s: khung nào cũng có ô ảnh, không phụ thuộc các khung đã vẽ trước', (a, b) => {
  const all = play(a, b, 1),
    ok = (v: SpriteState, who: CharacterId) =>
      arts[who].poses[v.frame] !== undefined && Number.isInteger(v.x * 2) && Number.isInteger(v.y * 2);
  expect([...all].filter(([, [one, two]]) => !ok(one, a) || !ok(two, b)).slice(0, 3)).toEqual([]);
  for (const [i, v] of play(a, b, 7)) expect(v, `khung ${i}`).toEqual(all.get(i));
});

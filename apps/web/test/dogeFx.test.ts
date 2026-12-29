import { expect, test } from 'vitest';
import { characters, forms } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import { dogeFx, swoleFx } from '../src/characters/dogeFx.ts';
import { fxAt } from '../src/render/fxSheets.ts';
import type { MoveFx, MoveFxTable } from '../src/render/moveFx.ts';

const WORDS = /^doge(Wow|Fight|Skill|Ouch|Fast|Yum|Boop|Bonk|Fake|Hehe|Nom2?|Heal|Power|Strong|Swole|Kaboom)$/;
const TABLES = [
  ['thường', dogeFx, characters.doge],
  ['Swole Doge', swoleFx, forms.doge!],
] as const;
const list = (table: MoveFxTable) => Object.entries(table) as [MoveId, readonly MoveFx[]][];

test.each(TABLES)('%s: hình có chữ thì không lật gương khi quay mặt sang trái', (_, table) => {
  const words = list(table).flatMap(([, all]) => all.filter((x) => x.sprites.some((n) => WORDS.test(n))));
  expect(words.length).toBeGreaterThan(8);
  expect(words.filter((x) => !x.text)).toEqual([]);
});
test.each(TABLES)('%s: chiêu nào cũng có hiệu ứng, hình nào cũng có thật, bắt đầu trước khi hết động tác', (_, table, def) => {
  const moves = Object.keys(def.moves) as MoveId[];
  const reachable = (m: MoveId) => (m !== 'j5' || def.chain?.includes('j5')) && (m !== 'extra2' || moves.some((x) => def.moves[x].behaviors.some((b) => b.type === 'followUp' && b.into === 'extra2')));
  expect(moves.filter((m) => reachable(m) && !table[m]?.length)).toEqual([]);
  for (const [m, all] of list(table)) {
    const { startup, active, recovery } = def.moves[m];
    for (const x of all) {
      for (const name of x.sprites) expect(() => fxAt(name), `${m}: ${name}`).not.toThrow();
      expect(x.at, `${m}: ${x.sprites[0]}`).toBeLessThanOrEqual(startup + active + recovery);
    }
  }
});
test('biến hình: nửa đầu thuộc Doge thường, từ khung đổi dạng trở đi thuộc Swole Doge', () => {
  const change = characters.doge.moves.transform.behaviors.find((b) => b.type === 'transform')!.frame;
  expect(dogeFx.transform!.filter((x) => x.at >= change)).toEqual([]);
  expect(swoleFx.transform!.filter((x) => x.at < change)).toEqual([]);
});

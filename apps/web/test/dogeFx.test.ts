import { expect, test } from 'vitest';
import { dogeFx } from '../src/characters/dogeFx.ts';
const WORDS = /^doge(Wow|Fight|Skill|Ouch|Fast|Yum|Boop|Bonk)$/;

test('hình có chữ thì không lật gương khi Doge quay mặt sang trái', () => {
  const words = Object.values(dogeFx)
    .flat()
    .filter((x) => x.sprites.some((n) => WORDS.test(n)));
  expect(words.length).toBeGreaterThan(8);
  expect(words.filter((x) => !x.upright)).toEqual([]);
});

import { expect, test } from 'vitest';
import { characters, findBehavior, forms } from '@meme/sim';
import type { MoveDef } from '@meme/sim';
import { dogeFx, swoleFx } from '../src/characters/dogeFx.ts';
import { skins } from '../src/characters/skins.ts';
import { dogeScene } from '../src/render/cinematics/doge.ts';
import { swoleScene } from '../src/render/cinematics/swole.ts';
import type { Scene } from '../src/render/cinematics/engine.ts';

const plain = characters.doge.moves,
  swole = forms.doge!.moves;
/** nhịp đánh của một chiêu, bỏ hết sát thương: hai chiêu chỉ khác số máu thì hai chuỗi này y hệt nhau */
const rhythm = (m: MoveDef) =>
  JSON.stringify([m.hitboxes.map((h) => [h.from, h.to, h.box]), m.behaviors.map((b) => b.type).sort()]);
test.each(['ult', 'airUlt'] as const)(
  '%s của Swole Doge là chiêu khác hẳn: khác tên, khác nhịp đánh, khác tranh hiệu ứng',
  (id) => {
    expect(swole[id].name).not.toBe(plain[id].name);
    expect(rhythm(swole[id])).not.toBe(rhythm(plain[id]));
    const painted = (fx: typeof dogeFx) => new Set(fx[id]!.flatMap((x) => x.sprites).filter((n) => n.startsWith('d3')));
    const [before, after] = [painted(dogeFx), painted(swoleFx)];
    expect(before.size).toBeGreaterThan(0);
    expect([...after].filter((n) => !before.has(n)).length).toBeGreaterThan(5);
    const words = (form: 0 | 1) => (form ? skins.doge.form!.moveWords![id] : skins.doge.moveWords![id]) ?? '';
    expect(words(1)).not.toBe(words(0));
  },
);
test('S + I: thường thì bay lên mặt trăng, biến hình thì PLANET BONK, hai phim khác nhau từ cảnh nền tới nhịp mất máu', () => {
  const film = (m: MoveDef) => findBehavior(m, 'cinematic')!;
  expect(swole.super.name).not.toBe(plain.super.name);
  expect(film(swole.super).hits.map((h) => h.at)).not.toEqual(film(plain.super).hits.map((h) => h.at));
  const cast = { me: 'doge', foe: 'gigachad', calm: false } as const;
  const plates = (s: Scene) => s.shots.map((shot) => shot.layers.flatMap((l) => (l.kind === 'plate' ? [l.image] : [])).join());
  const [moon, bonk] = [plates(dogeScene(cast)), plates(swoleScene(cast))];
  expect(bonk[0]).not.toBe(moon[0]); // nhìn cảnh đầu tiên là biết phim nào
  expect(bonk.filter((p) => !moon.includes(p)).length).toBeGreaterThanOrEqual(3);
});

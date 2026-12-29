import { describe, expect, test } from 'vitest';
import { characters, createMatch, forms, projectileRect, step } from '@meme/sim';
import type { GameState, MoveId } from '@meme/sim';
import { goldenFx, oiiaFx } from '../src/characters/oiiaFx.ts';
import { skins } from '../src/characters/skins.ts';
import { fxAt } from '../src/render/fxSheets.ts';
import type { MoveFx } from '../src/render/moveFx.ts';
import { shotLook } from '../src/render/objects.ts';

test('luồng nắng: hình phủ kín đúng vùng đánh, từ tay mèo tới hết màn hình, suốt lúc còn đánh', () => {
  const def = forms.oiia!.moves.super,
    beam = goldenFx.super!.find((x) => x.sprites[0] === 'sunbeam1')!,
    { box } = def.hitboxes[0]!,
    half = (320 * beam.scale!) / 2; // bề ngang một ô trong tools/art/pictures/fx/oiia.ts
  expect(beam.x - half).toBeLessThanOrEqual(box.x + 20);
  expect(beam.x + half).toBeGreaterThanOrEqual(box.x + box.w);
  expect(beam.at).toBeLessThan(def.hitboxes[0]!.from);
  expect(beam.at + beam.frames).toBeGreaterThanOrEqual(def.hitboxes.at(-1)!.to - 1);
});
const skin = skins.oiia,
  SETS = [
    ['mèo thường', oiiaFx, characters.oiia, skin.art],
    ['mèo vàng', { ...oiiaFx, ...goldenFx }, forms.oiia!, skin.form!.art!],
  ] as const;
describe.each(SETS)('%s', (_, table, def, art) => {
  test('chiêu nào cũng có hiệu ứng, hình và dáng phân thân nào cũng có thật, bắt đầu trước khi hết động tác', () => {
    expect((Object.keys(def.moves) as MoveId[]).filter((m) => m !== 'j5' && !table[m]?.length)).toEqual([]);
    for (const [m, all] of Object.entries(table) as [MoveId, readonly MoveFx[]][]) {
      const { startup, active, recovery } = def.moves[m];
      for (const x of all) {
        for (const n of x.sprites)
          if (x.self) expect(art.poses, `${m}: ${n}`).toContain(n);
          else expect(() => fxAt(n), `${m}: ${n}`).not.toThrow();
        expect(x.at, `${m}: ${x.sprites[0]}`).toBeLessThanOrEqual(startup + active + recovery);
      }
    }
  });
  test('đạn nào bay ra cũng có hình suốt đời viên đạn, và hình nằm đúng chỗ hitbox', () => {
    const form = def === characters.oiia ? 0 : 1;
    for (const move of ['launch', 'extra', 'neutralS', 'downS', 'airS', 'airUlt'] as const) {
      if (!def.moves[move].behaviors.some((b) => b.type === 'projectile')) continue;
      const s: GameState = createMatch('oiia', 'doge', {
        infiniteTime: true,
      });
      while (s.phase !== 'fight' && s.frame < 600) step(s, 0, 0);
      const air = move.startsWith('air');
      Object.assign(s.fighters[0], {
        x: 12000,
        y: air ? 11000 : 0,
        form,
        formLeft: form ? 600 : 0,
        action: 'move',
        move,
        actionFrame: 0,
        moveEnd: 80,
      });
      s.fighters[1].x = 61000;
      let seen = 0;
      for (let k = 0; k < 90; k++) {
        step(s, 0, 0);
        for (const p of s.projectiles.filter((q) => q.owner === 0)) {
          const look = shotLook(s, p),
            r = projectileRect(s, p);
          if (look.self) expect(art.poses).toContain(look.sprite);
          else expect(() => fxAt(look.sprite), look.sprite).not.toThrow();
          expect(look.y, `${move} cao`).toBeLessThanOrEqual(r.top / 100 + 4);
          expect(look.y, `${move} thấp`).toBeGreaterThanOrEqual(r.bottom / 100 - 4);
          seen++;
        }
      }
      expect(seen, move).toBeGreaterThan(5);
    }
  });
});

// tools/art/fx.test.ts
import { expect, test } from 'vitest';
import { characters } from '@meme/sim';
import { SPRITES } from '../../apps/web/src/render/effects.ts';
import { poses, rig } from './fx.ts';
import { measure } from './sheet.ts';

test.each([['doge', 'wow'], ['gigachad', 'wave']] as const)('đạn của %s vẽ khớp hitbox', (who, name) => {
  const { x, y, w, h } = characters[who].moves.neutralS.behaviors.find((b) => b.type === 'projectile')!.box;
  for (const n of [1, 2, 3]) { const b = measure(rig, poses[`${name}${n}`]!); expect(Math.max(...[b.left - x, b.right - x - w, b.bottom - y, b.top - y - h].map(Math.abs)), `${name}${n}`).toBeLessThanOrEqual(3); }
});
test('đủ hình cho effects.ts và FightScene', () => {
  expect(Object.keys(poses)).toEqual(expect.arrayContaining(['coin1', 'coin2', 'coin3', 'coin4', 'kick1', 'kick2', 'kick3', ...Object.values(SPRITES).flat()]));
});

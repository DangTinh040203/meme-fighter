import type Phaser from 'phaser';
import { hitRect, hurtRect, projectileRect, pushRect } from '@meme/sim';
import type { GameState, Rect } from '@meme/sim';
import { VIEW } from './coords.ts';
export function drawBoxes(g: Phaser.GameObjects.Graphics, s: Readonly<GameState>): void {
  const box = (r: Rect, color: number) => {
    g.lineStyle(1, color, 1).strokeRect(
      r.left / 100,
      VIEW.floorY - r.top / 100,
      (r.right - r.left) / 100,
      (r.top - r.bottom) / 100,
    );
  };
  for (const f of s.fighters) {
    box(pushRect(f), 0xffd23f);
    box(hurtRect(f), 0x3fff6b);
    const h = hitRect(f);
    if (h) box(h, 0xff3f3f);
  }
  for (const p of s.projectiles) box(projectileRect(s, p), 0xff3f3f);
}

import { expect, test } from 'vitest';
import { forms } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import { dayJobPaint } from '../src/characters/locksmithPaint.ts';
import type { Pen } from '../src/render/cinematics/engine.ts';

/** Bút giả: chỉ ghi lại điểm xa nhất về phía trước mà nét vẽ chạm tới. */
function farthest(move: MoveId, f: number): number {
  let far = 0;
  const pen: unknown = new Proxy(
    {},
    {
      get:
        (_, name: string) =>
        (...args: number[]) => {
          if (name === 'lineBetween') far = Math.max(far, args[0]!, args[2]!);
          return pen;
        },
    },
  );
  dayJobPaint[move]!(pen as Pen, pen as Pen, { f, x: 0, y: 300, floor: 300, facing: 1, calm: false });
  return far;
}

test.each(['j1', 'j2', 'j3', 'airJ', 'airJ2', 'sweep', 'forwardS'] as const)(
  'Day Job %s: thước vẽ ra tới đúng mép hitbox lúc đánh trúng',
  (move) => {
    const hit = forms.locksmith!.moves[move].hitboxes[0]!;
    expect(Math.abs(farthest(move, hit.from) - (hit.box.x + hit.box.w))).toBeLessThanOrEqual(8);
  },
);

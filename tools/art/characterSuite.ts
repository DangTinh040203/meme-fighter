// tools/art/characterSuite.ts
import { expect, test } from 'vitest';
import { characters } from '@meme/sim';
import type { CharacterId, MoveId } from '@meme/sim';
import type { SheetInfo } from '../../apps/web/src/render/animation.ts';
import { buildCharacter, decode, measure } from './sheet.ts';
import type { CharacterSource, ClipSource, MoveSource } from './sheet.ts';

/** Tên các dáng chạm viền ô, tức là bị cắt. */
export function cropped(png: Buffer, { cell: { w, h }, columns, poses }: SheetInfo): string[] {
  const { width, pixels } = decode(png), solid = (i: number, x: number, y: number) => pixels[((Math.trunc(i / columns) * h + y) * width + (i % columns) * w + x) * 4 + 3]! > 0;
  const border = [...Array.from({ length: w }, (_, x) => [[x, 0], [x, h - 1]] as const), ...Array.from({ length: h }, (_, y) => [[0, y], [w - 1, y]] as const)].flat();
  return poses.filter((_, i) => border.some(([x, y]) => solid(i, x, y)));
}
const names = (c: ClipSource = []) => ('poses' in c ? c.poses : c);
const near = (what: string, drawn: number, want: number, slack: number) => expect(Math.abs(drawn - want), `${what}: vẽ tới ${drawn}, cần ${want}`).toBeLessThanOrEqual(slack);

export function characterSuite(id: CharacterId, src: CharacterSource): void {
  const def = characters[id], built = buildCharacter(src), moves = Object.entries(src.moves) as [MoveId, MoveSource][];
  const strikes = moves.flatMap(([m, clip]) => names(clip.active).map((pose) => [m, pose] as const));

  test('dáng nào cũng được dùng; dáng ra đòn không lộ ra lúc lấy đà', () => {
    const used = new Set([...Object.values(src.actions), ...moves.flatMap(([, m]) => [m.startup, m.active, m.recovery, m.hold, m.hit])].flatMap(names));
    expect(Object.keys(src.poses).filter((p) => !used.has(p))).toEqual([]);
    for (const [m, c] of moves) { expect(names(c.startup).filter((p) => names(c.active).includes(p)), m).toEqual([]); expect(c.victim?.length, m).toBe(c.hold && names(c.hold).length); }
  });
  test('đứng và ngồi cao gần bằng hurtbox, đế giày chạm sàn', () => {
    for (const [pose, h] of [['idle1', def.stand.h], ['idle2', def.stand.h], ['crouch', def.crouch.h]] as const) { near(pose, built.bounds[pose]!.top, h, 6); expect(built.bounds[pose]!.bottom, pose).toBe(-2); }
  });
  test.each(strikes.filter(([m]) => def.moves[m].hitboxes.length))('%s (%s): thấy tới đâu thì đánh tới đó', (m, pose) => {
    const { x, y, w, h } = def.moves[m].hitboxes[0]!.box, all = built.bounds[pose]!;
    near('mép trước', measure(src.rig, src.poses[pose]!, y, y + h).right, x + w, 4);
    if (y + h > def.stand.h) near('mép trên', all.top, y + h, 4);
    if (y < 0) near('mép dưới', all.bottom, y, 4);
  });
  test('đòn túm: tay với tới người ở cuối tầm nhưng không dài hơn tầm', () => {
    for (const [m, pose] of strikes) for (const b of def.moves[m].behaviors) if (b.type === 'commandGrab') near(m, built.bounds[pose]!.right, b.range / 100 - 9, 9);
  });
  test('ảnh vừa 4096 px, không dáng nào bị cắt, người 2 cùng hình nhưng khác màu rõ', () => {
    const one = decode(built.png), two = decode(built.p2); let solid = 0, far = 0, shape = 0;
    expect(Math.max(one.width, one.height)).toBeLessThanOrEqual(4096); expect(cropped(built.png, built.info)).toEqual([]);
    for (let i = 0; i < one.pixels.length; i += 4) {
      const d = (k: number) => one.pixels[i + k]! - two.pixels[i + k]!; if (d(3)) shape++;
      if (one.pixels[i + 3] === 255) { solid++; if (Math.hypot(d(0), d(1), d(2)) > 60) far++; }
    }
    expect(shape).toBe(0); expect(far / solid).toBeGreaterThan(0.2);
  });
}

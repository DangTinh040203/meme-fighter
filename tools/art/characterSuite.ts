// tools/art/characterSuite.ts
import { expect, test } from 'vitest';
import { characters } from '@meme/sim';
import type { CharacterId, MoveId } from '@meme/sim';
import { pick } from '../../apps/web/src/render/animation.ts';
import type { Clip, SheetInfo } from '../../apps/web/src/render/animation.ts';
import { LIMIT, buildCharacter, decode, measure } from './sheet.ts';
import type { CharacterSource, ClipSource, MoveSource } from './sheet.ts';

/** Tên các dáng chạm viền ô của mình, tức là bị cắt. */
export function cropped(png: Buffer, { frames, poses }: SheetInfo): string[] {
  const { width, height, pixels } = decode(png), solid = (x: number, y: number) => x < 0 || y < 0 || x >= width || y >= height || pixels[(y * width + x) * 4 + 3]! > 0;
  return poses.filter((_, i) => {
    const [x, y, w, h] = frames[i] as [number, number, number, number];
    for (let k = 0; k < w; k++) if (solid(x + k, y) || solid(x + k, y + h - 1)) return true;
    for (let k = 0; k < h; k++) if (solid(x, y + k) || solid(x + w - 1, y + k)) return true;
    return false;
  });
}
const names = (c: ClipSource = []) => ('poses' in c ? c.poses : c);
const near = (what: string, drawn: number, want: number, slack: number) => expect(Math.abs(drawn - want), `${what}: vẽ tới ${drawn}, cần ${want}`).toBeLessThanOrEqual(slack);

export function characterSuite(id: CharacterId, src: CharacterSource): void {
  const def = characters[id], built = buildCharacter(src, def), moves = Object.entries(src.moves) as [MoveId, MoveSource][];
  const strikes = moves.flatMap(([m, clip]) => names(clip.active).map((pose) => [m, pose] as const));

  test('dáng nào cũng được dùng; dáng ra đòn không lộ ra lúc lấy đà', () => {
    const used = new Set([...Object.values(src.actions), ...moves.flatMap(([, m]) => [m.startup, m.active, m.recovery, m.hold, m.hit])].flatMap(names));
    expect(Object.keys(src.poses).filter((p) => !used.has(p))).toEqual([]);
    for (const [m, c] of moves) { expect(names(c.startup).filter((p) => names(c.active).includes(p)), m).toEqual([]); expect(c.victim?.length, m).toBe(c.hold && names(c.hold).length); }
  });
  test('đứng cao gần bằng hurtbox, đế giày chạm sàn', () => {
    for (const [pose, h] of [['idle1', def.stand.h], ['idle2', def.stand.h]] as const) { near(pose, built.bounds[pose]!.top, h, 6); expect(built.bounds[pose]!.bottom, pose).toBe(-2); }
  });
  test.each(strikes.filter(([m]) => m !== 'burst' && def.moves[m].hitboxes.length))('%s (%s): thấy tới đâu thì đánh tới đó', (m, pose) => {
    const { x, y, w, h } = def.moves[m].hitboxes[0]!.box, all = built.bounds[pose]!;
    near('mép trước', measure(src.rig, src.poses[pose]!, y, y + h).right, x + w, 4);
    if (y + h > def.stand.h) near('mép trên', all.top, y + h, 4);
    if (y < 0) near('mép dưới', all.bottom, y, 4);
  });
  test('hình xen giữa: khung đầu và mọi khung có hitbox là đúng dáng ra đòn, lấy đà không lộ dáng đó, chỗ nối không nhảy cóc', () => {
    for (const [m, clip] of moves) {
      const d = def.moves[m], a = built.art.moves[m], pose = (c: Clip, k: number, n: number) => built.info.poses[pick(c, k, n)]!, keys = names(clip.active);
      expect(pose(a.active, 0, d.active), m).toBe(keys[0]);
      for (let k = 0; k < d.active; k++) {
        const now = pose(a.active, k, d.active), at = d.startup + 1 + k;
        if (d.hitboxes.some((h) => at >= h.from && at <= h.to)) expect('each' in clip.active ? keys.some((p) => now.includes(p)) : keys.includes(now), `${m} khung ${at}: ${now}`).toBe(true);
      }
      for (let k = 0; k < d.startup; k++) expect(keys, `${m} đà ${k}`).not.toContain(pose(a.startup, k, d.startup));
      expect(a.victim?.length, m).toBe(a.hold?.poses.length);
    }
  });
  test('đòn túm: tay với tới người ở cuối tầm nhưng không dài hơn tầm', () => {
    for (const [m, pose] of strikes) for (const b of def.moves[m].behaviors) if (b.type === 'commandGrab') near(m, built.bounds[pose]!.right, b.range / 100 - 9, 9);
  });
  test('ảnh vừa 4096 px, không dáng nào bị cắt, người 2 cùng hình nhưng khác màu rõ', () => {
    const one = decode(built.png), two = decode(built.p2); let solid = 0, far = 0, shape = 0;
    expect(Math.max(one.width, one.height)).toBeLessThanOrEqual(LIMIT); expect(built.png.length).toBeLessThan(3_000_000); expect(cropped(built.png, built.info)).toEqual([]);
    for (let i = 0; i < one.pixels.length; i += 4) {
      const d = (k: number) => one.pixels[i + k]! - two.pixels[i + k]!; if (d(3)) shape++;
      if (one.pixels[i + 3] === 255) { solid++; if (Math.hypot(d(0), d(1), d(2)) > 60) far++; }
    }
    expect(shape).toBe(0); expect(far / solid).toBeGreaterThan(0.2);
  });
}

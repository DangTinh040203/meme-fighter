import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import type { MoveId } from '@meme/sim';
import { pick } from '../../../apps/web/src/render/animation.ts';
import type { Clip } from '../../../apps/web/src/render/animation.ts';
import type { ClipSource, MoveSource } from '../sheet.ts';
import { boundsOf, buildPictures } from './art.ts';
import { defOfSet, loadLook, loadSource, setIds } from './sets.ts';

const names = (c: ClipSource = []) => ('poses' in c ? c.poses : c);
/** `ART_SET=doge npx vitest run tools/art/pictures`: chỉ thử một bộ, khi bộ khác đang vẽ dở */
const only = process.env.ART_SET;
/** các đòn của Day Job mà cây thước mới là thứ chạm vào người ta */
const RULER = ['j1', 'j2', 'j3', 'airJ', 'airJ2', 'sweep', 'extra', 'ult', 'super']; // con dấu khổng lồ, sóng hồ sơ, toà nhà rơi
const sets = await Promise.all(setIds.filter((id) => !only || id === only).map(async (id) => ({ id, look: await loadLook(id), ...(await loadSource(id)) })));
describe.each(sets)('$id', ({ id, look, source: src, cuts }) => {
  const def = defOfSet(id), art = buildPictures(src, def, cuts), moves = Object.entries(src.moves) as [MoveId, MoveSource][];
  const edge = (pose: string) => boundsOf(cuts, src.poses[pose]!);
  test('ảnh đã cắt khớp danh sách; dáng nào cũng được dùng; dáng ra đòn không lộ ra lúc lấy đà', () => {
    expect(Object.keys(cuts)).toEqual(Object.keys(look.poses));
    const used = new Set([...Object.values(src.actions), ...moves.flatMap(([, m]) => [m.startup, m.active, m.recovery, m.hold, m.charging, m.hit])].flatMap(names).concat(src.clones ?? []));
    expect(Object.keys(src.poses).filter((p) => !used.has(p))).toEqual([]);
    for (const [m, c] of moves) { expect(names(c.startup).filter((p) => names(c.active).includes(p)), m).toEqual([]); expect(c.victim?.length, m).toBe(c.hold && names(c.hold).length); }
  });
  test('đứng cao gần bằng hurtbox, chân chạm sàn', () => { const b = edge('idle1'); expect(Math.abs(b.top - def.stand.h)).toBeLessThanOrEqual(9); expect(Math.abs(b.bottom)).toBeLessThanOrEqual(1.5); });
  test('thấy tới đâu thì đánh tới đó', () => {
    for (const [m, clip] of moves) {
      const box = def.moves[m].hitboxes[0]?.box, behaviors = def.moves[m].behaviors, grab = behaviors.find((b) => b.type === 'commandGrab');
      // thước, con dấu của Day Job và ổ khoá khổng lồ của Triple Lock là hiệu ứng, tầm được thử ở apps/web/test/locksmithFx.test.ts
      // luồng nắng của mèo vàng dài hết màn hình, tầm được thử ở apps/web/test/oiiaFx.test.ts
      // bụi Cocky bới lên, khăn và sóng nước của lão gà: tầm được thử ở apps/web/test/cockyFx.test.ts
      // khí nổ quanh người lúc Gigachad gồng cơ, tầm được thử ở apps/web/test/gigachad.test.ts
      // lao người, mưa xương lúc lơ lửng (tầm được thử ở apps/web/test/airUlt.test.ts), sóng xung kích, tiếng thét của mèo, sóng dậm sàn, lực hút từ xa và cú gạt quanh thân có hiệu ứng riêng cho thấy tầm
      if (m === 'burst' || (id === 'oiia' && m === 'downS') || (id === 'oiia-form' && m === 'super') || (id === 'gigachad' && (m === 'sweep' || m === 'downS')) || (id === 'locksmith' && m === 'ult') || (id === 'cocky' && m === 'downS') || (id === 'cocky-form' && (m === 'j2' || m === 'j3' || m === 'ult' || m === 'forwardS' || m === 'super')) || (id === 'locksmith-form' && RULER.includes(m)) || def.moves[m].pullTo !== undefined || (!grab && (!box || behaviors.some((b) => b.type === 'dash' || b.type === 'projectile' || b.type === 'hover')))) continue;
      const want = grab ? grab.range / 100 - 6 : box!.x + box!.w; expect(Math.abs(edge(names(clip.active)[0]!).right - want), `${id} ${m}`).toBeLessThanOrEqual(17);
    }
  });
  test('khung đầu và mọi khung có hitbox là đúng dáng ra đòn, chỗ nối không nhảy cóc', () => {
    for (const [m, clip] of moves) {
      const d = def.moves[m], a = art.moves[m]!, pose = (c: Clip, k: number, n: number) => art.poses[pick(c, k, n)]!, keys = names(clip.active); expect(pose(a.active, 0, d.active), m).toBe(keys[0]);
      for (let k = 0; k < d.active; k++) { const at = d.startup + 1 + k, now = pose(a.active, k, d.active); if (d.hitboxes.some((h) => at >= h.from && at <= h.to)) expect('each' in clip.active ? keys.some((p) => now.includes(p)) : keys.includes(now), `${m} khung ${at}: ${now}`).toBe(true); }
      expect(a.victim?.length, m).toBe(a.hold?.poses.length);
    }
  });
  test('mỗi dáng trỏ tới một ảnh có thật; ảnh không quá 4096 px và không quá 3 MB; bản đã commit khớp nguồn', () => {
    expect(art.turns!.length).toBe(art.poses.length); for (const [f] of art.turns!) expect(art.frames[f!]).toBeDefined();
    for (const [x, y, w, h] of art.frames) expect(Math.max(x! + w!, y! + h!)).toBeLessThanOrEqual(4096);
    const dir = new URL(`../../../apps/web/src/art/${id}/`, import.meta.url); for (const f of readdirSync(dir).filter((n) => /^(sprites|page)/.test(n))) expect(readFileSync(new URL(f, dir)).length, f).toBeLessThan(3_500_000);
    const pages = new Set(art.frames.map((f) => f[6] ?? 0)); expect(readdirSync(dir).filter((n) => /^(sprites|page\d+)\.webp$/.test(n))).toHaveLength(pages.size);
    // màn chọn nhân vật chỉ đọc trang đầu
    for (const c of [art.actions.idle, art.actions.win]) for (const i of c.poses) expect(art.frames[art.turns![i]![0]!]![6] ?? 0, art.poses[i]).toBe(0);
    expect(JSON.parse(readFileSync(new URL('animations.json', dir), 'utf8'))).toEqual(JSON.parse(JSON.stringify(art)));
  });
});

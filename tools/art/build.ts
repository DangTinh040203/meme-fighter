// node tools/art/build.ts [tên...] [--check]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { characterIds, characters } from '@meme/sim';
import type { CharacterId } from '@meme/sim';
import { buildPictures } from './pictures/art.ts';
import type { Cuts, PictureSource } from './pictures/art.ts';
import { unpacked } from './png.ts';
import { buildSheet, render } from './sheet.ts';

const isPng = (b: Buffer) => b.length > 8 && b.readUInt32BE(0) === 0x89504e47;
export type Files = Readonly<Record<string, Buffer | string>>;
/** Ghi những file khác với bản trên đĩa. `check`: chỉ so, không ghi. Trả về tên các file khác nhau. */
export function sync(files: Files, out: string, check: boolean): string[] {
  return Object.entries(files).filter(([name, data]) => {
    const path = join(out, name), next = Buffer.from(data);
    if (existsSync(path)) { const old = readFileSync(path); if (old.equals(next) || (name.endsWith('.png') && isPng(old) && isPng(next) && unpacked(old).equals(unpacked(next)))) return false; }
    if (!check) { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, next); }
    return true;
  }).map(([name]) => name);
}
const load: Record<CharacterId, () => Promise<{ source: PictureSource; cuts: Cuts }>> = { doge: () => import('./pictures/doge.ts'), gigachad: () => import('./pictures/gigachad.ts') };
const json = (v: unknown) => JSON.stringify(v) + '\n';
const targets: Record<string, () => Promise<Files>> = {
  // ảnh của nhân vật do tools/art/pictures/import.ts làm ra; ở đây chỉ dựng chuyển động
  ...Object.fromEntries(characterIds.map((id) => [id, async () => { const { source, cuts } = await load[id](), art = buildPictures(source, characters[id], cuts); console.log(`${id}: ${Object.keys(cuts).length} ảnh, ${art.poses.length} dáng`); return { [`${id}/animations.json`]: json(art) }; }])),
  fx: async () => { const m = await import('./fx.ts'), s = buildSheet(m.rig, m.poses); return { 'fx/sprites.png': s.png, 'fx/sheet.json': json(s.info) }; },
  stage: async () => { const m = await import('./stage.ts'); return { 'stage.png': render(m.stage(), 1280, 720, '0 0 640 360').asPng() }; },
};
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), root = join(dirname(fileURLToPath(import.meta.url)), '../..'), check = args.includes('--check');
  const picked = args.filter((a) => !a.startsWith('--')), stale: string[] = [];
  for (const name of picked.length ? picked : Object.keys(targets)) {
    const make = targets[name]; if (!make) throw new Error(`không có "${name}", chọn: ${Object.keys(targets).join(', ')}`);
    const changed = sync(await make(), join(root, 'apps/web/src/art'), check); stale.push(...changed);
    if (!check) for (const f of changed) console.log(`đã ghi apps/web/src/art/${f}`);
  }
  if (check && stale.length) { console.error(`Ảnh đã commit không khớp nguồn vẽ: ${stale.join(', ')}. Chạy "npm run art" rồi commit lại.`); process.exitCode = 1; }
}

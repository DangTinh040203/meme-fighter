// node tools/art/build.ts [tên...] [--check] [--preview]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { characterIds, characters } from '@meme/sim';
import type { Box, CharacterId, MoveId } from '@meme/sim';
import { drawPose } from './rig.ts';
import type { Rig } from './rig.ts';
import { unpacked } from './png.ts';
import { buildCharacter, buildSheet, measure, render } from './sheet.ts';
import type { CharacterSource, Poses } from './sheet.ts';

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
interface Drawn { rig: Rig; poses: Poses; source?: CharacterSource } // chưa có `source` = mới vẽ được vài pose
const load: Record<CharacterId, () => Promise<Drawn>> = { doge: () => import('./doge.ts'), gigachad: () => import('./gigachad.ts') };
const json = (v: unknown) => JSON.stringify(v) + '\n';
const targets: Record<string, () => Promise<Files>> = {
  ...Object.fromEntries(characterIds.map((id) => [id, async () => {
    const { source } = await load[id](); if (!source) return {};
    const b = buildCharacter(source, characters[id]);
    console.log(`${id}: ${b.info.poses.length} hình (${Object.keys(source.poses).length} dáng chính), ${b.png.readUInt32BE(16)}x${b.png.readUInt32BE(20)}, ${Math.round(b.png.length / 1024)} KB, mỗi ${b.px} px một hình`);
    return { [`${id}/sprites.png`]: b.png, [`${id}/sprites-p2.png`]: b.p2, [`${id}/portrait.png`]: b.portrait, [`${id}/portrait-p2.png`]: b.portraitP2, [`${id}/animations.json`]: json(b.art) };
  }])),
  fx: async () => { const m = await import('./fx.ts'), s = buildSheet(m.rig, m.poses); return { 'fx/sprites.png': s.png, 'fx/sheet.json': json(s.info) }; },
  stage: async () => { const m = await import('./stage.ts'); return { 'stage.png': render(m.stage(), 1280, 720, '0 0 640 360').asPng() }; },
};
/** Ảnh xem thử của một nhân vật: mọi pose, tên pose, hurtbox xanh, hitbox đỏ. */
export async function preview(id: CharacterId): Promise<Buffer> {
  const { rig, poses, source } = await load[id](), def = characters[id], names = Object.keys(poses), b = names.map((p) => measure(rig, poses[p]!));
  const L = Math.max(...b.map((v) => -v.left)) + 3, R = Math.max(...b.map((v) => v.right)) + 3, U = Math.max(...b.map((v) => v.top)) + 12, W = L + R, H = U + 10, C = Math.min(8, names.length), rows = Math.ceil(names.length / C);
  const box = (v: Box, c: string) => `<rect x="${v.x}" y="${-v.y - v.h}" width="${v.w}" height="${v.h}" fill="none" stroke="${c}" stroke-width=".6"/>`;
  const strikes = (p: string) => (Object.keys(def.moves) as MoveId[]).filter((m) => { const a = source?.moves[m].active ?? []; return ('poses' in a ? a.poses : a).includes(p); });
  const cells = names.map((p, i) => `<g transform="translate(${(i % C) * W + L} ${Math.trunc(i / C) * H + U})"><path d="M${-L} 0H${R}" stroke="#0006" stroke-width=".5"/>${drawPose(rig, poses[p]!)}${box(def.stand, '#0a0')}${strikes(p).flatMap((m) => def.moves[m].hitboxes.map((h) => box(h.box, '#f00'))).join('')}<text x="${-L + 2}" y="${-U + 8}" font-size="7" font-family="sans-serif">${p}</text></g>`);
  return render(`<rect width="100%" height="100%" fill="#8fc1b5"/>${cells.join('')}`, C * W * 2, rows * H * 2, `0 0 ${C * W} ${rows * H}`, true).asPng();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), root = join(dirname(fileURLToPath(import.meta.url)), '../..'), check = args.includes('--check');
  const picked = args.filter((a) => !a.startsWith('--')), stale: string[] = [];
  for (const name of picked.length ? picked : Object.keys(targets)) {
    const make = targets[name]; if (!make) throw new Error(`không có "${name}", chọn: ${Object.keys(targets).join(', ')}`);
    const changed = sync(await make(), join(root, 'apps/web/src/art'), check); stale.push(...changed);
    if (!check) for (const f of changed) console.log(`đã ghi apps/web/src/art/${f}`);
    if (args.includes('--preview') && name in characters) { sync({ [`${name}.png`]: await preview(name as CharacterId) }, join(root, 'test-results/art'), false); console.log(`xem thử: test-results/art/${name}.png`); }
  }
  if (check && stale.length) { console.error(`Ảnh đã commit không khớp nguồn vẽ: ${stale.join(', ')}. Chạy "npm run art" rồi commit lại.`); process.exitCode = 1; }
}

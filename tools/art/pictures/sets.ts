/** Mọi bộ hình: mỗi file `<bộ>.look.ts` ở thư mục này là một bộ. Thêm bộ mới chỉ cần thêm file, không phải sửa ở đây. */
import { readdirSync } from 'node:fs';
import { characters, forms } from '@meme/sim';
import type { CharacterDef, CharacterId } from '@meme/sim';
import type { Cuts, PictureSource } from './art.ts';
import type { Look } from './look.ts';

export type SetId = CharacterId | `${CharacterId}-form`;
export const setIds = readdirSync(new URL('.', import.meta.url)).filter((f) => f.endsWith('.look.ts')).map((f) => f.slice(0, -'.look.ts'.length)).sort() as SetId[];
/** Số liệu trong sim của bộ hình này. */
export const defOfSet = (set: SetId): CharacterDef => { const id = set.replace('-form', '') as CharacterId, def = set.endsWith('-form') ? forms[id] : characters[id]; if (!def) throw new Error(`${id} không có dạng biến hình`); return def; };
export const loadLook = async (set: SetId): Promise<Look> => ((await import(`./${set}.look.ts`)) as { look: Look }).look;
export const loadSource = async (set: SetId): Promise<{ source: PictureSource; cuts: Cuts }> => (await import(`./${set}.ts`)) as { source: PictureSource; cuts: Cuts };

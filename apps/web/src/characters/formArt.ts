/** Hình của dạng biến hình nằm ở `art/<tên>-form/`. Có đủ ba tệp thì tự dùng, chưa có thì game vẽ hình thường.
 * Thêm portrait.webp và portrait-p2.webp (khai `portrait` trong `<tên>-form.look.ts`) thì đại chiêu lúc biến hình có chân dung riêng. */
import type { CharacterId } from '@meme/sim';
import type { CharacterArt } from '../render/animation.ts';
const clips = import.meta.glob<CharacterArt>('../art/*-form/animations.json', { eager: true, import: 'default' });
const pictures = import.meta.glob<string>('../art/*-form/sprites*.webp', { eager: true, query: '?url', import: 'default' });
const faces = import.meta.glob<string>('../art/*-form/portrait*.webp', { eager: true, query: '?url', import: 'default' });
export function formArt(
  char: CharacterId,
): { art: CharacterArt; sprites: readonly [string, string]; portraits?: readonly [string, string] } | undefined {
  const at = `../art/${char}-form`,
    art = clips[`${at}/animations.json`],
    normal = pictures[`${at}/sprites.webp`],
    mirror = pictures[`${at}/sprites-p2.webp`],
    face = faces[`${at}/portrait.webp`],
    faceP2 = faces[`${at}/portrait-p2.webp`];
  if (!art || !normal || !mirror) return undefined;
  return { art, sprites: [normal, mirror], ...(face && faceP2 && { portraits: [face, faceP2] as const }) };
}

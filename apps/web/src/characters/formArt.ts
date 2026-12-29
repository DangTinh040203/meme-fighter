/** Hình của dạng biến hình nằm ở `art/<tên>-form/`. Có đủ ba tệp thì tự dùng, chưa có thì game vẽ hình thường. */
import type { CharacterId } from '@meme/sim';
import type { CharacterArt } from '../render/animation.ts';
const clips = import.meta.glob<CharacterArt>('../art/*-form/animations.json', { eager: true, import: 'default' });
const pictures = import.meta.glob<string>('../art/*-form/sprites*.webp', { eager: true, query: '?url', import: 'default' });
export function formArt(char: CharacterId): { art: CharacterArt; sprites: readonly [string, string] } | undefined {
  const at = `../art/${char}-form`,
    art = clips[`${at}/animations.json`],
    normal = pictures[`${at}/sprites.webp`],
    mirror = pictures[`${at}/sprites-p2.webp`];
  return art && normal && mirror ? { art, sprites: [normal, mirror] } : undefined;
}

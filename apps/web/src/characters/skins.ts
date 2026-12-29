import type { CharacterId, MoveId } from '@meme/sim';
import dogeArt from '../art/doge/animations.json' with { type: 'json' };
import dogePortraitP2 from '../art/doge/portrait-p2.png';
import dogePortrait from '../art/doge/portrait.png';
import dogeSpritesP2 from '../art/doge/sprites-p2.png';
import dogeSprites from '../art/doge/sprites.png';
import chadArt from '../art/gigachad/animations.json' with { type: 'json' };
import chadPortraitP2 from '../art/gigachad/portrait-p2.png';
import chadPortrait from '../art/gigachad/portrait.png';
import chadSpritesP2 from '../art/gigachad/sprites-p2.png';
import chadSprites from '../art/gigachad/sprites.png';
import type { CharacterArt } from '../render/animation.ts';
import { dogeCinematic } from '../render/cinematics/doge.ts';
import { gigachadCinematic } from '../render/cinematics/gigachad.ts';
import type { MakeCinematic } from '../render/cinematics/types.ts';
import type { MoveFxTable } from '../render/moveFx.ts';
import { dogeFx } from './dogeFx.ts';
import { gigachadFx } from './gigachadFx.ts';
export interface Look {
  color: number;
  sprites: string;
  portrait: string;
}
export interface Skin {
  color: number;
  hitWords: readonly string[];
  moveWords?: Partial<Record<MoveId, string>>;
  winQuote: string;
  art: CharacterArt;
  fx: MoveFxTable;
  cinematic: MakeCinematic;
  looks: readonly [normal: Look, mirror: Look];
}
export const skins: Record<CharacterId, Skin> = {
  doge: {
    color: 0xe8a33d,
    hitWords: ['wow', 'such fight', 'very skill', 'much ouch', 'so rekt'],
    moveWords: { airS: 'BONK!', j4: 'such bone', upS: 'much toasty', throwJ: 'very lick' },
    winQuote: 'such win. very fighter. wow.',
    art: dogeArt,
    fx: dogeFx,
    cinematic: dogeCinematic,
    looks: [
      { color: 0xffc46b, sprites: dogeSprites, portrait: dogePortrait },
      { color: 0xb7aac9, sprites: dogeSpritesP2, portrait: dogePortraitP2 },
    ],
  },
  gigachad: {
    color: 0x9aa0a6,
    hitWords: ['YES.', 'GIGA', 'SIGMA', 'CHIN', 'BUILT DIFFERENT'],
    moveWords: {
      j4: 'HAMMER!',
      launch: 'CURLED!',
      sweep: 'PUSH-UP!',
      dashJ: 'NICE HAIR!',
      airJ2: 'SLAM DUNK!',
      neutralS: 'BASS DROP!',
      forwardS: '3 SETS DONE',
      upS: 'CHIN!!!',
      airS: 'MARKET CRASH!',
      throwJ: 'LIGHT WEIGHT',
      ult: 'JAWLINE SLASH!!!',
    },
    winQuote: 'I did not win. You simply lost.',
    art: chadArt,
    fx: gigachadFx,
    cinematic: gigachadCinematic,
    looks: [
      { color: 0xdcdee2, sprites: chadSprites, portrait: chadPortrait },
      { color: 0xf2c65c, sprites: chadSpritesP2, portrait: chadPortraitP2 },
    ],
  },
};

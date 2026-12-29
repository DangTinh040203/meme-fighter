import { characters } from '@meme/sim';
import type { Cuts } from './art.ts';
import { catSource, tidy } from './oiia.clips.ts';
import data from './oiia.cuts.json' with { type: 'json' };
export const cuts: Cuts = data;
export const source = tidy(catSource(cuts, characters.oiia));

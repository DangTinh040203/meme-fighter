import type { CharacterDef, CharacterId } from '../types.ts';
import { doge } from './doge.ts';
import { dayJob } from './dayJob.ts';
import { swoleDoge } from './dogeForm.ts';
import { gigachad } from './gigachad.ts';
import { locksmith } from './locksmith.ts';
import { oiia } from './oiia.ts';
import { overdrive } from './oiiaForm.ts';
export const characters: Record<CharacterId, CharacterDef> = { doge, gigachad, locksmith, oiia };
export const characterIds: readonly CharacterId[] = ['doge', 'gigachad', 'locksmith', 'oiia'];
/** Dạng biến hình, J + K. Không có tên ở đây thì không biến hình được. */
export const forms: Partial<Record<CharacterId, CharacterDef>> = { doge: swoleDoge, locksmith: dayJob, oiia: overdrive };

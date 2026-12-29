import type { CharacterDef, CharacterId } from '../types.ts';
import { doge } from './doge.ts';
import { dayJob, swoleDoge } from './forms.ts';
import { gigachad } from './gigachad.ts';
import { locksmith } from './locksmith.ts';
export const characters: Record<CharacterId, CharacterDef> = { doge, gigachad, locksmith };
export const characterIds: readonly CharacterId[] = ['doge', 'gigachad', 'locksmith'];
/** Dạng biến hình, J + K. Không có tên ở đây thì không biến hình được. */
export const forms: Partial<Record<CharacterId, CharacterDef>> = { doge: swoleDoge, locksmith: dayJob };

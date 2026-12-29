import type { CharacterDef, CharacterId } from '../types.ts';
import { doge } from './doge.ts';
import { ascended, dayJob, swoleDoge } from './forms.ts';
import { gigachad } from './gigachad.ts';
import { locksmith } from './locksmith.ts';
export const characters: Record<CharacterId, CharacterDef> = { doge, gigachad, locksmith };
export const characterIds: readonly CharacterId[] = ['doge', 'gigachad', 'locksmith'];
/** Dạng biến hình của từng người, J + K. */
export const forms: Record<CharacterId, CharacterDef> = { doge: swoleDoge, gigachad: ascended, locksmith: dayJob };

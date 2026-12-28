import type { CharacterDef, CharacterId } from '../types.ts';
import { doge } from './doge.ts';
import { gigachad } from './gigachad.ts';
export const characters: Record<CharacterId, CharacterDef> = { doge, gigachad };
export const characterIds: readonly CharacterId[] = ['doge', 'gigachad'];

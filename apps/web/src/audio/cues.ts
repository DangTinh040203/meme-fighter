/** Lúc nào thì kêu gì. Chỉ đọc trạng thái trận, không đụng tới loa, nên test được. */
import { characters } from '@meme/sim';
import type { CharacterId, GameEvent, GameState } from '@meme/sim';
import { bannerFor, overFor } from '../render/hudModel.ts';
import type { Sfx } from './synth.ts';
export const VOICES = [
  'round1',
  'round2',
  'final',
  'fight',
  'ko',
  'perfect',
  'time',
  'draw',
  'wins',
  'doge',
  'gigachad',
  'moon',
  'mode',
  'gong',
  'slash',
  'bonk',
  'ready',
  'locksmith',
  'cracked',
  'rain',
  'password',
] as const;
export type Voice = (typeof VOICES)[number];
export const TRACKS = ['menu', 'alley', 'gym', 'launchpad', 'moon', 'mode', 'heist'] as const;
export type Track = (typeof TRACKS)[number];
export interface Cue {
  sfx: Sfx;
  gain: number;
  /** 1 = nguyên bản, lớn hơn thì cao và nhanh hơn */
  rate: number;
}
/** Giọng hô và nhạc riêng của từng nhân vật khi ra tuyệt chiêu. */
export const SHOUT: Record<CharacterId, { ult: Voice; airUlt: Voice; super: Voice; track: Track }> = {
  doge: { ult: 'gong', airUlt: 'doge', super: 'moon', track: 'moon' },
  gigachad: { ult: 'slash', airUlt: 'gigachad', super: 'mode', track: 'mode' },
  locksmith: { ult: 'cracked', airUlt: 'rain', super: 'password', track: 'heist' },
};
export function cuesFor(e: GameEvent, strength: 1 | 2 | 3): Cue[] {
  const rate = 0.92 + ((e.frame * 37) % 17) / 100, // mỗi cú một cao độ cho đỡ lặp
    one = (sfx: Sfx, gain = 1): Cue[] => [{ sfx, gain, rate }];
  switch (e.type) {
    case 'hit':
      return one((['light', 'medium', 'heavy'] as const)[strength - 1]!);
    case 'block':
    case 'armor':
      return one('block');
    case 'counter':
    case 'guardBreak':
      return one('crack');
    case 'moveStart':
      return e.move === 'burst' ? one('boom', 0.7) : one('whoosh', 0.6);
    case 'projectileSpawn':
      return one('whoosh');
    case 'projectileClash':
      return one('crack', 0.7);
    case 'dash':
      return one('whoosh', 0.8);
    case 'airJump':
      return one('hop', 0.7);
    case 'land':
      return one('land', 0.6);
    case 'grab':
      return one('medium', 0.6);
    case 'knockdown':
      return one('thud');
    case 'superFreeze':
      return [{ sfx: 'freeze', gain: 0.9, rate: 1 }];
    case 'cinematicHit':
    case 'ko':
      return one('boom');
    default:
      return [];
  }
}
export function shoutFor(e: GameEvent, char: CharacterId): Voice | null {
  if (e.type === 'superFreeze' && (e.move === 'ult' || e.move === 'airUlt' || e.move === 'super')) return SHOUT[char][e.move];
  return e.type === 'hit' && char === 'doge' && (e.move === 'downS' || e.move === 'airS') ? 'bonk' : null;
}
/** Câu của bình luận viên ứng với chữ lớn đang hiện; đổi câu thì mới đọc. */
export function linesFor(s: Readonly<GameState>): readonly Voice[] {
  if (s.phase === 'intro') {
    const over = overFor(s);
    return over === 'FINAL ROUND' ? ['final'] : over === 'ROUND 1' ? ['round1'] : over === 'ROUND 2' ? ['round2'] : [];
  }
  if (s.phase === 'fight') return s.phaseFrame < 45 ? ['fight'] : [];
  if (s.phase === 'matchEnd') {
    if (s.winner === 'draw') return ['draw'];
    if (s.winner === null) return [];
    const who = s.fighters[s.winner].char;
    return (VOICES as readonly string[]).includes(who) ? [who as Voice, 'wins'] : ['wins'];
  }
  const text = bannerFor(s);
  if (text === 'TIME UP') return ['time'];
  if (text === 'K.O.') return ['ko'];
  const w = s.roundWinner;
  return (w === 0 || w === 1) && s.fighters[w].hp === characters[s.fighters[w].char].maxHp ? ['perfect'] : [];
}
export const trackFor = (s: Readonly<GameState>, stage: Track): Track =>
  (s.cinematic && SHOUT[s.fighters[s.cinematic.attacker].char].track) || stage;
/** 0..1 cho mỗi loa; thanh trượt bình phương để tai nghe thấy đều tay */
export const levels = (v: { volume: { master: number; music: number; sfx: number }; muted: boolean }) => {
  const k = (n: number) => (n / 100) ** 2;
  return { master: v.muted ? 0 : k(v.volume.master), music: k(v.volume.music), sfx: k(v.volume.sfx) };
};

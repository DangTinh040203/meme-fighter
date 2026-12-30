/** Lúc nào thì kêu gì. Chỉ đọc trạng thái trận, không đụng tới loa, nên test được. */
import type { ArenaId, CharacterId, GameEvent, GameState } from '@meme/sim';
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
  'snack',
  'swole',
  'grindset',
  'ascended',
  'nobody',
  'dayjob',
  'oiia',
  'spinrush',
  'fidget',
  'everycat',
  'moonspin',
  'overdrive',
  'sunrise',
  'cocky',
  'onetogo',
  'drumstick',
  'wakeup',
  'doodle',
  'grandpa',
  'justone',
  'baglunch',
  'fishing',
  'icedtea',
] as const;
export type Voice = (typeof VOICES)[number];
export const TRACKS = ['menu', 'alley', 'gym', 'launchpad', 'moon', 'mode', 'heist', 'spin', 'rooster', 'river'] as const;
export type Track = (typeof TRACKS)[number];
export interface Cue {
  sfx: Sfx;
  gain: number;
  /** 1 = nguyên bản, lớn hơn thì cao và nhanh hơn */
  rate: number;
}
export type Shouted = 'ult' | 'airUlt' | 'super' | 'support' | 'transform';
/** Giọng hô và nhạc riêng của từng nhân vật khi ra tuyệt chiêu, hỗ trợ hay biến hình. */
export const SHOUT: Record<CharacterId, Record<Shouted, Voice> & { track: Track }> = {
  doge: {
    ult: 'gong',
    airUlt: 'doge',
    super: 'moon',
    support: 'snack',
    transform: 'swole',
    track: 'moon',
  },
  gigachad: {
    ult: 'slash',
    airUlt: 'gigachad',
    super: 'mode',
    support: 'grindset',
    transform: 'ascended',
    track: 'mode',
  },
  locksmith: {
    ult: 'cracked',
    airUlt: 'rain',
    super: 'password',
    support: 'nobody',
    transform: 'dayjob',
    track: 'heist',
  },
  oiia: {
    ult: 'spinrush',
    airUlt: 'fidget',
    super: 'everycat',
    support: 'moonspin',
    transform: 'overdrive',
    track: 'spin',
  },
  cocky: {
    ult: 'onetogo',
    airUlt: 'drumstick',
    super: 'wakeup',
    support: 'doodle',
    transform: 'grandpa',
    track: 'rooster',
  },
};
/** Dạng biến hình có chiêu khác hẳn thì cũng hô câu khác. */
const FORM_SHOUT: Partial<Record<CharacterId, Partial<Record<Shouted, Voice>>>> = {
  oiia: { ult: 'sunrise' }, // Golden Hour chứ không còn là Double Spin Rush
  cocky: { ult: 'justone', airUlt: 'baglunch', super: 'fishing', support: 'icedtea' },
};
/** Nhạc riêng suốt lúc biến hình. */
const FORM_TRACK: Partial<Record<CharacterId, Track>> = { oiia: 'spin', cocky: 'river' };
const shouted = (move: GameEvent['move']): move is Shouted =>
  move === 'ult' || move === 'airUlt' || move === 'super' || move === 'support' || move === 'transform';
/** hồi máu chạy từng khung, mỗi chừng này khung mới kêu một lần */
const MUNCH_EVERY = 16;
export function cuesFor(e: GameEvent, strength: 1 | 2 | 3, arena: ArenaId | null = null): Cue[] {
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
      return arena === 'flood' ? one('splash', 0.6) : one('whoosh', 0.8);
    case 'airJump':
      return one('hop', 0.7);
    case 'land':
      return arena === 'flood' ? one('splash', 0.7) : one('land', 0.6);
    case 'hazardWarn':
      return [{ sfx: arena === 'alley' ? 'horn' : 'flare', gain: 0.6, rate: 1 }];
    case 'hazardHit':
      return one('heavy');
    case 'hazardBlock':
      return one('block');
    case 'grab':
      return one('medium', 0.6);
    case 'knockdown':
      return one('thud');
    case 'superFreeze':
      return e.move === 'support' || e.move === 'transform'
        ? [{ sfx: 'freeze', gain: 0.45, rate: 2 }] // đứng hình ngắn nên tiếng cũng ngắn
        : [{ sfx: 'freeze', gain: 0.9, rate: 1 }];
    case 'buff':
      return one((['zoom', 'power', 'hush'] as const)[e.value] ?? 'zoom');
    case 'heal':
      if (e.move === null) return one('heal', 0.6); // hút máu theo từng cú đánh
      return e.frame % MUNCH_EVERY === 0 ? [...one('munch', 0.8), ...one('heal', 0.45)] : [];
    case 'teleport':
      return e.value === 1 ? one('poof') : [];
    case 'reveal':
      return one('poof', 0.7);
    case 'objectSpawn':
      return e.value === 1 ? one('clank', 0.8) : one('squeak', 0.7);
    case 'objectGone':
      return one('poof', 0.5);
    case 'objectBlow':
      return [...one('boom', 0.8), ...one('squeak', 0.6)];
    case 'trapShut':
      return one('snap');
    case 'transform':
      return [{ sfx: 'rise', gain: 1, rate: 1 }];
    case 'formEnd':
      return one('fizzle', 0.8);
    case 'cinematicHit':
    case 'ko':
      return one('boom');
    default:
      return [];
  }
}
export function shoutFor(e: GameEvent, char: CharacterId, form: 0 | 1 = 0): Voice | null {
  if (e.type === 'superFreeze' && shouted(e.move)) return (form ? FORM_SHOUT[char]?.[e.move] : undefined) ?? SHOUT[char][e.move];
  // Head Bonk, và sóng đất BONK của Swole Doge
  return e.type === 'hit' && char === 'doge' && (e.move === 'airS' || (form === 1 && (e.move === 'downS' || e.move === 'neutralS' || e.move === 'extra'))) ? 'bonk' : null;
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
  return (w === 0 || w === 1) && !s.fighters[w].hurt ? ['perfect'] : [];
}
export function trackFor(s: Readonly<GameState>, stage: Track): Track {
  if (s.cinematic) {
    const f = s.fighters[s.cinematic.attacker];
    return (f.form ? FORM_TRACK[f.char] : undefined) ?? SHOUT[f.char].track;
  }
  const formed = s.phase === 'fight' ? s.fighters.find((f) => f.form && FORM_TRACK[f.char]) : undefined;
  return (formed && FORM_TRACK[formed.char]) ?? stage;
}
/** 0..1 cho mỗi loa; thanh trượt bình phương để tai nghe thấy đều tay */
export const levels = (v: { volume: { master: number; music: number; sfx: number }; muted: boolean }) => {
  const k = (n: number) => (n / 100) ** 2;
  return {
    master: v.muted ? 0 : k(v.volume.master),
    music: k(v.volume.music),
    sfx: k(v.volume.sfx),
  };
};

import type { GameEvent } from '@meme/sim';
import type { Skin } from '../characters/skins.ts';
export interface EffectSpec {
  kind: 'spark' | 'shield' | 'word' | 'dust' | 'flash';
  x: number;
  y: number;
  frames: number;
  text?: string;
  shake?: number;
}
export const effectKey = (e: GameEvent): string => `${e.frame}:${e.type}:${e.fighter}:${e.move ?? '-'}`;
export function effectsFor(e: GameEvent, pair: readonly [Skin, Skin]): EffectSpec[] {
  const at = { x: e.x, y: e.y };
  switch (e.type) {
    case 'hit': {
      const heavy = e.move !== 'j1' && e.move !== 'j2' && e.move !== 'j3' && e.move !== 'airJ';
      const w = pair[e.fighter].hitWords,
        own = e.move ? pair[e.fighter].moveWords?.[e.move] : undefined;
      return [
        { kind: 'spark', ...at, frames: heavy ? 14 : 8, shake: heavy ? 4 : 0 },
        ...(heavy ? [{ kind: 'word' as const, ...at, frames: 40, text: own ?? w[e.frame % w.length]! }] : []),
      ];
    }
    case 'block':
      return [{ kind: 'shield', ...at, frames: 10 }];
    case 'armor':
      return [{ kind: 'shield', ...at, frames: 14, shake: 2 }];
    case 'counter':
      return [
        { kind: 'flash', ...at, frames: 6, shake: 6 },
        { kind: 'word', ...at, frames: 50, text: 'SIGMA' },
      ];
    case 'moveStart':
      return e.move === 'burst'
        ? [
            { kind: 'flash', ...at, frames: 6, shake: 6 },
            { kind: 'word', ...at, frames: 40, text: 'THOÁT!' },
          ]
        : [];
    case 'guardBreak':
      return [
        { kind: 'flash', ...at, frames: 6, shake: 6 },
        { kind: 'word', ...at, frames: 50, text: 'VỠ THỦ!' },
      ];
    case 'dash':
    case 'airJump':
    case 'land':
    case 'knockdown':
      return [{ kind: 'dust', ...at, frames: 12, shake: e.type === 'knockdown' ? 3 : 0 }];
    case 'superFreeze':
      return [{ kind: 'flash', ...at, frames: 8 }];
    case 'cinematicHit':
      return [{ kind: 'spark', ...at, frames: 14, shake: 8 }];
    case 'ko':
      return [{ kind: 'flash', ...at, frames: 10, shake: 8 }];
    default:
      return [];
  }
}

// apps/web/src/ai/params.ts
import type { CharacterId, MoveId } from '@meme/sim';

export type AiLevel = 'easy' | 'normal' | 'hard';
export interface LevelParams {
  delay: number;
  guard: number;
  antiAir: number;
  hop: number;
  punish: number; // khung; % mỗi đòn, mỗi cú nhảy, mỗi viên đạn, mỗi đòn hớ
  attack: number;
  super: number;
  step: number;
  think: readonly [number, number];
  combo: number; // % mỗi lần quyết định; khung giữa hai lần; số đòn tối đa một chuỗi
}
export const LEVELS: Readonly<Record<AiLevel, LevelParams>> = {
  easy: { delay: 30, guard: 20, antiAir: 10, hop: 5, punish: 10, attack: 50, super: 15, step: 30, think: [26, 48], combo: 1 },
  normal: { delay: 15, guard: 50, antiAir: 35, hop: 20, punish: 40, attack: 35, super: 15, step: 35, think: [26, 48], combo: 2 },
  hard: { delay: 8, guard: 85, antiAir: 85, hop: 50, punish: 100, attack: 50, super: 10, step: 15, think: [8, 18], combo: 4 },
};

export type OpenerMove = MoveId | 'jump' | 'wait';
export interface CharParams {
  near: number;
  far: number; // px
  openers: readonly (readonly [move: OpenerMove, from: number, to: number, weight: number])[];
  punish: readonly MoveId[];
  follow: Partial<Record<MoveId, readonly MoveId[]>>;
}
export const CHARS: Readonly<Record<CharacterId, CharParams>> = {
  doge: {
    near: 100,
    far: 300,
    openers: [
      ['neutralS', 100, 600, 12],
      ['jump', 110, 190, 2],
      ['forwardS', 82, 180, 2],
      ['wait', 82, 600, 6],
      ['standL', 0, 60, 8],
      ['crouchL', 0, 62, 5],
      ['standH', 0, 78, 3],
      ['crouchH', 0, 82, 1],
      ['downS', 0, 76, 1],
    ],
    punish: ['standH', 'standL', 'upS', 'forwardS', 'neutralS'],
    follow: {
      standL: ['standL2'],
      standL2: ['standL3'],
      standL3: ['super', 'upS', 'forwardS'],
      crouchL: ['standH'],
      standH: ['super', 'upS', 'forwardS'],
      forwardS: ['super'],
      downS: ['super'],
    },
  },
  gigachad: {
    near: 0,
    far: 52,
    openers: [
      ['neutralS', 90, 250, 4],
      ['jump', 80, 150, 2],
      ['wait', 86, 600, 8],
      ['standL', 0, 64, 8],
      ['crouchL', 0, 66, 6],
      ['forwardS', 0, 57, 8],
      ['standH', 0, 80, 3],
      ['crouchH', 0, 85, 2],
      ['downS', 0, 80, 1],
    ],
    punish: ['super', 'standH', 'standL', 'forwardS', 'upS', 'neutralS'],
    follow: {
      standL: ['standL2'],
      standL2: ['standL3'],
      standL3: ['super', 'neutralS'],
      crouchL: ['standH'],
      standH: ['super', 'upS', 'neutralS'],
    },
  },
};

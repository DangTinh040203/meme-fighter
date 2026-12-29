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
  burst: number; // % mỗi lần bị đánh: thoát combo; gấp đôi là % bật dậy nhanh
  step: number;
  think: readonly [number, number];
  combo: number; // % mỗi lần quyết định; khung giữa hai lần; số đòn tối đa một chuỗi
  route: number; // % mỗi lần mở màn: theo một combo mẫu của sim (COMBOS) nếu đòn đầu trúng
}
export const LEVELS: Readonly<Record<AiLevel, LevelParams>> = {
  easy: {
    delay: 30,
    guard: 20,
    antiAir: 10,
    hop: 5,
    punish: 10,
    attack: 50,
    super: 15,
    burst: 5,
    step: 30,
    think: [26, 48],
    combo: 1,
    route: 6,
  },
  normal: {
    delay: 15,
    guard: 50,
    antiAir: 35,
    hop: 20,
    punish: 40,
    attack: 35,
    super: 15,
    burst: 20,
    step: 35,
    think: [26, 48],
    combo: 3,
    route: 35,
  },
  hard: {
    delay: 8,
    guard: 85,
    antiAir: 85,
    hop: 50,
    punish: 100,
    attack: 50,
    super: 10,
    burst: 40,
    step: 15,
    think: [8, 18],
    combo: 6,
    route: 60,
  },
};

export type OpenerMove = MoveId | 'jump' | 'dash' | 'wait';
export interface CharParams {
  near: number;
  far: number; // px
  openers: readonly (readonly [move: OpenerMove, from: number, to: number, weight: number])[];
  punish: readonly MoveId[];
  follow: Partial<Record<MoveId, readonly MoveId[]>>;
  /** nhân % ra đòn ở từng mức, để hai nhân vật ngang sức nhau */
  zeal?: Partial<Record<AiLevel, number>>;
}
export const CHARS: Readonly<Record<CharacterId, CharParams>> = {
  doge: {
    near: 90,
    far: 280,
    zeal: { normal: 86, hard: 90 },
    openers: [
      ['neutralS', 100, 600, 9],
      ['dash', 100, 330, 5],
      ['jump', 90, 170, 2],
      ['forwardS', 82, 180, 3],
      ['wait', 82, 600, 5],
      ['j1', 0, 60, 10],
      ['throwJ', 0, 42, 4],
      ['launch', 0, 56, 4],
      ['sweep', 0, 74, 4],
      ['downS', 0, 76, 1],
    ],
    punish: ['launch', 'j1', 'upS', 'forwardS', 'neutralS'],
    follow: {
      j1: ['j2'],
      j2: ['j3'],
      j3: ['super', 'ult', 'launch', 'j4'],
      dashJ: ['j2', 'forwardS'],
      sweep: [],
      forwardS: ['super'],
      downS: ['super'],
    },
  },
  gigachad: {
    near: 0,
    far: 52,
    zeal: { easy: 85 },
    openers: [
      ['neutralS', 90, 250, 4],
      ['dash', 90, 330, 6],
      ['jump', 80, 150, 2],
      ['wait', 86, 600, 6],
      ['j1', 0, 72, 9],
      ['throwJ', 0, 48, 3],
      ['forwardS', 0, 57, 7],
      ['launch', 0, 66, 4],
      ['sweep', 0, 92, 4],
      ['downS', 0, 80, 1],
    ],
    punish: ['super', 'launch', 'j1', 'forwardS', 'upS', 'neutralS'],
    follow: { j1: ['j2'], j2: ['j3'], j3: ['super', 'ult', 'launch', 'j4'], dashJ: ['j2', 'neutralS'] },
  },
  locksmith: {
    near: 80,
    far: 260,
    zeal: { easy: 88, normal: 70 },
    openers: [
      ['neutralS', 100, 600, 11],
      ['dash', 90, 300, 6],
      ['jump', 85, 165, 2],
      ['forwardS', 80, 175, 4],
      ['wait', 80, 500, 5],
      ['j1', 0, 64, 10],
      ['throwJ', 0, 44, 4],
      ['launch', 0, 58, 4],
      ['sweep', 0, 78, 2],
      ['downS', 0, 66, 3],
    ],
    punish: ['super', 'launch', 'j1', 'upS', 'downS', 'forwardS'],
    follow: {
      j1: ['j2'],
      j2: ['j3'],
      j3: ['super', 'ult', 'launch', 'j4', 'downS'],
      dashJ: ['j2', 'forwardS'],
      sweep: ['downS'],
      forwardS: ['super'],
      downS: ['super'],
    },
  },
};

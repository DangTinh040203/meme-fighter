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
  tricks: number; // % mỗi lần nghĩ: xét tới các chiêu không đánh thẳng (hồi máu, tàng hình, đặt bẫy, biến hình...)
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
    tricks: 6,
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
    tricks: 40,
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
    tricks: 55,
  },
};

export type OpenerMove = MoveId | 'jump' | 'dash' | 'wait';
/** Những gì máy cân nhắc trước khi dùng một chiêu không đánh thẳng. Khoảng cách tính bằng px, `foe` theo hình ảnh đã trễ. */
export interface View {
  gap: number;
  /** % máu còn lại của mình */
  hp: number;
  bars: number;
  /** đối thủ đang ngã, đang nằm hoặc đang bay: chưa làm gì được */
  down: boolean;
  /** đối thủ đang tiến lại */
  coming: boolean;
  form: boolean;
  haste: boolean;
  power: boolean;
  stealth: boolean;
  /** vật của mình còn trên sàn */
  placed: boolean;
}
export type Trick = readonly [move: MoveId, percent: number, when: (v: View) => boolean];
/** Biến hình lúc không ai với tới. */
const TRANSFORM: Trick = ['transform', 75, (v) => !v.form && v.bars >= 3 && (v.down || v.gap > 200)];
export interface CharParams {
  near: number;
  far: number; // px
  openers: readonly (readonly [move: OpenerMove, from: number, to: number, weight: number])[];
  punish: readonly MoveId[];
  follow: Partial<Record<MoveId, readonly MoveId[]>>;
  /** xét lần lượt, cái nào hợp lúc và trúng % thì dùng */
  tricks: readonly Trick[];
  /** nhân % ra đòn ở từng mức, để hai nhân vật ngang sức nhau */
  zeal?: Partial<Record<AiLevel, number>>;
  /** cách đánh khi đang biến hình, nếu bộ đòn đổi hẳn */
  form?: Omit<CharParams, 'form' | 'zeal'>;
}
export const CHARS: Readonly<Record<CharacterId, CharParams>> = {
  // khúc xương mở đường: trúng là Fetch!, tên lửa chở lên rồi dộng xuống, chạy xuyên qua để kéo dài chuỗi
  doge: {
    near: 90,
    far: 280,
    zeal: { easy: 73, normal: 46, hard: 90 },
    openers: [
      ['neutralS', 90, 600, 5],
      ['dash', 100, 330, 5],
      ['jump', 90, 170, 2],
      ['wait', 82, 600, 5],
      ['forwardS', 50, 130, 5],
      ['j1', 0, 60, 10],
      ['throwJ', 0, 42, 4],
      ['launch', 0, 56, 4],
      ['sweep', 0, 100, 5],
      ['downS', 0, 76, 2],
    ],
    punish: ['launch', 'j1', 'upS', 'forwardS', 'neutralS'],
    follow: {
      j1: ['j2'],
      j2: ['j3'],
      j3: ['super', 'ult', 'forwardS', 'neutralS', 'upS', 'j4', 'downS'],
      j4: ['neutralS', 'j5'],
      j5: ['ult', 'super', 'upS', 'forwardS'],
      dashJ: ['upS', 'neutralS', 'j2'],
      sweep: ['forwardS', 'upS', 'downS', 'neutralS'],
      neutralS: ['extra', 'super'],
      extra: ['super', 'ult', 'upS'],
      upS: ['extra2'],
      extra2: ['ult'], // dừng ở đây là trọn một combo mẫu
      forwardS: ['downS', 'launch'],
      downS: ['super', 'upS', 'neutralS'],
    },
    tricks: [
      TRANSFORM,
      ['support', 90, (v) => v.hp < 70 && v.bars >= 1 && (v.gap > 220 || (v.down && v.gap > 60))],
      ['downS', 5, (v) => !v.placed && v.gap < 150 && (v.coming || v.down)],
    ],
    // Swole Doge: sóng BONK kéo người lại, tàu hoả và cú đạp để áp sát, vòi rồng khi đã ở gần
    form: {
      near: 60,
      far: 200,
      openers: [
        ['neutralS', 90, 420, 8],
        ['forwardS', 80, 240, 7],
        ['downS', 90, 260, 5],
        ['upS', 0, 80, 6],
        ['j1', 0, 84, 9],
        ['throwJ', 0, 46, 4],
        ['launch', 0, 70, 3],
        ['jump', 90, 170, 2],
        ['wait', 90, 500, 3],
      ],
      punish: ['super', 'upS', 'j1', 'forwardS', 'neutralS'],
      follow: {
        j1: ['j2'],
        j2: ['j3'],
        j3: ['super', 'ult', 'forwardS', 'upS', 'downS', 'neutralS'],
        neutralS: ['extra', 'super'],
        extra: ['downS', 'forwardS', 'upS', 'ult'],
        forwardS: ['upS', 'neutralS', 'ult'],
        upS: ['extra2'],
        extra2: ['forwardS', 'neutralS', 'downS', 'ult'],
        downS: ['upS', 'ult', 'neutralS'],
        launch: ['neutralS'],
        sweep: ['forwardS', 'upS'],
      },
      tricks: [['support', 40, (v) => v.hp < 50 && v.bars >= 1 && (v.gap > 280 || (v.down && v.gap > 90))]],
    },
  },
  // đô vật: không có đạn, áp sát rồi vật; đứng xa thì gồng đấm hay đi bộ tát, đòn gì cũng chịu được
  gigachad: {
    near: 0,
    far: 60,
    zeal: { easy: 86, normal: 70, hard: 8 },
    openers: [
      ['neutralS', 70, 190, 5],
      ['dash', 75, 330, 9],
      ['jump', 80, 150, 2],
      ['wait', 110, 600, 3],
      ['j1', 0, 76, 8],
      ['throwJ', 0, 48, 4],
      ['forwardS', 0, 60, 8],
      ['launch', 0, 68, 3],
      ['sweep', 0, 115, 4],
      ['downS', 0, 80, 1],
    ],
    punish: ['j1', 'launch'],
    follow: {
      j1: ['j2'],
      j2: ['super', 'j3', 'neutralS'],
      j3: ['super', 'neutralS', 'forwardS', 'launch'],
      dashJ: ['j2', 'neutralS'],
      throwJ: ['upS', 'downS'],
      upS: ['extra'],
      extra: ['neutralS', 'forwardS'],
      neutralS: ['super', 'ult', 'forwardS', 'launch'],
      forwardS: ['upS', 'downS'],
      downS: ['upS', 'forwardS'],
      airS: ['j1', 'neutralS', 'forwardS'],
      sweep: ['upS', 'neutralS'],
    },
    tricks: [
      ['support', 45, (v) => !v.power && v.bars >= 1 && (v.down || v.gap > 230)],
      ['ult', 30, (v) => v.bars >= 1 && !v.down && v.gap > 80 && v.gap < 230],
    ],
  },
  locksmith: {
    near: 80,
    far: 180,
    zeal: { easy: 85, normal: 50, hard: 90 },
    openers: [
      ['neutralS', 100, 600, 8], // trúng là trói đứng và khoá U
      ['dash', 90, 300, 6],
      ['jump', 85, 165, 2],
      ['forwardS', 100, 420, 3],
      ['wait', 80, 500, 4],
      ['j1', 0, 64, 10],
      ['throwJ', 0, 44, 4],
      ['launch', 0, 84, 4],
      ['sweep', 40, 92, 4],
      ['downS', 40, 110, 3],
    ],
    punish: ['super', 'ult', 'j1', 'neutralS', 'launch', 'sweep'],
    follow: {
      j1: ['j2'],
      j2: ['j3'],
      j3: ['super', 'ult', 'upS', 'neutralS', 'forwardS', 'downS', 'j4'],
      dashJ: ['j2'],
      sweep: ['ult', 'neutralS', 'upS'],
      neutralS: ['super', 'ult', 'forwardS', 'upS'],
      forwardS: ['extra'],
      extra: ['super', 'ult', 'upS', 'downS'],
      downS: ['super', 'ult', 'upS'],
      airJ2: ['airUlt', 'airS'],
      airS: ['j1'],
    },
    tricks: [
      TRANSFORM,
      ['support', 45, (v) => !v.stealth && v.bars >= 1 && !v.down && v.gap > 130],
      ['downS', 30, (v) => !v.placed && (v.down ? v.gap < 220 : v.gap > 110 && v.gap < 340)],
    ],
    form: {
      near: 100,
      far: 210,
      openers: [
        ['j1', 40, 100, 10],
        ['neutralS', 110, 600, 11],
        ['forwardS', 90, 230, 5],
        ['sweep', 30, 110, 3],
        ['launch', 0, 70, 3],
        ['upS', 0, 60, 3],
        ['throwJ', 0, 44, 4],
        ['downS', 30, 90, 3],
        ['jump', 80, 170, 2],
        ['wait', 90, 500, 4],
      ],
      punish: ['super', 'forwardS', 'j1', 'ult', 'upS'],
      follow: {
        j1: ['j2'],
        j2: ['j3'],
        j3: ['super', 'ult', 'forwardS', 'neutralS', 'downS'],
        neutralS: ['extra'],
        extra: ['super', 'ult', 'upS', 'downS'],
        forwardS: ['super', 'ult', 'upS', 'neutralS'],
        downS: ['launch', 'upS'],
        airJ2: ['airUlt', 'airS'],
        airS: ['launch', 'forwardS'],
      },
      tricks: [
        ['support', 40, (v) => !v.haste && v.bars >= 1 && (v.down || v.gap > 220)],
        ['downS', 25, (v) => !v.down && v.gap > 90 && v.gap < 240], // quả tạ quét ngang
      ],
    },
  },
  oiia: {
    near: 84,
    far: 250,
    zeal: { easy: 84, normal: 70, hard: 140 },
    openers: [
      ['j1', 0, 62, 10],
      ['neutralS', 80, 170, 6],
      ['forwardS', 80, 170, 3],
      ['downS', 40, 104, 6],
      ['dash', 90, 330, 7],
      ['jump', 85, 260, 6],
      ['wait', 82, 600, 4],
      ['launch', 0, 66, 4],
      ['throwJ', 0, 42, 4],
      ['sweep', 60, 230, 3],
    ],
    punish: ['j1', 'launch', 'neutralS', 'downS', 'upS'],
    follow: {
      j1: ['j2'],
      j2: ['j3'],
      j3: ['super', 'neutralS', 'launch', 'j4', 'downS'],
      j4: ['ult', 'support', 'upS'],
      neutralS: ['launch', 'upS'],
      sweep: ['j1'],
      dashJ: ['j2', 'neutralS'],
      downS: ['super', 'ult', 'extra'],
      upS: ['extra2'],
    },
    tricks: [TRANSFORM, ['support', 30, (v) => v.bars >= 1 && v.down && v.gap < 130]],
  },
  // áp sát mà đá; ở xa thì ném túi, trúng là bay tới. Gáy lúc không ai với tới
  cocky: {
    near: 58,
    far: 220,
    openers: [
      ['j1', 0, 56, 10],
      ['neutralS', 90, 330, 3],
      ['forwardS', 54, 170, 7],
      ['downS', 40, 118, 6],
      ['dash', 90, 330, 7],
      ['jump', 85, 180, 3],
      ['wait', 82, 600, 4],
      ['launch', 0, 50, 3],
      ['throwJ', 0, 42, 4],
      ['sweep', 60, 140, 3],
    ],
    punish: ['j1', 'launch', 'downS', 'forwardS', 'neutralS'],
    follow: {
      j1: ['j2'],
      j2: ['j3'],
      j3: ['super', 'forwardS', 'j4', 'neutralS', 'upS', 'downS'],
      j4: ['ult', 'super', 'upS', 'forwardS'],
      neutralS: ['extra'],
      extra: ['ult', 'launch', 'downS', 'upS'],
      forwardS: ['upS', 'launch', 'downS'],
      upS: ['extra2'],
      extra2: ['downS', 'ult', 'launch', 'forwardS'],
      downS: ['super', 'ult', 'neutralS', 'upS'],
      dashJ: ['j2', 'forwardS'],
      airJ2: ['airUlt', 'airS'],
    },
    tricks: [TRANSFORM, ['support', 35, (v) => v.bars >= 1 && (v.down ? v.gap > 70 : v.gap > 260)]],
    // lão gà: ném nón, rải thóc cho gà con giữ chân rồi mới thong thả bước tới
    form: {
      near: 80,
      far: 220,
      openers: [
        ['j1', 0, 82, 10],
        ['neutralS', 90, 360, 8],
        ['downS', 80, 330, 6],
        ['forwardS', 70, 230, 5],
        ['upS', 60, 130, 5],
        ['sweep', 50, 110, 3],
        ['throwJ', 0, 52, 4],
        ['launch', 0, 74, 2],
        ['jump', 85, 170, 2],
        ['wait', 90, 500, 4],
      ],
      punish: ['super', 'ult', 'j1', 'upS', 'forwardS'],
      follow: {
        j1: ['j2'],
        j2: ['j3'],
        j3: ['super', 'neutralS', 'downS', 'upS', 'forwardS'],
        neutralS: ['ult', 'downS', 'upS', 'forwardS', 'launch'],
        downS: ['ult', 'upS', 'forwardS', 'launch'],
        upS: ['launch', 'forwardS', 'super'],
        forwardS: ['launch', 'upS'],
        airJ2: ['airUlt', 'airS'],
        airS: ['j1', 'launch'],
      },
      tricks: [['support', 45, (v) => v.hp < 60 && v.bars >= 1 && (v.gap > 240 || (v.down && v.gap > 80))]],
    },
  },
};

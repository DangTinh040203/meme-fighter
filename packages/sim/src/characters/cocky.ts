import { LAUNCH_LOW } from '../constants.ts';
import type { CharacterDef, HitWindow, MoveDef, NormalId } from '../types.ts';
import { makeNormals } from './normals.ts';
import { beats } from './oiia.ts';

/**
 * Cocky: gà chọi mê khoe chân. Đánh bằng chân, ra đòn dồn dập; cái túi đan chỉ có mặt ở vài chiêu.
 * Đường nào cũng quay về mặt đất: đạp lên trời rồi bổ gót xuống, đối thủ vẫn đứng cho đá tiếp.
 */
const base = makeNormals({ damagePct: 92, startupAdd: 0, reachPct: 100 });
/** Đòn thường với tên, vùng đánh và vài số riêng. */
export const normal = (from: Record<NormalId, MoveDef>, id: NormalId, name: string, box: HitWindow['box'], more: Partial<MoveDef> = {}): MoveDef => {
  const m = { ...from[id], name, ...more };
  return { ...m, hitboxes: [{ from: m.startup + 1, to: m.startup + m.active, box }] };
};
/** Đòn không tự đánh: các số va chạm để trống hết. */
export const QUIET = {
  damage: 0,
  guard: 'mid',
  hitstun: 0,
  blockstun: 0,
  pushHit: 0,
  pushBlock: 0,
  hitstop: 0,
  knockdown: false,
  launch: 0,
  hitboxes: [],
} as const;
/** Chiêu: số chung, mỗi chiêu đè lên phần của nó. */
export const skill = (name: string, more: Partial<MoveDef> & Pick<MoveDef, 'startup' | 'active' | 'recovery' | 'damage'>): MoveDef => ({
  ...QUIET,
  name,
  kind: 'special',
  hitstun: 28,
  blockstun: 14,
  pushBlock: 16,
  hitstop: 8,
  behaviors: [],
  ...more,
});

export const cocky: CharacterDef = {
  id: 'cocky',
  name: 'Cocky',
  tagline: 'Skipped every day except leg day',
  maxHp: 920,
  run: 420,
  dash: 750,
  jumpVy: 1040,
  jumpVx: 340,
  gravity: 50,
  stand: { x: -18, y: 0, w: 36, h: 76 },
  air: { x: -18, y: 0, w: 36, h: 60 },
  push: { x: -14, y: 0, w: 28, h: 52 },
  comboMoves: 11,
  gains: { max: 4, pct: 4, crow: true },
  moves: {
    ...base,
    j1: normal(base, 'j1', 'Toe Tap', { x: 6, y: 26, w: 50, h: 44 }, { hitstun: 18 }),
    j2: normal(base, 'j2', 'Shin Splint', { x: 6, y: 2, w: 54, h: 42 }, { hitstun: 20 }),
    j3: normal(base, 'j3', 'Full House', { x: 6, y: 22, w: 62, h: 54 }, { hitstun: 23, behaviors: [{ type: 'dash', from: 3, to: 8, dx: 2600, dy: 0, stopOnContact: true }] }),
    // gót chân bổ từ trên cao: đối thủ đứng khựng rất lâu chứ không ngã
    j4: normal(base, 'j4', 'Drumstick Drop', { x: 4, y: 0, w: 64, h: 86 }, { startup: 11, active: 4, hitstun: 36, knockdown: false, hitstop: 11 }),
    j5: base.j5,
    launch: normal(base, 'launch', 'Up Cluck', { x: 0, y: 6, w: 50, h: 98 }, { launch: LAUNCH_LOW }),
    sweep: normal(base, 'sweep', 'Free Range', { x: 4, y: 0, w: 62, h: 28 }, {
      active: 9,
      recovery: 15,
      launch: 480,
      behaviors: [{ type: 'dash', from: 5, to: 16, dx: 9000, dy: 0, stopOnContact: true }],
    }),
    dashJ: normal(base, 'dashJ', 'Fowl Play', { x: 4, y: 14, w: 56, h: 60 }),
    airJ: normal(base, 'airJ', 'Air Fryer', { x: 0, y: -6, w: 50, h: 52 }),
    // đạp lên người rồi bật lên, còn đá thêm được trên trời
    airJ2: normal(base, 'airJ2', 'Double Drumstick', { x: -6, y: -20, w: 56, h: 68 }, { damage: 46, bounceUp: 620 }),

    // chụp túi lên đầu: đau ít mà khựng rất lâu; trúng rồi U nữa thì bay tới đá
    neutralS: skill('Bag Head', {
      startup: 11,
      active: 1,
      recovery: 46,
      damage: 16,
      hitstun: 46,
      blockstun: 18,
      pushBlock: 8,
      hitstop: 6,
      frees: true,
      behaviors: [
        { type: 'projectile', frame: 12, box: { x: -16, y: 34, w: 36, h: 36 }, speed: 950, range: 40000, x: 22 },
        { type: 'followUp', from: 14, onHit: true },
      ],
    }),
    extra: skill('Eat My Feet', {
      startup: 6,
      active: 16,
      recovery: 13,
      damage: 42,
      hitstun: 36,
      hitstop: 11,
      frees: true,
      hitboxes: [{ from: 7, to: 22, box: { x: 0, y: 6, w: 58, h: 66 } }],
      behaviors: [{ type: 'dash', from: 7, to: 22, dx: 38000, dy: 0, stopOnContact: true }],
    }),
    // loạt đá dồn đối thủ đi
    forwardS: skill('Extra Crispy', {
      startup: 8,
      active: 23,
      recovery: 14,
      damage: 13,
      hitstun: 30,
      hitstop: 4,
      pushBlock: 6,
      frees: true,
      carries: { x: 44, y: 0 },
      hitboxes: beats(5, 9, 5, 3, { x: 0, y: 4, w: 66, h: 70 }),
      behaviors: [{ type: 'dash', from: 7, to: 31, dx: 13500, dy: 0, stopOnContact: false }],
    }),
    // vừa đá vừa đập cánh bay lên; W + U nữa thì bổ gót xuống
    upS: skill('Chickens Can Fly', {
      startup: 5,
      active: 17,
      recovery: 24,
      damage: 14,
      hitstun: 28,
      hitstop: 4,
      pushBlock: 6,
      launch: 620,
      launchVx: 80,
      carries: { x: 28, y: 14 },
      hitboxes: beats(4, 6, 4, 3, { x: -8, y: -6, w: 64, h: 104 }),
      behaviors: [
        { type: 'dash', from: 6, to: 21, dx: 3000, dy: 14000, stopOnContact: false },
        { type: 'followUp', from: 19, onHit: false, into: 'extra2' },
      ],
    }),
    // dí họ xuống sàn; họ vẫn đứng nên đá tiếp được
    extra2: skill('Briefly', {
      startup: 8,
      active: 13,
      recovery: 16,
      damage: 24,
      hitstun: 34,
      blockstun: 16,
      hitstop: 8,
      plant: 1500,
      frees: true,
      hitboxes: [
        { from: 9, to: 15, box: { x: -24, y: -46, w: 76, h: 112 } },
        { from: 18, to: 21, box: { x: -60, y: 0, w: 126, h: 64 }, damage: 30 },
      ],
      behaviors: [
        { type: 'hover', from: 1, to: 8, minY: 0 },
        { type: 'dash', from: 9, to: 16, dx: 1200, dy: -13500, stopOnContact: false },
        { type: 'landing', frame: 17 },
      ],
    }),
    // quay lưng bới đất: bụi hắt vào mặt, đối thủ loạng choạng
    downS: skill('Scratch Ticket', {
      startup: 9,
      active: 14,
      recovery: 16,
      damage: 15,
      hitstun: 36,
      blockstun: 17,
      pushBlock: 12,
      hitstop: 5,
      frees: true,
      hitboxes: beats(3, 10, 5, 3, { x: 0, y: 0, w: 122, h: 58 }),
    }),
    // trứng rơi xuống, chạm sàn hay chạm người là nổ
    airS: skill('Egg Drop', {
      startup: 8,
      active: 1,
      recovery: 17,
      damage: 44,
      hitstun: 30,
      hitstop: 9,
      launch: 560,
      behaviors: [{ type: 'projectile', frame: 9, box: { x: -34, y: -6, w: 68, h: 60 }, speed: 180, range: null, x: 12, y: -8, vy: -900, life: 44, blocksSkill: false }],
    }),
    throwJ: {
      ...QUIET,
      name: 'Pecking Order',
      kind: 'heavy',
      startup: 4,
      active: 2,
      recovery: 22,
      damage: 50,
      guard: 'unblockable',
      blockstun: 18,
      pushBlock: 26,
      launch: 700,
      behaviors: [{ type: 'commandGrab', range: 4200, lock: 42, recovery: 9, grabsHitstun: false, hug: 34 }],
    },
    burst: skill('Personal Space', {
      startup: 2,
      active: 4,
      recovery: 18,
      damage: 0,
      guard: 'unblockable',
      hitstun: 0,
      blockstun: 18,
      pushBlock: 26,
      hitstop: 12,
      knockdown: true,
      hitboxes: [{ from: 3, to: 6, box: { x: -62, y: 0, w: 124, h: 112 } }],
      behaviors: [{ type: 'invuln', from: 1, to: 14 }],
    }),
    // gáy: giữ I càng lâu càng được nhiều nấc, bị đánh giữa chừng thì mất sạch
    support: {
      ...QUIET,
      name: 'Cock-a-Doodle-Boom',
      kind: 'support',
      startup: 13,
      active: 1,
      recovery: 24,
      behaviors: [
        { type: 'charge', at: 14, max: 78, pct: 100 },
        { type: 'crow', from: 14, every: 26 },
      ],
    },
    transform: {
      ...QUIET,
      name: 'Grandpa Mode',
      kind: 'support',
      startup: 14,
      active: 1,
      recovery: 43,
      behaviors: [
        { type: 'invuln', from: 1, to: 58 },
        { type: 'transform', frame: 15, duration: 720 },
      ],
    },
    // chụp vào túi, quay mấy vòng, rồi sút cả túi đi
    ult: skill('One To Go', {
      kind: 'super',
      startup: 11,
      active: 5,
      recovery: 32,
      damage: 152,
      guard: 'unblockable',
      hitstun: 0,
      blockstun: 0,
      pushBlock: 0,
      hitstop: 16,
      knockdown: true,
      launch: 900,
      launchVx: 900,
      behaviors: [
        { type: 'armor', from: 1, to: 11, hits: 1 },
        { type: 'dash', from: 3, to: 11, dx: 7000, dy: 0, stopOnContact: false },
        { type: 'commandGrab', range: 6600, lock: 76, recovery: 26, grabsHitstun: true, catches: true, hug: 40 },
      ],
    }),
    // lơ lửng đạp liên hồi rồi lao cả người xuống
    airUlt: skill('Drumstick Solo', {
      kind: 'super',
      startup: 11,
      active: 57,
      recovery: 26,
      damage: 14,
      hitstun: 34,
      blockstun: 22,
      pushBlock: 4,
      hitstop: 3,
      finishStop: 22,
      knockdown: true,
      guardBreak: true,
      bounce: 170,
      hitboxes: [
        ...beats(8, 12, 5, 3, { x: -20, y: -130, w: 150, h: 180 }),
        { from: 58, to: 62, box: { x: -40, y: -20, w: 130, h: 120 }, damage: 20 },
        { from: 64, to: 68, box: { x: -90, y: 0, w: 190, h: 120 }, damage: 70 },
      ],
      behaviors: [
        { type: 'armor', from: 1, to: 11, hits: 1 },
        { type: 'hover', from: 1, to: 52, minY: 8000 },
        { type: 'dash', from: 53, to: 62, dx: 7000, dy: -26000, stopOnContact: false },
        { type: 'landing', frame: 63 },
      ],
    }),
    // xe máy, hẻm đêm, một cú đá tới sáng; các mốc khớp với apps/web/src/render/cinematics/cocky.ts
    super: skill('Wake-Up Call', {
      kind: 'super',
      startup: 7,
      active: 3,
      recovery: 44,
      damage: 340,
      guard: 'unblockable',
      hitstun: 0,
      blockstun: 0,
      pushBlock: 0,
      hitstop: 0,
      knockdown: true,
      behaviors: [
        { type: 'commandGrab', range: 9000, lock: 0, recovery: 10, grabsHitstun: true, catches: true },
        {
          type: 'cinematic',
          duration: 590,
          hits: [
            { at: 196, damage: 60 },
            { at: 300, damage: 170 },
            { at: 470, damage: 110 },
          ],
        },
      ],
    }),
  },
};

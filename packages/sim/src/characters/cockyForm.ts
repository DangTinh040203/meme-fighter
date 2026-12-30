import { LAUNCH_HIGH } from '../constants.ts';
import type { CharacterDef } from '../types.ts';
import { QUIET, cocky, normal, skill } from './cocky.ts';
import { makeNormals } from './normals.ts';

/**
 * Lão gà miền Tây: chậm, chắc, với xa. Ít đòn mà đòn nào cũng ở lại đánh hộ: nón xoay, bầy gà con, cú đá nổ trễ,
 * nên ông thong thả bước tới nối tiếp.
 */
const m = cocky.moves;
const base = makeNormals({ damagePct: 104, startupAdd: 0, reachPct: 100 });

export const oldMaster: CharacterDef = {
  ...cocky,
  run: 310,
  dash: 640,
  jumpVy: 1000,
  jumpVx: 290,
  gravity: 48,
  takes: 92,
  chain: ['j1', 'j2', 'j3'],
  moves: {
    ...base,
    j1: normal(base, 'j1', 'Bored Kick', { x: 8, y: 28, w: 76, h: 44 }, { startup: 8, active: 3, recovery: 12, damage: 33, hitstun: 28, pushHit: 3, hitstop: 8 }),
    // khăn quất xa, móc đối thủ lại gần cho vừa chân
    j2: normal(base, 'j2', 'Scarf Snap', { x: 10, y: 26, w: 126, h: 44 }, { startup: 9, active: 3, recovery: 14, damage: 35, hitstun: 32, pushHit: 0, pullTo: 62, hitstop: 7 }),
    j3: normal(base, 'j3', 'Retirement Plan', { x: 6, y: 18, w: 98, h: 56 }, { kind: 'heavy', startup: 13, active: 4, recovery: 22, damage: 64, hitstun: 40, hitstop: 14 }),
    j4: base.j4,
    j5: base.j5,
    extra: m.extra,
    launch: normal(base, 'launch', 'Rush Hour', { x: -4, y: 0, w: 78, h: 128 }, { startup: 10, active: 4, recovery: 20, damage: 50, launch: LAUNCH_HIGH }),
    sweep: normal(base, 'sweep', 'Low Tide', { x: 6, y: 0, w: 108, h: 26 }, { startup: 11, active: 5, recovery: 20, damage: 50, launch: 520 }),
    dashJ: normal(base, 'dashJ', 'Late For Lunch', { x: 4, y: 12, w: 72, h: 60 }, { startup: 8, hitstun: 26 }),
    airJ: normal(base, 'airJ', 'Light Breeze', { x: 0, y: -14, w: 74, h: 60 }, { startup: 6, damage: 36, hitstun: 24 }),
    airJ2: normal(base, 'airJ2', 'Heavy Weather', { x: -8, y: -34, w: 84, h: 100 }, { startup: 10, damage: 56, hitstun: 30, knockdown: false, juggle: undefined, bounce: 560 }),

    // nón bay tới, xoay tại chỗ giữ đối thủ trong đó; ông rảnh tay từ sớm
    neutralS: skill('Hat Trick', {
      startup: 12,
      active: 1,
      recovery: 20,
      damage: 16,
      hitstun: 30,
      pushBlock: 4,
      hitstop: 3,
      frees: true,
      behaviors: [{ type: 'projectile', frame: 13, box: { x: -30, y: 18, w: 62, h: 48 }, speed: 1050, range: 34000, x: 30, hits: 5, interval: 10, blocksSkill: false }],
    }),
    // đi ngang qua người, một nhịp sau đòn mới nổ
    forwardS: skill('Walk It Off', {
      startup: 27,
      active: 4,
      recovery: 14,
      damage: 62,
      hitstun: 36,
      blockstun: 18,
      hitstop: 13,
      launch: 700,
      frees: true,
      hitboxes: [{ from: 28, to: 31, box: { x: -130, y: 0, w: 176, h: 92 } }],
      behaviors: [
        { type: 'invuln', from: 6, to: 16 },
        { type: 'dash', from: 6, to: 16, dx: 26000, dy: 0, stopOnContact: false, laps: 1, past: 62 },
      ],
    }),
    // khăn quấn lấy, giật qua đầu ra sau lưng, tung lên cho đánh tiếp
    upS: skill('Scarf It Down', {
      startup: 13,
      active: 5,
      recovery: 26,
      damage: 60,
      guard: 'unblockable',
      hitstun: 0,
      pushBlock: 0,
      hitstop: 10,
      launch: 860,
      frees: true,
      stamina: 150,
      behaviors: [{ type: 'commandGrab', range: 13500, lock: 26, recovery: 6, grabsHitstun: true, hug: 52, over: true, catches: true }],
    }),
    // rải thóc, bầy gà con chạy ra mổ chân
    downS: skill('Chick Magnet', {
      startup: 13,
      active: 1,
      recovery: 20,
      damage: 15,
      hitstun: 32,
      pushBlock: 4,
      hitstop: 2,
      frees: true,
      behaviors: [{ type: 'projectile', frame: 14, box: { x: -40, y: 0, w: 80, h: 28 }, speed: 560, range: 32000, x: 34, hits: 5, interval: 10, blocksSkill: false }],
    }),
    // ngồi lên nón rồi đáp trúng đầu
    airS: skill('Have A Seat', {
      startup: 9,
      active: 20,
      recovery: 15,
      damage: 36,
      hitstun: 38,
      blockstun: 16,
      hitstop: 9,
      plant: 1600,
      hitboxes: [
        { from: 10, to: 23, box: { x: -36, y: -26, w: 74, h: 116 } },
        { from: 26, to: 29, box: { x: -78, y: 0, w: 156, h: 44 }, damage: 26 },
      ],
      behaviors: [
        { type: 'hover', from: 1, to: 9, minY: 3000 },
        { type: 'dash', from: 10, to: 24, dx: 3000, dy: -21000, stopOnContact: false },
        { type: 'landing', frame: 25 },
      ],
    }),
    throwJ: { ...m.throwJ, name: 'Respect Your Elders', damage: 66, launch: 0, behaviors: [{ type: 'commandGrab', range: 5600, lock: 44, recovery: 14, grabsHitstun: false, hug: 42 }] },
    burst: m.burst,
    transform: m.transform,
    // trà đá: bị đánh giữa chừng thì đổ mất phần còn lại
    support: {
      ...QUIET,
      name: 'Iced Tea Break',
      kind: 'support',
      startup: 12,
      active: 1,
      recovery: 50,
      behaviors: [{ type: 'heal', from: 14, to: 56, total: 130 }],
    },
    // nhắm mắt, đứng yên, rồi đúng một cú
    ult: skill('Just The One', {
      kind: 'super',
      startup: 30,
      active: 5,
      recovery: 40,
      damage: 178,
      hitstun: 0,
      blockstun: 30,
      pushBlock: 60,
      hitstop: 30,
      knockdown: true,
      hitboxes: [{ from: 31, to: 35, box: { x: 0, y: 0, w: 640, h: 104 } }],
      behaviors: [{ type: 'armor', from: 1, to: 30, hits: 3 }],
    }),
    // cái túi khổng lồ từ trên trời úp xuống
    airUlt: skill('Bagged Lunch', {
      kind: 'super',
      startup: 13,
      active: 1,
      recovery: 40,
      damage: 32,
      hitstun: 34,
      blockstun: 24,
      pushBlock: 4,
      hitstop: 6,
      finishStop: 24,
      knockdown: true,
      guardBreak: true,
      bounce: 0,
      behaviors: [
        { type: 'armor', from: 1, to: 13, hits: 2 },
        { type: 'hover', from: 1, to: 24, minY: 8000 },
        { type: 'projectile', frame: 14, box: { x: -66, y: -4, w: 132, h: 150 }, speed: 200, range: null, x: 74, y: 170, vy: -1500, hits: 5, interval: 8, life: 74, drops: true },
        { type: 'landing', frame: 34 },
      ],
    }),
    // một cú đá xẻ đôi con sông rồi câu tiếp; một vạch, xong là về dạng thường. Khớp với cinematics/cockyForm.ts
    super: skill('Gone Fishing', {
      kind: 'super',
      startup: 12,
      active: 6,
      recovery: 40,
      damage: 310,
      guard: 'unblockable',
      hitstun: 0,
      blockstun: 0,
      pushBlock: 0,
      hitstop: 0,
      knockdown: true,
      behaviors: [
        { type: 'commandGrab', range: 15000, lock: 0, recovery: 12, grabsHitstun: true, catches: true },
        {
          type: 'cinematic',
          duration: 580,
          hits: [
            { at: 286, damage: 190 },
            { at: 470, damage: 120 },
          ],
        },
      ],
    }),
  },
};

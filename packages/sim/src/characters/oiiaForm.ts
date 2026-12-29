import type { CharacterDef, HitWindow, MoveDef } from '../types.ts';
import { beats, oiia } from './oiia.ts';
const m = oiia.moves;
const faster = (v: number): number => Math.trunc((v * 135) / 100);
/** Chớp ra phía bên kia đối thủ kèm quả cầu ba nhịp. */
const blink = (name: string, box: HitWindow['box'], change: Partial<MoveDef> = {}): MoveDef => ({
  ...m.upS,
  name,
  startup: 8,
  active: 11,
  recovery: 16,
  damage: 19,
  hitstun: 28,
  launch: 0,
  hitstop: 4,
  stamina: 120,
  frees: true, // chớp trúng là đá lên trời được ngay
  hitboxes: beats(3, 9, 4, 3, box),
  behaviors: [
    { type: 'invuln', from: 1, to: 8 },
    { type: 'teleport', frame: 6, gap: 34, to: 'far' },
  ],
  ...change,
});
const BALL = { x: -8, y: 0, w: 76, h: 86 };
/** Mèo vàng: không cần phân thân nữa, chớp qua chớp lại quanh đối thủ. */
export const overdrive: CharacterDef = {
  ...oiia,
  run: faster(oiia.run),
  dash: faster(oiia.dash),
  sameAs: {},
  moves: {
    ...m,
    // tự mình đá bổng đối thủ rồi bay theo: U là khoan luôn trên trời
    launch: {
      ...m.launch,
      name: 'Moon Boot',
      startup: 5,
      active: 4,
      recovery: 6,
      damage: 40,
      hitstop: 9,
      freeInAir: true,
      hitboxes: [{ from: 6, to: 9, box: { x: -14, y: 0, w: 78, h: 104 } }],
      behaviors: [{ type: 'dash', from: 7, to: 16, dx: 1200, dy: 11500, stopOnContact: false }],
    },
    // con quay nhỏ bay xa, chạm người thì nổ thành vòm khoan nhiều nhịp
    neutralS: {
      ...m.extra,
      name: 'Golden Spinner',
      startup: 10,
      recovery: 22,
      damage: 14,
      hitstun: 26,
      blockstun: 14,
      pushBlock: 4,
      hitstop: 2,
      knockdown: false,
      juggle: false,
      launch: 420,
      launchVx: 0,
      bounce: 150,
      behaviors: [{ type: 'projectile', frame: 11, box: { x: -30, y: 0, w: 70, h: 84 }, speed: 1000, range: 30000, hits: 6, interval: 6, x: 30 }],
    },
    forwardS: { ...m.forwardS, name: 'Golden Sandwich' },
    upS: blink('Behind You', BALL, {
      behaviors: [
        { type: 'invuln', from: 1, to: 8 },
        { type: 'teleport', frame: 6, gap: 34, to: 'far' },
        { type: 'followUp', from: 18, onHit: false },
      ],
    }),
    extra: blink('No, Behind You', BALL, {
      behaviors: [
        { type: 'invuln', from: 1, to: 8 },
        { type: 'teleport', frame: 6, gap: 34, to: 'far' },
        { type: 'followUp', from: 18, onHit: false, into: 'extra2' },
      ],
    }),
    extra2: blink('Told You', { x: -8, y: 0, w: 90, h: 96 }, { recovery: 24, knockdown: true, juggle: true, launch: 700, launchVx: 300, hitstop: 8 }),
    // hai phân thân vàng nối đuôi nhau lao tới
    downS: {
      ...m.extra,
      name: 'Two Golden Cats',
      startup: 9,
      recovery: 24,
      damage: 34,
      hitstun: 30,
      pushBlock: 10,
      hitstop: 6,
      knockdown: false,
      juggle: false,
      launch: 0,
      launchVx: 0,
      behaviors: [{ type: 'projectile', frame: 10, box: { x: -20, y: 0, w: 52, h: 66 }, speed: 1100, range: 34000, shots: 2, every: 9, x: 20 }],
    },
    airS: {
      ...m.airS,
      name: 'Sky Spinner',
      startup: 6,
      active: 24,
      recovery: 14,
      damage: 12,
      hitstun: 30,
      hitstop: 3,
      finishStop: 14,
      stamina: 120,
      knockdown: true,
      juggle: false,
      spike: 1500,
      carries: { x: 32, y: 2 },
      hitboxes: [...beats(5, 7, 4, 3, { x: -14, y: -26, w: 74, h: 96 }), { from: 27, to: 30, box: { x: -18, y: -34, w: 88, h: 110 }, damage: 46 }],
      behaviors: [
        { type: 'hover', from: 1, to: 30, minY: 0 },
        { type: 'teleport', frame: 4, gap: 30, rise: 4, to: 'far' },
      ],
    },
    support: {
      ...m.support,
      name: 'Golden Moon Spin',
      active: 15,
      hitboxes: [
        { from: 26, to: 28, box: { x: -44, y: -10, w: 130, h: 130 }, damage: 60 },
        { from: 31, to: 33, box: { x: -44, y: 0, w: 130, h: 130 }, damage: 60 },
        { from: 37, to: 40, box: { x: -54, y: 0, w: 150, h: 130 }, damage: 110 },
      ],
    },
    // lao tới rồi nổ thành một cái vòm rất to
    ult: {
      ...m.ult,
      name: 'Golden Hour',
      active: 56,
      juggle: false, // vòm nổ xong là ngã hẳn, không nối thêm được
      launch: 0,
      damage: 60,
      hitboxes: [
        ...beats(5, 10, 4, 3, { x: -4, y: 0, w: 84, h: 90 }, 12),
        ...beats(6, 30, 5, 3, { x: -90, y: -10, w: 230, h: 190 }, 12),
        { from: 60, to: 65, box: { x: -100, y: -10, w: 250, h: 200 }, damage: 60 },
      ],
      behaviors: [
        { type: 'invuln', from: 1, to: 10 },
        { type: 'dash', from: 10, to: 30, dx: 19000, dy: 0, stopOnContact: false },
      ],
    },
    super: {
      ...m.super,
      name: 'OIIA Till Sunrise',
    },
  },
};

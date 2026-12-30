import type { Box, CharacterDef, HitWindow, MoveDef, NormalId } from '../types.ts';
import { doge } from './doge.ts';
import { makeNormals } from './normals.ts';

/**
 * Swole Doge, "động đất và lửa": to, chậm, mỗi bước rung sàn. Không nhảy tầng hai, chịu đau còn 80%,
 * đòn nào ra tay cũng lì đòn. Sóng lửa kéo người lại, xúc đi, rồi dộng cho nảy khỏi sàn.
 */
const base = makeNormals({ damagePct: 100, startupAdd: 3, reachPct: 125 });

/** Lì đòn từ khung đầu tới hết nhịp đánh. */
const braced = (m: MoveDef, hits = 1): MoveDef => ({
  ...m,
  behaviors: [...m.behaviors, { type: 'armor', from: 1, to: m.startup + m.active, hits }],
});
const heavy = (id: NormalId, name: string, damage: number, change: Partial<MoveDef> = {}): MoveDef =>
  braced({ ...base[id], name, damage, kind: 'heavy', ...change });

/** Nhịp đánh đều: `n` cửa sổ cách nhau `every` khung. */
const quake = (from: number, n: number, every: number, box: Box, damage: number): HitWindow[] =>
  Array.from({ length: n }, (_, k) => ({ from: from + every * k, to: from + every * k + 1, box, damage }));

/** Đòn chỉ có phần khung; thiếu gì thì lấy mặc định của một tuyệt chiêu nặng. */
const special = (m: Partial<MoveDef> & Pick<MoveDef, 'name' | 'startup' | 'active' | 'recovery' | 'damage'>): MoveDef => ({
  kind: 'special',
  guard: 'mid',
  hitstun: 24,
  blockstun: 16,
  pushHit: 8,
  pushBlock: 14,
  hitstop: 9,
  knockdown: false,
  launch: 0,
  hitboxes: [],
  behaviors: [],
  ...m,
});

const j1 = heavy('j1', 'Heavy Boop', 38, { kind: 'light', active: 3, recovery: 12, hitstun: 28, pushHit: 2, hitstop: 8, bounce: 240 });
const j2 = heavy('j2', 'Heavy Slap', 42, { kind: 'light', active: 3, recovery: 14, hitstun: 30, pushHit: 2, hitstop: 8, bounce: 260 });
// gậy đập xuống, rồi sóng chấn động dộng đối thủ nảy khỏi sàn: chiêu nào cũng nối kịp
const j3 = braced(
  special({
    name: 'Ground Pound',
    kind: 'heavy',
    startup: 10,
    active: 8,
    recovery: 20,
    damage: 48,
    hitstun: 30,
    blockstun: 16,
    pushHit: 0,
    hitstop: 10,
    knockdown: true,
    juggle: true,
    launch: 640,
    hitboxes: [
      { from: 11, to: 13, box: { x: 6, y: 0, w: 72, h: 86 }, damage: 28 },
      { from: 15, to: 18, box: { x: -20, y: 0, w: 140, h: 48 }, damage: 20 },
    ],
  }),
);

/** Sóng lửa kéo người về phía mình: Swole Doge chậm, để đối thủ tự tới. */
const WAVE: Box = { x: -18, y: 0, w: 46, h: 64 };
const neutralS = braced(
  special({
    name: 'BONK Wave',
    startup: 13,
    active: 1,
    recovery: 24,
    damage: 46,
    hitstun: 38,
    pushHit: 0,
    pullTo: 52,
    bounce: 660,
    // sóng đầu không khoá đợt sóng thứ hai
    behaviors: [
      { type: 'projectile', frame: 14, box: WAVE, speed: 640, range: 26000, x: 30, blocksSkill: false },
      { type: 'followUp', from: 22, onHit: false },
    ],
  }),
);
const extra = braced(
  special({
    name: 'Double BONK',
    startup: 14,
    active: 1,
    recovery: 22,
    damage: 60,
    hitstun: 30,
    blockstun: 18,
    pushHit: 0,
    hitstop: 11,
    knockdown: true,
    juggle: true,
    launch: 820,
    pullTo: 56,
    behaviors: [{ type: 'projectile', frame: 15, box: { x: -34, y: 0, w: 76, h: 100 }, speed: 680, range: 28000, x: 34 }],
  }),
);

// lao như tàu hoả: xúc đối thủ lên đầu tàu, chở đi rồi hất tung; bị đỡ thì đứng thở rất lâu
const TRAIN: Box = { x: -10, y: 0, w: 76, h: 96 };
const forwardS = braced(
  special({
    name: 'Train Doge',
    startup: 12,
    active: 26,
    recovery: 24,
    damage: 34,
    hitstun: 30,
    blockstun: 8,
    pushHit: 0,
    hitstop: 5,
    finishStop: 11,
    knockdown: true,
    juggle: true,
    launch: 780,
    carries: { x: 44, y: 0 },
    stamina: 160,
    hitboxes: quake(13, 4, 7, TRAIN, 20).map((h, k) => (k === 3 ? { ...h, to: 38, damage: 34 } : h)),
    behaviors: [{ type: 'dash', from: 13, to: 36, dx: 21000, dy: 0, stopOnContact: false }],
  }),
  99,
);

// xoay thành vòi rồng lửa, hút người vào giữa; giữ U thì quật luôn xuống sàn
const SPIN: Box = { x: -48, y: 0, w: 116, h: 124 };
const upS = braced(
  special({
    name: 'Tornado Tail',
    startup: 10,
    active: 32,
    recovery: 24,
    damage: 26,
    hitstun: 30,
    blockstun: 14,
    pushHit: 0,
    hitstop: 4,
    finishStop: 9,
    knockdown: true,
    juggle: true,
    launch: 760,
    bounce: 190,
    pullTo: 34,
    carries: { x: 34, y: 0 },
    stamina: 160,
    hitboxes: quake(11, 6, 6, SPIN, 13).map((h, k) => (k === 5 ? { ...h, damage: 26 } : h)),
    behaviors: [
      { type: 'dash', from: 11, to: 38, dx: 9000, dy: 0, stopOnContact: false },
      { type: 'followUp', from: 44, onHit: false, into: 'extra2' },
    ],
  }),
  2,
);
// một tay quật người đang bay xuống sàn (nhịp đầu), sàn nứt và hất họ nảy lên lại (nhịp sau)
const extra2 = braced(
  special({
    name: 'Down, Boy!',
    startup: 9,
    active: 14,
    recovery: 18,
    damage: 40,
    hitstun: 32,
    blockstun: 16,
    pushHit: 0,
    hitstop: 11,
    knockdown: false,
    juggle: true,
    plant: 3000,
    launch: 820,
    hitboxes: [
      { from: 10, to: 14, box: { x: -30, y: 0, w: 112, h: 170 }, damage: 26 },
      { from: 20, to: 23, box: { x: -60, y: 0, w: 176, h: 60 }, damage: 40 },
    ],
  }),
);

// nhảy lên đầu đối thủ rồi rơi cả người xuống: thấy được mà tránh; trúng thì sàn hất họ bật lên
const downS = braced(
  special({
    name: 'Moon Stomp',
    startup: 21,
    active: 6,
    recovery: 24,
    damage: 70,
    hitstun: 32,
    blockstun: 18,
    pushHit: 0,
    hitstop: 12,
    knockdown: true,
    juggle: true,
    launch: 640,
    stamina: 180,
    hitboxes: [{ from: 22, to: 27, box: { x: -70, y: 0, w: 140, h: 54 } }],
    behaviors: [
      { type: 'teleport', frame: 8, gap: 8, rise: 180, reach: 260 },
      { type: 'dash', from: 9, to: 20, dx: 0, dy: -20000, stopOnContact: false },
      { type: 'landing', frame: 21 },
    ],
  }),
);

// nhảy sấp: rơi thẳng, sàn rung 100 px mỗi bên và hất người ta nảy lên
const airS = braced(
  special({
    name: 'Belly Flop',
    startup: 8,
    active: 15,
    recovery: 18,
    damage: 66,
    hitstun: 30,
    pushHit: 0,
    hitstop: 11,
    knockdown: false,
    juggle: true,
    plant: 3000,
    launch: 760,
    hitboxes: [
      { from: 9, to: 18, box: { x: -40, y: -30, w: 96, h: 96 }, damage: 24 },
      { from: 20, to: 23, box: { x: -100, y: 0, w: 200, h: 60 }, damage: 66 },
    ],
    behaviors: [
      { type: 'dash', from: 9, to: 18, dx: 0, dy: -30000, stopOnContact: false },
      { type: 'landing', frame: 19 },
    ],
  }),
);

// bão lửa: hút vào, xoay mười hai nhịp, nén lại rồi nổ tung cả sàn
const STORM: Box = { x: -112, y: 0, w: 224, h: 150 };
const ult: MoveDef = {
  ...special({
    name: 'Swole Storm',
    startup: 18,
    active: 84,
    recovery: 34,
    damage: 70,
    hitstun: 34,
    blockstun: 18,
    pushHit: 0,
    pushBlock: 4,
    hitstop: 2,
    finishStop: 24,
    knockdown: true,
    bounce: 160,
    pullTo: 40,
    hitboxes: [...quake(19, 12, 5, STORM, 13), { from: 96, to: 102, box: { x: -150, y: 0, w: 300, h: 200 }, damage: 70 }],
    behaviors: [{ type: 'armor', from: 1, to: 102, hits: 3 }],
  }),
  kind: 'super',
};

const support: MoveDef = {
  ...doge.moves.support,
  name: 'Family Size Snack',
  startup: 18,
  recovery: 90,
  behaviors: [{ type: 'heal', from: 19, to: 108, total: 220 }],
};

const superMove: MoveDef = {
  ...doge.moves.super,
  name: 'PLANET BONK',
  startup: 10,
  recovery: 52,
  damage: 370,
  behaviors: [
    { type: 'commandGrab', range: 10000, lock: 0, recovery: 14, grabsHitstun: true },
    {
      // cùng mốc thời gian với cảnh trong apps/web/src/render/cinematics/swole.ts
      type: 'cinematic',
      duration: 580,
      hits: [
        { at: 60, damage: 40 },
        { at: 108, damage: 45 },
        { at: 168, damage: 35 },
        { at: 300, damage: 70 },
        { at: 392, damage: 150 },
        { at: 498, damage: 30 },
      ],
    },
  ],
};

const RAIN: Box = { x: -40, y: -220, w: 220, h: 280 };
const airUlt: MoveDef = {
  ...doge.moves.airUlt,
  name: 'Asteroid Rain',
  startup: 16,
  active: 68,
  recovery: 42,
  damage: 84,
  bounce: 260,
  hitboxes: [...quake(17, 5, 10, RAIN, 20), { from: 78, to: 84, box: { x: -40, y: -220, w: 250, h: 280 }, damage: 84 }],
  behaviors: [
    { type: 'armor', from: 1, to: 84, hits: 2 },
    { type: 'hover', from: 1, to: 84, minY: 9000 },
    { type: 'landing', frame: 104 },
  ],
};

const throwJ: MoveDef = {
  ...doge.moves.throwJ,
  name: 'Swole Yeet',
  startup: 7,
  recovery: 26,
  damage: 60,
  blockstun: 22,
  pushBlock: 30,
  launch: 860,
  behaviors: [{ type: 'commandGrab', range: 5200, lock: 34, recovery: 10, grabsHitstun: false }],
};

export const swoleDoge: CharacterDef = {
  ...doge,
  name: 'Swole Doge',
  run: Math.trunc((doge.run * 78) / 100),
  dash: Math.trunc((doge.dash * 80) / 100),
  comboMoves: 10,
  twice: [],
  noAirJump: true,
  takes: 80,
  chain: ['j1', 'j2', 'j3'],
  moves: {
    ...doge.moves,
    j1,
    j2,
    j3,
    launch: heavy('launch', 'Protein Uppercut', 50),
    sweep: heavy('sweep', 'Floor Slap', 52),
    dashJ: heavy('dashJ', 'Shoulder Check', 58),
    airJ: heavy('airJ', 'Meaty Paw', 42),
    airJ2: heavy('airJ2', 'Double Axe Handle', 60),
    neutralS,
    extra,
    extra2,
    forwardS,
    upS,
    downS,
    airS,
    ult,
    airUlt,
    super: superMove,
    support,
    throwJ,
  },
};

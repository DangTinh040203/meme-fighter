import type { Box, CharacterDef, HitWindow, MoveDef, NormalId } from '../types.ts';
import { doge } from './doge.ts';
import { makeNormals } from './normals.ts';

/**
 * Swole Doge, "động đất": to, chậm, mỗi bước rung sàn. Không nhảy tầng hai, chịu đau còn 80%,
 * đòn nào ra tay cũng lì đòn. Không dùng lại đòn nào của Doge thường.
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

const j1 = heavy('j1', 'Heavy Boop', 40, { kind: 'light', active: 3, recovery: 12, hitstun: 26, pushHit: 3, hitstop: 8 });
const j2 = heavy('j2', 'Heavy Slap', 44, { kind: 'light', active: 3, recovery: 14, hitstun: 28, pushHit: 3, hitstop: 8 });
// gậy đập xuống, rồi sóng chấn động chạy dọc sàn
const j3 = braced(
  special({
    name: 'Ground Pound',
    kind: 'heavy',
    startup: 10,
    active: 8,
    recovery: 20,
    damage: 52,
    hitstun: 28,
    blockstun: 16,
    hitstop: 10,
    knockdown: true,
    juggle: true,
    launch: 420,
    hitboxes: [
      { from: 11, to: 13, box: { x: 6, y: 0, w: 72, h: 86 }, damage: 32 },
      { from: 15, to: 18, box: { x: -20, y: 0, w: 140, h: 24 }, damage: 20 },
    ],
  }),
);

const WAVE: Box = { x: -12, y: 0, w: 34, h: 30 };
const neutralS = braced(
  special({
    name: 'BONK Wave',
    startup: 14,
    active: 1,
    recovery: 24,
    damage: 62,
    pushHit: 10,
    // sóng đầu không khoá đợt sóng thứ hai
    behaviors: [
      { type: 'projectile', frame: 15, box: WAVE, speed: 520, range: 26000, x: 30, blocksSkill: false },
      { type: 'followUp', from: 20, onHit: false },
    ],
  }),
);
const extra = braced(
  special({
    name: 'Double BONK',
    startup: 16,
    active: 1,
    recovery: 28,
    damage: 72,
    blockstun: 18,
    hitstop: 10,
    knockdown: true,
    juggle: true,
    launch: 780,
    behaviors: [{ type: 'projectile', frame: 17, box: { x: -18, y: 0, w: 48, h: 48 }, speed: 640, range: 28000, x: 30 }],
  }),
);

// lao như tàu hoả: không gì chặn được, nhưng bị đỡ thì đứng thở rất lâu
const TRAIN: Box = { x: -10, y: 0, w: 70, h: 78 };
const forwardS = braced(
  special({
    name: 'Train Doge',
    startup: 12,
    active: 24,
    recovery: 34,
    damage: 40,
    blockstun: 10,
    hitstop: 5,
    knockdown: true,
    carries: { x: 46, y: 0 },
    stamina: 200,
    hitboxes: quake(13, 3, 7, TRAIN, 40),
    behaviors: [{ type: 'dash', from: 13, to: 36, dx: 26000, dy: 0, stopOnContact: false }],
  }),
  99,
);

const SPIN: Box = { x: -44, y: 0, w: 108, h: 100 };
const upS = braced(
  special({
    name: 'Tornado Tail',
    startup: 10,
    active: 30,
    recovery: 26,
    damage: 22,
    blockstun: 14,
    pushHit: 0,
    hitstop: 4,
    knockdown: true,
    juggle: true,
    launch: 760,
    pullTo: 34,
    carries: { x: 34, y: 0 },
    stamina: 180,
    hitboxes: quake(11, 5, 6, SPIN, 22),
    behaviors: [{ type: 'dash', from: 11, to: 38, dx: 13000, dy: 0, stopOnContact: false }],
  }),
  2,
);

// nhảy lên đầu đối thủ rồi rơi cả người xuống: thấy được mà tránh
const downS = braced(
  special({
    name: 'Moon Stomp',
    startup: 24,
    active: 6,
    recovery: 30,
    damage: 100,
    blockstun: 18,
    hitstop: 11,
    knockdown: true,
    juggle: true,
    launch: 620,
    stamina: 200,
    hitboxes: [{ from: 25, to: 30, box: { x: -86, y: 0, w: 172, h: 40 } }],
    behaviors: [
      { type: 'teleport', frame: 9, gap: 8, rise: 190, reach: 260 },
      { type: 'dash', from: 10, to: 23, dx: 0, dy: -19000, stopOnContact: false },
      { type: 'landing', frame: 24 },
    ],
  }),
);

// nhảy sấp: rơi thẳng, sàn rung 100 px mỗi bên
const airS = braced(
  special({
    name: 'Belly Flop',
    startup: 9,
    active: 14,
    recovery: 24,
    damage: 92,
    hitstun: 22,
    pushHit: 10,
    hitstop: 11,
    knockdown: true,
    spike: 1200,
    juggle: true,
    launch: 560,
    hitboxes: [{ from: 19, to: 23, box: { x: -100, y: 0, w: 200, h: 34 } }],
    behaviors: [
      { type: 'dash', from: 9, to: 18, dx: 0, dy: -30000, stopOnContact: false },
      { type: 'landing', frame: 19 },
    ],
  }),
);

const STORM: Box = { x: -112, y: 0, w: 224, h: 130 };
const ult: MoveDef = {
  ...special({
    name: 'Swole Storm',
    startup: 16,
    active: 60,
    recovery: 30,
    damage: 21,
    hitstun: 28,
    blockstun: 16,
    pushHit: 0,
    pushBlock: 4,
    hitstop: 3,
    finishStop: 22,
    knockdown: true,
    pullTo: 40,
    hitboxes: quake(17, 10, 6, STORM, 21),
    behaviors: [{ type: 'armor', from: 1, to: 76, hits: 3 }],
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
      // cùng mốc thời gian với cảnh trong apps/web/src/render/cinematics/doge.ts
      type: 'cinematic',
      duration: 480,
      hits: [
        { at: 84, damage: 50 },
        { at: 208, damage: 25 },
        { at: 266, damage: 25 },
        { at: 318, damage: 60 },
        { at: 342, damage: 40 },
        { at: 422, damage: 170 },
      ],
    },
  ],
};

const RAIN: Box = { x: -30, y: -220, w: 210, h: 280 };
const airUlt: MoveDef = {
  ...doge.moves.airUlt,
  name: 'Asteroid Rain',
  startup: 16,
  active: 52,
  recovery: 44,
  damage: 76,
  finishStop: 22,
  hitboxes: [...quake(17, 4, 11, RAIN, 32), { from: 62, to: 67, box: RAIN }],
  behaviors: [
    { type: 'armor', from: 1, to: 68, hits: 2 },
    { type: 'hover', from: 1, to: 68, minY: 9000 },
    { type: 'landing', frame: 88 },
  ],
};

const throwJ: MoveDef = {
  ...doge.moves.throwJ,
  name: 'Swole Yeet',
  startup: 7,
  recovery: 26,
  damage: 75,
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
  noAirJump: true,
  takes: 80,
  chain: ['j1', 'j2', 'j3'],
  moves: {
    ...doge.moves,
    j1,
    j2,
    j3,
    launch: heavy('launch', 'Protein Uppercut', 55),
    sweep: heavy('sweep', 'Floor Slap', 52),
    dashJ: heavy('dashJ', 'Shoulder Check', 58),
    airJ: heavy('airJ', 'Meaty Paw', 42),
    airJ2: heavy('airJ2', 'Double Axe Handle', 60),
    neutralS,
    extra,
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

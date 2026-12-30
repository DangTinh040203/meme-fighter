import { characters } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import type { Vec } from '../rig.ts';
import { keepUsed, pic, pictureRig, strike } from './art.ts';
import type { Cuts, PictureSource } from './art.ts';
import data from './cocky.cuts.json' with { type: 'json' };
/** Cocky: mọi dáng là ảnh vẽ sẵn, chỉ dời và nghiêng nhẹ cho khớp tầm đá. */
export const cuts: Cuts = data;
const def = characters.cocky, ALL = [0, 1, 2, 3, 4, 5, 6, 7];
const hit = (m: MoveId, art: string, most = 22, move: Vec = [0, 0], rot = 0) => strike(cuts, def, m, pic(art, move, rot), most);
/** Khung dùng thẳng, không dời: tên_số -> tênsố. */
const flat = (art: string, frames: readonly number[], move: Vec = [0, 0], rot = 0) => Object.fromEntries(frames.map((i) => [`${art}${i}`, pic(`${art}_${i}`, move, rot)]));
const IN_BAG = { x: 40, y: 40, angle: 0, hidden: true } as const;
const all: PictureSource = {
  rig: pictureRig(cuts),
  poses: {
    idle1: pic('idle_0'), stance: pic('stance'), ...flat('win', ALL), ...flat('run', ALL),
    dash1: pic('dash_1', [2, -2]), glide: pic('dash_2', [4, -5]), low: pic('dash_3', [4, -5]), brake: pic('dash_4', [-2, 0]),
    crouch: pic('jump_0'), ...flat('jump', [1, 2, 3, 4, 5]), land: pic('jump_6'), up7: pic('jump_7'), up45: pic('jump_2', [0, -4], 16), plunge: pic('storm_6', [0, -4]),
    guard0: pic('guard_0'), guard1: pic('guard_1'), guard2: pic('guard_1', [0, 0], 0, [1.02, 0.98]), guardLow: pic('guard_2', [-5, 0], -3), guard3: pic('guard_3'),
    hurt0: pic('guard_4', [-3, 0]), hurt1: pic('guard_5', [-2, 0]), hurt2: pic('guard_6', [-4, 0]), dizzy1: pic('guard_7', [-1, 0], -4), dizzy2: pic('guard_7', [2, 0], 4), held: pic('held', [0, -4]),
    ...flat('fly', [0, 1, 2], [0, -8]), ...flat('fly', [3, 4, 6, 7]), ko: pic('fly_5'),
    // bốn cú đá, mỗi cú một dáng khác hẳn
    toe0: pic('kick_0'), toe1: hit('j1', 'kick_1'), toe2: pic('kick_2', [3, 0]), shin0: pic('kick_4', [2, 0]), shin1: hit('j2', 'kick_5'), shin2: pic('kick_6', [3, 0]),
    ...flat('round', [0, 1, 4, 5, 6, 7]), round2: hit('j3', 'round_2', 26), round3: hit('j3', 'round_3', 26),
    ...flat('heel', [0, 1, 2, 3, 4]), heel5: hit('j4', 'heel_5', 26), heel6: pic('heel_6', [8, 0]),
    ...flat('up', [0, 1, 5]), upKick: hit('launch', 'rise_4', 14), upHold: pic('heel_3', [4, 0]), slide: hit('sweep', 'up_6', 26), slideEnd: pic('up_7', [6, 0]),
    knee: hit('dashJ', 'air_6', 26), kneeEnd: pic('air_7', [4, 0]),
    air0: pic('air_0'), air1: hit('airJ', 'air_1', 18), air2: pic('air_2'), air3: pic('air_3'), air4: hit('airJ2', 'fkick_0', 16, [0, 0], 38), air5: pic('air_5'),
    // chiêu
    ...flat('toss', [0, 1, 3, 4, 5]), throw: pic('toss_2', [4, 0]), leap: pic('toss_6', [0, -6]), fly8: hit('extra', 'fkick_0', 20, [0, -18]), fly9: hit('extra', 'fkick_1', 20, [0, -18]), bounce: pic('fkick_3', [0, -10]), drop: pic('fkick_4', [0, -6]), pose: pic('fkick_5'),
    f1: hit('forwardS', 'flurry_1', 24), f2: pic('flurry_2', [6, -3]), f3: hit('forwardS', 'kick_5', 24), f4: pic('kick_2', [8, 0]), f5: hit('forwardS', 'flurry_5', 24), f6: hit('forwardS', 'flurry_6', 24), f7: hit('forwardS', 'round_3', 24, [0, 0], -3),
    ...flat('rise', [0, 1, 5, 7]), rise2: hit('upS', 'rise_2', 12), rise3: hit('upS', 'rise_3', 12), rise4: pic('rise_4', [4, 0]), chop: hit('extra2', 'rise_6', 14),
    ...flat('dig', [0, 1, 6, 7]), dig2: pic('dig_2', [4, 0]), dig3: pic('dig_3', [3, 0]), dig4: pic('dig_4', [4, 0]), dig5: pic('dig_5', [3, 0]), digReach: pic('dig_1', [6, 0]),
    ...flat('egg', [0, 1, 2, 3, 4, 5]),
    ...flat('crow', ALL), crow4b: pic('crow_4', [0, 0], -2, [1.02, 1.03]), crow5b: pic('crow_5', [0, 0], 2, [1.02, 1.04]),
    grab: hit('throwJ', 'peck_0', 22), ...flat('peck', [1, 2, 4, 6, 7]), peck3: pic('peck_3', [4, 0]), peck5: pic('peck_5', [6, 0]),
    ...flat('power', [0, 1, 2, 4]), power3: pic('power_3', [0, -6]), reach: hit('super', 'power_6', 40),
    sneak: pic('bagged_0'), bagIt: hit('ult', 'bagged_1', 24), tie: pic('bagged_2'), bagEnd: pic('bagged_7'), ...flat('swing', ALL),
    ...flat('storm', [0, 1, 2, 4, 5, 7]), storm1b: pic('storm_1', [3, 3], 5), storm2b: pic('storm_2', [3, 3], 5), storm5b: pic('storm_5', [2, -2], -6), storm6: pic('storm_6', [4, 0]),
  },
  actions: {
    idle: ['idle1'], run: { poses: ALL.map((i) => `run${i}`), each: 3 }, dash: ['dash1', 'up45', 'plunge'], dizzy: { poses: ['dizzy1', 'dizzy2'], each: 12 },
    guard: { poses: ['guard1', 'guard2'], each: 14 }, prejump: ['crouch'], jump: ['jump1', 'jump2', 'jump3', 'jump4', 'jump5'], hitstun: ['hurt0', 'hurt1', 'hurt2'], blockstun: ['guardLow'], falling: ['fly0', 'fly1', 'fly2'],
    knockdown: ['fly4', 'fly3', 'ko', 'fly6', 'fly7', 'land'], grabbed: ['held'], ko: ['ko'],
    // phủi áo, kéo khẩu trang, gáy, nhảy điệu con gà, khoe đùi rồi khoanh tay
    win: { poses: ['win0', 'win0', 'win0', 'win1', 'win1', 'win1', 'win2', 'win2', 'win3', 'win3', 'win3', 'win4', 'win5', 'win4', 'win5', 'win4', 'win5', 'win6', 'win6', 'win6', 'win6', 'win7', 'win7', 'win7', 'win7', 'win7'], each: 9 },
  },
  moves: {
    j1: { startup: ['toe0'], active: ['toe1'], recovery: ['toe1', 'toe2', 'idle1'] },
    j2: { startup: ['toe2', 'shin0'], active: ['shin1'], recovery: ['shin1', 'shin2', 'guard3', 'idle1'] },
    j3: { startup: ['round0', 'round1'], active: ['round2', 'round3'], recovery: ['round3', 'round4', 'round5', 'round6', 'round7', 'idle1'] },
    j4: { startup: ['heel0', 'heel1', 'heel2', 'heel3'], active: ['heel5'], recovery: ['heel5', 'heel6', 'heel6', 'up7', 'idle1'] },
    launch: { startup: ['up0', 'up1'], active: ['upKick'], recovery: ['upKick', 'upHold', 'heel4', 'idle1'] },
    sweep: { startup: ['crouch', 'up5'], active: ['slide'], recovery: ['slide', 'slideEnd', 'crouch', 'idle1'] },
    dashJ: { startup: ['dash1', 'low'], active: ['knee'], recovery: ['knee', 'kneeEnd', 'idle1'] },
    airJ: { startup: ['air0'], active: ['air1'], recovery: ['air1', 'air2', 'jump5'] },
    airJ2: { startup: ['air3'], active: ['air4'], recovery: ['air4', 'air5', 'jump5'] },
    neutralS: { startup: ['toss0', 'toss1'], active: ['throw'], recovery: ['throw', 'toss3', 'toss3', 'toss4', 'toss4', 'toss4', 'idle1'] },
    extra: { startup: ['toss5', 'leap'], active: ['fly8', 'fly9'], recovery: ['bounce', 'drop', 'pose', 'idle1'] },
    // cứ 5 khung một cú: cao, thấp, giữa, xoay lưng, rồi cú chốt
    forwardS: { startup: ['toe0'], active: ['f1', 'f2', 'f3', 'f4', 'f5', 'f2', 'f6', 'f4', 'f7'], recovery: ['f7', 'toe2', 'idle1'] },
    upS: { startup: ['rise0'], active: ['rise1', 'rise2', 'rise3', 'rise2', 'rise3', 'rise4'], recovery: ['rise4', 'jump3', 'jump4', 'jump5', 'land'] },
    extra2: { startup: ['rise5'], active: ['chop', 'chop', 'chop', 'rise7'], recovery: ['rise7', 'rise7', 'crouch', 'idle1'] },
    downS: { startup: ['dig0', 'digReach'], active: ['dig2', 'dig3', 'dig4', 'dig5', 'dig2', 'dig4'], recovery: ['dig5', 'dig6', 'dig7', 'idle1'] },
    airS: { startup: ['egg0', 'egg1'], active: ['egg2'], recovery: ['egg2', 'egg3', 'egg4', 'egg5'] },
    support: { startup: ['crow0', 'crow1', 'crow2'], active: ['crow3'], charging: { poses: ['crow3', 'crow4', 'crow4b', 'crow5', 'crow5b', 'crow4'], each: 5 }, recovery: ['crow5', 'crow5b', 'crow6', 'crow6', 'crow7'] },
    transform: { startup: ['power0', 'power1'], active: ['power2'], recovery: ['power2', 'power3', 'power4', 'stance'] },
    throwJ: { startup: ['peck1'], active: ['grab'], recovery: ['grab', 'peck1', 'idle1'], hold: ['peck1', 'peck2', 'peck3', 'peck4', 'peck5', 'peck2', 'peck5'], hit: ['peck6', 'peck7', 'idle1'],
      victim: [{ x: 32, y: 42, angle: 0 }, { x: 34, y: 42, angle: 0 }, { x: 40, y: 40, angle: 12 }, { x: 34, y: 42, angle: 0 }, { x: 40, y: 40, angle: 12 }, { x: 34, y: 42, angle: 0 }, { x: 44, y: 40, angle: 16 }] },
    burst: { startup: ['power0'], active: ['power3'], recovery: ['power3', 'power4', 'idle1'] },
    // chụp, buộc miệng túi, quay hai vòng, thả xuống rồi sút
    ult: { startup: ['sneak'], active: ['bagIt'], recovery: ['bagIt', 'sneak', 'idle1'], hold: ['tie', 'tie', 'swing0', 'swing1', 'swing2', 'swing4', 'swing5', 'swing0', 'swing1', 'swing2', 'swing4', 'swing5', 'swing6', 'swing6'], hit: ['swing7', 'swing7', 'bagEnd', 'bagEnd', 'idle1'],
      victim: [{ x: 44, y: 42, angle: 0 }, ...Array.from({ length: 13 }, () => IN_BAG)] },
    airUlt: { startup: ['storm0', 'storm5'], active: ['storm1', 'storm2', 'storm1b', 'storm2b', 'storm1', 'storm4', 'storm1b', 'storm2', 'storm5b', 'storm6', 'storm7'], recovery: ['storm7', 'storm7', 'crouch', 'idle1'] },
    super: { startup: ['toe0'], active: ['reach'], recovery: ['reach', 'win6', 'win7', 'idle1'] },
  },
};
/** bỏ những dáng không động tác nào dùng */
export const source: PictureSource = keepUsed(all);

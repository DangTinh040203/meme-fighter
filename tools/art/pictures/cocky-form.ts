import { forms } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import type { Vec } from '../rig.ts';
import { keepUsed, pic, pictureRig, strike } from './art.ts';
import type { Cuts, PictureSource } from './art.ts';
import data from './cocky-form.cuts.json' with { type: 'json' };
/** Lão gà miền Tây: đi đứng thong thả, mỗi đòn đúng một động tác. */
export const cuts: Cuts = data;
const def = forms.cocky!, ALL = [0, 1, 2, 3, 4, 5, 6, 7];
const hit = (m: MoveId, art: string, most = 22, move: Vec = [0, 0], rot = 0) => strike(cuts, def, m, pic(art, move, rot), most);
const flat = (art: string, frames: readonly number[], move: Vec = [0, 0], rot = 0) => Object.fromEntries(frames.map((i) => [`${art}${i}`, pic(`${art}_${i}`, move, rot)]));
const all: PictureSource = {
  rig: pictureRig(cuts),
  poses: {
    idle1: pic('idle_0'), stance: pic('stance'), ...flat('win', ALL), ...flat('run', ALL),
    dash0: pic('dash_0', [2, 0]), glide1: pic('dash_1', [4, -3]), glide2: pic('dash_2', [4, -3]), nod: pic('idle_1'), crane: pic('idle_2'), yawn: pic('idle_3'),
    crouch: pic('jump_0'), ...flat('jump', [1, 2, 3, 4, 5]), land: pic('jump_6'), up45: pic('jump_2', [0, -4], 14), plunge: pic('air_1', [0, -2], 30),
    guard1: pic('guard_1'), guard2: pic('guard_1', [0, 0], 0, [1.02, 0.98]), guardLow: pic('guard_2', [-4, 0], -2),
    hurt0: pic('guard_4', [-3, 0]), hurt1: pic('guard_5', [-2, 0]), hurt2: pic('guard_6', [-4, 0]), dizzy1: pic('guard_7', [-1, 0], -4), dizzy2: pic('guard_7', [2, 0], 4), held: pic('fly_0', [0, -4], 12),
    ...flat('fly', [0, 1, 2], [0, -8]), ...flat('fly', [3, 4, 6, 7]), ko: pic('fly_5'),
    kick0: pic('kick_0'), kick1: hit('j1', 'kick_1', 26), kick3: pic('kick_3', [3, 0]), kick4: pic('kick_4'), whip: hit('j2', 'kick_5', 40), kick6: pic('kick_6', [3, 0]), kick7: pic('kick_7'),
    ...flat('heavy', [0, 1, 2, 5, 6, 7]), heavy3: hit('j3', 'heavy_3', 34), heavy4: hit('j3', 'heavy_4', 34),
    ...flat('up', [0, 1, 3, 4, 6, 7]), up2: hit('launch', 'up_2', 38), up5: hit('sweep', 'up_5', 46),
    ...flat('air', [0, 2, 3, 5, 7]), air1: hit('airJ', 'air_1', 26), air4: hit('airJ2', 'air_1', 26, [0, 0], 40), air6: hit('dashJ', 'air_6', 26),
    ...flat('hat', [0, 1, 3, 4, 5, 6, 7]), hat2: pic('hat_2', [4, 0]),
    ...flat('pass', [0, 1, 4, 5, 6, 7]), pass2: pic('pass_2', [2, -2]), pass3: pic('pass_3', [2, -2]),
    ...flat('scarf', [0, 2, 3, 4, 5, 6, 7]), scarf1: pic('scarf_1'), lasso: hit('upS', 'kick_5', 46), ...flat('rice', ALL),
    ...flat('sit', [0, 1, 2, 3, 5, 6, 7]), sit4: pic('sit_4'), ...flat('tea', ALL),
    ...flat('one', [0, 1, 2, 6]), one4: pic('one_4', [6, 0]), one5: pic('one_5', [6, 0]),
    ...flat('sky', [0, 1, 2, 3], [0, -4]), push: pic('sky_5'), reach: hit('super', 'sky_6', 40), grab: hit('throwJ', 'sky_6', 40, [0, 0], -2), tap: pic('sky_7'),
  },
  actions: {
    // đứng mà ngủ gật: gật gù, đứng một chân, thỉnh thoảng ngáp
    idle: { poses: ['idle1', 'idle1', 'idle1', 'nod', 'idle1', 'idle1', 'crane', 'crane', 'crane', 'crane', 'idle1', 'idle1', 'yawn', 'yawn', 'nod'], each: 34 }, run: { poses: ALL.map((i) => `run${i}`), each: 5 }, dash: ['glide1', 'up45', 'plunge'], dizzy: { poses: ['dizzy1', 'dizzy2'], each: 14 },
    guard: { poses: ['guard1', 'guard2'], each: 18 }, prejump: ['crouch'], jump: ['jump1', 'jump2', 'jump3', 'jump4', 'jump5'], hitstun: ['hurt0', 'hurt1', 'hurt2'], blockstun: ['guardLow'], falling: ['fly0', 'fly1', 'fly2'],
    knockdown: ['fly4', 'fly3', 'ko', 'fly6', 'fly7', 'land'], grabbed: ['held'], ko: ['ko'],
    win: { poses: ['win0', 'win0', 'win0', 'win1', 'win1', 'win2', 'win3', 'win2', 'win3', 'win2', 'win3', 'win4', 'win4', 'win5', 'win5', 'win5', 'win6', 'win6', 'win7', 'win7', 'win7', 'win7', 'win7', 'win7'], each: 11 },
  },
  moves: {
    j1: { startup: ['kick0'], active: ['kick1'], recovery: ['kick1', 'kick3', 'idle1'] },
    j2: { startup: ['kick4'], active: ['whip'], recovery: ['whip', 'kick6', 'kick7', 'idle1'] },
    j3: { startup: ['heavy0', 'heavy1', 'heavy2'], active: ['heavy3', 'heavy4'], recovery: ['heavy4', 'heavy5', 'heavy6', 'heavy7', 'idle1'] },
    launch: { startup: ['up0', 'up1'], active: ['up2'], recovery: ['up2', 'up3', 'idle1'] },
    sweep: { startup: ['up4'], active: ['up5'], recovery: ['up5', 'up6', 'up7', 'idle1'] },
    dashJ: { startup: ['dash0', 'glide2'], active: ['air6'], recovery: ['air6', 'air7', 'idle1'] },
    airJ: { startup: ['air0'], active: ['air1'], recovery: ['air1', 'air2', 'jump5'] },
    airJ2: { startup: ['air3'], active: ['air4'], recovery: ['air4', 'air5', 'jump5'] },
    neutralS: { startup: ['hat0', 'hat1'], active: ['hat2'], recovery: ['hat2', 'hat3', 'hat4', 'hat5', 'hat6', 'hat7'] },
    // cúi đầu, lướt xuyên qua, dừng lại, búng ngón: đòn mới nổ phía sau
    forwardS: { startup: ['pass0', 'pass1', 'pass2', 'pass3', 'pass3', 'pass4', 'pass5'], active: ['pass6'], recovery: ['pass6', 'pass7', 'idle1'] },
    upS: { startup: ['scarf0', 'scarf1'], active: ['lasso'], recovery: ['lasso', 'kick6', 'kick7', 'idle1'], hold: ['scarf2', 'scarf2', 'scarf3', 'scarf3', 'scarf4', 'scarf4'], hit: ['scarf5', 'scarf6', 'scarf7', 'idle1'],
      victim: [{ x: 58, y: 46, angle: 0 }, { x: 44, y: 62, angle: -20 }, { x: 20, y: 98, angle: -70 }, { x: -6, y: 104, angle: -110 }, { x: -34, y: 72, angle: -150 }, { x: -46, y: 30, angle: -180 }] },
    downS: { startup: ['rice0', 'rice1'], active: ['rice2'], recovery: ['rice2', 'rice3', 'rice4', 'rice5', 'rice6', 'rice7'] },
    airS: { startup: ['sit0', 'sit1'], active: ['sit2', 'sit3', 'sit3', 'sit4'], recovery: ['sit4', 'sit5', 'sit6', 'sit7'] },
    throwJ: { startup: ['tap'], active: ['grab'], recovery: ['grab', 'stance'], hold: ['tap', 'grab', 'tap', 'tap', 'grab', 'tap', 'grab'], hit: ['grab', 'win0', 'stance'],
      victim: [{ x: 44, y: 42, angle: 0 }, { x: 46, y: 42, angle: 5 }, { x: 44, y: 42, angle: 0 }, { x: 44, y: 42, angle: 0 }, { x: 46, y: 42, angle: 5 }, { x: 44, y: 42, angle: 0 }, { x: 48, y: 42, angle: 14 }] },
    burst: { startup: ['heavy0'], active: ['push'], recovery: ['push', 'heavy6', 'idle1'] },
    transform: { startup: ['pass0'], active: ['push'], recovery: ['push', 'heavy6', 'stance'] },
    support: { startup: ['tea0', 'tea1'], active: ['tea2'], recovery: ['tea2', 'tea3', 'tea2', 'tea3', 'tea4', 'tea4', 'tea5', 'tea6', 'tea7'] },
    ult: { startup: ['one0', 'one0', 'one1', 'one1', 'one2', 'one2'], active: ['one4'], recovery: ['one4', 'one5', 'one5', 'one6', 'one5', 'one1', 'idle1'] },
    airUlt: { startup: ['sky0', 'sky1'], active: ['sky2'], recovery: ['sky2', 'sky3', 'sky3', 'jump5', 'land'] },
    super: { startup: ['one0'], active: ['reach'], recovery: ['reach', 'win4', 'win5', 'stance'] },
  },
};
/** bỏ những dáng không động tác nào dùng */
export const source: PictureSource = keepUsed(all);

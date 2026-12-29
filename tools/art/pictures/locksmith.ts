import { characters } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import type { Vec } from '../rig.ts';
import { pic, pictureRig, sequence, strike } from './art.ts';
import type { Cuts, PictureSource } from './art.ts';
import data from './locksmith.cuts.json' with { type: 'json' };

export const cuts: Cuts = data;
const def = characters.locksmith;
/** Dáng ra đòn: tự bước tới cho vừa tầm đánh. */
const hit = (m: MoveId, art: string, move: Vec = [0, 0], rot = 0, scale: number | Vec = 1, most = 30) => strike(cuts, def, m, pic(art, move, rot, scale), most);
/** Một đòn vẽ sẵn thành chuỗi khung, khung `peak` là lúc chạm. */
const row = <K extends string>(m: MoveId, art: K, frames: readonly number[], peak: number, most = 30) => sequence(cuts, def, m, art, frames, peak, most);
/** Khung dùng thẳng, không dời: tên_số -> tênsố. */
const flat = (art: string, frames: readonly number[]) => Object.fromEntries(frames.map((i) => [`${art}${i}`, pic(`${art}_${i}`)]));
const ALL = [0, 1, 2, 3, 4, 5, 6, 7];
/** Lướt 13 khung, mỗi khung một dáng: bật người rồi lao. */
const lunge = (first: string, then: string) => [first, first, ...Array.from({ length: 11 }, () => then)];
/** Giữ một dáng n khung liền. */
const hold = (name: string, n: number): string[] => Array.from({ length: n }, () => name);
export const source: PictureSource = {
  rig: pictureRig(cuts),
  poses: {
    idle1: pic('idle_0'), ...flat('win', ALL), ...flat('run', ALL),
    dash0: pic('dash_0', [2, 0]), dash1: pic('dash_1', [4, 0]), dash3: pic('dash_3', [4, 0]), dash4: pic('dash_4', [2, 0]), dash2: pic('dash_7', [0, -8]), dive: pic('dash_6', [0, -4]),
    crouch: pic('jump_0'), ...flat('jump', [1, 2, 3, 4, 5]), land: pic('jump_6'), jumpEnd: pic('jump_7'),
    guard: pic('guard_1', [-2, 0]), guard2: pic('guard_1', [-2, 0], 0, [1.02, 0.98]), guardLow: pic('guard_1', [-6, 0], -6, [1.03, 0.96]),
    guardHit: pic('hit_3', [-5, 0]),
    hurt: pic('hit_0', [-3, 0]), hurt1: pic('guard_6', [-4, 0]), hurt2: pic('hit_4', [-5, 0]), hurt3: pic('hit_1', [-5, 0]), hurt4: pic('hit_2', [-4, 0]), hurt5: pic('guard_7', [-2, 0]), dizzy1: pic('up_5', [-2, 0], -4), dizzy2: pic('up_6', [0, 0], 3),
    fallIn: pic('fly_7', [0, -2]), fall0: pic('fly_0', [0, -4]), fall1: pic('fly_1', [0, -8]), fall2: pic('fly_2', [0, -10]), fall4: pic('fly_4', [0, -2]), down: pic('fly_5'), lie: pic('fly_6'), lie2: pic('fly_8'), ko: pic('ko'), sit: pic('rise2_0'), kneel: pic('rise2_1'), knees: pic('rise2_2'), up7: pic('up_7'),
    held: pic('held', [0, 0], -4),
    // đòn thường
    coil: pic('dial_4', [-3, 0]), ...row('j1', 'punch', [1, 2, 8], 2), jabBack: pic('throw_6', [2, 0]), ...row('j2', 'punch', [9, 4, 5, 6, 10, 7], 6),
    ...row('j3', 'key', [0, 1, 2, 3], 2), keyRest: pic('keyb_0'), key4: pic('key_4', [-4, 0]), keyStab: hit('j4', 'key_5', [0, 0], 0, 1, 26), keyLunge: pic('keyb_6', [6, 0]), key6: pic('key_6', [6, 0]), keyUp: pic('ult_4', [8, 0]), keyChop: pic('ult_2', [10, 0], 9), keyLow: pic('ult_5', [8, 0]), key7: pic('key_7', [2, 0]),
    charge0: pic('charge_8', [-4, 0]), charge1: pic('charge_9', [2, 0]), chargeHit: hit('dashJ', 'charge_2'), charge3: pic('charge_3', [4, 0]), charge4: pic('charge_11', [6, 0]), charge5: pic('charge_10', [3, 0]),
    ...row('launch', 'lift', [0, 1, 2, 3, 4, 5, 6], 3, 46), ...row('sweep', 'sweep', [1, 9, 2, 3, 10, 11, 8], 3),
    ...flat('air', [0, 2, 3, 4, 6, 7]), air1: hit('airJ', 'air_1', [0, 6], 16), air5: hit('airJ2', 'air_5', [0, 4], 14),
    // chiêu
    ...flat('throw', [0, 1, 2, 5, 6, 7]), throw3: pic('throw_3', [6, 0]), throw4: pic('throw_4', [6, 0]),
    ...flat('sneak', [0, 1, 4, 5, 7]), sneak2: pic('sneak_2', [0, 0], 0, [0.9, 0.86]), doorKick: hit('forwardS', 'grab_6'), // co lại rồi biến mất, đạp cửa sau
    ...row('extra', 'dial', [0, 1, 4, 5, 6, 7], 5, 24),
    rise0: pic('rise_0', [0, 0], 0, [1.06, 0.92]), ...flat('rise', [3, 4, 5, 6, 7]),
    ...flat('trap', [0, 1, 2, 4, 5, 6]),
    grab0: pic('grab_0', [-6, 0]), grabJ: hit('throwJ', 'grab_1', [0, 0], 0, 1, 24), grabMiss: pic('grab_1', [0, 0], 8), tug: pic('grab_1', [-6, 0], -8), hoist: pic('lift_4'), hoist2: pic('lift_5', [0, 0], 3, [1.03, 0.97]), hoist3: pic('lift_3', [-2, 0], -4), boot: pic('grab_6', [4, 0]), dust: pic('grab_7'),
    ...flat('cloak', [0, 1, 2, 3, 5, 6, 7]), burst0: pic('trap_5', [0, 0], 0, [1.04, 0.96]), 
    ...flat('mask', [0, 2, 3]), mask1: pic('mask_0', [0, 1], 3, [1.03, 0.96]),
    // MƯA VÀNG
    rainUp: pic('drop_4', [0, -3]), rainHover: pic('drop_5', [0, -2]), rainCall: pic('drop_4', [0, -5], -5), rainDown: pic('drop_6'), rainPoint: pic('drop_7'), rainSlam: pic('drop_7', [4, 2], 8), rainHold: pic('drop_7', [2, 0], 3),
    // BA Ổ KHOÁ
    ult1: pic('ult_1'), keyLock: pic('key_5', [10, 0]), cool: pic('cool'), cool2: pic('cool', [0, 0], -3, 1.02),
    crack0: pic('mask_2', [-4, 0], -5), crack1: hit('super', 'grab_1', [0, 0], 0, 1.04),
  },
  actions: {
    idle: ['idle1'], run: { poses: ALL.map((i) => `run${i}`), each: 3 }, dash: ['dash0', 'dash0', 'dash1', 'dash1', 'dash1', 'dash1', 'dash1', 'dash3', 'dash3', 'dash3', 'dash4', 'dash4', 'dash4', ...lunge('jump1', 'dash2'), ...lunge('jump4', 'dive')], dizzy: { poses: ['dizzy1', 'dizzy2'], each: 14 },
    guard: { poses: ['guard', 'guard2'], each: 14 }, prejump: ['crouch'], jump: ['jump1', 'jump2', 'jump3', 'jump4', 'jump5'], hitstun: ['hurt', 'hurt1', 'hurt2', 'hurt3', 'hurt4', 'hurt5'], blockstun: ['guardHit', 'guardLow', 'guard'], falling: ['fallIn', 'fall0', 'fall1', 'fall2'],
    knockdown: ['fall4', 'down', 'lie', 'lie2', 'sit', 'kneel', 'knees', 'up7'], grabbed: ['held'], ko: ['ko'],
    win: { poses: ALL.map((i) => `win${i}`), each: 14 },
  },
  moves: {
    j1: { startup: ['coil', 'punch1'], active: ['punch2'], recovery: ['punch8', 'punch1', 'jabBack', 'idle1'] },
    j2: { startup: ['punch9', 'punch4', 'punch5'], active: ['punch6'], recovery: ['punch6', 'punch10', 'jabBack', 'punch7', 'idle1'] },
    j3: { startup: ['key0', 'key1'], active: ['key2'], recovery: ['key2', 'key3', 'keyRest', 'idle1'] },
    j4: { startup: ['key0', 'key1', 'key4'], active: ['keyStab', 'keyLunge', 'key6', 'keyUp', 'keyChop', 'keyChop'], recovery: ['keyChop', 'keyLow', 'key7', 'keyRest', 'idle1'] },
    dashJ: { startup: ['charge0', 'charge1'], active: ['chargeHit'], recovery: ['charge3', 'charge4', 'charge5', 'idle1'] },
    launch: { startup: ['lift0', 'lift1', 'lift2'], active: ['lift3'], recovery: ['lift3', 'lift4', 'lift5', 'lift6', 'idle1'] },
    sweep: { startup: ['sweep1', 'sweep9', 'sweep2'], active: ['sweep3'], recovery: ['sweep3', 'sweep10', 'sweep11', 'sweep8', 'idle1'] },
    airJ: { startup: ['air0'], active: ['air1'], recovery: ['air2', 'air3', 'jump4'] }, airJ2: { startup: ['air4'], active: ['air5'], recovery: ['air6', 'air6', 'air7', 'jump5'] },
    neutralS: { startup: ['throw0', 'throw1', 'throw2'], active: ['throw3'], recovery: ['throw3', 'throw4', 'throw5', 'throw6', 'throw7'] },
    forwardS: { startup: ['sneak0', 'sneak1', 'sneak2', 'sneak4', 'sneak4', 'dust'], active: ['doorKick'], recovery: ['doorKick', 'doorKick', 'dust', 'sneak7', 'idle1'] },
    extra: { startup: ['dial0', 'dial1', 'dial4'], active: ['dial5'], recovery: ['dial5', 'dial6', 'dial7', 'idle1'] },
    upS: { startup: ['throw1', 'throw2'], active: ['throw3', 'throw3', 'rise3', 'jump1', 'air0', 'air1', 'air1'], recovery: ['air2'] },
    downS: { startup: ['trap0', 'trap1', 'trap1'], active: ['trap2'], recovery: ['trap2', 'trap4', 'trap5', 'trap6', 'idle1'] },
    support: { startup: ['cloak0', 'cloak1', 'cloak2'], active: ['cloak3'], recovery: ['cloak3', 'sneak5', 'sneak1', 'idle1'] },
    transform: { startup: ['mask0', 'mask1', 'mask2'], active: ['mask3'], recovery: ['mask3', 'mask3', 'cool', 'idle1'] },
    throwJ: { startup: ['grab0'], active: ['grabJ'], recovery: ['grabJ', 'grabMiss'], hold: ['tug', 'hoist3', 'hoist', 'hoist2', 'boot'], hit: ['boot', 'dust'],
      victim: [{ x: 32, y: 42, angle: 0 }, { x: 8, y: 104, angle: 90 }, { x: 4, y: 100, angle: 96 }, { x: 8, y: 106, angle: 84 }, { x: 44, y: 62, angle: 40 }] },
    burst: { startup: ['burst0'], active: ['cloak5'], recovery: ['cloak6', 'cloak6', 'cloak7', 'idle1'] },
    airS: { startup: ['throw1', 'throw2'], active: ['throw3'], recovery: ['throw4', 'throw4', 'land', 'land', 'land', 'jumpEnd', 'jumpEnd', 'idle1'] },
    // mỗi ổ khoá một lần vặn núm: dial5 rơi đúng khung 11, 23, 35; khung 58 cắm chìa khoá vàng, ổ khoá khổng lồ sập
    ult: { startup: ['dust', 'dial0', 'dial4'], active: [...[1, 2, 3].flatMap(() => ['dial5', 'dial5', 'dial6', 'dial6', 'dial1', 'dial4']), 'ult1', 'ult1', 'ult1', 'key0', 'key1', ...hold('keyLock', 3)], recovery: ['keyLock', 'keyLock', 'key7', 'cool', 'cool2', 'idle1'] },
    airUlt: { startup: ['jump1', 'rainUp'], active: [...hold('rainHover', 14), ...hold('rainCall', 14), ...hold('rainHover', 14), ...hold('rainUp', 10), ...hold('rainPoint', 4), ...hold('rainSlam', 5)], recovery: [...hold('rainHold', 6), ...hold('jump4', 6), ...hold('jump5', 6), ...hold('land', 7), ...hold('crouch', 4), ...hold('jumpEnd', 6), ...hold('idle1', 3)] },
    super: { startup: ['crack0'], active: ['crack1'], recovery: ['crack1', 'grabMiss', 'idle1'], hit: ['cool', 'cool2'] },
  },
};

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
export const source: PictureSource = {
  rig: pictureRig(cuts),
  poses: {
    idle1: pic('idle_0'), ...flat('idle', [2, 3, 4, 5, 6, 7]), idle8: pic('idle_1'), ...flat('win', ALL), ...flat('run', ALL),
    dash1: pic('dash_1', [4, 0]), dash2: pic('dash_7', [0, -8]), dive: pic('dash_6', [0, -4]),
    crouch: pic('jump_0'), ...flat('jump', [1, 2, 3, 4, 5]), land: pic('jump_6'), jumpEnd: pic('jump_7'),
    guard: pic('guard_1', [-2, 0]), guard2: pic('guard_1', [-2, 0], 0, [1.02, 0.98]), guardLow: pic('guard_1', [-6, 0], -6, [1.03, 0.96]),
    hurt: pic('guard_6', [-4, 0]), hurt1: pic('guard_4', [-4, 0]), hurt2: pic('guard_5', [-3, 0]), dizzy1: pic('up_5', [-2, 0], -4), dizzy2: pic('up_6', [0, 0], 3),
    fall0: pic('fly_0', [0, -4]), fall1: pic('fly_1', [0, -8]), fall2: pic('fly_2', [0, -10]), fall4: pic('fly_4', [0, -2]), down: pic('fly_5'), lie: pic('fly_6'), ko: pic('ko'), ...flat('up', [0, 1, 2, 3, 4, 7]),
    held: pic('held', [0, 0], -4),
    // đòn thường
    ...row('j1', 'punch', [0, 1, 2, 3], 2), ...row('j2', 'punch', [4, 5, 6, 7], 6),
    ...row('j3', 'key', [0, 1, 2, 3], 2), key4: pic('key_4', [-4, 0]), keyStab: hit('j4', 'key_5', [0, 0], 0, 1, 26), key6: pic('key_6', [6, 0]), keyChop: pic('ult_2', [10, 0], 9), key7: pic('key_7', [2, 0]),
    charge0: pic('charge_0', [-6, 0]), charge1: pic('charge_1'), chargeHit: hit('dashJ', 'charge_2'), charge3: pic('charge_3', [4, 0]), charge4: pic('charge_7', [4, 0]),
    ...row('launch', 'lift', [0, 1, 2, 3, 4, 5, 6], 3), ...row('sweep', 'sweep', [1, 2, 3, 5, 7], 3),
    ...flat('air', [0, 2, 3, 4, 6, 7]), air1: hit('airJ', 'air_1', [0, 6], 16), air5: hit('airJ2', 'air_5', [0, 4], 14),
    // chiêu
    ...flat('throw', [0, 1, 2, 5, 6, 7]), throw3: pic('throw_3', [6, 0]), throw4: pic('throw_4', [6, 0]),
    ...flat('sneak', [0, 1, 4, 5, 7]), sneak2: pic('sneak_2', [0, 0], 0, [0.9, 0.86]), // co lại rồi biến mất
    ...row('extra', 'dial', [0, 1, 4, 5, 6, 7], 5, 24),
    rise0: pic('rise_0', [0, 0], 0, [1.06, 0.92]), riseHit: hit('upS', 'rise_2', [0, 0], 4), ...flat('rise', [3, 4, 5, 6, 7]),
    ...flat('trap', [0, 1, 2, 4, 5, 6]),
    grab0: pic('grab_0', [-6, 0]), grabJ: hit('throwJ', 'grab_1', [0, 0], 0, 1, 24), grabMiss: pic('grab_1', [0, 0], 8), tug: pic('grab_1', [-6, 0], -8), hoist: pic('lift_4'), hoist2: pic('lift_5', [0, 0], 3, [1.03, 0.97]), hoist3: pic('lift_3', [-2, 0], -4), boot: pic('grab_6', [4, 0]), dust: pic('grab_7'),
    ...flat('cloak', [0, 1, 2, 3, 5, 6, 7]), burst0: pic('trap_5', [0, 0], 0, [1.04, 0.96]), drop0: pic('drop_0'), ...flat('drop', [1, 2]), dropSit: pic('drop_3'), dropSquash: pic('drop_3', [0, 0], 0, [1.06, 0.93]),
    ...flat('mask', [0, 2, 3]), mask1: pic('mask_0', [0, 1], 3, [1.03, 0.96]),
    // MƯA VÀNG
    rainUp: pic('drop_4', [0, -3]), rainHover: pic('drop_5', [0, -2]), rainCall: pic('drop_4', [0, -5], -5), rainDown: pic('drop_6'), rainPoint: pic('drop_7'), rainSlam: pic('drop_7', [4, 2], 8), rainHold: pic('drop_7', [2, 0], 3),
    // PHÁ KHOÁ
    ult1: pic('ult_1'), ultReady: pic('keyb_1', [-4, 0]), cutA: hit('ult', 'ult_2'), cutB: pic('keyb_5', [10, 0]), cutC: pic('ult_3', [8, 0]), cutD: pic('ult_5', [6, 0]), cutE: pic('keyb_6', [8, 0]), cutF: pic('ult_4', [6, 0]), cutG: pic('keyb_2', [8, 0]),
    ultLift: pic('ult_6', [2, -2], 0, 1.04), ultSlam: pic('ult_7', [10, 0], 0, 1.1), ultSlam2: pic('ult_7', [10, 0], 0, [1.15, 1.04]), cool: pic('cool'), cool2: pic('cool', [0, 0], -3, 1.02),
    crack0: pic('mask_2', [-4, 0], -5), crack1: hit('super', 'grab_1', [0, 0], 0, 1.04),
  },
  actions: {
    idle: { poses: ['idle1', 'idle8', 'idle2', 'idle3', 'idle4', 'idle5', 'idle6', 'idle7'], each: 8 }, run: { poses: ALL.map((i) => `run${i}`), each: 3 }, dash: ['dash1', 'dash2', 'dive'], dizzy: { poses: ['dizzy1', 'dizzy2'], each: 14 },
    guard: { poses: ['guard', 'guard2'], each: 14 }, prejump: ['crouch'], jump: ['jump1', 'jump2', 'jump3', 'jump4', 'jump5'], hitstun: ['hurt', 'hurt1', 'hurt2'], blockstun: ['guardLow'], falling: ['fall0', 'fall1', 'fall2'],
    knockdown: ['fall4', 'down', 'lie', 'up0', 'up1', 'up2', 'up3', 'up4', 'up7'], grabbed: ['held'], ko: ['ko'],
    win: { poses: ALL.map((i) => `win${i}`), each: 14 },
  },
  moves: {
    j1: { startup: ['punch0', 'punch1'], active: ['punch2'], recovery: ['punch2', 'punch1', 'punch3', 'idle1'] },
    j2: { startup: ['punch4', 'punch5'], active: ['punch6'], recovery: ['punch6', 'punch5', 'punch7', 'idle1'] },
    j3: { startup: ['key0', 'key1'], active: ['key2'], recovery: ['key2', 'key3', 'key3', 'idle1'] },
    j4: { startup: ['key4'], active: ['keyStab', 'key6', 'keyChop'], recovery: ['keyChop', 'keyChop', 'key7', 'key7', 'idle1'] },
    dashJ: { startup: ['charge0', 'charge1'], active: ['chargeHit'], recovery: ['charge3', 'charge4', 'idle1'] },
    launch: { startup: ['lift0', 'lift1', 'lift2'], active: ['lift3'], recovery: ['lift3', 'lift4', 'lift5', 'lift6', 'idle1'] },
    sweep: { startup: ['sweep1', 'sweep2'], active: ['sweep3'], recovery: ['sweep3', 'sweep2', 'sweep5', 'sweep7', 'idle1'] },
    airJ: { startup: ['air0'], active: ['air1'], recovery: ['air2', 'air3', 'jump4'] }, airJ2: { startup: ['air4'], active: ['air5'], recovery: ['air6', 'air6', 'air7', 'jump5'] },
    neutralS: { startup: ['throw0', 'throw1', 'throw2'], active: ['throw3'], recovery: ['throw3', 'throw4', 'throw5', 'throw6', 'throw7'] },
    forwardS: { startup: ['sneak0', 'sneak1', 'sneak2'], active: ['sneak4'], recovery: ['sneak4', 'sneak7', 'sneak5'] },
    extra: { startup: ['dial0', 'dial1', 'dial4'], active: ['dial5'], recovery: ['dial5', 'dial6', 'dial7', 'idle1'] },
    upS: { startup: ['rise0'], active: ['riseHit', 'rise3'], recovery: ['rise4', 'rise5', 'jump5', 'rise6', 'rise7'] },
    downS: { startup: ['trap0', 'trap1'], active: ['trap2'], recovery: ['trap2', 'trap4', 'trap5', 'trap6', 'idle1'] },
    support: { startup: ['cloak0', 'cloak1', 'cloak2'], active: ['cloak3'], recovery: ['cloak3', 'sneak5', 'sneak1', 'idle1'] },
    transform: { startup: ['mask0', 'mask1', 'mask2'], active: ['mask3'], recovery: ['mask3', 'mask3', 'cool', 'idle1'] },
    throwJ: { startup: ['grab0'], active: ['grabJ'], recovery: ['grabJ', 'grabMiss'], hold: ['tug', 'hoist3', 'hoist', 'hoist2', 'boot'], hit: ['boot', 'dust'],
      victim: [{ x: 32, y: 42, angle: 0 }, { x: 8, y: 104, angle: 90 }, { x: 4, y: 100, angle: 96 }, { x: 8, y: 106, angle: 84 }, { x: 44, y: 62, angle: 40 }] },
    burst: { startup: ['burst0'], active: ['cloak5'], recovery: ['cloak6', 'cloak6', 'cloak7', 'idle1'] },
    airS: { startup: ['drop0'], active: ['drop1', 'drop2'], recovery: ['dropSquash', 'dropSit', 'dropSit', 'land'] },
    ult: { startup: ['ult1', 'ultReady'], active: ['cutA', 'cutB', 'cutC', 'cutD', 'cutE', 'cutF', 'cutG', 'ultLift', 'ultSlam', 'ultSlam'], recovery: ['ultSlam2', 'ultSlam2', 'cool', 'cool2', 'idle1'] },
    airUlt: { startup: ['jump1', 'rainUp'], active: ['rainHover', 'rainDown', 'rainCall', 'rainDown', 'rainPoint', 'rainCall', 'rainSlam'], recovery: ['rainHold', 'air3', 'jump4', 'jump5', 'land', 'land', 'crouch', 'jumpEnd'] },
    super: { startup: ['crack0'], active: ['crack1'], recovery: ['crack1', 'grabMiss', 'idle1'], hit: ['cool', 'cool2'] },
  },
};

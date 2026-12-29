import { forms } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import type { Vec } from '../rig.ts';
import { pic, pictureRig, sequence, strike } from './art.ts';
import type { Cuts, PictureSource } from './art.ts';
import data from './locksmith-form.cuts.json' with { type: 'json' };

/** DAY JOB: dạng biến hình của Safecracker. Đòn thường vươn xa hơn vì có thước dây. */
export const cuts: Cuts = data;
const def = forms.locksmith!;
const hit = (m: MoveId, art: string, move: Vec = [0, 0], rot = 0, scale: number | Vec = 1, most = 34) => strike(cuts, def, m, pic(art, move, rot, scale), most);
const row = <K extends string>(m: MoveId, art: K, frames: readonly number[], peak: number, most = 34) => sequence(cuts, def, m, art, frames, peak, most);
/** Lướt 13 khung, mỗi khung một dáng: bật người rồi lao. */
const lunge = (first: string, then: string) => [first, first, ...Array.from({ length: 11 }, () => then)];
const flat = (art: string, frames: readonly number[]) => Object.fromEntries(frames.map((i) => [`${art}${i}`, pic(`${art}_${i}`)]));
/** Giữ một dáng n khung liền. */
const hold = (name: string, n: number): string[] => Array.from({ length: n }, () => name);
export const source: PictureSource = {
  rig: pictureRig(cuts),
  poses: {
    idle1: pic('idle_0'), ...flat('win', [0, 1, 2, 4, 5, 6, 7]), ...flat('run', [0, 1, 2, 3, 4, 5, 6]),
    dash0: pic('dash_0', [2, 0]), dash1: pic('air_6', [4, 0]), dash3: pic('air_7', [2, 0]), dash2: pic('dash_1', [0, -8]), dive: pic('dash_1', [0, -4], 32),
    crouch: pic('jump_0'), ...flat('jump', [1, 2, 3]), jump4: pic('win_7'), jump5: pic('kick_7'), land: pic('jump_4'), land2: pic('jump_5'), jumpEnd: pic('jump_7'),
    guard: pic('hurt_0', [-2, 0]), guard2: pic('hurt_0', [-2, 0], 0, [1.02, 0.98]), guardLow: pic('hurt_1', [-5, 0]),
    hurt: pic('hit_0', [-3, 0]), hurt1: pic('hurt_2', [-4, 0]), hurt2: pic('hit_1', [-5, 0]), hurt3: pic('hurt_4', [-5, 0]), hurt4: pic('hit_2', [-4, 0]), hurt5: pic('hit_3', [-3, 0]), dizzy1: pic('hurt_5'), dizzy2: pic('hurt_6'), held: pic('hurt_7', [0, 0], -4),
    fall0: pic('fly_0', [0, -4]), fall1: pic('fly_1', [0, -8]), fall2: pic('fly_2', [0, -6]), down: pic('fly_3'), lie: pic('fly_4'), lie2: pic('fly_8'), sit: pic('rise_0', [18, 0]), squat: pic('rise_1'), up3: pic('fly_7'), dusty: pic('rise_2'),
    // đòn thường: đấm, thước dây, chìa khoá vàng
    // thước dài là hiệu ứng vẽ tay (locksmithFx.ts) nên người chỉ nhích tay, không lao theo
    coil: pic('coil', [-3, 0]), ...row('j1', 'punch', [1, 2, 8], 2, 8), ...row('j2', 'punch', [9, 3, 4, 10], 4, 8), settle: pic('kick_13'), under: pic('punch_11', [-4, 0]), lunge: pic('punch_12', [2, 0]), proud: pic('punch_13'), tape0: pic('punch_5', [-4, 0]), tape1: hit('j3', 'punch_6', [0, 0], 0, 1, 10), tape2: pic('punch_7'),
    keyOver: pic('key_3', [-4, 0]), keyLow: pic('key_7', [6, 0]), keyWind: pic('key_0', [-4, 0]), keyStab: hit('j4', 'key_5', [0, 0], 0, 1, 66), keySpin: pic('key_2', [6, 0]), keyChop: pic('key_1', [10, 0], 6, 1.02), keyRise: pic('key_4', [2, 0]),
    charge0: pic('kick_8', [-4, 0]), charge2: pic('kick_9', [2, 0]), chargeHit: hit('dashJ', 'kick_4'), charge1: pic('kick_4', [8, 0], 3), charge3: pic('kick_10', [6, 0]),
    upper0: pic('kick_11', [-2, 0]), upper1: pic('kick_12', [24, 0]), palm0: pic('kick_0'), palmHit: hit('launch', 'kick_1'), low0: pic('kick_0', [-2, 0], 4), low1: pic('kick_2', [2, 0]), lowHit: hit('sweep', 'kick_3', [0, 0], 0, [1.14, 1], 44), low2: pic('kick_14', [6, 0]), low3: pic('kick_15', [3, 0]),
    tuck: pic('tuck'), knee: pic('air_0', [0, 2]), unfold: pic('air_1', [0, 4], 8), swing: pic('air_2', [0, 0]), arch: pic('air_3', [0, 0]), brow: pic('air_4', [0, 0]), fold: pic('air_5', [4, 0]), airKick: hit('airJ', 'kick_5', [0, 6], 16), airKick1: pic('kick_5', [2, 2], 6), smash0: pic('kick_6'), smashHit: hit('airJ2', 'kick_7', [0, 4], -6), smash1: pic('kick_7', [6, 0], 8),
    // chiêu: ba bản vẽ, két bập liền
    plan0: pic('plan_0'), plan1: pic('plan_1', [-3, 0]), plan2: pic('plan_2', [6, 0]), plan3: pic('plan_3', [2, 0]), plan4: pic('plan_4', [8, 0]), snap: pic('plan_5'), slap: pic('plan_6', [6, 0]), slap2: pic('plan_6', [6, 0], 0, [1.05, 0.94]),
    curl0: pic('curl'), dial0: pic('dial_0', [-4, 0]), dial1: pic('dial_1', [-2, 0]), dialHit: pic('dial_2', [6, 0]), dial2: pic('dial_3'),
    riseHit: pic('plan_7', [0, 2], 0, [0.96, 1.05]), rise1: pic('plan_7'), blastIn: pic('curl', [0, 0], 0, [1.05, 0.95]), blast: pic('blast'), blast2: pic('blast', [0, 0], 0, [1.05, 0.96]), boo: pic('boo'),
    grab0: pic('grab_0', [-6, 0]), grabJ: hit('throwJ', 'grab_5', [0, 0], 0, 1, 28), grabMiss: pic('grab_5', [0, 0], 8), tug: pic('grab_1'), hoist: pic('grab_3'), hoist2: pic('grab_4'), boot: pic('grab_6', [4, 0]), dust: pic('grab_7'),
    
    rainUp: pic('kick_6', [0, -3]), rainCall: pic('kick_6', [0, -5], -5), rainDown: pic('kick_7', [0, -2]), rainSlam: pic('kick_7', [4, 2], 8), rainHold: pic('kick_7', [2, 0], 3),
    ultReady: pic('key_0'), ultSlam: pic('push', [14, 0], 0, 1.1), ultSlam2: pic('push', [14, 0], 0, [1.14, 1.04]),
  },
  actions: {
    idle: ['idle1'], run: { poses: ['run0', 'run1', 'run2', 'run3', 'run4', 'run5', 'run6', 'run3'], each: 3 }, dash: ['dash0', 'dash0', ...Array.from({ length: 7 }, () => 'dash1'), 'dash3', 'dash3', 'dash3', 'dash3', ...lunge('jump1', 'dash2'), ...lunge('jump5', 'dive')], dizzy: { poses: ['dizzy1', 'dizzy2'], each: 14 },
    guard: { poses: ['guard', 'guard2'], each: 14 }, prejump: ['crouch'], jump: ['jump1', 'jump2', 'jump3', 'jump4', 'jump5'], hitstun: ['hurt', 'hurt1', 'hurt2', 'hurt3', 'hurt4', 'hurt5'], blockstun: ['guardLow', 'guard'], falling: ['fall0', 'fall1', 'fall2'],
    knockdown: ['down', 'lie', 'lie2', 'sit', 'squat', 'up3', 'dusty'], grabbed: ['held'], ko: ['lie'], win: { poses: ['win0', 'dusty', 'win1', 'win2', 'win7', 'win4', 'proud', 'win5', 'win6', 'win7'], each: 14 },
  },
  moves: {
    j1: { startup: ['coil', 'punch1'], active: ['punch2'], recovery: ['punch2', 'punch8', 'settle', 'idle1'] },
    j2: { startup: ['punch9', 'punch3'], active: ['punch4'], recovery: ['punch4', 'punch10', 'settle', 'idle1'] },
    j3: { startup: ['under', 'tape0'], active: ['tape1'], recovery: ['tape1', 'lunge', 'tape2', 'idle1'] },
    j4: { startup: ['keyOver', 'keyWind'], active: ['keyStab', 'keySpin', 'keyChop'], recovery: ['keyChop', 'keyLow', 'keyRise', 'proud', 'idle1'] },
    dashJ: { startup: ['charge0', 'charge2'], active: ['chargeHit'], recovery: ['charge1', 'charge3', 'settle', 'idle1'] },
    launch: { startup: ['upper0', 'palm0'], active: ['palmHit'], recovery: ['palmHit', 'upper1', 'upper1', 'settle', 'idle1'] },
    sweep: { startup: ['low0', 'low1'], active: ['lowHit'], recovery: ['lowHit', 'low2', 'low3', 'idle1'] },
    airJ: { startup: ['knee', 'unfold'], active: ['airKick'], recovery: ['airKick', 'airKick1', 'swing', 'jump4'] }, airJ2: { startup: ['smash0', 'arch', 'brow'], active: ['smashHit'], recovery: ['smash1', 'fold', 'jump5'] },
    // ba lần vung tay: plan2 rơi đúng khung quăng 12, 19, 26
    neutralS: { startup: ['plan0', 'plan1'], active: [...hold('plan2', 4), ...hold('plan1', 3), ...hold('plan2', 4), ...hold('plan1', 3), 'plan2'], recovery: ['plan2', 'plan2', 'plan3', 'plan4', 'idle1'] },
    forwardS: { startup: ['under', 'tape0'], active: ['tape1'], recovery: ['tape1', 'tape1', 'tape2', 'tape2', 'proud', 'idle1'] },
    extra: { startup: ['snap', 'win5'], active: ['slap'], recovery: ['slap2', 'slap2', 'dial2', 'proud', 'idle1'] },
    upS: { startup: ['low0'], active: ['riseHit', 'riseHit', 'rise1', 'rise1', 'knee', 'airKick', 'airKick'], recovery: ['swing'] },
    downS: { startup: ['win2', 'win2', 'snap', 'win5'], active: ['win5'], recovery: ['win5', 'win5', 'proud', 'idle1'] },
    support: { startup: ['win0', 'win1'], active: ['win2'], recovery: ['win5', 'win5', 'win6', 'idle1'] },
    transform: { startup: ['curl0'], active: ['win1'], recovery: ['win1', 'win0', 'win2', 'win5', 'idle1'] },
    throwJ: { startup: ['grab0'], active: ['grabJ'], recovery: ['grabJ', 'grabMiss'], hold: ['tug', 'hoist', 'hoist2', 'tug', 'boot'], hit: ['boot', 'dust'],
      victim: [{ x: 26, y: 42, angle: 0 }, { x: 8, y: 92, angle: 80 }, { x: 4, y: 92, angle: 92 }, { x: 40, y: 66, angle: 50 }, { x: 46, y: 58, angle: 40 }] },
    burst: { startup: ['blastIn'], active: ['blast'], recovery: ['blast2', 'boo', 'jumpEnd', 'idle1'] },
    airS: { startup: ['tuck', 'smash0'], active: ['smashHit'], recovery: [...hold('smash1', 4), ...hold('jump5', 3), 'land', 'land', 'land2', 'land2', 'jumpEnd'] },
    ult: { startup: ['plan0', 'plan1', 'win5'], active: [...hold('win5', 14), ...hold('plan4', 14), ...hold('proud', 12), ...hold('snap', 12), ...hold('slap', 5)], recovery: ['slap2', 'slap2', 'win0', 'win0', 'idle1'] },
    airUlt: { startup: ['jump1', 'rainUp'], active: [...hold('rainCall', 12), ...hold('win0', 20), ...hold('rainUp', 16), ...hold('rainSlam', 5)], recovery: [...hold('rainHold', 6), ...hold('jump4', 6), ...hold('jump5', 6), ...hold('land', 6), ...hold('land2', 5), ...hold('jumpEnd', 6), ...hold('idle1', 3)] },
    super: { startup: ['plan0', 'plan1', 'plan3'], active: [...hold('win5', 20), ...hold('win0', 25), ...hold('win2', 14), ...hold('snap', 12), ...hold('slap', 6)], recovery: ['slap2', 'win6', 'win6', 'idle1'] },
  },
};

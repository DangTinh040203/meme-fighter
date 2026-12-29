import { forms } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import type { Vec } from '../rig.ts';
import { pic, pictureRig, sequence, strike } from './art.ts';
import type { Cuts, PictureSource } from './art.ts';
import data from './locksmith-form.cuts.json' with { type: 'json' };

/** DAY JOB: dạng biến hình của Safecracker. Đòn thường vươn xa hơn vì có thước dây. */
export const cuts: Cuts = data;
const def = forms.locksmith;
const hit = (m: MoveId, art: string, move: Vec = [0, 0], rot = 0, scale: number | Vec = 1, most = 34) => strike(cuts, def, m, pic(art, move, rot, scale), most);
const row = <K extends string>(m: MoveId, art: K, frames: readonly number[], peak: number, most = 34) => sequence(cuts, def, m, art, frames, peak, most);
const flat = (art: string, frames: readonly number[]) => Object.fromEntries(frames.map((i) => [`${art}${i}`, pic(`${art}_${i}`)]));
const ALL = [0, 1, 2, 3, 4, 5, 6, 7];
export const source: PictureSource = {
  rig: pictureRig(cuts),
  poses: {
    idle1: pic('idle_0'), ...flat('idle', [2, 3, 4, 5, 6, 7]), ...flat('win', ALL), ...flat('run', ALL),
    dash1: pic('air_7', [4, 0]), dash2: pic('air_6', [0, -8]), dive: pic('air_6', [0, -4], 32),
    crouch: pic('jump_0'), ...flat('jump', [1, 2, 3, 4, 5]), land: pic('jump_6'), jumpEnd: pic('jump_7'),
    guard: pic('hurt_0', [-2, 0]), guard2: pic('hurt_0', [-2, 0], 0, [1.02, 0.98]), guardLow: pic('hurt_1', [-5, 0]),
    hurt: pic('hurt_2', [-4, 0]), hurt1: pic('hurt_3', [-3, 0]), hurt2: pic('hurt_4', [-4, 0]), dizzy1: pic('hurt_5'), dizzy2: pic('hurt_6'), held: pic('hurt_7', [0, 0], -4),
    fall0: pic('fly_0', [0, -4]), fall1: pic('fly_1', [0, -8]), fall2: pic('fly_2', [0, -6]), down: pic('fly_3'), lie: pic('fly_4'), up1: pic('fly_5'), up2: pic('fly_6'), up3: pic('fly_7'),
    // đòn thường
    ...row('j1', 'punch', [0, 1, 2], 2), ...row('j2', 'punch', [3, 4], 4), tape0: pic('punch_5', [-4, 0]), tape1: hit('j3', 'punch_6'), tape2: pic('punch_7'),
    keyWind: pic('key_0', [-4, 0]), keyStab: hit('j4', 'key_5'), keySpin: pic('key_2', [6, 0]), keyChop: pic('key_3', [8, 0], 0, 1.04), keyRise: pic('key_4', [2, 0]),
    charge0: pic('kick_4', [-10, 0], -8, [0.94, 1]), chargeHit: hit('dashJ', 'kick_4'), charge1: pic('kick_4', [8, 0], 3),
    palm0: pic('kick_0'), palmHit: hit('launch', 'kick_1'), palm1: pic('plan_7', [4, 0]), low0: pic('kick_2'), lowHit: hit('sweep', 'kick_3'), low1: pic('kick_2', [6, 0]),
    airKick0: pic('air_0'), airKick: hit('airJ', 'kick_5'), airKick1: pic('air_0', [2, 0], 6), smash0: pic('kick_6'), smashHit: hit('airJ2', 'kick_7'), smash1: pic('kick_7', [6, 0], 8),
    // chiêu: ba bản vẽ, két bập liền
    plan0: pic('plan_0'), plan1: pic('plan_1', [-3, 0]), plan2: pic('plan_2', [6, 0]), plan3: pic('plan_3', [2, 0]), plan4: pic('plan_4', [8, 0]), snap: pic('plan_5'), slap: pic('plan_6', [6, 0]), slap2: pic('plan_6', [6, 0], 0, [1.05, 0.94]),
    curl0: pic('dial_4'), curl1: pic('dial_4', [0, 0], 0, [0.9, 0.84]), boo: pic('dial_5'), dial0: pic('dial_0', [-4, 0]), dial1: pic('dial_1', [-2, 0]), dialHit: hit('extra', 'dial_2', [0, 0], 0, 1, 28), dial2: pic('dial_3'),
    riseHit: hit('upS', 'plan_7', [0, 0], 4), rise1: pic('plan_7'), blastIn: pic('dial_4', [0, 0], 0, [1.05, 0.95]), blast: pic('dial_7'), blast2: pic('dial_7', [0, 0], 0, [1.05, 0.96]),
    grab0: pic('grab_0', [-6, 0]), grabJ: hit('throwJ', 'grab_1', [0, 0], 0, 1, 28), grabMiss: pic('grab_1', [0, 0], 8), tug: pic('grab_2'), hoist: pic('grab_3'), hoist2: pic('grab_4'), heave: pic('grab_5', [2, 0]), boot: pic('grab_6', [4, 0]), dust: pic('grab_7'),
    drop0: pic('air_0', [0, -2], -6), drop1: pic('air_1'), drop2: pic('air_2'), dropSit: pic('air_3'), dropSquash: pic('air_3', [0, 0], 0, [1.06, 0.93]),
    rainUp: pic('air_4', [0, -3]), rainCall: pic('air_4', [0, -5], -5), rainDown: pic('air_5'), rainSlam: pic('air_5', [4, 2], 8), rainHold: pic('air_5', [2, 0], 3),
    ultReady: pic('key_0'), cutA: hit('ult', 'key_1'), cutB: pic('key_2', [8, 0]), cutC: pic('key_5', [8, 0]), cutD: pic('key_4', [6, 0]), cutE: pic('key_3', [8, 0]), ultLift: pic('key_6', [2, -2], 0, 1.04), ultSlam: pic('key_7', [10, 0], 0, 1.1), ultSlam2: pic('key_7', [10, 0], 0, [1.15, 1.04]),
    crack1: hit('super', 'grab_1', [0, 0], 0, 1.04),
  },
  actions: {
    idle: { poses: ['idle1', 'idle2', 'idle3', 'idle4', 'idle5', 'idle6', 'idle7'], each: 8 }, run: { poses: ALL.map((i) => `run${i}`), each: 3 }, dash: ['dash1', 'dash2', 'dive'], dizzy: { poses: ['dizzy1', 'dizzy2'], each: 14 },
    guard: { poses: ['guard', 'guard2'], each: 14 }, prejump: ['crouch'], jump: ['jump1', 'jump2', 'jump3', 'jump4', 'jump5'], hitstun: ['hurt', 'hurt1', 'hurt2'], blockstun: ['guardLow'], falling: ['fall0', 'fall1', 'fall2'],
    knockdown: ['down', 'lie', 'lie', 'up1', 'up2', 'up3'], grabbed: ['held'], ko: ['lie'], win: { poses: ALL.map((i) => `win${i}`), each: 14 },
  },
  moves: {
    j1: { startup: ['punch0', 'punch1'], active: ['punch2'], recovery: ['punch2', 'punch1', 'idle1'] },
    j2: { startup: ['punch3'], active: ['punch4'], recovery: ['punch4', 'punch3', 'idle1'] },
    j3: { startup: ['tape0'], active: ['tape1'], recovery: ['tape1', 'tape2', 'idle1'] },
    j4: { startup: ['keyWind'], active: ['keyStab', 'keySpin', 'keyChop'], recovery: ['keyChop', 'keyChop', 'keyRise', 'idle1'] },
    dashJ: { startup: ['charge0'], active: ['chargeHit'], recovery: ['charge1', 'idle1'] },
    launch: { startup: ['palm0'], active: ['palmHit'], recovery: ['palmHit', 'palm1', 'land', 'idle1'] },
    sweep: { startup: ['low0'], active: ['lowHit'], recovery: ['lowHit', 'low1', 'jumpEnd', 'idle1'] },
    airJ: { startup: ['airKick0'], active: ['airKick'], recovery: ['airKick', 'airKick1', 'jump4'] }, airJ2: { startup: ['smash0'], active: ['smashHit'], recovery: ['smash1', 'smash1', 'jump5'] },
    neutralS: { startup: ['plan0', 'plan1'], active: ['plan2'], recovery: ['plan2', 'plan3', 'plan4', 'plan1', 'plan2', 'plan2', 'snap', 'idle1'] },
    forwardS: { startup: ['curl0', 'curl1'], active: ['boo'], recovery: ['boo', 'boo', 'idle1'] },
    extra: { startup: ['dial0', 'dial1'], active: ['dialHit'], recovery: ['dialHit', 'dial2', 'idle1'] },
    upS: { startup: ['palm0'], active: ['riseHit', 'rise1'], recovery: ['jump3', 'jump4', 'jump5', 'land', 'jumpEnd'] },
    downS: { startup: ['snap'], active: ['slap'], recovery: ['slap2', 'slap', 'jumpEnd', 'idle1'] },
    support: { startup: ['curl0', 'curl1'], active: ['boo'], recovery: ['boo', 'win7', 'idle1'] },
    transform: { startup: ['curl0'], active: ['win1'], recovery: ['win1', 'win0', 'win2', 'win3', 'idle1'] },
    throwJ: { startup: ['grab0'], active: ['grabJ'], recovery: ['grabJ', 'grabMiss'], hold: ['tug', 'hoist', 'hoist2', 'heave', 'boot'], hit: ['boot', 'dust'],
      victim: [{ x: 26, y: 42, angle: 0 }, { x: 8, y: 92, angle: 80 }, { x: 4, y: 92, angle: 92 }, { x: 40, y: 66, angle: 50 }, { x: 46, y: 58, angle: 40 }] },
    burst: { startup: ['blastIn'], active: ['blast'], recovery: ['blast2', 'blast', 'idle1'] },
    airS: { startup: ['drop0'], active: ['drop1', 'drop2'], recovery: ['dropSquash', 'dropSit', 'dropSit', 'land'] },
    ult: { startup: ['ultReady'], active: ['cutA', 'cutB', 'cutC', 'cutD', 'cutE', 'cutB', 'cutC', 'ultLift', 'ultSlam', 'ultSlam'], recovery: ['ultSlam2', 'ultSlam2', 'win0', 'idle1'] },
    airUlt: { startup: ['jump1', 'rainUp'], active: ['rainCall', 'rainDown', 'rainCall', 'rainDown', 'rainCall', 'rainSlam'], recovery: ['rainHold', 'jump4', 'jump5', 'land', 'land', 'crouch', 'jumpEnd'] },
    super: { startup: ['snap'], active: ['crack1'], recovery: ['crack1', 'grabMiss', 'idle1'], hit: ['win0', 'win3'] },
  },
};

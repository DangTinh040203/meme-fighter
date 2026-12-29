import { characters } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import type { Vec } from '../rig.ts';
import { pic, pictureRig, sequence, strike } from './art.ts';
import type { Cuts, PictureSource } from './art.ts';
import data from './locksmith.cuts.json' with { type: 'json' };

export const cuts: Cuts = data;
const hit = (m: MoveId, art: string, move: Vec = [0, 0], rot = 0, scale: number | Vec = 1, most?: number) => strike(cuts, characters.locksmith, m, pic(art, move, rot, scale), most);
const six = <K extends string>(m: MoveId, art: K, frames: readonly number[], peak: number, most?: number) => sequence(cuts, characters.locksmith, m, art, frames, peak, most);
export const source: PictureSource = {
  rig: pictureRig(cuts),
  poses: {
    idle1: pic('stance'), idle2: pic('stance', [0, 0], 1, [1.03, 0.97]), idleM: pic('stance', [0, 0], -0.5, [1.01, 0.995]),
    run0: pic('run_0'), run1: pic('run_1'), run2: pic('run_2'), run3: pic('run_3'), run4: pic('run_4'), run5: pic('run_5'), dash1: pic('run_0', [4, 0], 9, [1.06, 0.98]), dive: pic('charge', [0, 0], 6),
    crouch: pic('jump_0'), jumpUp: pic('jump_1'), jump2: pic('jump_2'), jump3: pic('jump_3'), jumpDown: pic('jump_4'), land: pic('jump_5'),
    guard: pic('guard_2', [-2, 0]), guard2: pic('guard_3', [-2, 0]), guardLow: pic('guard_2', [-6, 0], -6, [1.03, 0.96]), hurt: pic('hurt_2', [-4, 0]), hurt1: pic('hurt_1', [-4, 0]), hurt3: pic('hurt_4', [-3, 0]), dizzy1: pic('dizzy', [-2, 0], -6), dizzy2: pic('dizzy', [2, 0], 6),
    fall0: pic('fly_0', [0, -4]), fall1: pic('fly_1', [0, -8]), fall2: pic('fly_2', [0, -10]), fall3: pic('fly_3', [0, -8]), fall4: pic('fly_4', [0, -4]), down: pic('fly_5'), up0: pic('up_0'), up1: pic('up_1'), up2: pic('up_2'), up3: pic('up_3'), up4: pic('up_4'), up5: pic('up_5'),
    held: pic('held', [0, 0], -4), ko: pic('ko'), win0: pic('win_0'), win1: pic('win_1'), win2: pic('win_2'), win3: pic('win_3'), win4: pic('win_4'), win5: pic('win_5'),
    // đòn thường
    ...six('j1', 'punch', [0, 1, 2], 1), ...six('j2', 'punch', [3, 4, 5], 4),
    ...six('j3', 'pry', [0, 1, 2, 3], 2, 26), pryBack: pic('pry_0', [-6, 0], -10, 1.06), pryHit: hit('j4', 'pry_2', [0, 0], 4, 1.08, 26), pry4: pic('pry_4', [6, 0], 0, 1.05), pry5: pic('pry_5'),
    charge0: pic('run_0', [-8, 0], -6), charge1: hit('dashJ', 'charge', [0, 0], 4), charge2: pic('charge', [2, 0], -4),
    ...six('launch', 'lift', [0, 1, 2, 3, 4, 5], 3), ...six('sweep', 'sweep', [0, 1, 2, 3, 4, 5], 3, 26),
    kick0: pic('jump_2', [-2, 0], -8), kick1: hit('airJ', 'airkick'), smash0: pic('airpunch', [-4, 0], -14), smash1: hit('airJ2', 'airpunch', [0, 0], 24, 1.05), smash2: pic('airpunch', [2, 0], 34),
    // chiêu
    ...six('neutralS', 'throw', [0, 1, 2, 3, 4, 5], 3), ...six('forwardS', 'push', [0, 1, 2, 3, 4, 5], 3, 10),
    rise0: pic('jump_0', [0, 0], 0, [1.1, 0.88]), rise1: hit('upS', 'rise', [0, 0], 4, [0.97, 1.05]), rise2: pic('rise', [0, 0], -4),
    ...six('downS', 'dial', [0, 1, 2, 3, 4, 5], 4, 24),
    grab0: pic('stance', [-8, 0], -10), grabJ: hit('throwJ', 'grab', [0, 0], 0, 1, 24), grabMiss: pic('grab', [0, 0], 8), tug: pic('grab', [-4, 0], -8), hoist: pic('hoist'), hoist2: pic('hoist', [0, 0], 4, [1.04, 0.96]), boot: pic('airkick', [4, 0], 6),
    bell0: pic('power', [0, 0], 0, [1.05, 0.94]), bell1: pic('alarm'), bell2: pic('alarm', [0, 0], 4, 1.03),
    safe2: pic('safe_2'), safe3: pic('safe_3'), safe4: pic('safe_4'), safe5: pic('safe_5', [0, 0], 0, [1.06, 0.93]),
    // MƯA VÀNG
    air0: pic('air_0'), air1: pic('air_1'), air2: pic('air_2'), rain1: pic('air_3'), rain2: pic('air_4'), rainCall: pic('air_2', [0, -3], -5), rainSlam: pic('air_3', [4, 2], 6), rainHold: pic('air_4', [2, 0], 4), airFall: pic('air_5'),
    // PHÁ KHOÁ
    power1: pic('power'), power2: pic('power', [0, 0], 0, [1.06, 0.95]), cutA: hit('ult', 'pry_2', [0, 0], 0, 1.04), cutB: pic('pry_3', [6, 0], 0, 1.04), cutC: pic('lift_3', [8, 0], 4, 1.04), slam: pic('safe_5', [10, 0], 0, 1.1), cool: pic('cool'),
    crack0: pic('power', [-4, 0], -5), crack1: hit('super', 'grab', [0, 0], 0, 1.04, 26), cool2: pic('cool', [0, 0], -3, 1.02),
  },
  actions: {
    idle: { poses: ['idle1', 'idleM', 'idle2', 'idleM'], each: 12 }, run: { poses: ['run0', 'run1', 'run2', 'run3', 'run4', 'run5'], each: 4 }, dash: ['dash1', 'charge2', 'dive'], dizzy: { poses: ['dizzy1', 'dizzy2'], each: 12 },
    guard: { poses: ['guard', 'guard2'], each: 14 }, prejump: ['crouch'], jump: ['jumpUp', 'jump2', 'jump3', 'jumpDown'], hitstun: ['hurt', 'hurt1', 'hurt3'], blockstun: ['guardLow'], falling: ['fall0', 'fall1', 'fall2', 'fall3', 'fall4'], knockdown: ['down', 'down', 'up0', 'up1', 'up2', 'up3', 'up4', 'up5'], grabbed: ['held'], ko: ['ko'],
    win: { poses: ['win0', 'win1', 'win2', 'win3', 'win4', 'win5'], each: 14 },
  },
  moves: {
    j1: { startup: ['punch0'], active: ['punch1'], recovery: ['punch1', 'punch2', 'idle1'] },
    j2: { startup: ['punch3'], active: ['punch4'], recovery: ['punch4', 'punch5', 'idle1'] },
    j3: { startup: ['pry0', 'pry1'], active: ['pry2'], recovery: ['pry2', 'pry3', 'pry5', 'idle1'] },
    j4: { startup: ['pryBack'], active: ['pryHit'], recovery: ['pry4', 'pry5', 'idle1'] },
    dashJ: { startup: ['charge0'], active: ['charge1'], recovery: ['charge1', 'charge2', 'idle1'] },
    launch: { startup: ['lift0', 'lift1', 'lift2'], active: ['lift3'], recovery: ['lift3', 'lift4', 'lift5', 'idle1'] },
    sweep: { startup: ['sweep0', 'sweep1', 'sweep2'], active: ['sweep3'], recovery: ['sweep3', 'sweep4', 'sweep5', 'crouch'] },
    airJ: { startup: ['kick0'], active: ['kick1'], recovery: ['kick1', 'kick0', 'jumpDown'] }, airJ2: { startup: ['smash0'], active: ['smash1'], recovery: ['smash1', 'smash2', 'jumpDown'] },
    neutralS: { startup: ['throw0', 'throw1', 'throw2'], active: ['throw3'], recovery: ['throw3', 'throw4', 'throw5', 'idle1'] },
    forwardS: { startup: ['push0', 'push1', 'push2'], active: ['push3', 'push4', 'push3', 'push4'], recovery: ['push5', 'push5', 'idle1'] },
    upS: { startup: ['rise0'], active: ['rise1'], recovery: ['rise1', 'rise2', 'jump3', 'jumpDown', 'land'] },
    downS: { startup: ['dial0', 'dial1', 'dial2', 'dial3'], active: ['dial4'], recovery: ['dial4', 'dial5', 'idle1'] },
    throwJ: { startup: ['grab0'], active: ['grabJ'], recovery: ['grabJ', 'grabMiss'], hold: ['tug', 'hoist', 'hoist2', 'hoist', 'boot'], hit: ['boot'],
      victim: [{ x: 32, y: 42, angle: 0 }, { x: 8, y: 104, angle: 90 }, { x: 4, y: 100, angle: 96 }, { x: 8, y: 106, angle: 84 }, { x: 40, y: 60, angle: 40 }] },
    burst: { startup: ['bell0'], active: ['bell1'], recovery: ['bell2', 'bell1', 'idle1'] },
    airS: { startup: ['safe2'], active: ['safe3', 'safe4'], recovery: ['safe5', 'safe5', 'land'] },
    ult: { startup: ['power1', 'power2'], active: ['cutA', 'cutB', 'cutC', 'cutB', 'cutA', 'cutB', 'cutC', 'slam', 'slam', 'slam'], recovery: ['slam', 'cool', 'cool2', 'idle1'] },
    airUlt: { startup: ['air0', 'air1', 'air2'], active: ['rain1', 'rain2', 'rain1', 'rain2', 'rain1', 'rainCall', 'rainSlam'], recovery: ['rainHold', 'airFall', 'airFall', 'airFall', 'land', 'land', 'crouch', 'idle1'] },
    super: { startup: ['crack0'], active: ['crack1'], recovery: ['crack1', 'grabMiss', 'idle1'], hit: ['cool', 'cool2'] },
  },
};

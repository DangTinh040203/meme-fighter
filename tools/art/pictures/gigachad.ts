import { characters } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import type { Vec } from '../rig.ts';
import { pic, pictureRig, strike } from './art.ts';
import type { Cuts, PictureSource } from './art.ts';
import data from './gigachad.cuts.json' with { type: 'json' };

export const cuts: Cuts = data;
const hit = (m: MoveId, art: string, move: Vec = [0, 0], rot = 0, scale: number | Vec = 1, most?: number) => strike(cuts, characters.gigachad, m, pic(art, move, rot, scale), most);
/** Đang ôm người: mỗi mốc là một dáng của mình và chỗ của người bị nhấc (px logic từ chân mình, độ nghiêng). */
const SETS: readonly (readonly [pose: string, x: number, y: number, angle: number])[] = [
  ['hug', 30, 40, 0], ['hug', 26, 44, 15], ['rack', 22, 62, 40], ['rack', 14, 92, 70], ['press', 5, 124, 90], ['press', 3, 124, 90],
  ['dip', 3, 109, 90], ['dip', 3, 107, 90], ['press', 3, 126, 90], ['press', 3, 124, 90], ['dip', 3, 109, 90], ['dip', 3, 107, 90], ['press', 3, 126, 90], ['press', 3, 124, 90],
  ['dip', 3, 109, 90], ['dip', 3, 107, 90], ['press', 3, 127, 90], ['press', 3, 125, 90], ['heave', -14, 122, 70], ['heave', -20, 118, 58], ['throw', 38, 92, 140], ['throw', 46, 34, 180],
];
export const source: PictureSource = {
  rig: pictureRig(cuts),
  poses: {
    idle1: pic('idle'), idle2: pic('idle', [0, 0], 0.8, [1.02, 0.98]), idleM: pic('idle', [0, 0], -0.4, [1.008, 1]),
    ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [`run${i}`, pic(`run_${i}`)])), dash1: pic('dash_0', [4, 0], 3, [1.05, 0.98]), rise: pic('jump_1', [0, 0], 8), swoop: pic('dive_2', [0, -14], 42),
    crouch: pic('jump_0'), jump1: pic('jump_1'), jump2: pic('jump_2'), jump3: pic('jump_3', [0, -8]), jump4: pic('jump_4', [0, -4]), jumpDown: pic('jump_5'),
    guard: pic('guard_1', [-2, 0]), guard2: pic('guard_1', [-2, 0], -1, [1.015, 0.985]), guardLow: pic('guard_2', [-5, 0]), hurt: pic('hurt_0', [-4, 0], -7), hurt1: pic('hurt_1', [-3, 0]), hurt2: pic('hurt_2', [-4, 0]), dizzy1: pic('dizzy_0', [-2, 0], -5), dizzy2: pic('dizzy_1', [2, 0], 4),
    fall0: pic('fly_0', [0, -4]), fall1: pic('fly_1', [0, -14]), fall2: pic('fly_2', [0, -10]), fall3: pic('fly_3', [0, -6]), bump: pic('fly_4'), lie: pic('fly_5'), up0: pic('up_0'), up1: pic('up_1'), up2: pic('up_2'), up3: pic('up_3'), up4: pic('up_4'), held: pic('held', [0, 0], -4), ko: pic('fly_6'),
    win0: pic('win_0'), win1: pic('win_1'), win2: pic('win_2'), win3: pic('win_3'), win4: pic('win_4'), win5: pic('win_5'), dust: pic('dust'), wipe: pic('grab_7'),
    // J: một ngón tay, một đấm, ưỡn ngực, hai búa
    finger0: pic('finger_0', [-3, 0], -2), finger1: pic('finger_1'), finger2: hit('j1', 'finger_2'), finger3: pic('finger_3', [3, 0]),
    punch0: pic('punch_0', [-3, 0], -3), punch1: pic('punch_1', [4, 0]), punch2: hit('j2', 'punch_2'), punch3: pic('punch_3', [4, 0]),
    chest0: pic('chest_0', [-6, 0]), chest1: pic('chest_1', [8, 0]), chest2: hit('j3', 'chest_2', [0, 0], 5, 1.08, 30), chest3: pic('chest_3', [18, 0], 3, 1.04), chest4: pic('chest_4', [6, 0]),
    hammer0: pic('hammer_0', [-2, 0]), hammer1: pic('hammer_1', [-4, 0]), hammer3: pic('hammer_3', [6, 0]), hammer4: hit('j4', 'hammer_4', [0, 0], 4, 1, 26), hammer2: pic('hammer_2', [10, 0]), hammer5: pic('hammer_5', [30, 0], 0, 1.06), hammer6: pic('hammer_6', [26, 0]), hammer7: pic('hammer_7', [14, 0]),
    // các đòn thường còn lại
    comb0: pic('comb_0', [-8, 0], -4), comb1: pic('comb_1'), comb2: pic('comb_2', [4, 0]), comb3: hit('dashJ', 'comb_3', [0, 0], 4, 1.04, 20), comb4: pic('comb_4', [6, 0]), stop: pic('stop', [8, 0]),
    curl0: pic('curl_0', [-2, 0]), curl1: pic('curl_1'), curl2: pic('curl_2', [2, 0]), curl3: hit('launch', 'curl_3'), curl4: pic('curl_4', [4, 0]), curl5: pic('curl_5', [2, 0]), curl6: pic('curl_6'),
    push0: pic('push_0', [-6, 0]), push1: pic('push_1', [-2, 0]), push2: pic('push_2', [2, 0]), push3: hit('sweep', 'push_3', [0, 0], 0, 1, 24), push4: pic('push_4', [6, 0]), push5: pic('push_5'), push6: pic('push_6'),
    lounge0: pic('air_0', [0, -6]), lounge1: pic('air_1', [2, -14]), lounge2: hit('airJ', 'air_2', [0, -16]), lounge3: pic('air_3', [0, -4]), dunk0: pic('air_4', [-4, 0], -8), dunk1: pic('air_5', [-2, 0], -4), dunk2: hit('airJ2', 'air_6', [0, -6], 0, 1.05), dunk3: pic('air_7'),
    // Phonk Drop, và lúc vỡ thế
    beat0: pic('stomp_0'), beat1: pic('stomp_1'), beat2: pic('stomp_2', [0, 0], -3, 1.03), drop0: pic('stomp_3', [2, 0], 0, 1.05), drop1: pic('stomp_4', [2, 0], 0, 1.05), drop2: pic('stomp_5', [0, 0], 0, 1.1), nod0: pic('stomp_6'), nod1: pic('stomp_6', [0, 0], -4, [0.98, 1.02]), relax: pic('stomp_7'),
    burst0: pic('burst_0'), burst1: pic('burst_1', [0, 0], 0, 1.12), burst2: pic('burst_1', [0, 0], 0, [1.06, 0.92]), statue: pic('pose_7', [0, 0], 0, 1.03),
    // tạ người
    grab0: pic('grab_0', [-4, 0]), grab1: hit('forwardS', 'grab_1', [0, 0], 0, 1, 30), grabMiss: pic('grab_1', [14, 0], 4, [1.02, 0.97]), hug: pic('grab_2'), rack: pic('grab_5'), press: pic('grab_4'), dip: pic('grab_3', [0, 0], 0, [1.04, 0.88]), heave: pic('grab_3', [-6, 0], -13), throw: pic('grab_6', [8, 0], 4, 1.03), slam: pic('hammer_5', [14, 0]),
    reach0: pic('grab_0', [-2, 0], 2), reach1: hit('throwJ', 'grab_1', [0, 0], 0, [0.9, 1], 24), scoop: pic('grab_5', [2, 0]), hoist: pic('grab_3'), toss: pic('grab_6', [6, 0], -3),
    // Gravity of the Jawline
    pull0: pic('pull_0'), pull1: pic('pull_1', [3, 0]), pull2: pic('pull_2', [2, 0], 0, 1.03), pull3: pic('pull_3', [-3, 0], -5), pull4: pic('pull_4', [-4, 0], -3), pull5: pic('pull_5'), pull6: pic('pull_6'),
    // Jawline Uppercut: người bật khỏi đất, cằm đi trước
    chin0: pic('chin_0', [-2, 0]), chin1: pic('chin_1'), chin2: hit('extra', 'chin_2', [0, -10], 6, 1, 24), chin3: pic('chin_3', [15, -36], 6, 1.06), chin4: pic('chin_4', [13, -32]), chin5: pic('chin_5', [6, -14]), chin6: pic('chin_6', [6, 0]), chin7: pic('chin_7', [2, 0]),
    // Sigma Stance
    sigma0: pic('sigma_0'), sigma1: pic('sigma_1'), sigma2: pic('sigma_2', [0, 0], -1, 1.01), sigma5: pic('sigma_5'), catch1: pic('sigma_3', [4, 0], 2, 1.03), catch2: pic('sigma_6', [8, 0], 3, 1.03), glasses: pic('sigma_7'), cool: pic('sigma_8'), cool2: pic('sigma_11'),
    // Falling Like GDP
    chair0: pic('chair_0', [0, -4]), chair1: pic('chair_1', [0, -2]), chair2: pic('chair_2', [0, 0], 0, [1.06, 0.94]), chair3: pic('chair_2'), chair4: pic('chair_3'),
    // Jawline Slash
    turn0: pic('cut_0', [-4, 0], -4), cutA: hit('ult', 'cut_2', [0, 0], 4), turnA: pic('cut_3', [2, 0], -4), cutB: hit('ult', 'cut_4', [0, 0], 8, 1.06, 26), turnB: pic('cut_1', [-2, 0], -4), cutC: hit('ult', 'cut_2', [6, 0], 9, 1.08, 24), windX: pic('cut_0', [-10, 0], -11, 1.05), windY: pic('ascend_1', [-8, 0], -8, 1.05), cutX: pic('cut_2', [22, 0], 12, 1.2), smirk: pic('cut_5', [6, 0]),
    // Sigma Meteor
    meteor0: pic('jump_1', [0, -2]), meteor1: pic('dive_0', [0, -4]), meteor2: pic('dive_0', [0, -8], 0, 1.05), meteor3: pic('dive_1', [0, -12]), meteor4: pic('dive_2', [-26, -46], 66), meteor5: pic('dive_2', [-26, -46], 70, 1.06), crash: pic('dive_3', [6, 0], 0, 1.08), crash2: pic('dive_3', [4, 0]), crash3: pic('dive_3', [2, 0], 0, [1, 1.03]),
    // Sigma Grindset, Ascended, Gigachad Mode
    ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [`ascend${i}`, pic(`ascend_${i}`, [0, 0], 0, 1 + 0.02 * Math.min(4, i))])),
    grind0: pic('grind_1'), grind1: pic('grind_3'), grind2: pic('grind_6', [0, 0], 0, 1.06), grind3: pic('grind_7'), mode0: pic('pose_4', [0, 0], 0, 1.04), mode1: hit('super', 'grab_1', [0, 0], 2, 1.06, 26),
  },
  actions: {
    idle: { poses: ['idle1', 'idleM', 'idle2', 'idleM'], each: 13 }, run: { poses: ['run0', 'run1', 'run2', 'run3', 'run4', 'run5', 'run6', 'run7'], each: 3 }, dash: ['dash1', 'rise', 'swoop'], dizzy: { poses: ['dizzy1', 'dizzy2'], each: 14 },
    guard: { poses: ['guard', 'guard2'], each: 16 }, prejump: ['crouch'], jump: ['jump1', 'jump2', 'jump3', 'jump4', 'jumpDown'], hitstun: ['hurt', 'hurt1', 'hurt2'], blockstun: ['guardLow'], falling: ['fall0', 'fall1', 'fall2', 'fall3'],
    knockdown: ['bump', 'lie', 'lie', 'up0', 'up1', 'up2', 'up3', 'up4'], grabbed: ['held'], ko: ['ko'], win: { poses: ['win0', 'win1', 'win2', 'win3', 'win4', 'win5'], each: 18 },
  },
  moves: {
    j1: { startup: ['finger0', 'finger1'], active: ['finger2'], recovery: ['finger2', 'finger3', 'idle1'] },
    j2: { startup: ['punch0', 'punch1'], active: ['punch2'], recovery: ['punch2', 'punch3', 'idle1'] },
    j3: { startup: ['chest0', 'chest1'], active: ['chest2'], recovery: ['chest2', 'chest3', 'chest4', 'idle1'] },
    j4: { startup: ['hammer0', 'hammer1', 'hammer3'], active: ['hammer4', 'hammer2', 'hammer2', 'hammer5', 'hammer5'], recovery: ['hammer5', 'hammer6', 'hammer7', 'idle1'] },
    dashJ: { startup: ['comb0', 'comb1', 'comb2'], active: ['comb3'], recovery: ['comb3', 'stop', 'comb4', 'idle1'] },
    launch: { startup: ['curl0', 'curl1', 'curl2'], active: ['curl3'], recovery: ['curl3', 'curl4', 'curl5', 'curl6', 'idle1'] },
    sweep: { startup: ['push0', 'push1', 'push2'], active: ['push3'], recovery: ['push3', 'push4', 'push5', 'push6'] },
    airJ: { startup: ['lounge0', 'lounge1'], active: ['lounge2'], recovery: ['lounge2', 'lounge3', 'jumpDown'] }, airJ2: { startup: ['dunk0', 'dunk1'], active: ['dunk2'], recovery: ['dunk2', 'dunk3', 'jumpDown'] },
    neutralS: { startup: ['beat0', 'beat1', 'beat2'], active: ['drop0', 'nod0', 'drop1', 'nod1', 'drop2'], recovery: ['drop2', 'nod0', 'relax', 'idle1'] },
    forwardS: { startup: ['grab0'], active: ['grab1'], recovery: ['grab1', 'grabMiss', 'wipe', 'dust', 'idle1'], hit: ['throw', 'slam', 'wipe', 'dust'], hold: SETS.map(([pose]) => pose), victim: SETS.map(([, x, y, angle]) => ({ x, y, angle })) },
    upS: { startup: ['pull0', 'pull1'], active: ['pull2'], recovery: ['pull3', 'pull4', 'pull4', 'pull5', 'pull6'] },
    extra: { startup: ['chin0', 'chin1'], active: ['chin2', 'chin3'], recovery: ['chin3', 'chin4', 'chin5', 'chin6', 'chin7', 'chin7', 'idle1'] },
    support: { startup: ['grind0', 'grind1'], active: ['grind2'], recovery: ['grind2', 'grind3'] },
    transform: { startup: ['ascend0', 'ascend1'], active: ['ascend2'], recovery: ['ascend2', 'ascend3', 'ascend3', 'ascend4', 'ascend5', 'ascend6', 'ascend7'] },
    downS: { startup: ['sigma0'], active: { poses: ['sigma1', 'sigma2'], each: 6 }, recovery: ['sigma5', 'idle1'], hit: ['catch1', 'catch2', 'glasses', 'cool', 'cool2'] },
    throwJ: { startup: ['reach0'], active: ['reach1'], recovery: ['reach1', 'grabMiss', 'idle1'], hold: ['hug', 'scoop', 'hoist', 'hoist', 'toss'], hit: ['toss'],
      victim: [{ x: 30, y: 42, angle: 0 }, { x: 30, y: 62, angle: -20 }, { x: 8, y: 116, angle: -80 }, { x: 8, y: 118, angle: -84 }, { x: 38, y: 108, angle: 40 }] },
    burst: { startup: ['burst0'], active: ['burst1'], recovery: ['burst2', 'statue', 'idle1'] },
    airS: { startup: ['chair0'], active: ['chair1'], recovery: ['chair2', 'chair3', 'chair4'] },
    ult: { startup: ['turn0'], active: ['cutA', 'turnA', 'cutB', 'turnB', 'cutC', 'windY', 'windX', 'windX', 'cutX', 'cutX', 'cutX'], recovery: ['cutX', 'smirk', 'glasses', 'cool', 'idle1'] },
    // lao ở 26 khung đầu của phần ra đòn (13 ô), chạm đất là sang ô thứ 14
    airUlt: { startup: ['meteor0', 'meteor1', 'meteor2', 'meteor3'], active: [...Array.from({ length: 13 }, (_, i) => (i < 4 ? 'meteor4' : 'meteor5')), 'crash', 'crash', 'crash'], recovery: ['crash2', 'crash3', 'up4', 'wipe', 'dust', 'idle1'] },
    super: { startup: ['mode0'], active: ['mode1'], recovery: ['mode1', 'grabMiss', 'stop', 'idle1'], hit: ['toss', 'dust'] },
  },
};

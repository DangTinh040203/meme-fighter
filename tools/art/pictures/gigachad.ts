import { characters } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import type { Vec } from '../rig.ts';
import { pic, pictureRig, strike } from './art.ts';
import type { Cuts, PictureSource } from './art.ts';
import data from './gigachad.cuts.json' with { type: 'json' };

export const cuts: Cuts = data;
const hit = (m: MoveId, art: string, move: Vec = [0, 0], rot = 0, scale: number | Vec = 1, most?: number) => strike(cuts, characters.gigachad, m, pic(art, move, rot, scale), most);
/** Một vòng hai bước chân, 24 khung ở tốc độ của Respectfully, No: gót chạm, bàn chân áp sàn, chân sau vượt lên, rồi đổi chân. */
const WALK = ['walk3', 'walk0', 'walk1', 'walk2', 'walk2', 'walk7', 'walk4', 'walk5', 'walk6', 'walk6'];
/** Wall Delivery: ôm trước ngực mà chạy. */
const CARRY: readonly (readonly [pose: string, x: number, y: number, angle: number])[] = [
  ['carry1', 30, 46, 10], ['haul0', 30, 52, 24], ['haul1', 30, 50, 30], ['haul2', 30, 54, 36], ['haul3', 32, 57, 40], ['haul4', 30, 53, 34], ['haul5', 30, 50, 30], ['haul6', 30, 54, 36], ['haul7', 32, 57, 40], ['haul0', 30, 52, 34], ['haul1', 30, 50, 30], ['carry1', 34, 44, 60],
];
export const source: PictureSource = {
  rig: pictureRig(cuts),
  poses: {
    idle1: pic('idle'),
    ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [`run${i}`, pic(`run_${i}`)])), dash1: pic('dash_0', [4, 0], 3, [1.05, 0.98]), rise: pic('jump_1', [0, 0], 8), swoop: pic('dive_2', [0, -14], 42),
    crouch: pic('jump_0'), jump1: pic('jump_1'), jump2: pic('jump_2'), jump3: pic('jump_3', [0, -8]), jump4: pic('jump_4', [0, -4]), jumpDown: pic('jump_5'),
    guard: pic('guard_1', [-2, 0]), guard2: pic('guard_1', [-2, 0], -1, [1.015, 0.985]), guardLow: pic('guard_2', [-5, 0]), brace: pic('brace_5', [-6, 0]), hurt: pic('ouch_4', [-4, 0]), hurt1: pic('ouch_5', [-6, 0]), hurt2: pic('ouch_6', [-5, 0]), hurt3: pic('hurt_0', [-3, 0], -4), hurt4: pic('ouch_7', [-1, 0]), dizzy1: pic('dizzy_0', [-2, 0], -5), dizzy2: pic('dizzy_1', [2, 0], 4),
    fall0: pic('fly_0', [0, -4]), fall1: pic('fly_1', [0, -14]), fall2: pic('fly_2', [0, -10]), fall3: pic('fly_3', [0, -6]), bump: pic('fly_4'), lie: pic('fly_5'), up0: pic('up_0'), up1: pic('up_1'), up2: pic('up_2'), up3: pic('up_3'), knee: pic('rise_0', [-2, 0]), wiping: pic('rise_1', [-2, 0]), up4: pic('up_4'), held: pic('held', [0, 0], -4), ko: pic('fly_6'),
    win0: pic('win_0'), win1: pic('win_1'), win2: pic('win_2'), win3: pic('win_3'), win5: pic('win_5'), win6: pic('win_6'), win7: pic('win_7'), win8: pic('win_8'), dust: pic('dust'), wipe: pic('grab_7'),
    // J: một ngón tay, một đấm, ưỡn ngực, hai búa
    finger0: pic('finger_0', [-3, 0], -2), finger1: pic('flick_1', [-2, 0]), finger2: hit('j1', 'jab_1'), finger3: hit('j1', 'finger_2'), finger4: hit('j1', 'jab_2'), blow: pic('jab_3', [8, 0]),
    punch0: pic('punch_0', [-3, 0], -3), punch1: pic('jab_5', [8, 0]), punch2: hit('j2', 'punch_2'), punch3: hit('j2', 'jab_6'), punch4: pic('jab_7', [12, 0]), punch5: pic('punch_3', [4, 0]),
    chest0: pic('chest_0', [-6, 0]), ram0: pic('ram_0', [-3, 0]), ram1: pic('ram_1', [8, 0]), ram2: hit('j3', 'ram_2', [0, 2], 0, 1.04, 26), ram3: pic('ram_3', [20, 0]), chest4: pic('chest_4', [8, 0]),
    hammer0: pic('hammer_0', [-2, 0]), hammer1: pic('hammer_1', [-4, 0]), hammer3: pic('hammer_3', [6, 0]), hammer4: hit('j4', 'hammer_4', [0, 0], 4, 1, 26), hammer2: pic('hammer_2', [10, 0]), hammer5: pic('hammer_5', [30, 0], 0, 1.06), hammer6: pic('hammer_6', [26, 0]), hammer7: pic('hammer_7', [14, 0]),
    // các đòn thường còn lại
    comb0: pic('comb_0', [-8, 0], -4), comb1: pic('comb_1'), comb2: pic('comb_2', [4, 0]), comb3: hit('dashJ', 'comb_3', [0, 0], 4, 1.04, 20), comb4: pic('comb_4', [6, 0]), stop: pic('stop', [8, 0]),
    curl0: pic('heave_0', [-2, 0]), curl1: pic('curl_1', [2, 0]), curl2: pic('heave_1', [6, 0]), curl7: pic('curl_2', [12, 0]), curl3: hit('launch', 'heave_2', [0, 0], 0, 1, 24), curl4: pic('heave_3', [12, 0]), curl5: pic('curl_5', [2, 0]), curl6: pic('curl_6'),
    lounge0: pic('air_0', [0, -6]), lounge1: pic('air_1', [2, -14]), lounge2: hit('airJ', 'air_2', [0, -16]), lounge3: pic('air_3', [0, -4]), dunk0: pic('air_4', [-4, 0], -8), dunk1: pic('air_5', [-2, 0], -4), dunk2: hit('airJ2', 'air_6', [0, -6], 0, 1.05), dunk3: pic('air_7'),
    // Floor Is Weak: co gối rồi dậm xuống
    beat1: pic('stomp_1'), beat2: pic('quake_4', [0, 0], -2), beat3: pic('quake_5', [2, 0], 2), drop0: pic('quake_6', [2, 0], 0, 1.03), drop1: pic('stomp_3', [2, 0]), drop2: pic('quake_7', [1, 0]), nod0: pic('stomp_6'),
    burst0: pic('burst_0'), burst1: pic('burst_1', [0, 0], 0, 1.12), burst2: pic('burst_1', [0, 0], 0, [1.06, 0.92]), statue: pic('pose_7', [0, 0], 0, 1.03),
    // Loading... Punch: gồng (lặp khi giữ nút) rồi một cú thẳng
    load0: pic('load_0'), load1: pic('load_1', [-2, 0]), load2: pic('load_2', [-4, 0]), load3: pic('load_3', [-4, 0], 0, 1.03), load5: hit('neutralS', 'load_5'), load4: pic('jab_5', [4, 0]), load6: pic('load_6', [12, 0]), load8: pic('jab_6', [14, 0]), load9: pic('jab_7', [10, 0]), load7: pic('load_7', [3, 0]),
    // Wall Delivery: lao vào ôm, bế chạy, quật
    carry0: hit('forwardS', 'carry_0', [0, 0], 0, 1, 30), carry1: pic('carry_1'), ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [`haul${i}`, pic(`haul_${i}`)])), slam: hit('forwardS', 'carry_6', [0, 0], 0, 1, 14), press: hit('forwardS', 'smash_6', [0, 0], 0, 1, 14), clap: pic('smash_7', [4, 0]), dusting: pic('carry_7'),
    // Catch Of The Day: nhảy vọt lên chụp, quật xuống
    catch0: pic('catch_0'), catch1: pic('catch_1'), catch2: pic('catch_2'), catch3: pic('catch_3'), catch4: pic('catch_4', [6, 0]), catch5: pic('catch_5'), catch6: pic('catch_6'), arch: pic('loft_2', [-4, 0]), miss: pic('loft_3'), swing: pic('smash_3', [2, 0]), pound: pic('smash_4', [6, 0]),
    // Respectfully, No: đi bộ tới, đặt một ngón tay lên trán rồi búng
    tap0: pic('tap_0'), tap1: hit('ult', 'finger_2', [0, 0], 0, 1, 26), tap2: hit('ult', 'tap_2', [0, 0], 0, 1, 26), tap3: pic('tap_3', [6, 0]),
    ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [`walk${i}`, pic(`stride_${i}`)])), raise: pic('slap_3'), windup: pic('slap_4', [-4, 0]), swat: pic('slap_5', [10, 0]), slapping: hit('ult', 'slap_6', [0, 0], 3, 1.04, 30), slapped: pic('slap_6', [10, 0]), lookaway: pic('slap_7', [6, 0]),
    // ném thường và Gigachad Mode
    grabMiss: pic('grab_1', [14, 0], 4, [1.02, 0.97]),
    hug: pic('grab_2'),
    reach0: pic('grab_0', [-2, 0], 2), reach1: hit('throwJ', 'grab_1', [0, 0], 0, [0.9, 1], 24), scoop: pic('grab_5', [2, 0]), hoist: pic('grab_3'), toss: pic('grab_6', [6, 0], -3),
    // Gravity of the Jawline
    pull0: pic('pull_0'), pull1: pic('pull_1', [3, 0]), pull2: pic('pull_2', [2, 0], 0, 1.03), pull3: pic('pull_3', [-3, 0], -5), pull4: pic('pull_4', [-4, 0], -3), pull5: pic('pull_5'), pull6: pic('pull_6'),
    // Sigma Stance
    sigma0: pic('sigma_0'), sigma1: pic('sigma_1'), sigma2: pic('sigma_2', [0, 0], -1, 1.01), sigma5: pic('sigma_5'), counter1: pic('sigma_3', [4, 0], 2, 1.03), counter2: pic('sigma_6', [8, 0], 3, 1.03), glasses: pic('sigma_7'), cool: pic('sigma_8'), cool2: pic('sigma_11'),
    // Sigma Meteor
    meteor0: pic('jump_1', [0, -2]), meteor1: pic('dive_0', [0, -4]), meteor2: pic('dive_0', [0, -8], 0, 1.05), meteor3: pic('dive_1', [0, -12]), meteor4: pic('dive_2', [-26, -46], 66), meteor5: pic('dive_2', [-26, -46], 70, 1.06), crash: pic('dive_3', [6, 0], 0, 1.08), crash2: pic('dive_3', [4, 0]), crash3: pic('dive_3', [2, 0], 0, [1, 1.03]),
    // Sigma Grindset, Ascended, Gigachad Mode
    ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [`ascend${i}`, pic(`ascend_${i}`, [0, 0], 0, 1 + 0.02 * Math.min(4, i))])),
    grind0: pic('grind_1'), grind1: pic('grind_3'), grind2: pic('grind_6', [0, 0], 0, 1.06), grind3: pic('grind_7'), mode0: pic('pose_4', [0, 0], 0, 1.04), mode1: hit('super', 'grab_1', [0, 0], 2, 1.06, 26),
  },
  actions: {
    idle: ['idle1'], run: { poses: ['run0', 'run1', 'run2', 'run3', 'run4', 'run5', 'run6', 'run7'], each: 3 }, dash: ['dash1', 'rise', 'swoop'], dizzy: { poses: ['dizzy1', 'dizzy2'], each: 14 },
    guard: { poses: ['guard', 'guard2'], each: 16 }, prejump: ['crouch'], jump: ['jump1', 'jump2', 'jump3', 'jump4', 'jumpDown'], hitstun: ['hurt', 'hurt1', 'hurt2', 'hurt2', 'hurt3', 'hurt4', 'hurt4'], blockstun: ['brace', 'guardLow', 'guardLow', 'guardLow'], falling: ['fall0', 'fall1', 'fall2', 'fall3'],
    knockdown: ['bump', 'lie', 'lie', 'up0', 'up1', 'up2', 'up3', 'knee', 'wiping', 'up4'], grabbed: ['held'], ko: ['ko'], win: { poses: ['win0', 'win6', 'win1', 'win7', 'win2', 'win3', 'win8', 'win5'], each: 18 },
  },
  moves: {
    j1: { startup: ['finger0', 'finger1'], active: ['finger2', 'finger3'], recovery: ['finger4', 'blow', 'idle1'] },
    j2: { startup: ['punch0', 'punch1'], active: ['punch2'], recovery: ['punch3', 'punch4', 'punch5', 'idle1'] },
    j3: { startup: ['chest0', 'ram0', 'ram1'], active: ['ram2'], recovery: ['ram2', 'ram3', 'chest4', 'idle1'] },
    j4: { startup: ['hammer0', 'hammer1', 'hammer3'], active: ['hammer4', 'hammer2', 'hammer2', 'hammer5', 'hammer5'], recovery: ['hammer5', 'hammer6', 'hammer7', 'idle1'] },
    dashJ: { startup: ['comb0', 'comb1', 'comb2'], active: ['comb3'], recovery: ['comb3', 'stop', 'comb4', 'idle1'] },
    launch: { startup: ['curl0', 'curl1', 'curl2', 'curl7'], active: ['curl3'], recovery: ['curl3', 'curl4', 'curl5', 'curl6', 'idle1'] },
    sweep: { startup: ['beat1', 'beat2', 'beat3'], active: ['drop0'], recovery: ['drop0', 'drop1', 'drop2', 'nod0', 'idle1'] },
    airJ: { startup: ['lounge0', 'lounge1'], active: ['lounge2'], recovery: ['lounge2', 'lounge3', 'jumpDown'] }, airJ2: { startup: ['dunk0', 'dunk1'], active: ['dunk2'], recovery: ['dunk2', 'dunk3', 'jumpDown'] },
    // gồng đứng ở khung 12, hai khung cuối mới xoay hông tung ra
    neutralS: { startup: ['load0', 'load0', 'load0', 'load1', 'load1', 'load1', 'load1', 'load2', 'load2', 'load2', 'load2', 'load2', 'load4', 'load4'], charging: { poses: ['load2', 'load3'], each: 7 }, active: ['load5'], recovery: ['load5', 'load6', 'load8', 'load9', 'load7', 'idle1'] },
    forwardS: { startup: ['reach0'], active: ['carry0'], recovery: ['carry0', 'grabMiss', 'idle1'], hit: ['slam', 'press', 'clap', 'dusting', 'idle1'], hold: CARRY.map(([pose]) => pose), victim: CARRY.map(([, x, y, angle]) => ({ x, y, angle })) },
    upS: { startup: ['crouch', 'catch0'], active: ['carry0', 'catch1', 'catch2'], recovery: ['miss', 'catch5', 'idle1'], hit: ['pound', 'catch6', 'idle1'], hold: ['catch2', 'arch', 'arch', 'swing', 'pound'],
      victim: [{ x: 8, y: 122, angle: 90 }, { x: -8, y: 122, angle: 76 }, { x: -10, y: 120, angle: 72 }, { x: 40, y: 72, angle: 138 }, { x: 46, y: 22, angle: 180 }] },
    extra: { startup: ['pull0', 'pull1'], active: ['pull2'], recovery: ['pull3', 'pull4', 'pull4', 'pull5', 'pull6'] },
    support: { startup: ['grind0', 'grind1'], active: ['grind2'], recovery: ['grind2', 'grind3'] },
    transform: { startup: ['ascend0', 'ascend1'], active: ['ascend2'], recovery: ['ascend2', 'ascend3', 'ascend3', 'ascend4', 'ascend5', 'ascend6', 'ascend7'] },
    // khí nổ ở khung 7: gồng bung ra rồi mới khoanh tay chờ
    downS: { startup: ['sigma0', 'burst0'], active: ['burst1', 'burst1', 'burst2', 'sigma1', 'sigma1', 'sigma2', 'sigma2', 'sigma1', 'sigma1'], recovery: ['sigma5', 'idle1'], hit: ['counter1', 'counter2', 'glasses', 'cool', 'cool2'] },
    throwJ: { startup: ['reach0'], active: ['reach1'], recovery: ['reach1', 'grabMiss', 'idle1'], hold: ['hug', 'scoop', 'hoist', 'hoist', 'toss'], hit: ['toss'],
      victim: [{ x: 30, y: 42, angle: 0 }, { x: 30, y: 62, angle: -20 }, { x: 8, y: 116, angle: -80 }, { x: 8, y: 118, angle: -84 }, { x: 38, y: 108, angle: 40 }] },
    burst: { startup: ['burst0'], active: ['burst1'], recovery: ['burst2', 'statue', 'idle1'] },
    // rơi ở 23 ô đầu của phần ra đòn, chạm đất thì sim nhảy tới khung 33: sang dáng đáp
    airS: { startup: ['meteor0', 'arch'], active: [...Array.from({ length: 24 }, (_, i) => (i < 6 ? 'swing' : 'catch3')), ...Array.from({ length: 5 }, () => 'catch4')], recovery: ['catch4', 'pound', 'catch5', 'idle1'] },
    // đi bộ 40 khung (mỗi mục 2 khung), đưa ngón tay lên trán ở khung 49, giữ yên, búng ở khung 73
    ult: { startup: [...WALK, ...WALK, 'tap0', 'tap0', 'tap1', 'tap1'], active: ['tap1', 'tap1', 'tap1', 'tap1', 'tap2'], recovery: ['tap2', 'tap2', 'tap3', 'tap3', 'dusting', 'idle1'] },
    // lao ở 26 khung đầu của phần ra đòn (13 ô), chạm đất là sang ô thứ 14
    airUlt: { startup: ['meteor0', 'meteor1', 'meteor2', 'meteor3'], active: [...Array.from({ length: 13 }, (_, i) => (i < 4 ? 'meteor4' : 'meteor5')), 'crash', 'crash', 'crash'], recovery: ['crash2', 'crash3', 'up4', 'wipe', 'dust', 'idle1'] },
    super: { startup: ['mode0'], active: ['mode1'], recovery: ['mode1', 'grabMiss', 'stop', 'idle1'], hit: ['toss', 'dust'] },
  },
};

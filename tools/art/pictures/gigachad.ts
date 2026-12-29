import { characters } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import type { Vec } from '../rig.ts';
import { pic, sequence, strike } from './art.ts';
import type { Cuts, PictureSource } from './art.ts';
import data from './gigachad.cuts.json' with { type: 'json' };

export const cuts: Cuts = data;
const hit = (m: MoveId, art: string, move: Vec = [0, 0], rot = 0, scale: number | Vec = 1, most?: number) => strike(cuts, characters.gigachad, m, pic(art, move, rot, scale), most);
const six = <K extends string>(m: MoveId, art: K, frames: readonly number[], peak: number, most?: number) => sequence(cuts, characters.gigachad, m, art, frames, peak, most);
/**
 * ===== TRANH CỦA TUYỆT CHIÊU TRÊN KHÔNG (airUlt) =====
 * Đang dùng tạm tranh có sẵn. Khi đã có `air_0`..`air_5` thì chỉ cần sửa đúng bảng này:
 * thay bằng 0: ['air_0'], 1: ['air_1'], ... 5: ['air_5'], bỏ các số dời, nghiêng đi kèm (chúng chỉ để nắn tranh tạm).
 * Mỗi dòng: [tên tranh, dời, nghiêng, giãn].
 */
const AIR: readonly (readonly [art: string, move?: Vec, rot?: number, scale?: number | Vec])[] = [
  ['jump_1', [0, 0], -4], // 0 bật lên
  ['jump_3', [0, 0], 0, 1.06], // 1 lơ lửng, gồng hai tay
  ['jump_0', [0, -14], 14, [1, 0.88]], // 2 co tròn người
  ['push_3', [-18, -44], 48], // 3 lao xuống, nắm đấm đi trước
  ['push_3', [-18, -44], 54, 1.04], // 4 giữ thế lao
  ['jump_4'], // 5 rơi xuống
];
/** tranh thứ `i` của chuỗi, nắn thêm một chút cho các khung khác nhau */
const air = (i: number, move: Vec = [0, 0], rot = 0) => { const [art, at = [0, 0], turn = 0, scale = 1] = AIR[i]!; return pic(art, [at[0] + move[0], at[1] + move[1]], turn + rot, scale); };
export const source: PictureSource = {
  rig: { ink: '', line: 0, picture: true, limbs: {}, parts: { body: { at: [0, 0], z: 0, art: Object.fromEntries(Object.keys(cuts).map((k) => [k, { shape: '' }])) } } },
  poses: {
    idle1: pic('idle'), idle2: pic('idle', [0, 0], 1, [1.025, 0.975]), idleM: pic('idle', [0, 0], -0.5, [1.01, 1]),
    run0: pic('run_0', [0, -2]), run1: pic('run_1'), run2: pic('run_2', [0, -2]), run4: pic('run_4', [0, -2]), run5: pic('run_5'), run6: pic('run_6', [0, -1]), dash1: pic('comb', [4, 0], 9, [1.06, 0.98]), dive: pic('dunk', [0, 0], 18),
    crouch: pic('jump_0'), jumpUp: pic('jump_1', [0, 0], -3), jump2: pic('jump_2'), jump3: pic('jump_3'), jumpDown: pic('jump_4'),
    guard: pic('guard_3', [-2, 0]), guard2: pic('guard_2', [-2, 0]), guardLow: pic('guard_4', [-6, 0], -5), hurt: pic('hurt_2', [-3, 0]), hurt1: pic('hurt_1', [-4, 0]), hurt3: pic('hurt_3', [-4, 0]), dizzy1: pic('dizzy', [-2, 0], -6), dizzy2: pic('dizzy', [2, 0], 6),
    fall1: pic('fly_1', [0, -6], -6), fall2: pic('fly_2', [0, -8]), fall3: pic('fly_3', [0, -8]), fall4: pic('fly_4', [0, -6]), down: pic('fly_5'), lie: pic('up_0'), up1: pic('up_1'), up2: pic('up_2'), up3: pic('up_3'), up4: pic('up_4'), up5: pic('up_5'), held: pic('fall', [0, 0], -4), ko: pic('up_0', [0, 0], 0, [1.04, 0.94]), win1: pic('win_0'), win2: pic('win_1'), win4: pic('win_4'), win5: pic('win_5'), win6: pic('win_7'),
    // đòn thường
    ...six('j1', 'finger', [0, 1, 3, 4, 5], 3),
    flexS0: pic('stance', [-6, 0], -9), ...six('j2', 'punch', [0, 1, 3, 4, 5], 3),
    ...six('j3', 'chest', [0, 1, 2, 3, 4, 5], 3, 26),
    ...six('j4', 'hammer', [0, 1, 2, 3, 4, 5], 3, 26), hammerSat: pic('hammer', [6, 0], 5, [1.08, 0.95]), dust: pic('dust'),
    comb0: pic('comb', [-10, 0], -10), comb1: hit('dashJ', 'comb', [0, 0], 10, 1.05), comb2: pic('comb', [2, 0], 0),
    ...six('launch', 'curl', [0, 1, 2, 3, 4, 5], 3),
    ...six('sweep', 'push', [0, 1, 2, 3, 4, 5], 3, 24),
    lounge0: pic('sit', [0, -4], -14), lounge1: hit('airJ', 'lounge', [0, -6]), dunk0: pic('dunk', [-4, -4], -26), dunk1: hit('airJ2', 'dunk', [0, 0], 30, 1.05), dunk2: pic('dunk', [0, 0], 38),
    // chiêu
    flex0: pic('crouch', [0, 0], 0, [1.1, 0.88]), flex1: pic('side', [0, 0], -4), drop1: pic('flex', [0, -2], 0, 1.14), drop2: pic('flex', [0, 0], 0, [1.12, 1.02]), drop3: pic('back', [0, 0], 0, 1.1),
    grab0: pic('stance', [-8, 0], -12), grab1: hit('forwardS', 'grab', [0, 0], 0, 1, 30), grabMiss: pic('grab', [0, 0], 8), grabJ: hit('throwJ', 'grab', [0, 0], -4, [0.86, 1], 24),
    hug: pic('curl', [2, 0], 3), lift01: pic('lift', [0, 0], 0, [1.08, 0.88]), lift: pic('lift', [0, 0], 0, [0.97, 1.05]), repDown: pic('lift', [0, 0], 0, [1.1, 0.84]), heave: pic('lift', [-6, 0], -16, 1.03), slam: pic('hammer', [6, 0], 8, 1.08), carry: pic('lift', [0, 0], -4), toss: pic('punch', [6, 0], 12, 1.04),
    ...six('upS', 'chin', [0, 1, 2, 3, 4, 5], 2, 24),
    sigma0: pic('idle', [-2, 0], -4), sigma1: pic('sigma'), sigma2: pic('sigma', [0, 0], -1.5, [1.015, 1.02]), sigma3: pic('sigma', [0, 0], 2), sigmaHit: pic('big', [8, 0], 2, 1.05), shade: pic('shades'), shade2: pic('shades', [0, 0], -3, 1.02),
    nah1: pic('sigma', [0, 0], -3, 1.08), sit0: pic('jump', [0, -4], -8), sit1: pic('sit', [0, 0], 0, [1.08, 1.04]), land: pic('sit', [0, 0], 0, [1.12, 0.88]),
    // JAWLINE SLASH
    turn0: pic('coil', [-8, 0], -8), cutA: hit('ult', 'slash', [0, 0], 4, 1.03), turnA: pic('coil', [0, 0], 0), cutB: hit('ult', 'slash', [0, 0], -10, 1.08), windX: pic('coil', [-12, 0], -14, 1.08), cutX: pic('slash', [14, 0], 12, 1.2), smirk1: pic('slash_4', [8, 0]), smirk2: pic('slash_5', [3, 0]), cool: pic('shades', [0, 0], 0),
    // SIGMA METEOR
    air0: air(0), air1: air(1), air1b: air(1, [0, -2], 2), air2: air(2), meteor1: air(3), meteor2: air(4), crash: pic('hammer_3', [4, 0], 4, [1.1, 0.96]), crash2: pic('hammer_3', [2, 0], 0),
    mode1: hit('super', 'grab', [0, 0], 4, 1.08, 26),
  },
  actions: {
    idle: { poses: ['idle1', 'idleM', 'idle2', 'idleM'], each: 13 }, run: { poses: ['run0', 'run1', 'run2', 'run4', 'run5', 'run6'], each: 4 }, dash: ['dash1', 'jumpUp', 'dive'], dizzy: { poses: ['dizzy1', 'dizzy2'], each: 12 },
    guard: { poses: ['guard', 'guard2'], each: 16 }, prejump: ['crouch'], jump: ['jumpUp', 'jump2', 'jump3', 'jumpDown'], hitstun: ['hurt', 'hurt1', 'hurt3'], blockstun: ['guardLow'], falling: ['fall1', 'fall2', 'fall3', 'fall4'], knockdown: ['down', 'down', 'lie', 'up1', 'up2', 'up3', 'up4', 'up5'], grabbed: ['held'], ko: ['ko'], win: { poses: ['win1', 'win2', 'win4', 'win5', 'win6'], each: 18 },
  },
  moves: {
    j1: { startup: ['finger0', 'finger1'], active: ['finger3'], recovery: ['finger3', 'finger4', 'finger5', 'idle1'] },
    j2: { startup: ['punch0', 'punch1'], active: ['punch3'], recovery: ['punch4', 'punch5', 'idle1'] },
    j3: { startup: ['chest0', 'chest1', 'chest2'], active: ['chest3'], recovery: ['chest3', 'chest4', 'chest5', 'idle1'] },
    j4: { startup: ['hammer0', 'hammer1', 'hammer2'], active: ['hammer3'], recovery: ['hammer4', 'hammer5', 'dust', 'idle1'] },
    dashJ: { startup: ['comb0'], active: ['comb1'], recovery: ['comb1', 'comb2', 'idle1'] },
    launch: { startup: ['curl0', 'curl1', 'curl2'], active: ['curl3'], recovery: ['curl3', 'curl4', 'curl5', 'idle1'] },
    sweep: { startup: ['push0', 'push1', 'push2'], active: ['push3'], recovery: ['push3', 'push4', 'push5', 'crouch'] },
    airJ: { startup: ['lounge0'], active: ['lounge1'], recovery: ['lounge1', 'lounge0', 'jumpDown'] }, airJ2: { startup: ['dunk0'], active: ['dunk1'], recovery: ['dunk1', 'dunk2', 'jumpDown'] },
    neutralS: { startup: ['flex0', 'flex1'], active: ['drop1', 'drop2', 'drop3', 'drop2', 'drop1'], recovery: ['drop2', 'flex1', 'idle1'] },
    forwardS: { startup: ['grab0'], active: ['grab1'], recovery: ['grab1', 'grabMiss', 'dust', 'dust', 'idle1'], hit: ['slam', 'hammerSat', 'dust', 'dust'],
      hold: ['hug', 'hug', 'hug', 'lift01', 'lift01', 'lift', 'lift', 'repDown', 'repDown', 'repDown', 'lift01', 'lift', 'lift', 'lift01', 'repDown', 'lift01', 'lift', 'lift', 'repDown', 'repDown', 'lift', 'lift', 'heave', 'heave', 'slam', 'slam'], 
      victim: ([[30, 38, 0], [28, 42, 15], [24, 52, 35], [18, 80, 60], [10, 104, 82], [3, 126, 90], [3, 122, 90], [3, 110, 90], [3, 99, 90], [3, 97, 90], [3, 110, 90], [3, 127, 90], [3, 122, 90], [3, 110, 90], [3, 97, 90], [3, 110, 90], [3, 128, 90], [3, 122, 90], [3, 110, 90], [3, 112, 90], [3, 130, 90], [3, 123, 90], [-22, 114, 62], [-26, 110, 52], [40, 92, 140], [46, 32, 180]] as const).map(([x, y, angle]) => ({ x, y, angle })) },
    upS: { startup: ['chin0', 'chin1'], active: ['chin2'], recovery: ['chin3', 'chin4', 'chin5', 'idle1'] },
    downS: { startup: ['sigma0'], active: { poses: ['sigma1', 'sigma2'], each: 6 }, recovery: ['sigma3'], hit: ['sigmaHit', 'sigmaHit', 'shade', 'shade2', 'shade2'] },
    throwJ: { startup: ['flexS0'], active: ['grabJ'], recovery: ['grabJ', 'grabMiss'], hold: ['hug', 'carry', 'lift', 'carry', 'toss'], hit: ['toss'], 
      victim: [{ x: 32, y: 42, angle: 0 }, { x: 38, y: 58, angle: -8 }, { x: 38, y: 62, angle: 8 }, { x: 38, y: 58, angle: -4 }, { x: 36, y: 108, angle: 50 }] },
    burst: { startup: ['flex0'], active: ['nah1'], recovery: ['nah1', 'sigma3', 'idle1'] },
    airS: { startup: ['sit0'], active: ['sit1'], recovery: ['land', 'land', 'crouch'] },
    ult: { startup: ['turn0'], active: ['cutA', 'turnA', 'cutB', 'turnA', 'cutA', 'windX', 'windX', 'windX', 'cutX', 'cutX', 'cutX'], recovery: ['cutX', 'smirk1', 'smirk2', 'cool', 'idle1'] },
    // lao ở 26 khung đầu của phần ra đòn (13 ô), chạm đất là sang ô thứ 14
    airUlt: { startup: ['air0', 'air1', 'air1b', 'air2'], active: [...Array.from({ length: 13 }, (_, i) => (i < 3 ? 'meteor1' : 'meteor2')), 'crash', 'crash', 'crash'], recovery: ['crash', 'crash2', 'up3', 'dust', 'dust', 'idle1'] },
    super: { startup: ['nah1'], active: ['mode1'], recovery: ['mode1', 'grabMiss', 'comb2', 'idle1'], hit: ['toss', 'dust'] },
  },
};

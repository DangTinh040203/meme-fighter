import { characters } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import type { Pose, Vec } from '../rig.ts';
import { pic, sequence, strike } from './art.ts';
import type { Cuts, PictureSource } from './art.ts';
import data from './doge.cuts.json' with { type: 'json' };

export const cuts: Cuts = data;
const hit = (m: MoveId, art: string, move: Vec = [0, 0], rot = 0, scale: number | Vec = 1, most?: number) => strike(cuts, characters.doge, m, pic(art, move, rot, scale), most);
const six = <K extends string>(m: MoveId, art: K, frames: readonly number[], peak: number, most?: number) => sequence(cuts, characters.doge, m, art, frames, peak, most);
/**
 * ===== TRANH CỦA TUYỆT CHIÊU TRÊN KHÔNG (airUlt) =====
 * Mỗi dòng: [tên tranh, dời, nghiêng, giãn].
 */
const AIR: readonly (readonly [art: string, move?: Vec, rot?: number, scale?: number | Vec])[] = [
  ['air_0'], // 0 bật lên
  ['air_1'], // 1 lơ lửng, vênh mặt
  ['air_2'], // 2 giơ hai tay, hú gọi xương
  ['air_3', [0, 0], 14], // 3 chỉ chéo xuống
  ['air_4', [0, 0], 12], // 4 giữ thế chỉ
  ['air_5'], // 5 rơi xuống
];
/** tranh thứ `i` của chuỗi, nắn thêm một chút cho các khung khác nhau */
const air = (i: number, move: Vec = [0, 0], rot = 0) => { const [art, at = [0, 0], turn = 0, scale = 1] = AIR[i]!; return pic(art, [at[0] + move[0], at[1] + move[1]], turn + rot, scale); };
/** cả chuỗi vẽ sẵn, giữ nguyên hình; `lift`: khung nào đang nhún thì nhấc khỏi sàn */
const all = <K extends string>(art: K, frames: readonly number[], lift: Readonly<Record<number, Vec>> = {}) => Object.fromEntries(frames.map((i) => [`${art}${i}`, pic(`${art}_${i}`, lift[i])])) as Record<`${K}${number}`, Pose>;
/** cùng một dáng trong `n` ô liền nhau: để đặt dáng đúng khung khi mỗi ô là 2 khung */
const hold = <K extends string>(pose: K, n: number): K[] => Array.from({ length: n }, () => pose);
export const source: PictureSource = {
  rig: { ink: '', line: 0, picture: true, limbs: {}, parts: { body: { at: [0, 0], z: 0, art: Object.fromEntries(Object.keys(cuts).map((k) => [k, { shape: '' }])) } } },
  poses: {
    idle1: pic('idle'),
    // chiêu mới
    pitch0: pic('pitch_0', [-4, 0]), pitch1: pic('pitch_1', [-1, 0]), pitch2: pic('pitch_2', [4, 0]), pitch3: pic('pitch_3', [3, 0]),
    fetch0: pic('fetch_0'), fetch1: pic('fetch_1'), fetch2: hit('extra', 'fetch_2', [0, 0], 0, 1, 14), fetch3: pic('fetch_3'),
    hop0: pic('hop_0'), hop1: pic('hop_1', [0, -6]), hop2: pic('hop_2', [0, -10]), hop3: hit('j4', 'hop_3', [0, -2], 8),
    stomp0: pic('stomp_0', [0, -4]), stomp1: pic('stomp_1', [0, -2]), stomp2: pic('stomp_2', [0, 0], 0, [1.08, 0.92]), stomp3: pic('stomp_3', [0, -4]),
    plunge0: pic('dive_0'), plunge1: pic('dive_1'), plunge2: pic('dive_2', [0, -2], 6), plant: pic('dive_3'),
    slide0: pic('slide_0', [-4, 0]), slide2: pic('slide_1', [20, 0]), tackle0: pic('tackle_0', [-6, 0]), tackle1: hit('sweep', 'tackle_1', [0, 0], 0, 1, 16), tackle2: pic('tackle_2', [13, 0]), tackle3: pic('tackle_3', [6, 0]),
    run0: pic('run_0', [0, -5]), run1: pic('run_1', [0, -2]), run2: pic('run_2', [0, 0]), run3: pic('run_3', [0, 0]), run4: pic('run_4', [0, -1]), run5: pic('run_5', [0, -4]), dash1: pic('zoom', [4, -5], -3, [1.1, 0.94]), dive: pic('zoom', [0, -6], 28),
    crouch: pic('jump_0', [0, 0], 0, [1.04, 0.92]), jumpUp: pic('jump_1', [0, 0], -4), jump2: pic('jump_2'), jump3: pic('jump_3'), jumpDown: pic('jump_4'),
    guard: pic('guard_3', [-2, 0]), guard2: pic('guard_5', [-2, 0]), guardLow: pic('guard_4', [-6, 0], -6), block0: pic('block_0', [-5, 0], -5), block1: pic('block_1', [-8, 0], -4), hurt: pic('hurt_2', [-4, 0], -2), hurt3: pic('hurt_4', [-3, 0]), hit0: pic('hit_0', [-3, 0], -2), hit1: pic('hit_1', [-5, 0]), hit2: pic('hit_2', [-5, 0]), hit3: pic('hit_3', [-5, 0]), hit4: pic('hit_4', [-2, 0]), dizzy1: pic('dizzy', [-2, 0], -7), dizzy2: pic('dizzy', [2, 0], 7),
    fall0: pic('fly_0', [0, -4], -8), fall1: pic('fly_1', [0, -8]), fall2: pic('fly_2', [0, -10]), fall3: pic('fly_3', [0, -8]), fall4: pic('fly_4', [0, -6]), down: pic('fly_5'), lie: pic('lie'), getUp: pic('getUp'), floor0: pic('floor_0'), floor1: pic('floor_1'), floor2: pic('floor_2'), floor3: pic('floor_3'), floor4: pic('floor_4'), floor5: pic('floor_5'), up3: pic('up_3'), up5: pic('up_5'), held: pic('panic', [0, -4], -14), ko: pic('lie', [0, 0], 0, [1.05, 0.93]),
    win1: pic('win_0'), win2: pic('win_1', [0, -5]), win3: pic('win_2', [0, -2]), win4: pic('win_3', [0, -5]), win5: pic('win_4', [0, -3]), win6: pic('win_5'),
    // đòn thường
    boop0: pic('boop_0', [-3, 0], -4), jab0: pic('slap_1', [-2, 0], -5), boop1: hit('j1', 'boop_1'), jab1: hit('j1', 'jab'), jab2: pic('jab', [-2, 0], -4),
    ...six('j2', 'slap', [1, 2, 3, 4, 5, 6, 7], 4),
    ...six('j3', 'butt', [1, 2, 3, 4], 3),
    ...six('j5', 'bone', [0, 1, 2, 3, 4, 5], 3, 26),
    ...six('dashJ', 'kick', [0, 1, 3, 4, 5], 3), leap0: pic('leap_0', [4, -5]), leap1: hit('dashJ', 'leap_1', [0, -8]), leap2: pic('leap_2', [0, -3]), leap3: pic('leap_3', [4, 0]),
    ...six('launch', 'bowl', [0, 1, 2, 3, 5, 6], 2),
    swim0: pic('swim_0', [0, -2]), swim1: pic('swim_1', [2, -3]), swim2: hit('airJ', 'swim_2', [0, -3]), swim3: pic('swim_3', [2, -2]), ball0: pic('ball_0', [0, -10]), ball1: pic('ball_1', [2, -9], 6), ball2: pic('ball_2', [2, -2]), ball3: pic('ball_3', [2, -4]), paddle1: hit('airJ', 'paddle', [0, -4], 6), paddle2: hit('airJ', 'paddle', [0, -4], -10, [1.04, 1]), loafDown: hit('airJ2', 'loaf', [0, 4], 6, [1.12, 0.92]),
    // chiêu
    zoom3: pic('pant', [4, 0], 4),
    rocket0: pic('crouch', [0, 0], 0, [1.14, 0.78]), rocket1: pic('rocket', [0, -2], -5, [0.96, 1.08]), rocket2: pic('rocket', [0, -2], 5, [0.95, 1.1]), rocket3: pic('panic', [0, -2], 4),
    grab1: hit('throwJ', 'grab'), hug: pic('grab', [-3, 0], -6), lick1: pic('grab', [0, 0], 2, [1.03, 1]), lick2: pic('grab', [-2, 0], -9, [0.98, 1.03]), toss: pic('bowl', [0, 0], -14),
    ...all('zoomies', [0, 1, 2, 3, 4, 5, 6, 7], { 1: [0, -5], 4: [4, -6], 6: [2, -5] }), ...all('decoy', [0, 1, 2, 3, 4, 5, 6, 7], { 3: [0, -4], 4: [0, -10], 5: [0, -6] }), ...all('snack', [0, 1, 2, 3, 4, 5, 6, 7]), ...all('power', [0, 1, 2, 3, 4]),
    shake1: pic('roar', [0, 0], -6, 1.03), shake2: pic('roar', [0, 0], 6, [1.08, 0.98]),
    // GỒNG
    gong0: pic('pant', [0, 0], 6), gong1: pic('flex', [0, 0], 0, [0.8, 0.86]), gong2: pic('flex', [0, 0], 0, [1.1, 1.06]),
    punch1: hit('ult', 'mega_2', [0, 0], 2), punch2: hit('ult', 'mega_6'), punch3: hit('ult', 'mega_3', [0, 0], 4), punch4: hit('ult', 'mega_5'), punch5: hit('ult', 'upper', [0, 0], 14), call: pic('call'), mega0: pic('megaUp', [-8, 0], -24), mega1: hit('ult', 'megaHit', [0, 0], 14, 1.06), megaRest: pic('megaHit', [2, 0], 4), deflate: pic('pant', [0, 0], 0, [1.06, 0.94]),
    // BONE RAIN
    air0: air(0), air1: air(1), air2: air(2), rain1: air(3), rain2: air(4), rain3: air(3, [2, 0], 4), rainCall: air(2, [0, -3], -5), rainSlam: air(3, [4, 2], 8), rainHold: air(4, [2, 0], 5), airFall: air(5), airLand: pic('jump_5', [0, 0], 0, [1.08, 0.9]),
    leash0: pic('crouch', [-6, 0], -8), leash1: hit('super', 'grab', [0, 0], 4, [1.12, 1], 30),
  },
  actions: {
    idle: ['idle1'], run: { poses: ['run0', 'run1', 'run2', 'run3', 'run4', 'run5'], each: 3 }, dash: ['dash1', 'jumpUp', 'dive'], dizzy: { poses: ['dizzy1', 'dizzy2'], each: 12 },
    guard: { poses: ['guard', 'guard2'], each: 14 }, prejump: ['crouch'], jump: ['jumpUp', 'jump2', 'jump3', 'jumpDown'], hitstun: ['hit0', 'hurt', 'hit1', 'hit3', 'hit2', 'hurt3', 'hit4'], blockstun: ['block0', 'guardLow', 'block1', 'block0', 'guard'], falling: ['fall0', 'fall1', 'fall2', 'fall3', 'fall4'], knockdown: ['floor0', 'down', 'lie', 'lie', 'floor1', 'up3', 'floor2', 'floor3', 'floor4', 'floor5'], grabbed: ['held'], ko: ['ko'], win: { poses: ['win1', 'win2', 'win3', 'win4', 'win5', 'win6'], each: 10 },
  },
  moves: {
    j1: { startup: ['boop0', 'jab0'], active: ['boop1'], recovery: ['boop1', 'jab1', 'jab2', 'idle1'] },
    j2: { startup: ['slap1', 'slap2', 'slap3'], active: ['slap4'], recovery: ['slap5', 'slap6', 'slap7', 'idle1'] },
    j3: { startup: ['butt1', 'butt2'], active: ['butt3'], recovery: ['butt4', 'butt3', 'butt4', 'butt1', 'idle1'] },
    // nhảy cóc qua đầu: nhún, bật, lộn ngược rồi đạp xuống sau lưng
    j4: { startup: ['hop0', 'hop1', 'hop1', 'hop2', 'hop2'], active: ['hop3'], recovery: ['hop3', 'leap2', 'leap3'] },
    j5: { startup: ['bone0', 'bone1'], active: ['bone3', 'bone3', 'bone2', 'bone2', 'bone3', 'bone3'], recovery: ['bone4', 'bone5', 'bone5', 'idle1'] },
    dashJ: { startup: ['kick0', 'kick1', 'leap0'], active: ['leap1'], recovery: ['kick3', 'kick4', 'kick5', 'leap3', 'tackle3'] },
    launch: { startup: ['bowl0', 'bowl1'], active: ['bowl2'], recovery: ['bowl3', 'bowl5', 'bowl6', 'hop1'] },
    sweep: { startup: ['tackle0', 'slide0'], active: ['tackle1'], recovery: ['tackle1', 'slide2', 'tackle2', 'tackle3', 'idle1'] },
    airJ: { startup: ['swim0', 'swim1'], active: ['paddle1', 'swim2', 'paddle2'], recovery: ['swim2', 'swim3', 'jumpDown'] },
    airJ2: { startup: ['ball0', 'ball1'], active: ['loafDown'], recovery: ['loafDown', 'ball2', 'ball3', 'jumpDown'] },
    neutralS: { startup: ['pitch0', 'pitch0', 'pitch1'], active: ['pitch2'], recovery: ['pitch2', 'pitch2', 'pitch3', 'pitch3', 'up5', 'idle1'] },
    // năm lượt chạy, mỗi lượt 7 khung: quay đầu, vươn dài, rút chân
    forwardS: { startup: ['zoomies0'], active: Array.from({ length: 5 }, () => ['zoomies1', 'dash1', 'run5'] as const).flat(), recovery: ['zoomies3', 'zoomies2', 'zoomies4', 'zoomies5', 'zoomies6', 'zoomies7', 'idle1'] },
    extra: { startup: ['fetch0'], active: ['fetch2'], recovery: ['fetch2', 'fetch1', 'fetch3'] },
    // bổ nhào; khung 19 (chạm sàn) rơi vào dáng cắm mặt
    extra2: { startup: ['plunge0'], active: ['plunge1', 'plunge2', 'plunge1', 'plunge2', 'plunge1', 'plunge2', 'plunge1', 'plant', 'plant'], recovery: ['plant', 'plant', 'getUp', 'jumpDown'] },
    upS: { startup: ['rocket0'], active: { poses: ['rocket1', 'rocket2'], each: 2 }, recovery: ['rocket3', 'rocket3', 'jumpDown', 'jumpDown', 'getUp', 'idle1'] },
    downS: { startup: ['decoy0'], active: ['decoy1'], recovery: ['decoy3', 'decoy4', 'decoy5', 'decoy6', 'decoy7', 'decoy2'] },
    support: { startup: ['snack0'], active: ['snack1'], recovery: ['snack2', 'snack1', 'snack3', 'snack2', 'snack3', 'snack4', 'snack5', 'snack6', 'snack7'] },
    // từ khung 13 trở đi là hình của dạng cơ bắp (doge-form.ts)
    transform: { startup: ['power0', 'power1', 'power2', 'power3'], active: ['power4'], recovery: ['power4'] },
    throwJ: { startup: ['jab0'], active: ['grab1'], recovery: ['grab1', 'jab2', 'idle1'], hold: ['hug', 'lick1', 'lick2', 'lick1', 'lick2', 'toss'], hit: ['toss', 'win1'],
      victim: [{ x: 30, y: 38, angle: 0 }, { x: 34, y: 38, angle: 8 }, { x: 33, y: 41, angle: 14 }, { x: 34, y: 38, angle: 8 }, { x: 33, y: 41, angle: 14 }, { x: 2, y: 112, angle: 70 }] },
    burst: { startup: ['guardLow'], active: ['shake2', 'shake1'], recovery: ['shake2', 'shake1', 'shake2', 'idle1'] },
    airS: { startup: ['stomp0'], active: ['stomp1'], recovery: ['stomp2', 'stomp3', 'jumpDown'] },
    // mỗi ô 2 khung: sáu cú đấm từ khung 16, năm cú từ khung 53, lấy đà từ khung 84, gậy trúng ở khung 104
    ult: {
      startup: ['gong0', 'gong1', 'gong2'],
      active: [
        ...(['punch1', 'punch2', 'punch3', 'punch4', 'punch1', 'punch2'] as const).flatMap((p) => hold(p, 3)), 'punch5',
        ...(['punch3', 'punch4', 'punch1', 'punch2', 'punch5'] as const).flatMap((p) => hold(p, 3)), ...hold('call', 4), ...hold('mega0', 6), ...hold('mega1', 3),
      ],
      recovery: ['mega1', 'megaRest', 'megaRest', 'gong2', 'gong1', 'deflate', 'idle1'],
    },
    // mỗi ô 2 khung: sáu nhịp xương từ khung 15, gọi khúc khổng lồ từ khung 55, giáng xuống ở khung 71; chạm đất ở khung 96
    airUlt: {
      startup: ['air0', 'air1', 'air2'],
      active: [...(['rain1', 'rain2', 'rain3', 'rain2', 'rain1'] as const).flatMap((p) => hold(p, 4)), ...hold('rainCall', 6), ...hold('rainSlam', 5)],
      recovery: [...hold('rainHold', 3), ...hold('airFall', 7), ...hold('airLand', 4), ...hold('deflate', 3), ...hold('idle1', 2)],
    },
    super: { startup: ['leash0'], active: ['leash1'], recovery: ['leash1', 'zoom3', 'idle1'], hit: ['win1', 'win2'] },
  },
};

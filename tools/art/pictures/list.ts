/** Dáng nào lấy từ mảnh nào của ảnh gốc trong art-input. [ảnh, mảnh thứ mấy (đọc như đọc chữ), px ảnh gốc cho 1 px logic, tuỳ chọn] */
import type { CharacterId } from '@meme/sim';
export interface Take { flip?: true; /** chỗ hai bàn chân, tính theo bề ngang mảnh; không có thì tự tìm */ x?: number }
export type Row = readonly [sheet: string, piece: number, px: number, take?: Take];
export interface Look { poses: Readonly<Record<string, Row>>; portrait: { sheet: string; size: number; x: number; y: number } }
/** Như `seq` nhưng đánh số lại từ 0: tấm vẽ dư hình thì chọn đúng sáu mảnh. */
const six = (name: string, sheet: string, px: number, pieces: readonly number[], x?: number): Record<string, Row> => Object.fromEntries(pieces.map((p, i) => [`${name}_${i}`, x === undefined ? [sheet, p, px] : [sheet, p, px, { x }]]));
/** Chuỗi khung liên tiếp cắt từ một tấm: tên_số mảnh. */
const seq = (name: string, sheet: string, px: number, pieces: readonly number[], take: Readonly<Record<number, Take>> = {}): Record<string, Row> => Object.fromEntries(pieces.map((i) => [`${name}_${i}`, [sheet, i, px, take[i] ?? {}] as const]));
/** Gigachad bay: tấm vẽ dư một hình cuộn người nên bỏ mảnh 3; hình rơi lấy từ tấm nhảy. */
const air: Record<string, Row> = Object.fromEntries([0, 1, 2, 4, 5].map((p, i) => [`air_${i}`, ['cseq-air', p, 8.4, { x: 0.5 }]]));
export const looks: Readonly<Record<CharacterId, Look>> = {
  doge: {
    portrait: { sheet: 'doge-0', size: 0.66, x: 0.5, y: 0 },
    poses: {
      idle: ['doge-1', 0, 4.28], run1: ['doge-1', 1, 4.28, { x: 0.5 }], run2: ['doge-1', 2, 4.28, { x: 0.5 }], jump: ['doge-1', 3, 4.1], guard: ['doge-1', 4, 4.1], hurt: ['doge-1', 5, 4.28],
      fly: ['doge-2', 0, 9.2, { x: 0.5 }], dizzy: ['doge-2', 2, 9.2], win: ['doge-2', 3, 9.2], jab: ['doge-2', 4, 9.2],
      bowl: ['doge-3', 2, 9], dig: ['doge-3', 3, 9.2, { x: 0.35 }], paddle: ['doge-3', 6, 9.2, { x: 0.5 }],
      loaf: ['doge-4', 0, 9.4, { x: 0.5 }], bark: ['doge-4', 1, 8.5], zoom: ['doge-4', 2, 9.4, { x: 0.5 }], batUp: ['doge-4', 3, 8.7], batBack: ['doge-4', 4, 8.7], rocket: ['doge-4', 5, 8.8, { x: 0.5 }],
      flex: ['doge-5', 0, 7.4], punchA: ['doge-5', 1, 7.7], megaUp: ['doge-5', 4, 7.7],
      slap: ['doge-6', 1, 9.4], kick: ['doge-6', 3, 9.4, { x: 0.45 }], butt: ['doge-6', 4, 8.6, { flip: true }], grab: ['doge-6', 5, 9],
      lie: ['doge-7', 0, 9.4, { x: 0.5 }], getUp: ['doge-7', 1, 9], crouch: ['doge-7', 2, 9.4], reach: ['doge-7', 3, 9.4], fall: ['doge-7', 4, 9.2], pant: ['doge-7', 5, 9],
      ride: ['doge-8', 0, 8.4, { x: 0.45 }], flag: ['doge-8', 1, 8.4, { x: 0.25 }], roar: ['doge-8', 2, 7.9], upper: ['doge-8', 4, 7.8, { x: 0.3 }], panic: ['doge-8', 6, 8.8, { x: 0.45 }], call: ['doge-10', 3, 7.8, { x: 0.4 }],
      bonk: ['doge-9', 0, 9.4, { x: 0.24 }], bone: ['doge-9', 1, 9.4], megaHit: ['doge-9', 2, 7.8, { x: 0.3 }], punchB: ['doge-9', 3, 7.7, { x: 0.32 }], slapUp: ['doge-9', 5, 9.4],
      ...seq('run', 'dseq-run', 9.2, [0, 1, 2, 3, 4, 5], { 0: { x: 0.5 }, 1: { x: 0.5 }, 2: { x: 0.5 }, 3: { x: 0.5 }, 4: { x: 0.5 }, 5: { x: 0.5 } }),
      ...seq('slap', 'dseq-slap', 8.5, [1, 2, 3, 4, 5, 6, 7]), ...seq('bone', 'dseq-bone', 8.8, [0, 1, 2, 3, 4, 5], { 5: { x: 0.35 } }), ...seq('kick', 'dseq-kick', 9.2, [0, 1, 3, 4, 5], { 3: { x: 0.45 }, 4: { x: 0.45 }, 5: { x: 0.5 } }),
      ...seq('bowl', 'dseq-bowl', 8.7, [0, 1, 2, 3, 5, 6]), ...seq('bat', 'dseq-bat', 8.5, [0, 1, 2, 3, 4, 5]), ...seq('mega', 'mseq-punch', 7.5, [2, 3, 5, 6]),
      ...seq('butt', 'dseq-butt', 8.7, [1, 2, 3, 4], { 2: { flip: true }, 3: { flip: true }, 4: { flip: true } }), ...seq('bark', 'dseq-bark', 9.3, [0, 1, 2, 3, 4, 5]), ...seq('up', 'dseq-up', 8, [3, 4, 5, 6]),
      ...seq('air', 'dseq-air', 8.6, [0, 1, 2, 3, 4, 5], { 0: { x: 0.5 }, 1: { x: 0.5 }, 2: { x: 0.5 }, 3: { x: 0.5 }, 4: { x: 0.5 }, 5: { x: 0.5 } }), ...seq('hurt', 'dseq-hurt', 8.6, [1, 2, 4]), ...seq('jump', 'dseq-jump', 8.6, [0, 1, 2, 3, 4, 5]), ...seq('guard', 'dseq-guard', 8.5, [2, 3, 4, 5]), ...seq('win', 'dseq-win', 8.6, [0, 1, 2, 3, 4, 5]), ...seq('fly', 'dseq-fly', 9.2, [0, 1, 2, 3, 4, 5], { 0: { x: 0.5 }, 1: { x: 0.5 }, 2: { x: 0.5 }, 3: { x: 0.5 }, 4: { x: 0.5 }, 5: { x: 0.5 } }),
    },
  },
  gigachad: {
    portrait: { sheet: 'chad-0', size: 0.62, x: 0.52, y: 0 },
    poses: {
      idle: ['chad-1', 0, 7.5], run1: ['chad-1', 1, 7.3, { x: 0.5 }], step: ['chad-1', 3, 7.4], jump: ['chad-1', 4, 7.2, { x: 0.5 }], guard: ['chad-1', 5, 7.3], stance: ['chad-1', 6, 7.1], hurt: ['chad-1', 7, 7.3],
      fly: ['chad-2', 0, 7.8, { x: 0.5 }], lie: ['chad-2', 1, 8.6, { x: 0.5 }], dizzy: ['chad-2', 2, 7.3], win: ['chad-2', 3, 8.6], finger: ['chad-2', 4, 8.2], punch: ['chad-2', 5, 7.9],
      chest: ['chad-3', 0, 9], hammer: ['chad-3', 1, 8.6, { x: 0.36 }], curl: ['chad-3', 2, 8.6], push: ['chad-3', 3, 8.4, { x: 0.4 }], comb: ['chad-3', 4, 7.7], lounge: ['chad-3', 5, 8.6, { x: 0.45 }],
      dunk: ['chad-4', 0, 7.8, { x: 0.5 }], flex: ['chad-4', 1, 7.4], lift: ['chad-4', 2, 7.4], jaw: ['chad-4', 3, 7.6, { x: 0.4 }], sigma: ['chad-4', 4, 7.6], sit: ['chad-4', 5, 7.4, { x: 0.45 }],
      coil: ['chad-5', 0, 7.2], slash: ['chad-5', 1, 7.2], grab: ['chad-5', 2, 7.2, { x: 0.33 }], side: ['chad-5', 3, 7.7], back: ['chad-5', 4, 7.7], shades: ['chad-5', 5, 7.7],
      run2: ['chad-6', 0, 7.2, { x: 0.5 }], crouch: ['chad-6', 1, 7.4], fall: ['chad-6', 2, 7.6, { x: 0.45 }], getUp: ['chad-6', 3, 7.4], big: ['chad-6', 4, 7.2, { x: 0.38 }], dust: ['chad-6', 5, 7.7],
      ...seq('punch', 'cseq-punch', 7.4, [0, 1, 3, 4, 5]), ...seq('chest', 'cseq-chest', 7.5, [0, 1, 2, 3, 4, 5]), ...seq('hammer', 'cseq-hammer', 7.4, [0, 1, 2, 3, 4, 5]),
      ...seq('curl', 'cseq-curl', 7.45, [0, 1, 2, 3, 4, 5]), ...seq('chin', 'cseq-chin', 6.7, [0, 1, 2, 3, 4, 5]), ...seq('slash', 'cseq-slash', 7.6, [4, 5]),
      ...seq('run', 'cseq-run', 7.2, [0, 1, 2, 4, 5, 6], { 0: { x: 0.5 }, 1: { x: 0.5 }, 2: { x: 0.45 }, 4: { x: 0.5 }, 5: { x: 0.45 }, 6: { x: 0.5 } }), ...seq('finger', 'cseq-finger', 7.4, [0, 1, 2, 3, 4, 5]), ...seq('push', 'cseq-push', 7.8, [0, 1, 2, 3, 4, 5], { 1: { x: 0.45 }, 2: { x: 0.45 }, 3: { x: 0.4 } }), ...seq('up', 'cseq-up', 9, [0, 1, 2, 3, 4, 5], { 0: { x: 0.5 }, 1: { x: 0.5 }, 2: { x: 0.5 } }),
      ...seq('jump', 'cseq-jump', 6.9, [0, 1, 2, 3, 4, 5], { 2: { x: 0.5 }, 3: { x: 0.5 }, 4: { x: 0.5 } }), ...air, air_5: ['cseq-jump', 4, 6.9, { x: 0.5 }], ...seq('hurt', 'cseq-hurt', 7.4, [1, 2, 3]), ...seq('guard', 'cseq-guard', 7.4, [1, 2, 3, 4]), ...seq('win', 'cseq-win', 7.45, [0, 1, 4, 5, 7]), ...seq('fly', 'cseq-fly', 7.6, [1, 2, 3, 4, 5], { 1: { x: 0.5 }, 2: { x: 0.5 }, 3: { x: 0.5 }, 4: { x: 0.5 }, 5: { x: 0.5 } }),
    },
  },
  locksmith: {
    portrait: { sheet: 'lock-0', size: 0.6, x: 0.5, y: 0 },
    poses: {
      stance: ['lock-a', 0, 8.6], charge: ['lock-a', 1, 8.6, { x: 0.4 }], airkick: ['lock-a', 2, 8.6, { x: 0.45 }], airpunch: ['lock-a', 3, 8.6, { x: 0.45 }], grab: ['lock-a', 4, 8.6, { x: 0.33 }], panic: ['lock-a', 5, 8.7],
      held: ['lock-b', 0, 10, { x: 0.5 }], dizzy: ['lock-b', 1, 8.6], ko: ['lock-b', 2, 9.4, { x: 0.5 }], alarm: ['lock-b', 3, 8.7], rise: ['lock-b', 4, 8.6, { x: 0.45 }], power: ['lock-b', 5, 8.4],
      listen: ['lock-c', 0, 8, { x: 0.27 }], turn: ['lock-c', 1, 8, { x: 0.27 }], open: ['lock-c', 2, 8, { x: 0.2 }], triumph: ['lock-c', 3, 8.4], hoist: ['lock-c', 4, 8.6], cool: ['lock-c', 6, 8.6],
      ...six('run', 'lock-run', 8.4, [0, 1, 2, 4, 5, 7], 0.5), ...six('jump', 'lock-jump', 8.4, [0, 1, 2, 3, 5, 6], 0.5), ...six('hurt', 'lock-hurt', 8.7, [0, 1, 2, 3, 5, 6]), ...six('guard', 'lock-guard', 8.8, [0, 1, 2, 3, 4, 5]),
      ...six('fly', 'lock-fly', 8.7, [0, 1, 2, 3, 4, 5], 0.5), ...six('up', 'lock-up', 9.4, [0, 1, 2, 3, 4, 5]), up_0: ['lock-up', 0, 9.4, { x: 0.5, flip: true }], ...six('win', 'lock-win', 8.7, [0, 1, 2, 4, 5, 7]),
      ...six('punch', 'lock-punch', 8.6, [0, 1, 4, 7, 5, 8]), ...six('pry', 'lock-pry', 8.6, [0, 1, 2, 4, 6, 7]), ...six('lift', 'lock-lift', 8.4, [0, 1, 2, 3, 6, 7]), ...six('sweep', 'lock-sweep', 10.8, [0, 1, 2, 3, 4, 5]),
      ...six('throw', 'lock-throw', 8.5, [1, 2, 3, 4, 5, 7]), ...six('push', 'lock-push', 8.1, [0, 1, 2, 3, 4, 5], 0.22), ...six('dial', 'lock-dial', 8.9, [0, 1, 2, 3, 6, 7]), ...six('safe', 'lock-safe', 8.2, [0, 1, 2, 4, 5, 7], 0.45), ...six('air', 'lock-air', 8.6, [0, 1, 2, 3, 7, 9], 0.45),
      // tên mà cảnh đại chiêu của Doge và Gigachad gọi khi người bị đánh là Safecracker
      hurt: ['lock-hurt', 2, 8.7], fall: ['lock-a', 5, 8.7], fly: ['lock-fly', 1, 8.7, { x: 0.5 }], lie: ['lock-up', 0, 9.4, { x: 0.5 }], getUp: ['lock-up', 2, 9.4],
    },
  },
};

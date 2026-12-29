import { seq } from './look.ts';
import type { Look, Row } from './look.ts';

/** Các khung cắt từ một tấm: tên_số mảnh. Mảnh nào hở miệng thì không có trong danh sách, vì mặt nạ luôn che kín mũi miệng. */
const cut = (name: string, sheet: string, pieces: readonly number[], x?: number, px = 8.3): Record<string, Row> => Object.fromEntries(pieces.map((i) => [`${name}_${i}`, one(sheet, i, x, px)]));
const one = (sheet: string, piece: number, x?: number, px = 8.3): Row => (x === undefined ? [`real/lock-${sheet}`, piece, px] : [`real/lock-${sheet}`, piece, px, { x }]);
const ALL = [0, 1, 2, 3, 4, 5, 6, 7];
/** Khung vẽ thêm: tấm `lf-` rộng 1376 px. Đánh số nối tiếp họ hình cũ để máy hiểu là khung liền nhau. */
const more = (name: string, sheet: string, pieces: Readonly<Record<number, number>>, x?: number, px = 4.15): Record<string, Row> => Object.fromEntries(Object.entries(pieces).map(([to, i]) => [`${name}_${to}`, x === undefined ? [`real/lf-${sheet}`, i, px] : [`real/lf-${sheet}`, i, px, { x }]]));
/** bay ngã thì đầu luôn ở bên trái, tấm nào vẽ ngược thì lật lại */
const MID = { x: 0.5 } as const, BACK = { x: 0.5, flip: true } as const;
export const look: Look = {
  edge: 'plain',
  p2: (r, g, b) => { // mũ và quần đen thành đỏ rượu, két đen cũng đỏ theo; da, tóc và chìa vàng giữ nguyên
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = 0.3 * r + 0.59 * g + 0.11 * b;
    if (max > 96 || max - min > Math.max(16, max * 0.3)) return [r, g, b];
    const k = Math.min(1, (96 - max) / 22); return [r + (l * 1.55 + 46 - r) * k, g + (l * 0.42 + 4 - g) * k, b + (l * 0.5 + 12 - b) * k];
  },
  portrait: { sheet: 'real/lock-base', size: 0.5, x: 0.5, y: 0 },
  poses: {
    ...cut('idle', 'idle', ALL), ...cut('win', 'win', ALL), stance: one('punch', 0),
    ...cut('run', 'run', ALL, 0.5, 8.2), ...cut('dash', 'dash', [0, 1, 3, 4, 6, 7], 0.5), ...cut('jump', 'jump', ALL, 0.5),
    ...cut('guard', 'guard', [1, 4, 5, 6, 7]), ...seq('fly', 'real/lock-fly', 8.3, [0, 1, 2, 4, 5, 6], { 0: MID, 1: BACK, 2: BACK, 4: MID, 5: BACK, 6: BACK }), ...seq('up', 'real/lock-up', 8.3, ALL, { 0: MID, 1: BACK }),
    ...cut('punch', 'punch', ALL), ...cut('key', 'key', ALL), ...cut('keyb', 'key2', [0, 1, 2, 5, 6]), ...cut('lift', 'lift', [0, 1, 2, 3, 4, 5, 6]), ...cut('sweep', 'sweep', [1, 2, 3, 5, 7]), ...cut('charge', 'charge', [0, 1, 2, 3, 7]),
    ...cut('air', 'air', ALL, 0.5), ...cut('throw', 'throw', ALL), ...cut('rise', 'rise', [0, 6, 7]), ...cut('rise', 'rise', [2, 3, 4, 5], 0.5),
    ...cut('sneak', 'sneak', [0, 1, 2, 4, 5, 7]), ...cut('dial', 'dial', [0, 1, 3, 4, 5, 6, 7]), ...cut('trap', 'trap', [0, 1, 2, 4, 5, 6]), ...cut('grab', 'grab', [0, 1, 6, 7]),
    ...cut('drop', 'drop', ALL, 0.5), ...cut('ult', 'ult', [1, 2, 3, 4, 5, 6, 7]), ...cut('cloak', 'vanish', [0, 1, 2, 3, 5, 6, 7]), ...cut('mask', 'unmask', [0, 2, 3]),
    // khung vẽ thêm: đấm, quét chân, húc, trúng đòn, ngã rồi ngồi dậy
    ...more('punch', 'punch', { 8: 2, 9: 4, 10: 6 }), ...more('sweep', 'low', { 8: 0, 9: 1, 10: 2, 11: 3 }, undefined, 4.7), ...more('charge', 'low', { 8: 4, 9: 5, 10: 6, 11: 7 }, undefined, 4.7),
    ...more('hit', 'hurt2', { 0: 0, 1: 1, 2: 2, 3: 7 }), hit_4: ['real/lf-hurt', 1, 8.3], fly_7: ['real/lf-hurt2', 3, 4.15, MID], fly_8: ['real/lf-hurt', 5, 8.3, BACK], ...more('rise2', 'hurt2', { 0: 4, 1: 5, 2: 6 }),
    // tên mà các cảnh đại chiêu gọi, kể cả khi người bị đánh là Safecracker
    hurt: one('guard', 6), hurt_1: one('guard', 4), hurt_2: one('guard', 5), panic: one('cine', 4), fly_3: ['real/lock-fly', 1, 8.3, BACK], fall: ['real/lock-fly', 2, 8.3, BACK], fly: one('fly', 0, 0.5), lie: ['real/lock-fly', 6, 8.3, BACK], ko: ['real/lock-fly', 6, 8.3, BACK], getUp: one('up', 2), dizzy: one('up', 5), held: one('unmask', 4, 0.5),
    listen: one('cine', 0), turn: one('cine', 1), open: one('lift', 3), triumph: one('ult', 1), cool: one('cine', 6), cine_7: one('cine', 7),
  },
};

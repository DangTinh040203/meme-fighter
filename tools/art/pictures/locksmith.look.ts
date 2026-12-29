import { seq, six } from './look.ts';
import type { Look, Row } from './look.ts';

const ALL = [0, 1, 2, 3, 4, 5, 6, 7];
/** Cả tấm tám khung: tên_số khung. Người cao chừng 667 px trong ảnh gốc 2752 px. */
const eight = (name: string, sheet: string, px = 8.3, x?: number): Record<string, Row> => six(name, `real/lock-${sheet}`, px, ALL, x);
const one = (sheet: string, piece: number, x?: number, px = 8.3): Row => (x === undefined ? [`real/lock-${sheet}`, piece, px] : [`real/lock-${sheet}`, piece, px, { x }]);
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
    ...eight('idle', 'idle'), ...eight('win', 'win'), stance: one('punch', 0),
    ...eight('run', 'run', 8.2, 0.5), ...eight('dash', 'dash', 8.3, 0.5), ...eight('jump', 'jump', 8.3, 0.5),
    ...eight('guard', 'guard'), ...seq('fly', 'real/lock-fly', 8.3, [0, 1, 2, 4, 5, 6, 7], { 0: MID, 1: BACK, 2: BACK, 4: MID, 5: BACK, 6: BACK, 7: BACK }), fly_3: ['real/lock-fly', 1, 8.3, BACK], ...seq('up', 'real/lock-up', 8.3, ALL, { 0: MID, 1: BACK }),
    ...eight('punch', 'punch'), ...eight('key', 'key'), ...seq('keyb', 'real/lock-key2', 8.3, [1, 2, 5, 6]), ...eight('lift', 'lift'), ...eight('sweep', 'sweep'), ...eight('charge', 'charge'),
    ...eight('air', 'air', 8.3, 0.5), ...eight('throw', 'throw'), ...eight('rise', 'rise', 8.3, 0.5), rise_0: one('rise', 0), rise_6: one('rise', 6), rise_7: one('rise', 7),
    ...eight('sneak', 'sneak'), ...eight('dial', 'dial'), ...eight('trap', 'trap'), ...eight('grab', 'grab'),
    ...eight('drop', 'drop', 8.3, 0.5), ...seq('ult', 'real/lock-ult', 8.3, [1, 2, 3, 4, 5, 6, 7]), ...eight('cloak', 'vanish'), ...seq('mask', 'real/lock-unmask', 8.3, [0, 2, 3]), ...eight('cine', 'cine'),
    // tên mà các cảnh đại chiêu gọi khi người bị đánh là Safecracker
    hurt: one('guard', 6), hurt_1: one('guard', 4), hurt_2: one('guard', 5), panic: one('cine', 4), fall: ['real/lock-fly', 2, 8.3, BACK], fly: one('fly', 0, 0.5), lie: ['real/lock-fly', 6, 8.3, BACK], ko: ['real/lock-fly', 6, 8.3, BACK], getUp: one('up', 2), dizzy: one('up', 5), held: one('unmask', 4, 0.5),
    listen: one('cine', 0), turn: one('cine', 1), open: one('cine', 2), triumph: one('cine', 3), cool: one('cine', 6), power: one('unmask', 2),
  },
};

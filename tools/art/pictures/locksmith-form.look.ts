import { six } from './look.ts';
import type { Look, Row } from './look.ts';

/** DAY JOB: tháo mặt nạ đi làm kỹ sư. Cả tấm tám khung: tên_số khung. */
const ALL = [0, 1, 2, 3, 4, 5, 6, 7];
const eight = (name: string, sheet: string, px = 8.3, x?: number): Record<string, Row> => six(name, `real/job-${sheet}`, px, ALL, x);
const one = (sheet: string, piece: number, x?: number, px = 8.3): Row => (x === undefined ? [`real/job-${sheet}`, piece, px] : [`real/job-${sheet}`, piece, px, { x }]);
export const look: Look = {
  edge: 'plain',
  p2: (r, g, b) => { // áo trắng và bản vẽ thành hồng đào, quần áo tối thành đỏ rượu; da, tóc và chìa vàng giữ nguyên
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (max > 150 && d < max * 0.16) return [r, g * 0.8, b * 0.78];
    return [r, g, b];
  },
  poses: {
    ...eight('idle', 'idle'), ...eight('win', 'pose'), stance: one('idle', 0),
    ...six('run', 'real/job-run', 8.3, [3, 1, 0, 6, 7, 5, 2, 6], 0.5), ...eight('jump', 'jump', 8.3, 0.5), ...eight('hurt', 'hurt'), ...eight('fly', 'fly', 8.3, 0.5), fly_4: ['real/job-fly', 4, 8.3, { x: 0.5, flip: true }], fly_5: ['real/job-fly', 5, 8.3, { x: 0.5, flip: true }],
    ...eight('punch', 'punch'), ...eight('kick', 'kick'), kick_5: one('kick', 5, 0.4), kick_6: one('kick', 6, 0.5), kick_7: one('kick', 7, 0.5),
    ...eight('plan', 'plan'), ...eight('grab', 'grab'), ...eight('key', 'key'), ...eight('air', 'air', 8.3, 0.5), ...eight('dial', 'dial'),
  },
};

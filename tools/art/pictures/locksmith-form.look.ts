import type { Look, Row, Take } from './look.ts';

/** DAY JOB: tháo mặt nạ đi làm kỹ sư. Tấm `job-` rộng 2752 px, tấm `alt-job-` rộng 1344 px nên mỗi px logic chỉ bằng nửa. */
const cut = (name: string, sheet: string, pieces: readonly number[], take?: Take, px = 8.3): Record<string, Row> => Object.fromEntries(pieces.map((i) => [`${name}_${i}`, take ? [`real/job-${sheet}`, i, px, take] : [`real/job-${sheet}`, i, px]]));
const alt = (sheet: string, piece: number, x?: number, px = 4.05): Row => (x === undefined ? [`real/alt-job-${sheet}`, piece, px] : [`real/alt-job-${sheet}`, piece, px, { x }]);
const ALL = [0, 1, 2, 3, 4, 5, 6, 7], MID = { x: 0.5 } as const;
export const look: Look = {
  edge: 'plain',
  p2: (r, g, b) => { // áo trắng và bản vẽ thành hồng đào, quần áo tối thành đỏ rượu; da, tóc và chìa vàng giữ nguyên
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (max > 150 && d < max * 0.16) return [r, g * 0.8, b * 0.78];
    return [r, g, b];
  },
  poses: {
    ...cut('idle', 'idle', ALL), stance: ['real/job-idle', 0, 8.3],
    win_0: alt('pose-b', 0), win_1: alt('pose-b', 1), win_2: alt('pose-b', 2), win_4: alt('pose-b', 4), win_5: alt('pose-b', 5), win_6: alt('pose-b', 6), win_7: alt('pose-b', 7, 0.5),
    ...Object.fromEntries([3, 1, 0, 6, 7, 5, 2].map((p, i) => [`run_${i}`, ['real/job-run', p, 8.3, MID] as const])),
    jump_0: alt('jump', 0), jump_1: alt('jump', 1, 0.5), jump_2: alt('jump', 2, 0.5), jump_3: alt('jump', 3, 0.5), jump_4: alt('jump', 4), jump_5: alt('jump', 5), jump_7: alt('jump', 7),
    ...cut('hurt', 'hurt', ALL), ...cut('fly', 'fly', [0, 1, 2, 3], MID), ...cut('fly', 'fly', [4, 5], { x: 0.5, flip: true }), ...cut('fly', 'fly', [6, 7]),
    ...cut('punch', 'punch', ALL), ...cut('kick', 'kick', [0, 1, 2, 3, 4]), ...cut('kick', 'kick', [5, 6, 7], MID), ...cut('plan', 'plan', ALL),
    ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [`grab_${i}`, alt('grab', i)])),
    ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((i) => [`key_${i}`, alt('key', i)])),
    tuck: alt('air', 0, 0.5), safe_0: alt('air-b', 1), safe_1: alt('air-c', 2, 0.6), safe_2: alt('air', 3), dash_0: alt('air', 7, 0.5), dash_1: alt('air', 6, 0.5), blast: alt('air-b', 2, 0.5),
    dial_0: alt('dial', 0), dial_1: alt('dial-b', 1), dial_2: alt('dial-b', 2), dial_3: alt('dial-b', 3), curl: alt('dial-b', 4), boo: alt('dial', 5), push: alt('dial-b', 6),
  },
};

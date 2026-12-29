import { seq, six } from './look.ts';
import type { Look } from './look.ts';

export const look: Look = {
  p2: (r, g, b) => {
    const max = Math.max(r, g, b), min = Math.min(r, g, b), sat = max ? (max - min) / max : 0;
    if (sat > 0.6 && r > g * 1.9 && r > b * 1.7) return [b * 0.8, (g + r) * 0.38, Math.min(255, r * 1.1)]; // đồ đỏ thành xanh
    if (b > r * 1.4 && sat > 0.45) return [b, g * 0.6, r];
    const warm = Math.min(1, Math.max(0, (sat - 0.18) / 0.22)), dark = (0.3 * r + 0.59 * g + 0.11 * b) * 0.42; // lông vàng thành đen, chỗ kem giữ sáng
    return [r + (dark * 1.02 - r) * warm, g + (dark - g) * warm, b + (dark * 1.1 - b) * warm];
  },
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
    // chiêu mới: Zoomies, Much Decoy, Snack Break, gồng thành Swole Doge
    ...six('zoomies', 'real/doge-zoomies', 8.8, [0, 1, 2, 3, 4, 5, 6, 7], 0.5), ...six('decoy', 'real/doge-decoy', 4.75, [0, 1, 2, 3, 4, 5, 6, 7]), ...six('snack', 'real/doge-snack', 4.8, [0, 1, 2, 3, 4, 5, 6, 7], 0.42),
    ...six('power', 'real/doge-power', 4.75, [0, 1, 2, 3, 4]),
    // đứng nhún, ném và ngoạm xương, nhảy cóc, dậm đầu, bổ nhào, trượt sàn (ô 6 của dk-dive lỗi, bỏ)
    ...six('idk', 'dk-idle', 8.9, [0, 1, 2], 0.5), ...six('throw', 'dk-bone', 8.6, [0, 1, 2, 3], 0.5), ...six('fetch', 'dk-bone', 8.6, [4, 5, 6, 7], 0.5),
    ...six('hop', 'dk-hop', 8.8, [0, 1, 2, 3], 0.5), ...six('stomp', 'dk-hop', 8.8, [4, 5, 6, 7], 0.5), ...six('dive', 'dk-dive', 8.8, [0, 1, 2, 3], 0.5), ...six('slide', 'dk-dive', 8.8, [4, 5, 7], 0.5),
  },
};

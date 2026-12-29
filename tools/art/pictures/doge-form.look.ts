import { look as doge } from './doge.look.ts';
import { six } from './look.ts';
import type { Look } from './look.ts';

/** Swole Doge, dạng biến hình của Doge. px chia theo từng tấm để người luôn cao chừng 80 px logic. */
export const look: Look = {
  p2: doge.p2,
  // hình lớn trượt vào lúc bấm I khi đang biến hình
  portrait: { sheet: 'dogex/ref-swole', size: 0.64, x: 0.6, y: 0 },
  poses: {
    ...six('idle', 'swole-idle', 9.1, [0, 1, 2, 3]), ...six('guard', 'swole-idle', 9.1, [5, 6, 7]),
    ...six('run', 'swole-run', 9, [1, 2, 3, 7, 0], 0.5), ...six('jump', 'swole-jump', 4.5, [0, 1, 2, 3, 4, 5, 6, 7], 0.5),
    ...six('hurt', 'swole-hurt', 4.5, [0, 1, 2, 3], 0.5), ...six('dizzy', 'swole-hurt', 4.5, [4, 5], 0.5),
    ...six('fly', 'swole-fly', 4.5, [0, 1, 2, 3, 4, 5, 6, 7], 0.5), ...six('up', 'swole-up', 4.65, [0, 1, 2, 3, 4], 0.5), ...six('win', 'swole-up', 4.65, [5, 6, 7], 0.5),
    ...six('jab', 'swole-jab', 4.4, [0, 1, 2, 3], 0.4), ...six('slap', 'swole-jab', 4.55, [4, 5, 6, 7], 0.4),
    butt_0: ['swole-heavy', 0, 4.4, { x: 0.5 }], butt_1: ['swole-heavy', 1, 4.4, { x: 0.5, flip: true }], butt_2: ['swole-heavy', 2, 4.4, { x: 0.5, flip: true }], butt_3: ['swole-heavy', 3, 4.4, { x: 0.5, flip: true }], ...six('bone', 'swole-heavy', 4.4, [4, 5, 6, 7], 0.5),
    ...six('bowl', 'swole-lift', 4.5, [0, 1, 2, 3], 0.45), ...six('dig', 'swole-lift', 4.5, [4, 5, 6, 7], 0.45), ...six('kick', 'swole-rush', 9, [0, 1, 2, 3, 4], 0.45), ...six('dash', 'swole-rush', 9, [5, 6, 7], 0.5),
    ...six('air', 'swole-air', 9.2, [0, 1, 2, 3], 0.45), ...six('loaf', 'swole-air', 9.2, [4, 5, 6, 7], 0.5),
    ...six('bonk', 'swole-bonk', 4.5, [0, 1, 2, 5], 0.5), ...six('swing', 'swole-slam', 3.8, [1, 2, 3], 0.36), ...six('slam', 'swole-slam', 4.25, [4, 5, 6, 7], 0.4),
    smash_0: ['swole-smash', 0, 9.1, { x: 0.5 }], smash_1: ['swole-smash', 3, 9.1, { x: 0.5 }], ...six('burst', 'swole-smash', 9, [4, 5, 6], 0.5), ...six('bark', 'swole-bark', 4.4, [3, 1, 2], 0.5), grab_0: ['swole-bark', 4, 4.4, { x: 0.45 }],
    ...six('ride', 'swole-rocket', 9.1, [0, 1, 2, 3], 0.5), ...six('bull', 'swole-rocket', 9.1, [4, 5, 6, 7], 0.5), ...six('snack', 'swole-snack', 4.6, [1, 3, 4, 5, 6, 7], 0.42), ...six('storm', 'swole-storm', 4.35, [0, 1, 2, 3, 4, 5, 6, 7], 0.5),
    roar: ['real/doge-power', 6, 4.2, { x: 0.5 }], flexed: ['real/doge-power', 7, 3.95, { x: 0.5 }], stance: ['real/doge-power', 5, 4.45, { x: 0.45 }],
    // tuyệt chiêu SWOLE MODE dùng lại đúng các hình đang có
    // nhảy sấp (Belly Flop) và đạp từ trên trời (Moon Stomp)
    ...six('flop', 'dk-flop', 8.7, [0, 1, 2, 3], 0.5), ...six('stomp', 'dk-flop', 8.7, [4, 5, 6, 7], 0.5),
    // khung vẽ thêm cho mượt: vung gậy, xoay tròn dang tay (1 đến 6 là đúng một vòng), ăn đòn và đấm tát
    ...six('club', 'real/df-swole-bat', 4.1, [0, 1, 2, 5, 6]), ...six('whirl', 'real/df-swole-spin', 4.35, [0, 1, 2, 3, 6, 5, 4, 7], 0.5), ...six('whack', 'real/df-swole-hit', 9.2, [0, 1, 2, 3, 4, 5, 6, 7]),
    ...six('mega', 'mseq-punch', 7.5, [2, 3, 5, 6]), flex: ['doge-5', 0, 7.4], upper: ['doge-8', 4, 7.8, { x: 0.3 }], call: ['doge-10', 3, 7.8, { x: 0.4 }], megaUp: ['doge-5', 4, 7.7], megaHit: ['doge-9', 2, 7.8, { x: 0.3 }],
  },
};

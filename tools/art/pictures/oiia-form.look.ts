import type { Look } from './look.ts';
import { cut, poses } from './oiia.look.ts';
const ALL = [0, 1, 2, 3, 4, 5, 6, 7];
/** Mèo vàng: vẫn các dáng của mèo thường, phủ một lớp vàng óng; chỗ đỏ thành cam cháy. */
export const look: Look = {
  edge: 'plain',
  p1: (r, g, b) => {
    const l = (0.3 * r + 0.59 * g + 0.11 * b) / 255, red = r > 60 && r > g * 1.7 && r > b * 1.7;
    if (red) return [255, 96 + 90 * (r / 255), 12];
    const k = Math.min(1, 0.33 + l * 1.1); return [Math.min(255, 105 + 190 * k), Math.min(255, 48 + 205 * k), Math.min(255, 6 + 150 * k * k)];
  },
  p2: (r, g, b) => { // người 2: vàng hồng, để hai mèo vàng vẫn phân biệt được
    const l = (0.3 * r + 0.59 * g + 0.11 * b) / 255, red = r > 60 && r > g * 1.7 && r > b * 1.7;
    if (red) return [90 + 60 * (r / 255), 150 + 90 * (r / 255), 255];
    const k = Math.min(1, 0.33 + l * 1.1); return [Math.min(255, 120 + 180 * k), Math.min(255, 30 + 180 * k), Math.min(255, 50 + 170 * k)];
  },
  portrait: { sheet: 'real/cat-power', piece: 7, size: 0.44, x: 0.62, y: 0 },
  poses: {
    ...poses,
    // chỉ mèo vàng mới có: cào, lao như sao băng, bắn luồng nắng
    ...cut('gclaw', ALL, { 0: 0.5, 1: 0.35, 2: 0.5, 3: 0.6, 4: 0.42, 5: 0.53, 6: 0.4, 7: 0.6 }), ...cut('gcomet', ALL, { 3: 0.55, 4: 0.4, 5: 0.6, 7: 0.6 }), ...cut('gbeam', ALL, 0.5),
  },
};

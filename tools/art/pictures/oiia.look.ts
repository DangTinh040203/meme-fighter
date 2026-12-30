import type { Look, Row, Take } from './look.ts';
/** Tấm gốc rộng 2752 px; các tấm còn lại 1376 px. */
const WIDE = ['dash', 'jump', 'slide', 'upper', 'dive', 'rush', 'moon', 'power', 'gbeam'];
/** Các khung cắt từ một tấm: tên_số mảnh. Đuôi mèo cũng chạm sàn nên chỗ hai chân phải ghi tay: một số cho cả tấm, hoặc từng mảnh. */
export const cut = (sheet: string, pieces: readonly number[], x: number | Readonly<Record<number, number>>, take: Take = {}): Record<string, Row> =>
  Object.fromEntries(pieces.map((i) => [`${sheet}_${i}`, one(sheet, i, typeof x === 'number' ? x : (x[i] ?? 0.5), take)]));
const one = (sheet: string, piece: number, x: number, take: Take = {}): Row => [`real/cat-${sheet}`, piece, WIDE.includes(sheet) ? 8.2 : 4.1, { ...take, x }];
const ALL = [0, 1, 2, 3, 4, 5, 6, 7];
/** Dáng dùng chung cho mèo thường và mèo vàng. */
export const poses: Look['poses'] = {
  ...cut('idle', [0], 0.53), ...cut('win', ALL, 0.55), stance: one('power', 7, 0.57),
  ...cut('run', ALL, 0.5), ...cut('dash', [1, 2, 3, 4], 0.5), ...cut('jump', ALL, { 0: 0.55, 7: 0.6 }), ...cut('guard', [0, 1, 2, 3, 4, 5, 6, 7], 0.56),
  ...cut('hit', ALL, { 6: 0.62, 7: 0.65 }),
  ...cut('jab', ALL, { 1: 0.42, 2: 0.42, 3: 0.58, 4: 0.53, 5: 0.43, 6: 0.48, 7: 0.55 }), ...cut('slide', [0, 1, 2, 3, 4, 5, 7], { 0: 0.55, 2: 0.46, 3: 0.45, 5: 0.55, 7: 0.65 }),
  ...cut('kick', ALL, { 0: 0.6, 1: 0.6, 2: 0.38, 3: 0.76, 4: 0.55, 6: 0.6, 7: 0.53 }),
  ...cut('palm', ALL, 0.6), ...cut('orb', ALL, 0.5), ...cut('rush', ALL, 0.52), ...cut('moon', ALL, { 0: 0.6, 1: 0.55, 2: 0.45, 3: 0.45, 4: 0.45, 5: 0.6, 6: 0.6, 7: 0.55 }),
  ...cut('hurl', ALL, { 5: 0.6, 7: 0.55 }), ...cut('pray', ALL, { 5: 0.5, 0: 0.55, 1: 0.6, 2: 0.6, 3: 0.6, 4: 0.6, 6: 0.6, 7: 0.6 }),
  ...cut('spin', ALL, 0.51), ...cut('power', ALL, { 0: 0.6, 1: 0.6, 2: 0.6, 5: 0.6, 6: 0.58, 7: 0.57 }), ...cut('air', ALL, 0.5), ...cut('dive', [1, 2, 3, 4, 7], 0.55),
  ...cut('upper', [1, 2, 3, 4, 5], 0.5),
  // đá thẳng lên trời, lộn một vòng, rồi khoan trên không
  ...cut('sky', ALL, { 0: 0.6, 1: 0.55, 2: 0.42, 3: 0.3, 4: 0.6, 5: 0.5, 6: 0.42, 7: 0.6 }),
  // tên mà các cảnh đại chiêu gọi khi mèo là người bị đánh
  hurt: one('guard', 6, 0.56), hurt_1: one('guard', 4, 0.56), hurt_2: one('guard', 5, 0.56), panic: one('power', 1, 0.6), fly_3: one('hit', 1, 0.5), fall: one('hit', 2, 0.5), fly: one('hit', 0, 0.5), lie: one('hit', 4, 0.5), ko: one('hit', 5, 0.5), getUp: one('hit', 6, 0.62), dizzy: one('guard', 7, 0.56), held: one('jump', 3, 0.5),
};
export const look: Look = {
  edge: 'plain',
  p1: (r, g, b) => [r, Math.min(g, (r + b) / 2 + 3), b], // lông còn ám màu nền xanh lá
  p2: (r, g, b) => { // lót áo và tai nghe đỏ thành xanh dương, áo đen ngả xanh than
    if (r > 60 && r > g * 1.7 && r > b * 1.7) return [r * 0.16 + b * 0.2, r * 0.5 + g * 0.3, Math.min(255, r * 1.02 + 24)];
    const max = Math.max(r, g, b); if (max > 62) return [r, Math.min(g, (r + b) / 2 + 3), b];
    const k = Math.min(1, (62 - max) / 20); return [r + (r * 0.8 - r) * k, g + (g + 6 - g) * k, b + (b * 1.35 + 30 - b) * k];
  },
  portrait: { sheet: 'real/cat-power', piece: 7, size: 0.44, x: 0.62, y: 0 },
  poses,
};

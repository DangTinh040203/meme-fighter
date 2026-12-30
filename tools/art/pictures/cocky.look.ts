import type { Look, Row, Take } from './look.ts';
/** Tấm rộng 1376 px: chừng này px ảnh cho 1 px logic; người vẽ cùng một cỡ ở mọi tấm. */
const PX_IN = 4.2;
/** Những tấm rộng 2752 px, to gấp đôi. */
export const BIG = new Set(['co-air', 'co-toss', 'co-egg', 'co-peck', 'cf-dash', 'cf-guard', 'cf-heavy', 'cf-up', 'cf-air', 'cf-hat', 'cf-rice', 'cf-sit', 'cf-tea', 'cf-sky']);
const one = (sheet: string, piece: number, take: Take = {}): Row => [`real/${sheet}`, piece, PX_IN * (BIG.has(sheet) ? 2 : 1), take];
/** Các khung cắt từ một tấm: tên_số mảnh. `x`: chỗ bàn chân, một số cho cả tấm hoặc từng mảnh; không ghi thì tự tìm. */
export const cut = (who: 'co' | 'cf') => (sheet: string, pieces: readonly number[], x: number | Readonly<Record<number, number>> = {}): Record<string, Row> =>
  Object.fromEntries(pieces.map((i) => { const at = typeof x === 'number' ? x : x[i]; return [`${sheet}_${i}`, one(`${who}-${sheet}`, i, at === undefined ? {} : { x: at })]; }));
const co = cut('co'), ALL = [0, 1, 2, 3, 4, 5, 6, 7];
export const look: Look = {
  edge: 'plain',
  tall: 3500, // bản màu người 2 nén nặng hơn, để cao quá thì một trang vượt mức
  p1: (r, g, b) => [r, Math.min(g, Math.max((r + b) / 2 + 6, r * 0.92)), b], // lông và rơm còn ám màu nền xanh lá
  // áo ca rô, mào, da đỏ thành xanh lam; lông nâu, chân vàng, quần bò và cái túi giữ nguyên
  p2: (r, g, b) => {
    const G = Math.min(g, Math.max((r + b) / 2 + 6, r * 0.92)), on = (v: number, from: number, to: number) => Math.max(0, Math.min(1, (v - from) / (to - from))), top = Math.max(G, b), low = Math.min(G, b);
    // càng đỏ thì càng xanh; ngả cam, ngả nâu thì để yên. Pha dần chứ không cắt ngưỡng, không thì lông lốm đốm
    const t = on(r, 34, 64) * on(r / (top + 1), 1.3, 1.65) * on(-(G - b) / Math.max(1, r - low), -0.16, -0.06), to = [r * 0.2 + b * 0.35, r * 0.42 + G * 0.35, Math.min(255, r * 0.98 + 20)];
    return [r + (to[0]! - r) * t, G + (to[1]! - G) * t, b + (to[2]! - b) * t];
  },
  portrait: { sheet: 'real/co-face', size: 0.86, x: 0.5, y: 0 },
  poses: {
    idle_0: one('co-kick', 7), stance: one('co-win', 7), ...co('win', [0, 1, 2, 3, 4, 5, 6, 7]),
    ...co('run', ALL, 0.55), ...co('dash', [1, 2, 3, 4], 0.52), ...co('jump', [0, 1, 2, 3, 4, 5, 6, 7], { 1: 0.5, 2: 0.52, 3: 0.55, 4: 0.52, 5: 0.52, 6: 0.55 }),
    ...co('guard', ALL), ...co('fly', ALL, { 0: 0.5, 1: 0.5, 2: 0.5, 3: 0.5, 4: 0.55, 5: 0.5, 6: 0.5 }),
    ...co('kick', [0, 1, 2, 4, 5, 6]), ...co('round', ALL, { 0: 0.6 }), ...co('heel', [0, 1, 2, 3, 4, 5, 6]), ...co('up', [0, 1, 5, 6, 7], { 6: 0.42, 7: 0.42 }),
    ...co('air', [0, 1, 2, 3, 5, 6, 7], 0.45), ...co('toss', [0, 1, 2, 3, 4, 5, 6]), ...co('fkick', [0, 1, 3, 4, 5], { 0: 0.35, 1: 0.35, 3: 0.55, 4: 0.5 }),
    ...co('flurry', [1, 2, 5, 6]), ...co('rise', ALL, { 2: 0.5, 3: 0.5, 5: 0.5 }), ...co('dig', ALL), ...co('egg', [0, 1, 2, 3, 4, 5], 0.5),
    ...co('crow', ALL), ...co('peck', ALL), ...co('bagged', [0, 1, 2, 7]), ...co('swing', ALL), ...co('storm', [0, 1, 2, 4, 5, 6, 7], { 0: 0.5, 1: 0.45, 2: 0.55, 4: 0.5, 5: 0.5, 6: 0.55 }),
    ...co('power', [0, 1, 2, 3, 4, 6], { 3: 0.5 }), // xe máy vẽ quay sang trái, riêng khung 1 quay sang phải
    ...Object.fromEntries(ALL.map((i) => [`bike_${i}`, one('co-bike', i, i === 1 ? { x: 0.5 } : { x: 0.5, flip: true })])), ...co('film', [5]),
    // tên mà các cảnh đại chiêu gọi khi Cocky là người bị đánh
    hurt: one('co-guard', 6), hurt_1: one('co-guard', 4), hurt_2: one('co-guard', 5), panic: one('co-power', 1), fall: one('co-fly', 2, { x: 0.5 }), fly: one('co-fly', 0, { x: 0.5 }), lie: one('co-fly', 3, { x: 0.5 }), ko: one('co-fly', 5, { x: 0.5 }), getUp: one('co-fly', 6, { x: 0.5 }), dizzy: one('co-guard', 7), held: one('co-power', 5, { x: 0.5 }),
  },
};

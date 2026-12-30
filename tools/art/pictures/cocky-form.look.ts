import { BIG, cut } from './cocky.look.ts';
import type { Look, Row, Take } from './look.ts';
const PX_IN = 4.35;
const one = (sheet: string, piece: number, take: Take = {}): Row => [`real/${sheet}`, piece, PX_IN * (BIG.has(sheet) ? 2 : 1), take];
const cf = (...a: Parameters<ReturnType<typeof cut>>): Record<string, Row> => Object.fromEntries(Object.entries(cut('cf')(...a)).map(([k, [s, p, , t]]) => [k, one(s.slice(5), p, t)]));
const ALL = [0, 1, 2, 3, 4, 5, 6, 7];
export const look: Look = {
  edge: 'plain',
  p1: (r, g, b) => [r, Math.min(g, Math.max((r + b) / 2 + 6, r * 0.92)), b],
  // áo bà ba đen thành xanh chàm, mào và da đỏ thành xanh lam như lúc chưa biến hình; lông nâu, nón, túi, chân vàng giữ nguyên
  p2: (r, g, b) => {
    const G = Math.min(g, Math.max((r + b) / 2 + 6, r * 0.92)), on = (v: number, from: number, to: number) => Math.max(0, Math.min(1, (v - from) / (to - from))), top = Math.max(G, b), low = Math.min(G, b);
    // càng đỏ thì càng xanh; ngả cam, ngả nâu thì để yên. Pha dần chứ không cắt ngưỡng, không thì lông lốm đốm
    const t = on(r, 34, 64) * on(r / (top + 1), 1.3, 1.65) * on(-(G - b) / Math.max(1, r - low), -0.16, -0.06), to = [r * 0.2 + b * 0.35, r * 0.42 + G * 0.35, Math.min(255, r * 0.98 + 20)];
    // vải đen: tối và gần như không màu
    const k = on(-Math.max(r, top), -100, -78) * on(low - Math.max(r, top), -26, -14), ink = [r * 0.8, G * 1.02 + 6, Math.min(255, b * 1.5 + 16)];
    const mix = (v: number, i: number) => v + (to[i]! - v) * t + (ink[i]! - v) * k * (1 - t);
    return [mix(r, 0), mix(G, 1), mix(b, 2)];
  },
  portrait: { sheet: 'real/cf-face', size: 0.94, x: 0.55, y: 0 },
  poses: {
    idle_0: one('cf-win', 4), stance: one('cf-dash', 4), idle_1: one('cf-dash', 5), idle_2: one('cf-dash', 6), idle_3: one('cf-dash', 7), ...cf('win', ALL, { 7: 0.5 }), ...cf('dash', [0, 1, 2]),
    ...cf('run', ALL, 0.52), ...cf('jump', [0, 1, 2, 3, 4, 5, 6], { 1: 0.5, 2: 0.5, 3: 0.5, 4: 0.5, 5: 0.5 }), ...cf('guard', [1, 2, 4, 5, 6, 7]), ...cf('fly', ALL, { 0: 0.5, 1: 0.5, 2: 0.5, 3: 0.5, 4: 0.55, 5: 0.5, 6: 0.5 }),
    ...cf('kick', [0, 1, 3, 4, 5, 6, 7]), ...cf('heavy', ALL), ...cf('up', ALL), ...cf('air', [0, 1, 2, 3, 5, 6, 7], 0.45),
    ...cf('hat', ALL), ...cf('pass', ALL), ...cf('scarf', ALL), ...cf('rice', ALL), ...cf('sit', ALL, 0.5), ...cf('tea', ALL), ...cf('one', [0, 1, 2, 4, 5, 6]), ...cf('sky', [0, 1, 2, 3, 5, 6, 7]),
    // tên mà các cảnh đại chiêu gọi khi người bị đánh đang ở dạng này
    hurt: one('cf-guard', 6), hurt_1: one('cf-guard', 4), hurt_2: one('cf-guard', 5), dizzy: one('cf-guard', 7), fall: one('cf-fly', 2, { x: 0.5 }), fly: one('cf-fly', 0, { x: 0.5 }), lie: one('cf-fly', 3, { x: 0.5 }), getUp: one('cf-fly', 6, { x: 0.5 }),
    ...cf('film', ALL, { 0: 0.3, 1: 0.3, 2: 0.3, 7: 0.3 }),
  },
};

import type { Art, Pose, Rig } from './rig.ts';
import { dogeArt } from './fxParts/doge.ts';
import { gigachadArt } from './fxParts/gigachad.ts';
import { locksmithArt } from './fxParts/locksmith.ts';
const INK = '#241712';
const line = (d: string, w: number, c: string) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`;
/** chữ nét tròn kiểu Comic Sans, không cần font */
const WOW = 'M11.4 -43L14.4 -26.6L18.6 -37.6L22.6 -26.6L25 -43M31.6 -41C27 -41 27 -26.4 31.6 -26.4C36.4 -26.4 36.4 -41 31.6 -41ZM37.6 -43L40.6 -26.6L44.4 -37.6L48 -26.6L49.6 -43';
const wow = (c: string, y: number): Art => ({ shape: '', detail: `<g transform="translate(0 ${y})">${line(WOW, 8.4, INK) + line(WOW, 4.4, c)}</g>` });
const coin = (rx: number): Art => ({ shape: `<ellipse rx="${rx}" ry="8" fill="#f7c948"/>`, detail: rx > 4 ? `<ellipse rx="${rx * 0.72}" ry="5.8" fill="none" stroke="#c98a12" stroke-width="1.2"/><g transform="scale(${rx / 8} 1)">${line('M-1.6 -3.2H0C4 -3.2 4 3.2 0 3.2H-1.6ZM-3.2 0H.6', 1.5, INK)}</g>` : '' });
/** sóng Phonk: cột nhạc chạy sát đất */
const bars = (hs: readonly number[]): Art => ({ shape: hs.map((h, i) => `<rect x="${12.2 + i * 7.4}" y="${-h}" width="6" height="${h}" fill="${['#b14bff', '#ff4fa3', '#e9e4ff'][i % 3]}"/>`).join('') });
const burst = (r: number, inner: number, c: string): Art => ({ shape: fill('M' + Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8 + 0.2, d = i % 2 ? inner : r * (i % 4 ? 0.78 : 1); return `${(Math.cos(a) * d).toFixed(2)} ${(Math.sin(a) * d).toFixed(2)}`; }).join('L') + 'Z', c), detail: `<circle r="${inner * 0.62}" fill="#fff"/>` });
const puffs = (dots: readonly (readonly [number, number, number])[]): Art => ({ shape: dots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f4ecdf"/>`).join('') });
const ray = (deg: number, from: number, to: number, w: number) => { const a = (deg * Math.PI) / 180, n = w / 2, c = Math.cos(a), s = Math.sin(a), p = (d: number, k: number) => `${(c * d - s * k).toFixed(2)} ${(s * d + c * k).toFixed(2)}`; return `M${p(from, 0)}L${p(from + (to - from) * 0.35, -n)}L${p(to, 0)}L${p(from + (to - from) * 0.35, n)}Z`; };
const rays = (list: readonly (readonly [number, number, number, number])[], c: string) => fill(list.map((r) => ray(...r)).join(''), c);
/** tia nổ: `n` cánh dài ngắn xen kẽ, lõi sáng */
const boom = (n: number, r: number, inner: number, c: string, hot: string, turn = 0): Art => {
  const star = (k: number) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = (i * Math.PI) / n + turn, d = (i % 2 ? inner : r * [1, 0.7, 0.88, 0.62][(i / 2) % 4]!) * k; return `${(Math.cos(a) * d).toFixed(2)} ${(Math.sin(a) * d).toFixed(2)}`; }).join('L') + 'Z';
  return { shape: fill(star(1), c), detail: fill(star(0.62), hot) + `<circle r="${(inner * 0.6).toFixed(2)}" fill="#fff"/>` };
};
/** mảnh vụn bay ra phía trước: [góc, xa, cỡ] */
const chips = (list: readonly (readonly [number, number, number])[], c: string): Art => ({ shape: list.map(([deg, d, r]) => { const a = (deg * Math.PI) / 180; return `<rect x="${-r}" y="${-r * 0.6}" width="${r * 2}" height="${r * 1.2}" fill="${c}" transform="translate(${(Math.cos(a) * d).toFixed(2)} ${(Math.sin(a) * d).toFixed(2)}) rotate(${deg * 3})"/>`; }).join('') });
const ring = (r: number, w: number): Art => ({ shape: '', detail: `<circle r="${r}" fill="none" stroke="${INK}" stroke-width="${w + 1.6}" stroke-opacity=".7"/><circle r="${r}" fill="none" stroke="#fff6d8" stroke-width="${w}"/>` });
const CONE = [[-38, 14, 9], [-21, 18, 14], [-6, 12, 20], [9, 17, 16], [24, 13, 13], [41, 15, 8]] as const;
const art = {
  // va chạm, đều hướng về +x: jab nhẹ, blow vừa, smash nặng, streak vệt lực, chip mảnh vụn, ring sóng xung
  jab1: boom(4, 13, 4.4, '#ffd23f', '#fffbe0', 0.3), jab2: boom(5, 17, 4, '#ffb02e', '#fff2a8', 0.7), jab3: { shape: rays([[20, 11, 17, 3], [95, 11, 17, 3], [165, 11, 17, 3], [235, 11, 17, 3], [308, 11, 17, 3]], '#ffd23f') },
  blow1: boom(6, 18, 6.5, '#ffd23f', '#fffbe0'), blow2: boom(7, 26, 8, '#ff8a1f', '#ffe066', 0.4), blow3: boom(7, 28, 5, '#ff6a2b', '#ffd23f', 0.6), blow4: { shape: rays(Array.from({ length: 7 }, (_, i) => [i * 51 + 14, 20, 30, 4] as const), '#ff8a1f') },
  smash1: boom(8, 24, 10, '#fff04a', '#fff'), smash2: boom(9, 39, 12, '#ff5a2b', '#ffd23f', 0.25), smash3: boom(9, 44, 8, '#e8343f', '#ff9a2b', 0.45), smash4: { shape: rays(Array.from({ length: 10 }, (_, i) => [i * 36 + 9, 30, i % 2 ? 42 : 48, 5] as const), '#ff5a2b') },
  streak1: { shape: '', detail: rays(CONE.map(([a, f, l]) => [a, f * 0.6, f * 0.6 + l, 4.4] as const), '#fff') }, streak2: { shape: '', detail: rays(CONE.map(([a, f, l]) => [a, f, f + l * 1.9, 4] as const), '#fff') }, streak3: { shape: '', detail: rays(CONE.map(([a, f, l]) => [a, f + l * 1.3, f + l * 2.2, 2.4] as const), '#fff6d8') },
  chip1: chips([[-30, 12, 3], [-8, 16, 2.4], [14, 13, 3.2], [36, 11, 2.2]], '#ffe066'), chip2: chips([[-36, 25, 2.8], [-12, 33, 2.4], [10, 28, 3], [30, 24, 2]], '#ffd23f'), chip3: chips([[-34, 35, 1.8], [-10, 46, 1.6], [14, 39, 2], [38, 32, 1.4]], '#ffb02e'),
  ring1: ring(34, 4), ring2: ring(38, 2.4), ring3: ring(41, 1.1),
  kick1: puffs([[-3, -3, 4], [-9, -4, 3]]), kick2: puffs([[-6, -5, 4.6], [-14, -6, 3.8], [-20, -3, 2.6]]), kick3: puffs([[-12, -8, 2.8], [-20, -9, 2.4], [-27, -5, 1.8]]),
  wow1: wow('#ff4fd8', 0), wow2: wow('#37e0ff', -1), wow3: wow('#fff04a', 1),
  coin1: coin(8), coin2: coin(5), coin3: coin(1.6), coin4: coin(5),
  wave1: bars([12, 24, 28, 18, 9]), wave2: bars([20, 14, 25, 27, 15]), wave3: bars([26, 19, 11, 22, 27]),
  spark1: burst(13, 6, '#ffd23f'), spark2: burst(20, 7, '#ff8a1f'),
  shield1: { shape: '', detail: line('M-4 -17Q9 0 -4 17', 7, INK) + line('M-4 -17Q9 0 -4 17', 3.6, '#8fe3ff') + line('M8 -9L14 -13M10 0H17M8 9L14 13', 2.4, '#fff') },
  dust1: puffs([[-8, -3, 4], [0, -5, 5], [8, -3, 4]]), dust2: puffs([[-15, -5, 3], [-5, -9, 3.4], [6, -9, 3], [15, -5, 3]]),
  ...dogeArt, ...gigachadArt, ...locksmithArt,
} satisfies Record<string, Art>;
export const rig: Rig = { ink: INK, line: 2, parts: { fx: { at: [0, 0], z: 1, art } }, limbs: {} };
export const poses: Readonly<Record<string, Pose>> = Object.fromEntries(Object.keys(art).map((k) => [k, { fx: { art: k } }]));

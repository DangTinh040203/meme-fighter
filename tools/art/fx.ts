import type { Art, Pose, Rig } from './rig.ts';
import { dogeArt } from './fxParts/doge.ts';
import { gigachadArt } from './fxParts/gigachad.ts';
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
const art = {
  wow1: wow('#ff4fd8', 0), wow2: wow('#37e0ff', -1), wow3: wow('#fff04a', 1),
  coin1: coin(8), coin2: coin(5), coin3: coin(1.6), coin4: coin(5),
  wave1: bars([12, 24, 28, 18, 9]), wave2: bars([20, 14, 25, 27, 15]), wave3: bars([26, 19, 11, 22, 27]),
  spark1: burst(13, 6, '#ffd23f'), spark2: burst(20, 7, '#ff8a1f'),
  shield1: { shape: '', detail: line('M-4 -17Q9 0 -4 17', 7, INK) + line('M-4 -17Q9 0 -4 17', 3.6, '#8fe3ff') + line('M8 -9L14 -13M10 0H17M8 9L14 13', 2.4, '#fff') },
  dust1: puffs([[-8, -3, 4], [0, -5, 5], [8, -3, 4]]), dust2: puffs([[-15, -5, 3], [-5, -9, 3.4], [6, -9, 3], [15, -5, 3]]),
  ...dogeArt, ...gigachadArt,
} satisfies Record<string, Art>;
export const rig: Rig = { ink: INK, line: 2, parts: { fx: { at: [0, 0], z: 1, art } }, limbs: {} };
export const poses: Readonly<Record<string, Pose>> = Object.fromEntries(Object.keys(art).map((k) => [k, { fx: { art: k } }]));

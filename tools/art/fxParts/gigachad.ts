import type { Art } from '../rig.ts';
const INK = '#15161b', PURPLE = '#b14bff', PINK = '#ff4fa3', WHITE = '#ffffff';
const line = (d: string, w: number, c: string) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`;
const only = (detail: string): Art => ({ shape: '', detail });
/** ba cột nhạc mọc từ dưới đất, chân ở y = 0 */
const column = (hs: readonly number[]): Art => ({ shape: hs.map((h, i) => `<rect x="${-15 + i * 10}" y="${-h}" width="9" height="${h}" rx="1" fill="${[PURPLE, PINK, '#e9e4ff'][i % 3]}"/>`).join('') + '', detail: hs.map((h, i) => Array.from({ length: Math.trunc(h / 8) }, (_, k) => line(`M${-14 + i * 10} ${-8 - k * 8}H${-7 + i * 10}`, 1, INK)).join('')).join('') });
const star = (r: number, c: string) => fill(`M0 ${-r}Q0 0 ${r} 0Q0 0 0 ${r}Q0 0 ${-r} 0Q0 0 0 ${-r}Z`, c);
/** lưỡi liềm chém: phần dày ở phía trước mặt */
const slash = (k: number): Art => ({ shape: fill(`M-22 -54C22 ${-46 * k} 34 ${-16 * k} 30 0C34 ${16 * k} 22 ${46 * k} -22 54C2 28 8 12 6 0C8 -12 2 -28 -22 -54Z`, WHITE), detail: line('M-6 -40C18 -24 22 -10 20 0C22 10 18 24 -6 40', 2, '#9aa0ab') });
const crack = (k: number) => only(line(`M0 0L${-14 * k} 3L${-24 * k} 1L${-40 * k} 5M0 0L${12 * k} 4L${26 * k} 1L${42 * k} 4M${-10 * k} 2L${-16 * k} 8M${14 * k} 4L${20 * k} 9M0 0L${3 * k} 9`, 3.4, INK));
/** đồ thị tụt dốc đỏ rực */
const chart = (n: number) => { const d = ['M-34 -44L-20 -26L-14 -34', 'M-34 -44L-20 -26L-14 -34L0 -6L7 -14', 'M-34 -44L-20 -26L-14 -34L0 -6L7 -14L22 26'][n]!; return only(line(d, 9, INK) + line(d, 5, '#ff3b3b') + (n === 2 ? fill('M28 42L12 26L32 18Z', INK) + fill('M26.4 37L15 26.4L29.6 20.8Z', '#ff3b3b') : '')); };
const ring = (rx: number, w: number, c: string) => only(`<ellipse rx="${rx}" ry="${rx * 0.24}" fill="none" stroke="${c}" stroke-width="${w}"/>`);
const Z = (x: number, y: number, k: number) => `M${x} ${y}h${7 * k}l${-7 * k} ${8 * k}h${7 * k}`;
/** Hình hiệu ứng riêng của gigachad; tên phải bắt đầu bằng "gigachad". */
export const gigachadArt: Readonly<Record<string, Art>> = {
  gigachadBar1: column([10, 18, 8]), gigachadBar2: column([34, 52, 26]), gigachadBar3: column([58, 42, 60]), gigachadBar4: column([26, 60, 38]),
  gigachadSlash1: slash(1), gigachadSlash2: slash(0.8),
  gigachadStar1: only(star(20, INK) + star(16, WHITE)), gigachadStar2: only(star(12, INK) + star(9, WHITE)),
  gigachadRing1: ring(24, 5, WHITE), gigachadRing2: ring(44, 3, WHITE),
  gigachadCrack1: crack(0.7), gigachadCrack2: crack(1.3),
  gigachadChart1: chart(0), gigachadChart2: chart(1), gigachadChart3: chart(2),
  gigachadZzz1: only(line(Z(-3, -3, 0.8), 5, INK) + line(Z(-3, -3, 0.8), 2.4, WHITE)), gigachadZzz2: only(line(Z(-8, 2, 0.8) + Z(2, -10, 1.2), 5, INK) + line(Z(-8, 2, 0.8) + Z(2, -10, 1.2), 2.4, WHITE)),
  gigachadPing: only(line('M-16 -2L-24 -4M-11 -13L-17 -20M0 -17V-26M11 -13L17 -20M16 -2L24 -4', 6, INK) + line('M-16 -2L-24 -4M-11 -13L-17 -20M0 -17V-26M11 -13L17 -20M16 -2L24 -4', 3, WHITE)),
  gigachadSpeed: only(line('M-46 -14H10M-30 0H24M-50 13H2', 3, WHITE)),
  gigachadNote: { shape: fill('M-6 8C-6 3 0 2 2 4V-14L13 -17V3C13 9 5 10 5 5C5 1 9 0 10 1V-10L5 -8.6V8C5 14 -6 14 -6 8Z', PINK) },
};

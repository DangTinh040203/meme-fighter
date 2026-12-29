import type { Art } from '../rig.ts';
const INK = '#241712', BODY = '#c9d1dd', DARK = '#8f9aad', GOLD = '#ffd23f', RED = '#e0393e';
const line = (d: string, w: number, c: string) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`;
const only = (detail: string): Art => ({ shape: '', detail });
/** ổ khoá đứng, gốc ở giữa, rộng 22 cao 36 */
const lock = fill('M-12 -3H12V19H-12Z', INK) + line('M-7 -2V-9C-7 -18 7 -18 7 -9V-2', 7.5, INK) + line('M-7 -2V-9C-7 -18 7 -18 7 -9V-2', 3.6, DARK) + fill('M-10 -1H10V17H-10Z', BODY) + fill('M-10 -1H10V3H-10Z', '#eef2f7') + `<circle cy="7" r="3" fill="${INK}"/>` + fill('M-1.4 8H1.4L2.2 13H-2.2Z', INK);
/** đang bay: nằm ngang, càng khoá kéo theo phía sau; vừa khít hộp đạn x 10..48, y 24..48 */
const flying = (turn: number): Art => only(`<g transform="translate(29.5 -36) rotate(${turn - 90})">${lock}</g>`);
// chữ nét tròn, chân chữ y = 0, cao 14: [nét, bề rộng]
const G: Record<string, readonly [string, number]> = {
  A: ['M0 0L5 -14L10 0M2 -5H8', 13], C: ['M9 -11.4C5 -16 0 -13 0 -7C0 -1 5 2 9 -2.6', 12], I: ['M1 -14V0', 5], K: ['M0 -14V0M8 -14L.4 -6L9 0', 12], L: ['M0 -14V0H7', 10], N: ['M0 0V-14L9 0V-14', 12.4], O: ['M5.4 -14C-1.8 -14 -1.8 0 5.4 0C12.6 0 12.6 -14 5.4 -14Z', 14], T: ['M0 -14H10M5 -14V0', 12.5],
  E: ['M7.5 -14H0V0H7.5M0 -7H6', 10.5], R: ['M0 0V-14H5C10.4 -14 10.4 -6.6 5 -6.6H0M5 -6.6L10 0', 12.6], W: ['M0 -14L3.4 0L7 -10L10.6 0L14 -14', 17], D: ['M0 0V-14H3.6C11 -14 11 0 3.6 0H0', 12.6], F: ['M7.5 -14H0V0M0 -7H6', 10.5], H: ['M0 0V-14M9 0V-14M0 -7H9', 12.4], P: ['M0 0V-14H5C10.4 -14 10.4 -6.6 5 -6.6H0', 11.6], S: ['M8.6 -11.6C6.6 -15.4 0 -14.6 .6 -10.4C1.2 -6.4 9 -8 8.8 -3.6C8.6 1 1.4 1 0 -2.8', 12],
  '!': ['M1 -14V-4.6M1 -.2V0', 4.4],
};
const word = (text: string, color: string, size: number, tilt: number): Art => {
  const list = [...text].map((c) => G[c]!), wide = list.reduce((n, [, w]) => n + w, 0); let x = -wide / 2;
  const all = list.map(([d, w]) => { const s = `<g transform="translate(${x.toFixed(1)} 0)">`, out = [s + line(d, 7.4, INK) + '</g>', s + line(d, 3.6, color) + '</g>']; x += w; return out; });
  return only(`<g transform="rotate(${tilt}) scale(${size}) translate(0 7)">${all.map((a) => a[0]).join('')}${all.map((a) => a[1]).join('')}</g>`);
};
const WHAT = 'M-6 -9C-6 -17 7 -17 7 -9C7 -3 0 -4 0 3M0 10V10.4';
/** bản vẽ cuộn lại, buộc dây đỏ, gốc ở giữa, dài 36 */
const rolled = (turn: number): string => `<g transform="rotate(${turn})">${fill('M-19 -6.5H19V6.5H-19Z', INK) + fill('M-17 -4.6H17V4.6H-17Z', '#3f7fd6') + fill('M-17 -4.6H17V-1.8H-17Z', '#7db2f2') + line('M-11 1.6H-3M3 1.6H12M6 -.6V3.4', 0.9, '#dcebff')}<ellipse cx="18" rx="3.4" ry="6.5" fill="${INK}"/><ellipse cx="18" rx="2" ry="4.7" fill="#f4f8ff"/>${line('M18 -1.6C19 -.6 18.6 1.2 17.6 1.4', 0.8, '#3f7fd6') + fill('M-2 -6.5H2V6.5H-2Z', RED)}</g>`;
/** đang bay: cùng gốc với ổ khoá, giữa hộp đạn */
const flyingRoll = (turn: number): Art => only(`<g transform="translate(29.5 -36)">${rolled(turn)}</g>`);
/** một tờ bản vẽ bay phấp phới */
const sheetOf = (turn: number, flat: number): string => `<g transform="rotate(${turn}) scale(1 ${flat})">${fill('M-12 -9Q0 -13 12 -8V9Q0 5 -12 10Z', INK) + fill('M-10.4 -7.4Q0 -11 10.4 -6.6V7.2Q0 3.4 -10.4 8Z', '#f4f8ff') + line('M-7 -3.6Q-1 -6 6 -4M-7 .4Q-3 -1.4 0 -1.2M3 -1V3M-7 4Q-1 1.6 6 3', 1.1, '#3f7fd6')}</g>`;
/** Hình hiệu ứng riêng của Safecracker; tên phải bắt đầu bằng "locksmith". */
export const locksmithArt: Readonly<Record<string, Art>> = {
  locksmithLock1: flying(-5), locksmithLock2: flying(0), locksmithLock3: flying(5),
  locksmithPad: only(lock),
  locksmithDial: only(`<circle r="19" fill="${INK}"/><circle r="17" fill="${BODY}"/>` + Array.from({ length: 12 }, (_, i) => `<g transform="rotate(${i * 30})">${line('M0 -15.4V-12.6', i % 3 ? 1.2 : 2.2, INK)}</g>`).join('') + `<circle r="9.6" fill="${INK}"/><circle r="7.8" fill="${DARK}"/>` + line('M0 -7V7', 4.4, INK) + line('M0 -6.4V6.4', 2.2, '#ffffff') + fill('M0 -17L-3.4 -11H3.4Z', RED)),
  locksmithKey: only(line('M-6 0H15M9 0V6M14 0V5', 6.6, INK) + `<circle cx="-11" r="7" fill="none" stroke="${INK}" stroke-width="6.6"/><circle cx="-11" r="7" fill="none" stroke="${GOLD}" stroke-width="3"/>` + line('M-4 0H15M9 0V6M14 0V5', 3, GOLD)),
  // Day Job: bản vẽ cuộn tròn xoay trong lúc bay, rồi giấy bay tứ tung
  blueprint1: flyingRoll(-8), blueprint2: flyingRoll(26), blueprint3: flyingRoll(-38),
  paper1: only(sheetOf(-14, 1)), paper2: only(sheetOf(18, 0.62)), paper3: only(sheetOf(46, 0.86)),
  /** thước dây kim loại phóng ra, gốc ở đầu bên trái */
  locksmithTape: only(fill('M-3 -5H62V5H-3Z', INK) + fill('M-1 -3H60V3H-1Z', GOLD) + Array.from({ length: 14 }, (_, i) => line(`M${3 + i * 4} -3V${i % 4 ? -0.6 : 1.4}`, 0.9, INK)).join('') + fill('M58 -6H63V7H58Z', INK)),
  locksmithWhat: only(line(WHAT, 8.6, INK) + line(WHAT, 4.4, '#ffe27a')),
  locksmithSnap: word('SNAP!', '#ff8d85', 1.25, -6), locksmithPoof: word('POOF', '#d8dfea', 1.1, 6), locksmithShh: word('SHHH', '#9fb4dd', 0.95, -5), locksmithHired: word('HIRED!', '#8fd0ff', 1.3, -5), locksmithSwish: word('SWISH', '#ffe27a', 0.85, 4),
  locksmithClick: word('CLICK!', '#7dff8a', 1.25, -7), locksmithTick: word('TICK', '#ffffff', 0.8, 6), locksmithClank: word('CLANK!', '#ffe27a', 1.3, 6), locksmithKnock: word('KNOCK', '#ffb347', 1.05, -6), locksmithWeee: word('WEEE', '#ff8d85', 1.2, -8), locksmithOooo: word('OOOO', '#ff8d85', 1.2, 8),
};

/** Sàn đấu: vỉa hè quán trà đá lúc chiều muộn. Vẽ theo 640x360, sàn ở y = 300. */
const INK = '#2b2433';
const line = (d: string, w: number, c: string) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const rect = (x: number, y: number, w: number, h: number, c: string, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${more}/>`;
const G: Record<string, string> = {
  A: 'M0 6L2 0L4 6M.8 4H3.2', B: 'M0 0V6H2.6Q4 6 4 4.4Q4 3 2.6 3H0M0 0H2.4Q3.6 0 3.6 1.5Q3.6 3 2.4 3', C: 'M4 1Q3 0 2 0Q0 0 0 3Q0 6 2 6Q3 6 4 5', D: 'M0 0V6H1.6Q4 6 4 3Q4 0 1.6 0Z', E: 'M4 0H0V6H4M0 3H3',
  G: 'M4 1Q3 0 2 0Q0 0 0 3Q0 6 2 6Q4 6 4 3.4H2.4', H: 'M0 0V6M4 0V6M0 3H4', K: 'M0 0V6M4 0L0 3.4M1.4 2.4L4 6', N: 'M0 6V0L4 6V0', O: 'M2 0Q0 0 0 3Q0 6 2 6Q4 6 4 3Q4 0 2 0Z', R: 'M0 6V0H2.4Q4 0 4 1.6Q4 3.2 2.4 3.2H0M2.2 3.2L4 6', T: 'M0 0H4M2 0V6',
  '3': 'M0 .6Q1 0 2 0Q3.8 0 3.8 1.5Q3.8 2.8 1.6 2.8Q4 2.8 4 4.4Q4 6 2 6Q1 6 0 5.2',
};
const MARK: Record<string, string> = { Ắ: 'A|M.8 -2Q2 -.6 3.2 -2M1.8 -2.8L3 -4', Ê: 'E|M.8 -1L2 -2.2L3.2 -1', Ô: 'O|M.8 -1L2 -2.2L3.2 -1', À: 'A|M1 -2.6L2.4 -1.2', Á: 'A|M1.6 -1.2L3 -2.6', Đ: 'D|M-1 3H1.6' };
export const text = (s: string, x: number, y: number, size: number, w: number, c: string): string => `<g transform="translate(${x} ${y}) scale(${size})">${[...s].map((ch, i) => { const [base, mark = ''] = (MARK[ch] ?? ch).split('|'); return ch === ' ' ? '' : `<g transform="translate(${i * 5.6} 0)">${line((G[base!] ?? '') + mark, w, c)}</g>`; }).join('')}</g>`;

const house = (x: number, y: number, w: number, c: string, lit: readonly number[]) => rect(x, y, w, 300 - y, c) + Array.from({ length: Math.trunc((200 - y) / 26) * 2 }, (_, i) => rect(x + 7 + (i % 2) * (w / 2 - 2), y + 10 + Math.trunc(i / 2) * 26, w / 2 - 12, 14, lit.includes(i) ? '#ffd98a' : '#4a4a75')).join('');
const stool = (x: number, y: number, c: string, d: string) => `<path d="M${x - 9} ${y}L${x - 6} ${y - 16}H${x + 6}L${x + 9} ${y}H${x + 5}L${x + 3} ${y - 10}H${x - 3}L${x - 5} ${y}Z" fill="${d}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>` + rect(x - 9, y - 20, 18, 5, c, `rx="2" stroke="${INK}" stroke-width="1.5"`);
export const stage = (): string => [
  rect(0, 0, 640, 360, '#6d6fae'), rect(0, 70, 640, 80, '#9a86b8'), rect(0, 118, 640, 60, '#d39aa8'), `<circle cx="470" cy="92" r="26" fill="#ffd9a0"/>`,
  house(8, 78, 62, '#5d5c8f', [1, 4]), house(74, 104, 54, '#66639a', [2]), house(150, 60, 58, '#57568a', [0, 3, 7]), house(214, 112, 66, '#625f95', [1]), house(330, 88, 60, '#5b5a8d', [2, 5]), house(396, 120, 50, '#67649b', [0]), house(500, 70, 64, '#5a598c', [1, 6]), house(570, 100, 62, '#64619a', [3]),
  // tường
  rect(0, 160, 640, 130, '#86b8b0'), rect(0, 160, 640, 7, '#6b9d97'), rect(0, 262, 640, 28, '#74a59f'), line('M0 160H640', 2, INK),
  `<path d="M96 196l16 -6 20 5 6 14 -14 10 -22 -4Z" fill="#a5cdc5"/><path d="M560 214l22 -4 12 10 -8 13 -24 0Z" fill="#a5cdc5"/>`,
  // cửa cuốn
  rect(236, 172, 130, 118, '#a7b0c4', `stroke="${INK}" stroke-width="2"`), ...Array.from({ length: 11 }, (_, i) => line(`M238 ${182 + i * 10}H364`, 1, '#8791a8')), rect(228, 164, 146, 12, '#c25b4e', `stroke="${INK}" stroke-width="2"`),
  // quảng cáo
  text('KHOAN CẮT BÊ TÔNG', 20, 224, 2, 0.9, '#c8473c'), text('TRÀ ĐÁ 3K', 250, 206, 2.1, 1, '#c8473c'),
  rect(516, 180, 66, 30, '#f6efd8', `transform="rotate(-3 549 195)" stroke="${INK}" stroke-width="1.6"`), text('KHOAN BÊ TÔNG', 521, 193, 0.8, 0.9, '#3a5fae'),
  // cột điện, dây điện
  rect(424, 40, 10, 250, '#8d8a93', `stroke="${INK}" stroke-width="2"`), rect(404, 56, 50, 6, '#6e6a75', `stroke="${INK}" stroke-width="1.6"`), rect(410, 76, 38, 16, '#5d5a66', `stroke="${INK}" stroke-width="1.6"`),
  ...[52, 56, 60, 66, 72, 80].map((y, i) => line(`M0 ${y - 14 + i * 3}Q210 ${y + 26 + i * 5} 429 ${y}Q540 ${y + 12 + i * 3} 640 ${y - 8 + i * 2}`, 1.3, INK)), `<circle cx="429" cy="106" r="11" fill="none" stroke="${INK}" stroke-width="1.6"/><circle cx="431" cy="108" r="8" fill="none" stroke="${INK}" stroke-width="1.6"/>`,
  // vỉa hè
  rect(0, 288, 640, 72, '#c79a86'), rect(0, 288, 640, 5, '#a87c6b'), line('M0 288H640', 2, INK), ...Array.from({ length: 5 }, (_, i) => line(`M0 ${301 + i * i * 3 + i * 6}H640`, 1, '#b08472')), ...Array.from({ length: 25 }, (_, i) => line(`M${(i - 12) * 34 + 320} 293L${(i - 12) * 62 + 320} 360`, 1, '#b08472')),
  // bàn ghế
  stool(180, 289, '#e2574c', '#b23f38'), stool(214, 291, '#4b7fd1', '#3560a8'), stool(398, 290, '#e2574c', '#b23f38'),
  // mèo ngồi xem
  `<g transform="translate(596 160)"><path d="M-11 0C-13 -12 -8 -17 -8 -22L-10 -31L-4 -27H3L9 -31L7 -21C10 -15 13 -8 11 0Z" fill="#3b3450" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M-6 -21.6H-1M2 -21.6H6" stroke="#ffe27a" stroke-width="2.4" stroke-linecap="round"/><path d="M11 -2C20 2 20 12 14 18" fill="none" stroke="#3b3450" stroke-width="4.5" stroke-linecap="round"/></g>`,
].join('');

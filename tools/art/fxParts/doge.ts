import type { Art } from '../rig.ts';
const INK = '#241712';
const line = (d: string, w: number, c: string) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d: string, c: string, more = '') => `<path d="${d}" fill="${c}" ${more}/>`;
const dot = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;

// Chữ viết tay nguệch ngoạc: [nét, bề rộng], đường chân chữ y = 0
const G: Record<string, readonly [string, number]> = {
  a: ['M6 -6C4 -8.4 0 -7 0 -3.4C0 .6 5 .6 6 -3V-7.6L6.6 0', 8], c: ['M6 -6.4C3 -9 0 -6.4 0 -3.6C0 .4 4 1 6.2 -1.2', 7.6], e: ['M.4 -4H6C6 -9 0 -8.6 0 -3.6C0 .6 4 .8 6.2 -1.2', 7.8],
  f: ['M5.4 -12.4C2.4 -13.4 2 -10.4 2 -7V.4M0 -7H5', 6.4], g: ['M6 -6C4 -8.6 0 -7.4 0 -3.6C0 .4 5 .4 6 -3V-7.4V1.6C6 5.4 1.6 5.6 .4 3.2', 8], h: ['M0 -12.6V0M0 -4.6C1 -8 5.6 -8.2 5.6 -4V0', 7.8],
  i: ['M.6 -7V0M.6 -11.2V-11', 3.6], k: ['M0 -12.6V0M5 -7.4L.4 -3.4L5.4 0', 7.2], l: ['M.6 -12.6V0', 3.6], m: ['M0 -7.4V0M0 -4.6C1 -8 4.4 -8 4.4 -4V0M4.4 -4.6C5.4 -8 9 -8 9 -4V0', 11.2],
  o: ['M3.2 -7.6C-1 -7.6 -1 0 3.2 0C7.4 0 7.4 -7.6 3.2 -7.6Z', 8.2], r: ['M0 -7.4V0M0 -4C.6 -7 3 -8 5 -6.8', 6.6], s: ['M5 -6.6C3 -8.6 0 -7.4 .6 -5.4C1.4 -3.6 5 -4 5 -1.8C5 .6 1.4 .6 0 -1', 6.8], t: ['M2.4 -11.6V-1.6C2.4 .2 4 .4 5 -.4M0 -7.6H5', 6.6],
  u: ['M0 -7.4V-3C0 .8 5 .8 5.8 -2.6V-7.4V0', 7.8], v: ['M0 -7.4L3 0L6 -7.4', 7.6], w: ['M0 -7.4L2.4 0L4.8 -6L7.2 0L9.4 -7.4', 11.4], y: ['M0 -7.4L3 -.6M6 -7.4L1.6 4.4', 7.4], '!': ['M1 -12.6V-4M1 -.2V0', 4.4],
  B: ['M0 0V-14H5C10 -14 9.6 -7.4 4.6 -7.4H0M4.6 -7.4C11 -7.4 10.4 0 5 0H0', 12], O: ['M5.4 -14C-1.8 -14 -1.8 0 5.4 0C12.6 0 12.6 -14 5.4 -14Z', 14], N: ['M0 0V-14L9 0V-14', 12.4], K: ['M0 -14V0M8 -14L.4 -6L9 0', 12],
  d: ['M6 -6C4 -8.4 0 -7 0 -3.4C0 .6 5 .6 6 -3M6 -12.6V0', 8.2], n: ['M0 -7.4V0M0 -4.6C1 -8 5.6 -8.2 5.6 -4V0', 7.8], p: ['M0 -7.4V5M0 -4C0 -8.4 6 -8.4 6 -3.8C6 .6 0 .8 0 -3', 8.2],
  A: ['M0 0L5 -14L10 0M2 -5H8', 13], E: ['M7.5 -14H0V0H7.5M0 -7H6', 10.5], L: ['M0 -14V0H7', 10], M: ['M0 0V-14L6 -5L12 -14V0', 15], S: ['M8.6 -11.6C6.6 -15.4 0 -14.6 .6 -10.4C1.2 -6.4 9 -8 8.8 -3.6C8.6 1 1.4 1 0 -2.8', 11.6], W: ['M0 -14L3.4 0L7 -10L10.6 0L14 -14', 17],
};
const word = (s: string, color: string, size: number, tilt: number, ink = 4.6, w = 2.1): string => {
  let x = 0; const at = [...s].map((ch) => { const g = G[ch], here = x; x += g?.[1] ?? 4.6; return g ? `<g transform="translate(${here} 0)">%${ch}%</g>` : ''; }).join('');
  const draw = (lw: number, c: string) => at.replace(/%(.)%/g, (_, ch: string) => line(G[ch]![0], lw, c));
  return `<g transform="rotate(${tilt}) scale(${size}) translate(${-x / 2} 5)">${draw(ink, INK)}${draw(w, color)}</g>`;
};
const say = (s: string, color: string, size: number, tilt: number): Art => ({ shape: '', detail: word(s, color, size, tilt) });
const star = (n: number, out: number, inn: number, c: string, sy = 1) => fill('M' + Array.from({ length: n * 2 }, (_, i) => { const a = (i * Math.PI) / n - Math.PI / 2, d = i % 2 ? inn : out * (i % 4 ? 0.84 : 1); return `${(Math.cos(a) * d).toFixed(1)} ${(Math.sin(a) * d * sy).toFixed(1)}`; }).join('L') + 'Z', c);
/** đồng xu dấu chân chó, xoay bốn nhịp */
const coin = (rx: number): Art => ({ shape: `<ellipse rx="${rx}" ry="10" fill="#ffd34d"/>`, detail: rx < 4 ? '' : `<g transform="scale(${rx / 10} 1)"><circle r="7.4" fill="#f2b11f"/>${fill('M-3.6 3.4C-3.6 .6 -1.6 -.6 0 -.6C1.6 -.6 3.6 .6 3.6 3.4C3.6 5.6 -3.6 5.6 -3.6 3.4Z', INK)}${dot(-4, -1.6, 1.3, INK)}${dot(-1.4, -3.8, 1.4, INK)}${dot(1.6, -3.8, 1.4, INK)}${dot(4.2, -1.6, 1.3, INK)}</g>` });
/** cột lửa phụt xuống dưới */
const flame = (w: number, h: number, k: number): Art => ({ shape: fill(`M${-w} 0C${-w * 1.5} ${h * 0.4} ${-w * 0.5 + k} ${h * 0.6} ${k} ${h}C${w * 0.5 + k} ${h * 0.6} ${w * 1.5} ${h * 0.4} ${w} 0Z`, '#ff7a1f'), detail: fill(`M${-w * 0.56} 0C${-w * 0.8} ${h * 0.3} ${-w * 0.2} ${h * 0.5} ${k * 0.6} ${h * 0.7}C${w * 0.3} ${h * 0.5} ${w * 0.8} ${h * 0.3} ${w * 0.56} 0Z`, '#ffe066') });
/** hào quang gai, nằm quanh thân */
const aura = (k: number): Art => ({ shape: '', detail: fill('M' + Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2, d = i % 2 ? 1 : 0.76 + ((i * 7 + k * 5) % 5) * 0.02; return `${(Math.cos(a) * 58 * d).toFixed(1)} ${(-46 + Math.sin(a) * 62 * d).toFixed(1)}`; }).join('L') + 'Z', k ? '#ffe066' : '#ffb01f', 'opacity=".8"') });
const rocket = (k: number): Art => ({
  shape: flame(9, 34 + k * 8, k * 4 - 2).shape + fill('M-11 -22L-24 6L-10 0ZM11 -22L24 6L10 0Z', '#e0393e') + fill('M0 -96C13 -82 15 -50 13 0H-13C-15 -50 -13 -82 0 -96Z', '#f4f4f6'),
  detail: flame(9, 34 + k * 8, k * 4 - 2).detail + fill('M0 -96C7 -88 11 -78 12.6 -68H-12.6C-11 -78 -7 -88 0 -96Z', '#e0393e') + line('M-13.6 -16H13.6', 3, '#c9ccd6') + `<circle cy="-46" r="8.6" fill="#ffd34d" stroke="${INK}" stroke-width="2"/>` + fill('M-3.4 -42.8C-3.4 -45.4 -1.6 -46.4 0 -46.4C1.6 -46.4 3.4 -45.4 3.4 -42.8C3.4 -40.8 -3.4 -40.8 -3.4 -42.8Z', INK) + dot(-3.6, -47, 1.2, INK) + dot(0, -49, 1.3, INK) + dot(3.6, -47, 1.2, INK) + line('M8 -62V-24', 2.4, '#d5d8e2'),
});
const drops = (k: number): Art => ({ shape: '', detail: Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 360 + k * 15, r = 30 + (i % 3) * 8; return `<g transform="rotate(${a}) translate(${r} 0) rotate(-90)">${fill('M0 -6C3 -1 4 1 4 3A4 4 0 0 1 -4 3C-4 1 -3 -1 0 -6Z', '#6fd0ff', `stroke="${INK}" stroke-width="1.4"`)}</g>`; }).join('') });

/** Hình hiệu ứng riêng của doge; tên phải bắt đầu bằng "doge". */
export const dogeArt: Readonly<Record<string, Art>> = {
  dogeWow: say('wow', '#ff4fd8', 1.35, -10), dogeFight: say('such fight', '#37e0ff', 1.05, 7), dogeSkill: say('very skill', '#fff04a', 1.05, -7), dogeOuch: say('much ouch', '#7dff6a', 1.05, 9), dogeFast: say('so fast', '#ff9a3c', 1.15, -5), dogeYum: say('much yum', '#ff8fb5', 1.05, 6), dogeBoop: say('boop', '#ffffff', 1.1, -8),
  dogeFake: say('very fake', '#7dff6a', 1.1, -6), dogeHehe: say('hehe', '#ffffff', 1, 8), dogeNom: say('nom', '#ff8fb5', 1.15, -9), dogeNom2: say('nom', '#fff04a', 1, 9), dogeHeal: say('such health', '#7dff6a', 1.1, -5), dogePower: say('such power', '#ffd34d', 1.2, -6), dogeStrong: say('very strong', '#ff9a3c', 1.1, 7),
  dogeBonk: { shape: star(11, 44, 29, '#ffd23f', 0.72), detail: star(11, 36, 25, '#ff5a3c', 0.72) + word('BONK!', '#fff', 1.02, -6, 5.6, 2.8) },
  dogeSwole: { shape: star(13, 62, 44, '#ffd23f', 0.6), detail: star(13, 53, 39, '#e8343f', 0.6) + word('SWOLE!', '#fff', 1.15, -6, 5.6, 2.8) },
  dogeKaboom: { shape: star(13, 66, 46, '#fff04a', 0.6), detail: star(13, 57, 41, '#ff7a1f', 0.6) + word('KABOOM!', '#fff', 1.02, -5, 5.6, 2.8) },
  dogeHit1: { shape: star(8, 17, 7, '#fff04a'), detail: star(8, 10, 4, '#fff') }, dogeHit2: { shape: '', detail: star(8, 26, 17, '#ff8a1f') + star(8, 18, 12, '#fff04a') + dot(0, 0, 8, '#fff') },
  dogeRing: { shape: '', detail: `<ellipse rx="9" ry="22" fill="none" stroke="#fff" stroke-width="4"/>` },
  dogeBall: { shape: '<circle r="6.4" fill="#d3f24a"/>', detail: line('M-4.4 -4.4C-1.6 -2 -1.6 2 -4.4 4.4M4.4 -4.4C1.6 -2 1.6 2 4.4 4.4', 1.5, '#fff') },
  dogeKibble: { shape: [[-9, -4], [-3, -13], [6, -7], [1, 3], [11, 3], [-8, 7]].map(([x, y]) => dot(x!, y!, 3.2, '#a8703a')).join('') },
  dogeDirt: { shape: fill('M-8 0L-4 -7L3 -5L6 1L0 5Z', '#8a5a3a') + fill('M8 -10L12 -14L16 -10L12 -6Z', '#a8703a') + fill('M-15 -12L-10 -16L-7 -11L-12 -8Z', '#8a5a3a') },
  dogeDrops1: drops(0), dogeDrops2: drops(1),
  dogeHeart: { shape: fill('M0 7C-13 -2 -8 -11 0 -5C8 -11 13 -2 0 7Z', '#ff5c8a'), detail: line('M-4.6 -4Q-6 -2.6 -5 -.6', 1.6, '#fff') },
  dogeFlame1: flame(8, 34, 3), dogeFlame2: flame(10, 42, -4),
  dogeSmoke: { shape: '', detail: dot(-7, 2, 8, '#efe9df') + dot(6, 3, 9, '#efe9df') + dot(0, -7, 9, '#fff') },
  dogeAura1: aura(0), dogeAura2: aura(1),
  dogeCrack: { shape: '', detail: line('M0 0L-14 4L-24 1L-40 6M0 0L12 5L26 2L42 6M-4 2L-10 9M8 3L16 10', 2.6, INK) },
  dogeBone: {
    shape: `<g fill="#fdf8ec" stroke="${INK}" stroke-width="3"><circle cx="-13" cy="-4.6" r="5.6"/><circle cx="-13" cy="4.6" r="5.6"/><circle cx="13" cy="-4.6" r="5.6"/><circle cx="13" cy="4.6" r="5.6"/></g>`,
    detail: fill('M-13 -4H13V4H-13Z', '#fdf8ec') + line('M-12 -4H12M-12 4H12', 3, INK) + line('M-9 -1.4H5', 1.8, '#d9cbb0'),
  },
  dogeRocket1: rocket(0), dogeRocket2: rocket(1),
  dogeCoin1: coin(10), dogeCoin2: coin(6.4), dogeCoin3: coin(1.8), dogeCoin4: coin(6.4),
};

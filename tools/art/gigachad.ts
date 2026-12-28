import { mix } from './rig.ts';
import type { Art, Bone, LimbPose, PartPose, Pose, Rig, Vec } from './rig.ts';
import type { CharacterSource } from './sheet.ts';
const SKIN = '#dcdee2', SHADE = '#a7aab2', BEARD = '#5d6069', HAIR = '#2f3138', TANK = '#454852', PANTS = '#7c808b', DIM = '#5f636e', INK = '#15161b';
const line = (d: string, w = 1.4, c = INK) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`;
/** tô kèm viền mảnh cùng màu: che đường chỉ sáng ở chỗ hai mảng màu chung mép */
const cover = (d: string, c: string) => `<path d="${d}" fill="${c}" stroke="${c}" stroke-width=".7"/>`;
const upper = (c: string, s: string): Bone => (l) => ({ shape: fill(`M-2 -10C${l * 0.4} -11 ${l * 0.85} -8 ${l + 1} -5V5C${l * 0.85} 8.5 ${l * 0.4} 10 -2 9.5A9.8 9.8 0 0 1 -2 -10Z`, c), detail: line('M5 -9.4C8 -5 7 -1 4 1.6', 1.1, s) });
const fore = (c: string): Bone => (l) => ({ shape: `<circle r="5.6" fill="${c}"/>` + fill(`M0 -5.6C${l * 0.3} -8 ${l * 0.65} -6.6 ${l} -4V4C${l * 0.65} 6.8 ${l * 0.3} 7.6 0 5.6Z`, c) });
const fist = (c: string): Art => ({ shape: `<rect x="-2.5" y="-6.2" width="12.5" height="12.4" rx="4" fill="${c}"/>`, detail: line('M5 -3.4H9.4M5 0H10M5 3.4H9.4', 1.1) });
const hands = (c: string) => ({ fist: fist(c), point: { shape: `<rect x="-2.5" y="-6.2" width="11" height="12.4" rx="4" fill="${c}"/><rect x="4" y="-6.4" width="16.5" height="5.2" rx="2.6" fill="${c}"/>`, detail: line('M5 .4H8.4M5 3.6H8', 1.1) }, open: { shape: fill('M-2 -5C4 -8 8 -7 13 -6.4Q15 -5 13 -3.8L15 -2.4Q16 -.6 14 .4L14.6 2Q14.6 4 12 4L11.6 5.6C8 7.4 2 7 -2 5ZM2 -5C2 -10 6 -11 7 -9L7 -5Z', c), detail: line('M8 -3.6H13M8 .4H14M8 4H12', 1) } });
const thigh = (c: string): Bone => (l) => ({ shape: fill(`M-1 -6.5C${l * 0.4} -7 ${l * 0.8} -6 ${l + 1} -5V5C${l * 0.8} 6 ${l * 0.4} 6.5 -1 6Z`, c) });
const shin = (c: string): Bone => (l) => ({ shape: `<circle r="5" fill="${c}"/>` + fill(`M0 -5L${l - 1} -4V4L0 5Z`, c) });
const shoe: Art = { shape: fill('M-6 4V-2C-6 -5 4 -4 6 -2C9 0 13 0 13 4Z', HAIR), detail: fill('M-6 2.4H13V4H-6Z', '#fff') };

const skull = `<circle cx="-12.6" cy="-18" r="3" fill="${SKIN}"/>` + fill('M-11.4 -26C-12 -36 -6 -37 1 -37C9 -37 13 -35 12.6 -26L13.4 -20L20.4 -11L19 1Q18.6 4.4 15.4 4.4H-10.4Q-13.6 4.4 -14 1L-16.6 -10L-12 -17Z', SKIN);
const beard = cover('M-12 -17.6H-9.6C-9 -12 -7 -8.8 -3.6 -8.8C0 -11.4 8 -11.4 11.4 -8.8C13 -10.6 13.8 -14 13.6 -19.6L20.4 -11L19 1Q18.6 4.4 15.4 4.4H-10.4Q-13.6 4.4 -14 1L-16.6 -10Z', BEARD);
const hair = cover('M-12.4 -17L-13.2 -28C-14 -36 -8 -40.4 3 -40C12 -40 17 -36 13.6 -28.4C9 -32.4 0 -32 -6 -30.8C-9 -29 -9.4 -24 -9.8 -17Z', HAIR);
const nose = fill('M5 -25L8.6 -16.4H4.4Z', SHADE) + line('M5.6 -23.8C6.4 -20.4 8.6 -17.6 8 -15.8H4', 1.3) + line('M-8.6 -15.6L-6 -11.4', 1.2, SHADE) + line('M4.6 -.6V3', 1.5);
const brows = line('M-7.4 -26.8L1.6 -25.2M6.2 -25.2L13 -27.2', 2.5);
const both = (draw: (x: number) => string) => draw(-2.6) + draw(9.4);
const eyes = {
  squint: brows + both((x) => fill(`M${x - 3.4} -22.4L${x + 3.2} -22.8L${x + 2.6} -20.6H${x - 2.8}Z`, '#fff') + `<circle cx="${x + 1}" cy="-21.6" r="1.25" fill="${INK}"/>` + line(`M${x - 3.8} -22.4L${x + 3.6} -23`, 1.5)),
  closed: line('M-7 -28L1.6 -27.4M6.4 -27.4L13 -28.6', 2.3) + both((x) => line(`M${x - 3.4} -22.4Q${x} -20 ${x + 3.2} -22.8`, 1.8)),
  pain: line('M-7.4 -28.4L1.6 -25.2M6.2 -25.2L13 -28.8', 2.5) + line('M-5.6 -23.6L.4 -21.6L-5.6 -19.8M12.6 -23.6L7.4 -21.6L12.6 -19.8', 1.7),
  arch: line('M-7.4 -26.4L1.6 -25.4M6 -28.6Q10 -31.4 13.4 -28.6', 2.5) + both((x) => fill(`M${x - 3.4} -22.4L${x + 3.2} -22.8L${x + 2.6} -20.4H${x - 2.8}Z`, '#fff') + `<circle cx="${x + 1}" cy="-21.6" r="1.25" fill="${INK}"/>` + line(`M${x - 3.8} -22.4L${x + 3.6} -23`, 1.5)),
  dead: both((x) => line(`M${x - 3} -24.4L${x + 2.6} -19.4M${x + 2.6} -24.4L${x - 3} -19.4`, 2)),
  glow: brows + both((x) => fill(`M${x - 4} -22.8L${x + 3.6} -23.4L${x + 3} -20H${x - 3.2}Z`, '#fff')) + line('M-2.6 -21.6L-15 -26M9.4 -21.8L23 -26', 1.3, '#fff'),
};
const lip = fill('M-1.4 -6.4C2 -7.4 8 -7.6 11.6 -8.6C10.6 -4.4 3 -3 -1.4 -6.4Z', SHADE);
const mouths = {
  smirk: lip + line('M-2 -6.6C3 -5 8.6 -5.6 12.6 -9.2', 1.7),
  grin: `<path d="M-2.6 -8.4C3 -7 9 -7.6 12.8 -9.8C12 -2.6 1 -1.4 -2.6 -8.4Z" fill="#fff" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>` + line('M1.6 -7.4V-4.2M5.4 -7.6V-3.4M9 -8.4V-4.6', 0.8),
  yawn: `<ellipse cx="6" cy="-5.6" rx="4.6" ry="4.8" fill="${INK}"/>` + fill('M2.8 -3.4Q6 -5.6 9.2 -3.4Q6 -.6 2.8 -3.4Z', '#fff'),
  kiss: `<ellipse cx="11" cy="-6.6" rx="2.6" ry="3" fill="${SHADE}" stroke="${INK}" stroke-width="1.4"/>`,
  grit: `<path d="M-2.4 -8.6H11.4V-3.8H-2.4Z" fill="#fff" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>` + line('M1.2 -8.4V-4M4.6 -8.4V-4M8 -8.4V-4M-2 -6.2H11', 0.8),
};
const face = (e: keyof typeof eyes, m: keyof typeof mouths): Art => ({ shape: skull, detail: beard + nose + eyes[e] + mouths[m] + hair });
/** tay gồng: bắp tay nổi như quả núi, vẽ từ vai ra; `up` = bắp tay căng tới đâu */
const gun = (c: string, s: string, up: number, flip = false): Art => {
  const side = (body: string) => (flip ? `<g transform="matrix(-1 0 0 1 0 0)">${body}</g>` : body);
  return {
    shape: side(fill(`M-6 -8C0 -9 1 ${-up} 9 ${-up}C15 ${-up} 16 -12 17 -9L12 -25L22 -28C29 -16 33 -4 29 4C25 11 14 11 8 11C0 12 -6 9 -7 4Z`, c) + `<rect x="7" y="-38" width="15.5" height="13.5" rx="4.4" fill="${c}"/>`),
    detail: side(line(`M3 ${-up + 6}C8 ${-up + 2.6} 12 ${-up + 5} 13.6 -7`, 1.2, s) + line('M4 6C12 8 20 6 25 0', 1.2, s) + line('M9 -34.6H14M8.6 -31.4H13.6M9 -28.2H14', 1.1)),
  };
};
const digit = (d: string): Art => ({ shape: '', detail: line(d, 9) + line(d, 5, '#fff') });
const star = (x: number, y: number, r: number) => fill(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`, '#fff');

/** cột nhạc phonk sau lưng: mép ngoài ở x = 64 */
const bars = (hs: readonly number[]): Art => ({ shape: hs.map((h, i) => `<rect x="${-62 + i * 14}" y="${-h}" width="12" height="${h}" fill="${['#b14bff', '#ff4fa3', '#e9e4ff'][i % 3]}"/>`).join('') });

export const rig = {
  ink: INK, line: 2,
  parts: {
    hips: { at: [0, -19], z: 10, art: { stand: { shape: fill('M-10 -4H10L10.6 5H-10.6Z', PANTS), detail: fill('M-10.2 -4H10.2V-1.4H-10.4Z', INK) } } },
    torso: { in: 'hips', at: [0, -3], z: 14, art: { stand: {
      shape: fill('M-9.6 1C-12 -8 -23 -13 -24 -21C-20 -28 21 -28 25 -21C24 -13 12.6 -8 10 1Z', SKIN),
      detail: fill('M-9.6 1C-11 -5 -17 -9 -20.6 -14L-13.6 -18L-12 -26H-8.4C-6 -19 7 -19 10 -26H13.6L15.6 -18L21.8 -14C18 -9 11.4 -5 10 1Z', TANK) + line('M1 -19V-12.6M-15 -14.4C-9 -9.4 -2 -10 1 -13C4 -10 11 -9.4 17 -14.4', 1.3) } } },
    neck: { in: 'torso', at: [0, -27], z: 14, art: {
      stand: { shape: fill('M-22 6C-18 1 -14 -1 -13 -12H15C16 -1 19 1 23 6Z', SKIN), detail: fill('M-13 -12H15L16 -2C10 3.4 -7 3.4 -14 -2Z', SHADE) + line('M-9 1.6L-6.4 5.6M11 1.6L8.4 5.6', 1.2, SHADE) },
      long: { shape: fill('M-22 6C-15 1 -14 -6 -9 -16L17 -62L42 -50L19 -12C16 -4 19 1 23 6Z', SKIN), detail: line('M-3 0L20 -44M8 2L30 -40', 1.8, SHADE) },
    } },
    head: { in: 'torso', at: [1, -31.6], z: 30, art: {
      smirk: face('squint', 'smirk'), closed: face('closed', 'smirk'), grin: face('squint', 'grin'), hurt: face('pain', 'grit'), dead: face('dead', 'grit'), yawn: face('closed', 'yawn'), kiss: face('closed', 'kiss'), arch: face('arch', 'smirk'),
      back: { shape: skull, detail: cover('M-12.4 -8C-16 -30 -8 -40.4 3 -40C15 -40 19 -28 15 -8C8 -4 -6 -4 -12.4 -8Z', HAIR) }, glow: face('glow', 'smirk'),
    } },
    gunB: { in: 'torso', at: [21, -17], z: 13, hidden: true, art: { flex: gun(SHADE, BEARD, 17), pump: gun(SHADE, BEARD, 25) } },
    gunF: { in: 'torso', at: [-20, -17], z: 20, hidden: true, art: { flex: gun(SKIN, SHADE, 17, true), pump: gun(SKIN, SHADE, 25, true) } },
    shades: { in: 'head', at: [0, 0], z: 41, hidden: true, art: { on: { shape: fill('M-13 -25.4H15V-22C15 -17.6 6.4 -16.4 5 -22.6H2.4C1.4 -16.4 -8 -16.4 -8.6 -22.6H-13Z', INK), detail: line('M-5.6 -23.4L-3 -19.6M8.4 -23.4L11 -19.6', 1.4, '#fff') } } },
    boom: { at: [46, 0], z: 3, hidden: true, art: { crack: { shape: [[-34, -3, 5], [-22, -8, 6], [26, -8, 6], [38, -3, 5]].map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q}" fill="#f4ecdf"/>`).join(''), detail: line('M-30 5L-14 1L0 4L12 0L30 5M-6 3L-10 9M8 2L14 9', 3) } } },
    count: { at: [0, 0], z: 42, hidden: true, art: { one: digit('M-58 -94L-50 -102V-78'), two: digit('M-60 -96C-58 -106 -44 -104 -46 -94C-47 -88 -56 -84 -60 -78H-45'), three: digit('M-60 -101C-52 -107 -44 -100 -53 -92C-42 -90 -46 -74 -60 -80M-37 -103V-88M-37 -79.4V-79') } },
    glint: { in: 'head', at: [0, 0], z: 40, hidden: true, art: { jaw: { shape: '', detail: star(19, -8, 9) }, tooth: { shape: '', detail: star(10, -6, 9) }, shade: { shape: '', detail: star(13, -24, 11) } } },
    aura: { at: [0, 0], z: 1, hidden: true, art: {
      a: { shape: '', detail: line('M-46 -12V-34M-40 -58V-78M46 -16V-40M41 -62V-84M-26 -92V-102M28 -92V-104', 2.4, '#fff') },
      b: { shape: '', detail: line('M-46 -28V-52M-39 -74V-92M46 -32V-58M40 -80V-96M-30 -98V-106M-8 -100V-108M14 -100V-110', 2.4, '#fff') },
    } },
    swoosh: { at: [0, 0], z: 26, hidden: true, art: { jaw: { shape: '', detail: fill('M20 -36C52 -50 58 -88 44 -118L36 -112C44 -88 40 -58 20 -36Z', '#fffffff0') }, slap: { shape: '', detail: fill('M-6 -58C16 -70 42 -66 58 -48L48 -44C36 -56 18 -62 -6 -58Z', '#fffffff0') },
      cutA: { shape: fill('M14 -90C48 -88 72 -62 60 -24C58 -50 42 -72 14 -90Z', '#ffffff') }, cutB: { shape: fill('M10 -22C46 -20 74 -44 58 -86C58 -58 40 -36 10 -22Z', '#ffffff') },
      charge: { shape: '', detail: star(54, -58, 12) + star(44, -80, 6) + star(42, -36, 5) }, cutX: { shape: fill('M14 -92C48 -88 72 -62 60 -20C56 -50 42 -72 14 -92ZM10 -18C44 -20 72 -44 60 -90C56 -58 40 -36 10 -18Z', '#ffffff') } } },
    eq: { at: [0, 0], z: 2, hidden: true, art: { a: bars([26, 48, 30, 58, 40, 62, 34, 50, 24]), b: bars([50, 30, 62, 38, 66, 28, 56, 34, 60]), c: bars([36, 64, 44, 66, 30, 58, 46, 66, 40]) } },
  },
  limbs: {
    legB: { in: 'hips', at: [5, 4], z: 6, len: [8, 7], bend: 1, bones: [thigh(DIM), shin(DIM)], end: { shoe }, flat: true },
    legF: { in: 'hips', at: [-5, 4], z: 8, len: [8, 7], bend: 1, bones: [thigh(PANTS), shin(PANTS)], end: { shoe }, flat: true },
    armB: { in: 'torso', at: [23, -18], z: 5, len: [15, 14], bend: -1, bones: [upper(SHADE, BEARD), fore(SHADE)], end: hands(SHADE) },
    armF: { in: 'torso', at: [-22, -17], z: 20, len: [15, 14], bend: 1, bones: [upper(SKIN, SHADE), fore(SKIN)], end: hands(SKIN) },
  },
} satisfies Rig;

type P = Partial<Record<keyof typeof rig.parts, PartPose> & Record<keyof typeof rig.limbs, LimbPose>> & { root?: PartPose };
const on = (base: Pose, change: P): Pose => mix(base, change as Pose);
const stand: Pose = { legF: { to: [-9, -4] }, legB: { to: [7, -4] }, armF: { to: [-29, -18] }, armB: { to: [30, -19] } };
/** đứng, thân nghiêng `deg` (dương = về phía trước) nhưng đầu vẫn thẳng */
const lean = (deg: number, change: P): Pose => on(stand, { ...change, torso: { rot: deg, ...change.torso }, head: { rot: -deg, ...change.head } });
/** ngồi xổm: mặt che gần hết thân */
const squat = (change: P): Pose => on(stand, { legF: { to: [-15, -4], bend: -1 }, legB: { to: [13, -4], bend: 1 }, neck: { hide: true }, armF: { to: [-26, -10] }, armB: { to: [27, -11] }, ...change, hips: { move: [0, 8], ...change.hips }, head: { move: [0, 24], ...change.head } });
/** Dáng ở giữa hai dáng: số thì nội suy, còn hình/z/ẩn thì lấy của dáng gần hơn. */
export const tween = (a: Pose, b: Pose, t: number): Pose => {
  const num = (x: number, y: number) => x + (y - x) * t, near = t < 0.5 ? a : b, vec = (v: number | Vec | undefined, d: number): Vec => (v === undefined ? [d, d] : typeof v === 'number' ? [v, v] : v);
  return Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => near[k]).map((k) => {
    const p = a[k] ?? {}, q = b[k] ?? {}, two = (x: Vec, y: Vec): Vec => [num(x[0], y[0]), num(x[1], y[1])];
    return [k, { ...near[k], ...(p.to && q.to && { to: two(p.to, q.to) }), ...((p.move || q.move) && { move: two(p.move ?? [0, 0], q.move ?? [0, 0]) }),
      ...((p.rot || q.rot) && { rot: num(p.rot ?? 0, q.rot ?? 0) }), ...((p.scale || q.scale) && { scale: two(vec(p.scale, 1), vec(q.scale, 1)) }), ...((p.size || q.size) && { size: num(p.size ?? 1, q.size ?? 1) }) }];
  }));
};
const flat = (change: P): Pose => on(stand, { legF: { to: [-8, 0] }, legB: { to: [7, 0] }, armF: { to: [-52, -42] }, armB: { to: [53, -42] }, ...change });

const sketch = {
  idle1: stand,
  idle2: on(stand, { torso: { scale: [1.05, 1.03] }, head: { scale: [0.952, 0.97] }, armF: { to: [-30, -20] }, armB: { to: [31, -21] } }),
  crouch: squat({}),
  jumpUp: on(stand, { legF: { to: [-7, 0], rot: 35 }, legB: { to: [5, 0], rot: 35 }, armF: { to: [-26, -72], bend: 1 }, armB: { to: [27, -74], bend: -1 } }),
  jumpDown: on(stand, { legF: { to: [-7, -2] }, legB: { to: [6, -2] }, armF: { to: [-52, -42] }, armB: { to: [53, -42] } }),
  hurt: lean(-16, { legB: { to: [9, -7], rot: -20 }, armF: { to: [-40, -52] }, armB: { to: [18, -58] }, head: { rot: -8, art: 'hurt' } }),
  guard: lean(-6, { armB: { to: [25, -66], bend: 1, z: 40 }, armF: { to: [-30, -22] }, head: { art: 'closed' } }),
  guardLow: squat({ armB: { to: [28, -40], bend: 1, z: 40 }, head: { move: [-3, 24], art: 'closed' } }),
  fall1: flat({ root: { rot: -50, move: [30, -18] }, head: { art: 'hurt' } }),
  fall2: flat({ root: { rot: -100, move: [48, -26] }, armF: { to: [-34, -20] }, head: { art: 'hurt' } }),
  lie: flat({ root: { rot: -90, move: [40, -30] }, head: { rot: 78, move: [2, -4] }, armF: { to: [4, -74], bend: -1 }, armB: { to: [14, -26] }, legF: { to: [-26, -3] }, legB: { to: [-13, -4] } }),
  getUp: squat({ head: { move: [2, 24], rot: 8, art: 'hurt' }, armF: { to: [-12, -9] } }),
  ko: flat({ root: { rot: -90, move: [46, -28] }, armF: { to: [-18, -12] }, armB: { to: [48, -50] }, head: { art: 'dead' } }),
  held: on(stand, { legF: { to: [-6, 0] }, legB: { to: [6, 0] }, armF: { to: [-24, -12] }, armB: { to: [24, -12] }, head: { art: 'closed' } }),
  win1: on(stand, { armF: { to: [-35, -58], bend: 1 }, armB: { to: [36, -59], bend: -1 }, head: { art: 'grin' }, glint: { art: 'tooth' } }),
  win2: on(stand, { armF: { to: [-32, -61], bend: 1 }, armB: { to: [33, -62], bend: -1 }, torso: { scale: [1.05, 1.02] }, head: { art: 'grin', scale: [0.952, 0.98] } }),

  dash1: lean(26, { legF: { to: [-24, -9], rot: 40 }, legB: { to: [12, -4] }, armF: { to: [-40, -44] }, armB: { to: [-22, -30], z: 19 }, head: { art: 'closed' } }),
  dive: lean(30, { armF: { to: [-44, -66] }, armB: { to: [-20, -74] }, legF: { to: [6, 0], rot: 20 }, legB: { to: [16, -4], rot: 20 }, head: { art: 'closed' } }),
  dizzy1: lean(-8, { armF: { to: [-30, -14] }, armB: { to: [24, -16] }, head: { art: 'hurt', rot: -12 } }),
  dizzy2: lean(8, { armF: { to: [-18, -14] }, armB: { to: [36, -16] }, head: { art: 'hurt', rot: 12 } }),
  run1: lean(16, { legF: { to: [10, -4] }, legB: { to: [-14, -9], rot: 35 }, armF: { to: [-6, -30] }, armB: { to: [14, -26], z: 19 } }),
  run2: lean(16, { legF: { to: [-18, -9], rot: 35 }, legB: { to: [14, -4] }, armF: { to: [-34, -28] }, armB: { to: [40, -38] }, torso: { move: [0, -2] } }),

  // J1: vừa ngáp vừa chọc một ngón
  finger0: lean(-10, { armB: { to: [18, -46], art: 'point', rot: -50, z: 21 }, armF: { to: [-24, -14] }, head: { art: 'yawn', rot: -8 } }),
  finger1: lean(-14, { armB: { to: [36, -43], art: 'point', rot: 24 }, armF: { to: [-24, -14] }, legB: { to: [10, -4] }, head: { art: 'closed', rot: -6 } }),
  finger2: lean(-2, { armB: { to: [32, -56], art: 'point', rot: -50 }, armF: { to: [-24, -14] }, head: { art: 'yawn', rot: -12 } }),
  // J2: khoe chuột, con chuột phồng lên hất người ta ra
  flexS0: squat({ hips: { move: [-2, 4] }, neck: { hide: false }, head: { move: [-2, 8], art: 'smirk', rot: 6 }, torso: { rot: -8 }, armB: { to: [20, -18], z: 21 }, armF: { to: [-34, -14] } }),
  flexS1: lean(6, { gunB: { art: 'pump', z: 32, scale: 1.25, move: [-2, 4] }, armB: { hide: true }, armF: { to: [-8, -24], bend: -1 }, legF: { to: [-14, -4] }, legB: { to: [13, -4] }, head: { art: 'arch', rot: 6, move: [-7, 0] } }),
  flexS2: lean(0, { gunB: { art: 'flex', z: 32 }, armB: { hide: true }, armF: { to: [-8, -24], bend: -1 }, head: { art: 'kiss', rot: 22, move: [5, 3] } }),
  // J3: ưỡn ngực húc
  chest0: lean(-18, { armF: { to: [-42, -34] }, armB: { to: [4, -30], z: 19 }, legF: { to: [-13, -4] }, head: { art: 'closed', rot: -4 } }),
  chest1: on(stand, { hips: { move: [19, 0] }, torso: { rot: -12, scale: [1.52, 1.3], move: [1, 1] }, neck: { scale: [0.7, 0.8] }, head: { rot: -6, scale: [0.66, 0.77], art: 'grin' }, armF: { to: [-32, -20], bend: -1 }, armB: { to: [6, -24], z: 5 }, legF: { to: [-14, -4], rot: 24 }, legB: { to: [33, -4] } }),
  chest2: on(stand, { hips: { move: [7, 0] }, torso: { rot: -5, scale: [1.1, 1.05] }, head: { rot: 5, scale: [0.91, 0.95], art: 'smirk' }, armF: { to: [-14, -20], bend: -1 }, armB: { to: [20, -20], bend: 1, z: 19 }, legF: { to: [-10, -4] }, legB: { to: [16, -4] } }),
  // J4: búa một tay, rồi búa hai tay
  hammer0: lean(-14, { armF: { to: [-26, -86], bend: 1, z: 60, size: 1.3 }, armB: { to: [24, -30] }, head: { art: 'arch' }, legB: { to: [11, -4] } }),
  hammerA: lean(18, { armF: { to: [58, -38], z: 60, size: 1.5 }, armB: { to: [4, -30], z: 19 }, legF: { to: [-15, -4] }, legB: { to: [13, -4] }, head: { art: 'smirk' } }),
  hammerUp: on(stand, { torso: { move: [0, -3], rot: -8 }, armF: { to: [2, -104], bend: 1, z: 60, size: 1.4 }, armB: { to: [14, -104], bend: -1, size: 1.4 }, legF: { to: [-9, 0], rot: 28 }, legB: { to: [9, 0], rot: 28 }, head: { art: 'grin' }, swoosh: { art: 'charge', move: [8.5, 0] } }),
  hammerB: lean(34, { armF: { to: [57, -22], z: 60, size: 1.6 }, armB: { to: [56, -30], size: 1.6 }, legF: { to: [-18, -4] }, legB: { to: [15, -4] }, head: { art: 'grin', rot: -8 } }),
  dust: on(stand, { armF: { to: [6, -34], art: 'open', bend: -1 }, armB: { to: [14, -40], art: 'open', bend: 1, z: 21 }, head: { art: 'closed', rot: -8 } }),
  // W+J: cuốn tạ, tạ là đối thủ
  curl0: squat({ armB: { to: [24, -8], z: 21, size: 1.2 }, armF: { to: [-28, -16] }, torso: { rot: 10 }, head: { move: [4, 21], art: 'arch', rot: -4 } }),
  curl1: on(stand, { torso: { move: [0, -3], rot: -10 }, gunB: { art: 'pump', scale: 1.35, z: 60, rot: 6, move: [-6, 0] }, armB: { hide: true }, armF: { to: [-30, -14] }, legF: { to: [-13, -4] }, legB: { to: [12, -4] }, head: { art: 'grin', rot: 4, move: [-6, 0] } }),
  curl2: on(stand, { gunB: { art: 'flex', z: 32 }, armB: { hide: true }, armF: { to: [27, -40], bend: -1, art: 'point', z: 60 }, head: { art: 'arch', rot: 8 } }),
  // S+J: hít đất, cả vỉa hè rung
  push0: lean(40, { hips: { move: [4, 5] }, armF: { to: [30, -34], art: 'open' }, armB: { to: [46, -34], art: 'open' }, legF: { to: [-18, -7], rot: 30 }, legB: { to: [2, -4] }, head: { art: 'closed', rot: 26 } }),
  push1: on(stand, { root: { rot: 84, move: [-4, -21] }, armF: { to: [12, -62], art: 'open', bend: 1 }, armB: { to: [18, -62], art: 'open', bend: 1, rot: 0 }, legF: { to: [2, -2], rot: 60 }, legB: { to: [10, -2], rot: 60 }, head: { art: 'grin', rot: -20 } }),
  push2: on(stand, { root: { rot: 68, move: [-6, -31] }, armF: { to: [34, -66], art: 'open', bend: 1 }, armB: { to: [46, -54], art: 'open', bend: 1 }, legF: { to: [2, -2], rot: 60 }, legB: { to: [12, -2], rot: 60 }, head: { art: 'closed', rot: -26 } }),
  // lướt + J: hích vai, tay kia vẫn vuốt tóc
  comb0: lean(-10, { armF: { to: [-14, -86], art: 'open', bend: 1, z: 60 }, armB: { to: [12, -34], z: 21 }, legF: { to: [-16, -4] }, head: { art: 'arch' } }),
  comb1: on(stand, { hips: { move: [4, 0] }, torso: { rot: 26, scale: 1.08 }, head: { rot: -26, scale: 0.93, art: 'smirk' }, gunB: { rot: -6, move: [-1, 4], scale: 1, z: 32 }, armB: { hide: true }, armF: { to: [-2, -88], art: 'open', bend: 1, z: 60 }, legF: { to: [-24, -7], rot: 30 }, legB: { to: [15, -4] } }),
  comb2: on(stand, { armF: { to: [-4, -92], art: 'open', bend: 1, z: 60 }, armB: { to: [16, -20], bend: 1, z: 19 }, head: { art: 'closed', rot: -10 }, glint: { art: 'jaw' } }),
  // trên không J: nằm võng, duỗi chân
  lounge0: on(stand, { hips: { move: [0, 2] }, torso: { rot: -20 }, head: { rot: 10, art: 'closed' }, armF: { to: [-34, -66], bend: 1 }, armB: { to: [4, -76], bend: -1 }, legF: { to: [4, -8] }, legB: { to: [14, -12], rot: -10 } }),
  lounge1: on(stand, { hips: { move: [-4, 2] }, torso: { rot: -42 }, head: { rot: 24, art: 'closed' }, armF: { to: [-48, -56], bend: 1 }, armB: { to: [-22, -72], bend: -1 }, legF: { to: [24, -10], rot: -34 }, legB: { to: [29, -20], rot: -40 } }),
  // trên không J J: úp rổ
  dunk0: on(stand, { torso: { rot: -14 }, armF: { to: [-8, -100], bend: 1, z: 60, size: 1.3 }, armB: { to: [16, -102], bend: -1, size: 1.3 }, legF: { to: [-12, -8], rot: 40 }, legB: { to: [6, -12], rot: 40 }, head: { art: 'arch' } }),
  dunk1: on(stand, { torso: { rot: 36 }, armF: { to: [32, -9], z: 60, size: 1.35 }, armB: { to: [28, -14], size: 1.4 }, legF: { to: [-20, -14], rot: 50 }, legB: { to: [-4, -8], rot: 40 }, head: { rot: -30, art: 'grin' } }),

  // U: tụt mood, rồi BASS DROP
  flex0: squat({ hips: { move: [0, 5] }, head: { move: [0, 14], art: 'closed', rot: 14 }, armF: { to: [-6, -26], z: 60 }, armB: { to: [8, -28], z: 19 }, legB: { to: [16, -14], rot: -10 } }),
  flex01: squat({ hips: { move: [0, 7] }, head: { move: [0, 20], art: 'glow', rot: 4 }, armF: { to: [-16, -14], z: 60 }, armB: { to: [18, -15], z: 19 } }),
  drop1: on(stand, { gunF: { art: 'flex' }, gunB: { art: 'flex' }, armF: { hide: true }, armB: { hide: true }, legF: { to: [-15, -4] }, legB: { to: [14, -4] }, hips: { move: [0, 2] }, head: { art: 'grin' }, eq: { art: 'a' } }),
  drop2: on(stand, { gunF: { art: 'pump', scale: 1.12 }, gunB: { art: 'pump', scale: 1.12 }, armF: { hide: true }, armB: { hide: true }, torso: { scale: [1.08, 1.04] }, legF: { to: [-15, -4] }, legB: { to: [14, -4] }, head: { art: 'glow', scale: [0.93, 0.96] }, eq: { art: 'b' } }),
  drop3: on(stand, { gunF: { art: 'flex', rot: 14 }, gunB: { art: 'flex', rot: -14 }, armF: { hide: true }, armB: { hide: true }, hips: { move: [0, 3] }, legF: { to: [-15, -4] }, legB: { to: [14, -4] }, head: { art: 'grin', rot: 8 }, eq: { art: 'c' } }),
  // O: nah, I'd win
  nah1: on(stand, { torso: { move: [0, -2], scale: 1.04 }, armF: { to: [-46, -48], art: 'open', bend: -1 }, armB: { to: [47, -50], art: 'open', bend: 1 }, legF: { to: [-14, -4] }, legB: { to: [13, -4] }, head: { art: 'glow', rot: -10, scale: 0.96 }, aura: { art: 'b' } }),
  // hướng + U: tập tạ bằng người
  grab0: lean(-4, { armF: { to: [-44, -52], art: 'open' }, armB: { to: [44, -54], art: 'open' }, head: { art: 'arch' } }),
  grab1: lean(12, { armF: { to: [32, -34], art: 'open' }, armB: { to: [38, -48], art: 'open' }, legF: { to: [-14, -4] } }),
  hug: lean(6, { armF: { to: [30, -36], art: 'open', z: 60 }, armB: { to: [26, -44], art: 'open' }, head: { art: 'closed' } }),
  lift: on(stand, { armF: { to: [-20, -98], art: 'open', bend: 1 }, armB: { to: [24, -98], art: 'open', bend: -1 }, legF: { to: [-14, -4] }, legB: { to: [12, -4] }, head: { art: 'closed' } }),
  rep: squat({ armF: { to: [-20, -74], art: 'open', bend: 1 }, armB: { to: [24, -74], art: 'open', bend: -1 }, head: { move: [0, 24], art: 'closed' } }),
  heave: lean(-24, { armF: { to: [-44, -88], art: 'open', bend: 1 }, armB: { to: [-4, -100], art: 'open', bend: -1 }, legF: { to: [-14, -4] }, legB: { to: [12, -6], rot: -20 }, head: { art: 'arch' } }),
  slam: lean(34, { armF: { to: [36, -18], art: 'open', z: 60 }, armB: { to: [42, -24], art: 'open' }, legF: { to: [-18, -4] }, legB: { to: [14, -4] }, head: { rot: -20, art: 'grin' }, boom: {} }),
  grabMiss: lean(-4, { armF: { to: [20, -42], art: 'open' }, armB: { to: [-14, -36], art: 'open', z: 19 }, head: { art: 'closed', rot: 12 } }),
  // hướng + J: xách một tay rồi hất như hất áo khoác
  carry: lean(-6, { armB: { to: [36, -58], bend: 1, z: 40 }, armF: { to: [-14, -20], bend: -1 }, head: { art: 'yawn', rot: -8 } }),
  toss: lean(-10, { armB: { to: [34, -88], art: 'open', bend: -1 }, armF: { to: [-14, -20], bend: -1 }, legF: { to: [-13, -4] }, head: { art: 'closed', rot: -14 } }),
  // W+U: cằm lên trời, cổ dài ra
  jaw0: squat({ hips: { move: [-4, 6] }, head: { move: [8, 20], rot: 22, art: 'arch' }, glint: { art: 'jaw' } }),
  jaw1: on(stand, { neck: { art: 'long' }, head: { move: [35, -54], rot: -118, scale: 1.3, art: 'grin' }, swoosh: { art: 'jaw' }, legF: { to: [-12, -4], rot: 25 }, legB: { to: [6, -5], rot: 25 }, armF: { to: [-44, -26] }, armB: { to: [36, -16] } }),
  jaw12: on(stand, { torso: { move: [0, 0] }, neck: { art: 'long', scale: [1, 0.96] }, head: { move: [34, -47], rot: -104, scale: 1.25, art: 'closed' }, glint: { art: 'jaw' }, legF: { to: [-13, 0], rot: 40 }, legB: { to: [5, 0], rot: 40 }, armF: { to: [-46, -40] }, armB: { to: [40, -28] } }),
  jaw15: on(stand, { neck: { art: 'long', scale: [0.9, 0.6] }, head: { move: [16, -24], rot: -40, scale: 1.12, art: 'closed' }, armF: { to: [-36, -20] }, armB: { to: [34, -20] } }),
  jaw2: on(stand, { armB: { to: [24, -50], bend: 1, z: 40 }, head: { art: 'closed', rot: -8 }, glint: { art: 'jaw' } }),
  // S+U: khoanh tay chờ; trúng thì tát, quay đi, đeo kính
  sigma1: on(stand, { armB: { to: [-10, -35], z: 19, bend: 1 }, armF: { to: [12, -32], bend: -1 }, head: { art: 'closed' }, aura: { art: 'a' } }),
  sigma2: on(stand, { armB: { to: [-10, -35], z: 19, bend: 1 }, armF: { to: [12, -32], bend: -1 }, head: { art: 'closed', move: [0, 3], rot: 5 }, aura: { art: 'b' } }),
  sigma3: on(stand, { armF: { to: [-42, -46], art: 'open', bend: -1 }, armB: { to: [43, -47], art: 'open', bend: 1 }, head: { rot: 10 } }),
  sigmaHit: lean(-6, { armF: { to: [44, -46], art: 'open', size: 1.4 }, armB: { to: [34, -24] }, head: { art: 'closed', rot: -10 }, swoosh: { art: 'slap' } }),
  shade0: on(stand, { head: { art: 'smirk', scale: [-1, 1], move: [-2, 0], rot: 4 }, shades: { move: [0, -34], rot: -30 }, armF: { to: [-14, -20], bend: -1 }, armB: { to: [18, -20], bend: 1, z: 19 } }),
  shade1: on(stand, { head: { art: 'smirk', scale: [-1, 1], move: [-2, 1], rot: 8 }, shades: {}, armF: { to: [-14, -20], bend: -1 }, armB: { to: [18, -20], bend: 1, z: 19 } }),
  shade2: on(stand, { head: { art: 'smirk', scale: [-1, 1], move: [-2, 0], rot: -4 }, shades: {}, glint: { art: 'shade' }, armF: { to: [-18, -72], bend: 1, art: 'point', rot: 50, z: 60 }, armB: { to: [18, -20], bend: 1, z: 19 } }),
  // trên không U: ngồi ghế vô hình mà rơi
  sit0: on(stand, { armB: { to: [-10, -37], z: 19, bend: 1 }, armF: { to: [12, -34], bend: -1 }, legF: { to: [8, -14], rot: -10 }, legB: { to: [18, -16], rot: -10 }, head: { art: 'arch' } }),
  sit1: on(stand, { hips: { move: [-2, 9] }, armB: { to: [-10, -28], z: 19, bend: 1 }, armF: { to: [12, -25], bend: -1 }, legF: { to: [20, 0] }, legB: { to: [29, -6], rot: -14 }, head: { art: 'closed' } }),
  land: squat({ hips: { move: [0, 11], scale: [1.12, 0.85] }, head: { move: [0, 26], art: 'closed' }, armB: { to: [-8, -20], z: 19, bend: 1 }, armF: { to: [12, -18], bend: -1 } }),
  // I: Jawline Slash
  turn0: lean(-8, { head: { scale: [-1, 1], art: 'closed', move: [-3, 0], rot: 10 }, armF: { to: [-16, -20], bend: -1 }, armB: { to: [20, -20], bend: 1, z: 19 }, legF: { to: [-13, -4] }, legB: { to: [11, -4] }, glint: { art: 'jaw' } }),
  cutA: lean(10, { head: { scale: 1.15, move: [8, 2], rot: 12, art: 'smirk' }, armF: { to: [-38, -30] }, armB: { to: [24, -20], z: 19 }, legF: { to: [-15, -4] }, legB: { to: [13, -4] }, swoosh: { art: 'cutA' } }),
  turnA: lean(-4, { head: { scale: [-1.08, 1.08], move: [-6, 0], rot: 14, art: 'arch' }, armF: { to: [-34, -26] }, armB: { to: [30, -24] }, legF: { to: [-15, -4] }, legB: { to: [13, -4] }, swoosh: { art: 'charge' } }),
  cutB: lean(12, { head: { scale: 1.15, move: [9, -2], rot: -22, art: 'grin' }, armF: { to: [-42, -40] }, armB: { to: [28, -18], z: 19 }, legF: { to: [-15, -4] }, legB: { to: [13, -4] }, swoosh: { art: 'cutB' } }),
  windX: lean(-20, { hips: { move: [-3, 3] }, head: { scale: [-1.15, 1.15], move: [-8, 2], rot: 26, art: 'glow' }, armF: { to: [-40, -40] }, armB: { to: [18, -22], z: 19 }, legF: { to: [-16, -4] }, legB: { to: [13, -4] }, swoosh: { art: 'charge' } }),
  cutX: lean(20, { head: { scale: 1.35, move: [14, 4], rot: -8, art: 'glow' }, armF: { to: [-46, -52], art: 'open' }, armB: { to: [-14, -30], art: 'open', z: 19 }, legF: { to: [-20, -4] }, legB: { to: [16, -4] }, swoosh: { art: 'cutX' } }),
  // S+I
  mode1: lean(18, { armF: { to: [46, -36], art: 'open' }, armB: { to: [52, -48], art: 'open' }, legF: { to: [-18, -4] }, legB: { to: [12, -4] }, head: { art: 'glow' } }),
} satisfies Record<string, Pose>;

const { idle1, idle2, run1, run2, lift, rep, hug, hammerB } = sketch;
/** thêm dáng chuyển tiếp để cử động không bị giật */
export const poses: Readonly<Record<string, Pose>> = {
  ...sketch,
  idle12: tween(idle1, idle2, 0.5), run12: on(tween(run1, run2, 0.5), { hips: { move: [0, -2] } }), run21: on(tween(run2, run1, 0.5), { hips: { move: [0, -2] } }),
  lift01: tween(hug, lift, 0.5), rep01: tween(lift, rep, 0.5), lift1: on(lift, { count: { art: 'one' } }), lift2: on(lift, { count: { art: 'two' } }), lift3: on(lift, { count: { art: 'three' }, head: { art: 'arch' } }),
  hammerB2: tween(hammerB, idle1, 0.4),
};

export const source: CharacterSource = {
  rig, poses, p2: { [SKIN]: '#f2c65c', [SHADE]: '#c9953a', [BEARD]: '#7a4d1c', [HAIR]: '#4a2e12', [TANK]: '#8c2f39', [PANTS]: '#a8662b', [DIM]: '#84501f' }, portrait: { pose: on(stand, { armF: { hide: true }, armB: { hide: true } }), view: [-29, -97, 58] },
  actions: {
    idle: { poses: ['idle1', 'idle12', 'idle2', 'idle12'], each: 13 }, run: { poses: ['run1', 'run12', 'run2', 'run21'], each: 4 },
    dash: ['dash1', 'jumpUp', 'dive'], dizzy: { poses: ['dizzy1', 'dizzy2'], each: 12 }, guard: ['guard'],
    prejump: ['crouch'], jump: ['jumpUp', 'jumpDown'], hitstun: ['hurt'], blockstun: ['guardLow'],
    falling: { poses: ['fall1', 'fall2'], each: 6 }, knockdown: ['lie', 'lie', 'getUp'], grabbed: ['held'], ko: ['ko'], win: { poses: ['win1', 'win2'], each: 9 },
  },
  moves: {
    j1: { startup: ['finger0'], active: ['finger1'], recovery: ['finger1', 'finger2', 'finger2', 'idle1'] },
    j2: { startup: ['flexS0'], active: ['flexS1'], recovery: ['flexS1', 'flexS2', 'flexS2', 'idle1'] },
    j3: { startup: ['chest0'], active: ['chest1'], recovery: ['chest1', 'chest2', 'chest2', 'idle1'] },
    j4: { startup: ['hammer0'], active: ['hammerA', 'hammerA', 'hammerA', 'hammerA', 'hammerA', 'hammerUp', 'hammerUp', 'hammerUp', 'hammerB', 'hammerB', 'hammerB', 'hammerB', 'hammerB'], recovery: ['hammerB', 'hammerB2', 'dust', 'dust', 'idle1'] },
    dashJ: { startup: ['comb0'], active: ['comb1'], recovery: ['comb1', 'comb2', 'comb2', 'idle1'] },
    launch: { startup: ['curl0'], active: ['curl1'], recovery: ['curl1', 'curl2', 'curl2', 'idle1'] },
    sweep: { startup: ['push0'], active: ['push1'], recovery: ['push1', 'push2', 'push2', 'crouch'] },
    airJ: { startup: ['lounge0'], active: ['lounge1'], recovery: ['lounge1', 'lounge0', 'jumpDown'] }, airJ2: { startup: ['dunk0'], active: ['dunk1'], recovery: ['dunk1', 'jumpDown'] },
    neutralS: { startup: ['flex0', 'flex0', 'flex0', 'flex01'], active: ['drop1', 'drop3', 'drop2', 'drop1', 'drop2'], recovery: ['drop2', 'curl2', 'curl2', 'idle1'] },
    forwardS: { startup: ['grab0'], active: ['grab1'], recovery: ['grab1', 'grabMiss', 'dust', 'dust', 'idle1'], hit: ['slam', 'hammerB2', 'dust', 'dust'],
      hold: ['hug', 'hug', 'hug', 'lift01', 'lift01', 'lift', 'lift', 'rep01', 'rep', 'rep', 'rep01', 'lift1', 'lift1', 'rep01', 'rep', 'rep01', 'lift2', 'lift2', 'rep01', 'rep01', 'lift3', 'lift3', 'heave', 'heave', 'slam', 'slam'],
      victim: ([[30, 38, 0], [28, 42, 15], [24, 52, 35], [18, 80, 60], [10, 104, 82], [3, 126, 90], [3, 122, 90], [3, 110, 90], [3, 99, 90], [3, 97, 90], [3, 110, 90], [3, 127, 90], [3, 122, 90], [3, 110, 90], [3, 97, 90], [3, 110, 90], [3, 128, 90], [3, 122, 90], [3, 110, 90], [3, 112, 90], [3, 130, 90], [3, 123, 90], [-22, 114, 62], [-26, 110, 52], [40, 92, 140], [46, 32, 180]] as const).map(([x, y, angle]) => ({ x, y, angle })) },
    upS: { startup: ['jaw0'], active: ['jaw1', 'jaw12'], recovery: ['jaw12', 'jaw15', 'jaw2', 'jaw2', 'jaw2', 'idle1'] },
    downS: { startup: ['idle2'], active: { poses: ['sigma1', 'sigma2'], each: 6 }, recovery: ['sigma3'], hit: ['sigmaHit', 'sigmaHit', 'shade0', 'shade0', 'shade1', 'shade1', 'shade2', 'shade2', 'shade2'] },
    throwJ: { startup: ['grab0'], active: ['grab1'], recovery: ['grab1', 'grabMiss'], hold: ['hug', 'carry', 'carry', 'carry', 'toss'], hit: ['toss'],
      victim: [{ x: 32, y: 42, angle: 0 }, { x: 38, y: 58, angle: -8 }, { x: 38, y: 62, angle: 8 }, { x: 38, y: 58, angle: -4 }, { x: 36, y: 108, angle: 50 }] },
    burst: { startup: ['flex01'], active: ['nah1'], recovery: ['nah1', 'sigma3', 'idle1'] },
    airS: { startup: ['sit0'], active: ['sit1'], recovery: ['land', 'land', 'crouch'] },
    ult: { startup: ['turn0'], active: ['cutA', 'turnA', 'cutB', 'turnA', 'cutA', 'windX', 'windX', 'windX', 'cutX', 'cutX', 'cutX'], recovery: ['cutX', 'jaw2', 'jaw2', 'jaw2', 'idle1'] },
    super: { startup: ['nah1'], active: ['mode1'], recovery: ['mode1', 'grabMiss', 'comb2', 'comb2', 'idle1'], hit: ['toss', 'dust'] },
  },
};

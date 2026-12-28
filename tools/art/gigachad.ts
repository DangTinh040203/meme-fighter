import { mix } from './rig.ts';
import type { Art, Bone, LimbPose, PartPose, Pose, Rig } from './rig.ts';
import type { CharacterSource } from './sheet.ts';
const SKIN = '#dcdee2', SHADE = '#a7aab2', BEARD = '#5d6069', HAIR = '#2f3138', TANK = '#454852', PANTS = '#7c808b', DIM = '#5f636e', INK = '#15161b';
const line = (d: string, w = 1.4, c = INK) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`;
/** tô kèm viền mảnh cùng màu: che đường chỉ sáng ở chỗ hai mảng màu chung mép */
const cover = (d: string, c: string) => `<path d="${d}" fill="${c}" stroke="${c}" stroke-width=".7"/>`;
const upper = (c: string, s: string): Bone => (l) => ({ shape: fill(`M-2 -10C${l * 0.4} -11 ${l * 0.85} -8 ${l + 1} -5V5C${l * 0.85} 8.5 ${l * 0.4} 10 -2 9.5A9.8 9.8 0 0 1 -2 -10Z`, c), detail: line('M5 -9.4C8 -5 7 -1 4 1.6', 1.1, s) });
const fore = (c: string): Bone => (l) => ({ shape: `<circle r="5.6" fill="${c}"/>` + fill(`M0 -5.6C${l * 0.3} -8 ${l * 0.65} -6.6 ${l} -4V4C${l * 0.65} 6.8 ${l * 0.3} 7.6 0 5.6Z`, c) });
const fist = (c: string): Art => ({ shape: `<rect x="-2.5" y="-6.2" width="12.5" height="12.4" rx="4" fill="${c}"/>`, detail: line('M5 -3.4H9.4M5 0H10M5 3.4H9.4', 1.1) });
const hands = (c: string) => ({ fist: fist(c), open: { shape: fill('M-2 -5C4 -8 8 -7 13 -6.4Q15 -5 13 -3.8L15 -2.4Q16 -.6 14 .4L14.6 2Q14.6 4 12 4L11.6 5.6C8 7.4 2 7 -2 5ZM2 -5C2 -10 6 -11 7 -9L7 -5Z', c), detail: line('M8 -3.6H13M8 .4H14M8 4H12', 1) } });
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
  dead: both((x) => line(`M${x - 3} -24.4L${x + 2.6} -19.4M${x + 2.6} -24.4L${x - 3} -19.4`, 2)),
  glow: brows + both((x) => fill(`M${x - 4} -22.8L${x + 3.6} -23.4L${x + 3} -20H${x - 3.2}Z`, '#fff')) + line('M-2.6 -21.6L-15 -26M9.4 -21.8L23 -26', 1.3, '#fff'),
};
const lip = fill('M-1.4 -6.4C2 -7.4 8 -7.6 11.6 -8.6C10.6 -4.4 3 -3 -1.4 -6.4Z', SHADE);
const mouths = {
  smirk: lip + line('M-2 -6.6C3 -5 8.6 -5.6 12.6 -9.2', 1.7),
  grin: `<path d="M-2.6 -8.4C3 -7 9 -7.6 12.8 -9.8C12 -2.6 1 -1.4 -2.6 -8.4Z" fill="#fff" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>` + line('M1.6 -7.4V-4.2M5.4 -7.6V-3.4M9 -8.4V-4.6', 0.8),
  grit: `<path d="M-2.4 -8.6H11.4V-3.8H-2.4Z" fill="#fff" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>` + line('M1.2 -8.4V-4M4.6 -8.4V-4M8 -8.4V-4M-2 -6.2H11', 0.8),
};
const face = (e: keyof typeof eyes, m: keyof typeof mouths): Art => ({ shape: skull, detail: beard + nose + eyes[e] + mouths[m] + hair });
const star = (x: number, y: number, r: number) => fill(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`, '#fff');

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
      smirk: face('squint', 'smirk'), closed: face('closed', 'smirk'), grin: face('squint', 'grin'), hurt: face('pain', 'grit'), dead: face('dead', 'grit'), glow: face('glow', 'smirk'),
    } },
    glint: { in: 'head', at: [0, 0], z: 40, hidden: true, art: { jaw: { shape: '', detail: star(19, -8, 9) }, tooth: { shape: '', detail: star(10, -6, 9) } } },
    aura: { at: [0, 0], z: 1, hidden: true, art: {
      a: { shape: '', detail: line('M-46 -12V-34M-40 -58V-78M46 -16V-40M41 -62V-84M-26 -92V-102M28 -92V-104', 2.4, '#fff') },
      b: { shape: '', detail: line('M-46 -28V-52M-39 -74V-92M46 -32V-58M40 -80V-96M-30 -98V-106M-8 -100V-108M14 -100V-110', 2.4, '#fff') },
    } },
    swoosh: { at: [0, 0], z: 26, hidden: true, art: { jaw: { shape: '', detail: fill('M20 -36C52 -50 58 -88 44 -118L36 -112C44 -88 40 -58 20 -36Z', '#fffffff0') }, slap: { shape: '', detail: fill('M-6 -58C16 -70 42 -66 58 -48L48 -44C36 -56 18 -62 -6 -58Z', '#fffffff0') } } },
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
const flat = (change: P): Pose => on(stand, { legF: { to: [-8, 0] }, legB: { to: [7, 0] }, armF: { to: [-52, -42] }, armB: { to: [53, -42] }, ...change });

export const poses = {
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

  jab0: lean(-6, { armB: { to: [16, -34] } }),
  jab1: lean(-14, { armB: { to: [38, -43] }, armF: { to: [-38, -24] } }),
  punch0: lean(-12, { armB: { to: [4, -36], z: 21 }, armF: { to: [-36, -30] }, legF: { to: [-12, -4] } }),
  punch1: lean(5, { armB: { to: [49, -43], size: 1.5 }, armF: { to: [-36, -34] }, legF: { to: [-16, -4] }, legB: { to: [10, -4] } }),
  // J2: đấm vòng tay kia; J3: húc bằng cằm; K2: búa hai tay bổ từ trên xuống
  hook0: lean(-10, { armF: { to: [-40, -50] }, armB: { to: [14, -38] } }),
  hook1: lean(14, { armF: { to: [42, -42], z: 60, size: 1.2 }, armB: { to: [-4, -32], z: 19 }, legF: { to: [-14, -4] } }),
  chin0: lean(-12, { armF: { to: [-40, -30] }, armB: { to: [24, -28] }, head: { art: 'closed', rot: -14 } }),
  chin1: lean(20, { armF: { to: [-34, -44] }, armB: { to: [14, -20], z: 19 }, legF: { to: [-16, -4] }, legB: { to: [12, -4] }, head: { move: [21, 14], rot: -12, scale: 1.15, art: 'grin' }, glint: { art: 'jaw' } }),
  hammer0: lean(-12, { armF: { to: [-10, -100], bend: 1, z: 60 }, armB: { to: [2, -102], bend: -1 }, head: { art: 'grin' } }),
  hammer1: lean(24, { armF: { to: [54, -32], z: 60, size: 1.3 }, armB: { to: [52, -44], size: 1.2 }, legF: { to: [-16, -4] }, legB: { to: [14, -4] }, head: { art: 'grin' } }),
  launch0: squat({ armB: { to: [16, -12], z: 21 }, head: { move: [4, 22], art: 'grin' } }),
  launch1: on(stand, { torso: { move: [0, -4] }, armF: { to: [32, -83], z: 60, size: 1.3 }, armB: { to: [-10, -34], z: 19 }, legF: { to: [-14, -4] }, legB: { to: [12, -4] }, head: { art: 'grin', rot: -10 } }),
  dash1: lean(26, { legF: { to: [-24, -9], rot: 40 }, legB: { to: [12, -4] }, armF: { to: [-40, -44] }, armB: { to: [-22, -30], z: 19 }, head: { art: 'closed' } }),
  dive: lean(30, { armF: { to: [-44, -66] }, armB: { to: [-20, -74] }, legF: { to: [6, 0], rot: 20 }, legB: { to: [16, -4], rot: 20 }, head: { art: 'closed' } }),
  dizzy1: lean(-8, { armF: { to: [-30, -14] }, armB: { to: [24, -16] }, head: { art: 'hurt', rot: -12 } }),
  dizzy2: lean(8, { armF: { to: [-18, -14] }, armB: { to: [36, -16] }, head: { art: 'hurt', rot: 12 } }),
  run1: lean(16, { legF: { to: [10, -4] }, legB: { to: [-14, -9], rot: 35 }, armF: { to: [-6, -30] }, armB: { to: [14, -26], z: 19 } }),
  run2: lean(16, { legF: { to: [-18, -9], rot: 35 }, legB: { to: [14, -4] }, armF: { to: [-34, -28] }, armB: { to: [40, -38] }, torso: { move: [0, -2] } }),
  sweep0: squat({ legB: { to: [10, -6] }, head: { move: [-3, 22] } }),
  sweep1: squat({ hips: { move: [-6, 6] }, legB: { to: [55, -4] }, legF: { to: [-16, -4] }, head: { move: [-4, 24] }, armF: { to: [-34, -8] }, armB: { to: [18, -26] } }),
  airL: on(stand, { legB: { to: [15, -18], rot: -20 }, legF: { to: [-9, -4], rot: 30 }, armF: { to: [-38, -30] }, armB: { to: [24, -30] } }),
  airH0: squat({ hips: { move: [0, -6] }, legF: { to: [-6, -16], rot: 20 }, legB: { to: [8, -16], rot: 20 }, armF: { to: [-34, -54] }, armB: { to: [34, -56] } }),
  airH1: on(stand, { hips: { move: [0, -2] }, legF: { to: [15, 0], rot: -14 }, legB: { to: [23, -1], rot: -14 }, armF: { to: [-36, -56] }, armB: { to: [30, -58] }, head: { art: 'closed' } }),

  flex0: squat({ hips: { move: [0, 3] }, head: { move: [0, 8], art: 'hurt' }, armF: { to: [-4, -26] }, armB: { to: [6, -28], z: 19 }, legB: { to: [16, -14], rot: -10 } }),
  flex1: on(stand, { armF: { to: [-35, -58], bend: 1 }, armB: { to: [36, -59], bend: -1 }, legF: { to: [-15, -4] }, legB: { to: [14, -4] }, head: { art: 'grin' }, aura: { art: 'a' } }),
  grab0: lean(-4, { armF: { to: [-44, -52], art: 'open' }, armB: { to: [44, -54], art: 'open' } }),
  grab1: lean(12, { armF: { to: [32, -34], art: 'open' }, armB: { to: [38, -48], art: 'open' }, legF: { to: [-14, -4] } }),
  hug: lean(6, { armF: { to: [30, -36], art: 'open', z: 60 }, armB: { to: [26, -44], art: 'open' }, head: { art: 'closed' } }),
  lift: on(stand, { armF: { to: [-14, -98], art: 'open', bend: 1 }, armB: { to: [20, -98], art: 'open', bend: -1 }, legF: { to: [-14, -4] }, legB: { to: [12, -4] } }),
  slam: lean(34, { armF: { to: [30, -20], art: 'open', z: 60 }, armB: { to: [38, -24], art: 'open' }, legF: { to: [-14, -4] }, legB: { to: [12, -4] }, head: { rot: -20, art: 'grin' } }),
  grabMiss: lean(-4, { armF: { to: [20, -42], art: 'open' }, armB: { to: [-14, -36], art: 'open', z: 19 }, head: { art: 'closed', rot: 12 } }),
  jaw0: squat({ hips: { move: [-4, 6] }, head: { move: [8, 20], rot: 22, art: 'closed' }, glint: { art: 'jaw' } }),
  jaw1: on(stand, { neck: { art: 'long' }, head: { move: [35, -54], rot: -118, scale: 1.3, art: 'grin' }, swoosh: { art: 'jaw' }, legF: { to: [-12, -4], rot: 25 }, legB: { to: [6, -5], rot: 25 }, armF: { to: [-44, -26] }, armB: { to: [36, -16] } }),
  jaw2: on(stand, { armB: { to: [24, -50], bend: 1, z: 40 }, head: { art: 'closed', rot: -8 }, glint: { art: 'jaw' } }),
  sigma1: on(stand, { armB: { to: [-10, -35], z: 19, bend: 1 }, armF: { to: [12, -32], bend: -1 }, head: { art: 'closed' }, aura: { art: 'a' } }),
  sigma2: on(stand, { armB: { to: [-10, -35], z: 19, bend: 1 }, armF: { to: [12, -32], bend: -1 }, head: { art: 'closed', move: [0, 3], rot: 5 }, aura: { art: 'b' } }),
  sigma3: on(stand, { armF: { to: [-42, -46], art: 'open', bend: -1 }, armB: { to: [43, -47], art: 'open', bend: 1 }, head: { rot: 10 } }),
  sigmaHit: lean(-6, { armF: { to: [44, -46], art: 'open' }, armB: { to: [34, -24] }, head: { art: 'closed', rot: -10 }, swoosh: { art: 'slap' } }),
  mode0: on(stand, { head: { art: 'glow', move: [0, -2], rot: -6 }, armF: { to: [-40, -26] }, armB: { to: [41, -27] }, legF: { to: [-14, -4] }, legB: { to: [12, -4] }, aura: { art: 'b' } }),
  mode1: lean(18, { armF: { to: [46, -36], art: 'open' }, armB: { to: [52, -48], art: 'open' }, legF: { to: [-18, -4] }, legB: { to: [12, -4] }, head: { art: 'glow' } }),
  curl0: on(stand, { armB: { to: [36, -26], bend: -1, z: 60 }, armF: { to: [-24, -22] }, head: { art: 'closed' } }),
  curl1: on(stand, { armB: { to: [36, -56], bend: -1, z: 60 }, armF: { to: [-24, -22] }, head: { art: 'grin' }, glint: { art: 'tooth' } }),
} satisfies Record<string, Pose>;

export const source: CharacterSource = {
  rig, poses, p2: { [SKIN]: '#f2c65c', [SHADE]: '#c9953a', [BEARD]: '#7a4d1c', [HAIR]: '#4a2e12', [TANK]: '#8c2f39', [PANTS]: '#a8662b', [DIM]: '#84501f' }, portrait: { pose: on(stand, { armF: { hide: true }, armB: { hide: true } }), view: [-29, -97, 58] },
  actions: {
    idle: { poses: ['idle1', 'idle2'], each: 26 }, run: { poses: ['run1', 'run2'], each: 6 },
    dash: ['dash1', 'jumpUp', 'dive'], dizzy: { poses: ['dizzy1', 'dizzy2'], each: 12 }, guard: ['guard'],
    prejump: ['crouch'], jump: ['jumpUp', 'jumpDown'], hitstun: ['hurt'], blockstun: ['guardLow'],
    falling: { poses: ['fall1', 'fall2'], each: 6 }, knockdown: ['lie', 'lie', 'getUp'], grabbed: ['held'], ko: ['ko'], win: { poses: ['win1', 'win2'], each: 9 },
  },
  moves: {
    j2: { startup: ['hook0'], active: ['hook1'], recovery: ['hook1', 'idle1'] },
    j3: { startup: ['chin0'], active: ['chin1'], recovery: ['chin1', 'chin1', 'idle1'] },
    j4: { startup: ['hammer0'], active: ['hammer1'], recovery: ['hammer1', 'hammer1', 'idle1'] },
    j1: { startup: ['jab0'], active: ['jab1'], recovery: ['jab1', 'jab0'] }, dashJ: { startup: ['punch0'], active: ['punch1'], recovery: ['punch1', 'punch0', 'idle1'] },
    launch: { startup: ['launch0'], active: ['launch1'], recovery: ['launch1', 'launch1', 'idle1'] }, sweep: { startup: ['sweep0'], active: ['sweep1'], recovery: ['sweep1', 'sweep0', 'crouch'] },
    airJ: { startup: ['jumpUp'], active: ['airL'], recovery: ['airL', 'jumpDown'] }, airJ2: { startup: ['airH0'], active: ['airH1'], recovery: ['airH1', 'jumpDown'] },
    neutralS: { startup: ['flex0'], active: ['flex1'], recovery: ['flex1', 'flex1', 'idle1'] },
    forwardS: { startup: ['grab0'], active: ['grab1'], recovery: ['grab1', 'grabMiss', 'grabMiss', 'grabMiss'], hold: ['hug', 'lift', 'slam'], victim: [{ x: 30, y: 38, angle: 0 }, { x: 3, y: 122, angle: 90 }, { x: 42, y: 34, angle: 180 }], hit: ['slam'] },
    upS: { startup: ['jaw0'], active: ['jaw1'], recovery: ['jaw1', 'jaw2', 'jaw2', 'jaw2'] },
    downS: { startup: ['idle2'], active: { poses: ['sigma1', 'sigma2'], each: 8 }, recovery: ['sigma3'], hit: ['sigmaHit'] },
    throwJ: { startup: ['grab0'], active: ['grab1'], recovery: ['grab1', 'grabMiss'], hold: ['hug', 'lift'], victim: [{ x: 30, y: 38, angle: 0 }, { x: 3, y: 122, angle: 70 }], hit: ['lift'] },
    burst: { startup: ['flex0'], active: ['flex1'], recovery: ['flex1', 'idle1'] },
    airS: { startup: ['airH0'], active: ['airH1'], recovery: ['crouch'] },
    ult: { startup: ['mode0'], active: ['chin1'], recovery: ['chin1', 'chin1', 'idle1'] },
    super: { startup: ['mode0'], active: ['mode1'], recovery: ['mode1', 'grabMiss', 'grabMiss', 'grabMiss', 'grabMiss'], hold: ['curl0', 'curl1', 'curl0', 'curl1'],
      victim: [{ x: 44, y: 26, angle: 90 }, { x: 44, y: 60, angle: 90 }, { x: 44, y: 26, angle: 90 }, { x: 44, y: 60, angle: 90 }], hit: ['slam'] },
  },
};

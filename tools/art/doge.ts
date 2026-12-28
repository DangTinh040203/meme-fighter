import { mix } from './rig.ts';
import type { Art, Bone, LimbPose, PartPose, Pose, Rig, Vec } from './rig.ts';
import type { CharacterSource } from './sheet.ts';
const TAN = '#e5a94e', DARK = '#cd8d35', CREAM = '#fdf0d5', INK = '#241712', PINK = '#f0647a', WOOD = '#c98a4b';
const fill = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`;
/** tô kèm viền mảnh cùng màu: che đường chỉ sáng ở chỗ hai mảng màu chung mép */
const cover = (d: string, c: string) => `<path d="${d}" fill="${c}" stroke="${c}" stroke-width=".7"/>`;
const line = (d: string, w = 1.4, c = INK) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const tube = (r: number, c: string): Bone => (len) => ({ shape: fill(`M0 ${-r}H${len}A${r} ${r} 0 0 1 ${len} ${r}H0A${r} ${r} 0 0 1 0 ${-r}Z`, c) });
const paw: Art = { shape: `<ellipse cx="1.5" rx="6" ry="5" fill="${CREAM}"/>`, detail: line('M4.5 -2.6V0M6.2 1.2 3.8 1.6', 1) };
const foot: Art = { shape: fill('M-6 4C-7 -4 9 -5 11 4Z', CREAM), detail: line('M4.4 1V3.2M7.6 1.4V3.2', 1) };

// ---- đầu: mỗi vẻ mặt = nền chung + mắt + miệng
const skull = fill('M-21 -10C-22 -21 -13 -27 0 -27C13 -27 22 -21 21 -10C21 0 11 5 0 5C-11 5 -21 0 -21 -10Z', TAN);
const earsUp = fill('M-17 -19L-15.5 -32Q-14 -34 -12 -32L-3 -25Z', TAN) + fill('M16 -19L15.5 -32Q14 -34 12 -32L3 -25Z', TAN);
const earsBack = fill('M-12 -24L-29 -27Q-31 -25.6 -29 -24L-18 -14Z', TAN) + fill('M4 -25L-9 -35Q-11.6 -35 -11 -32L-7 -23Z', TAN);
const inner = fill('M-14.5 -23L-13.5 -29L-8.5 -25.5Z', '#f3c6a4') + fill('M14 -23L13.5 -29L8.5 -25.5Z', '#f3c6a4');
const mask = cover('M-20.6 -9C-17 -12.5 -11 -11.5 -8.5 -8C-7 -14 -5.5 -16 -2 -16C1.5 -16 3 -14 4.5 -8C7 -11.5 14 -12.5 20.6 -9C20.5 0 11 4.8 0 4.8C-11 4.8 -20.5 0 -20.6 -9Z', CREAM);
const brows = `<ellipse cx="-10" cy="-20.5" rx="3.6" ry="1.9" transform="rotate(-14 -10 -20.5)" fill="${CREAM}"/><ellipse cx="8" cy="-21.5" rx="3.6" ry="1.9" transform="rotate(10 8 -21.5)" fill="${CREAM}"/>`;
const nose = fill('M-6 -9.6C-6 -12.4 2 -12.4 2 -9.6C2 -7.4 -.4 -6 -2 -6C-3.6 -6 -6 -7.4 -6 -9.6Z', INK) + `<ellipse cx="-3.2" cy="-10.2" rx="1.2" ry=".7" fill="#fff8"/>`;
const both = (draw: (x: number, y: number) => string) => draw(-10, -14.5) + draw(7.6, -14.8);
const eyes = {
  side: both((x, y) => `<g transform="translate(${x} ${y})"><path d="M-5.2 .6C-4 -3.4 3 -4 5.4 -.4C4 3.4 -3.4 3.8 -5.2 .6Z" fill="#fff" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><ellipse cx="2.4" cy="-.2" rx="2.7" ry="2.9" fill="${INK}"/><circle cx="3.2" cy="-1.3" r=".8" fill="#fff"/></g>`),
  wide: both((x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff" stroke="${INK}" stroke-width="1.5"/><circle cx="${x + 1}" cy="${y}" r="1.5" fill="${INK}"/>`),
  happy: both((x, y) => line(`M${x - 4.4} ${y + 1.6}Q${x} ${y - 5} ${x + 4.4} ${y + 1.6}`, 2)),
  pain: line('M-14 -18L-7 -14.4L-14 -11M12 -18L5 -14.4L12 -11', 2),
  dead: both((x, y) => line(`M${x - 3.6} ${y - 3.4}L${x + 3.6} ${y + 3.4}M${x + 3.6} ${y - 3.4}L${x - 3.6} ${y + 3.4}`, 2.2)),
  dizzy: both((x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff" stroke="${INK}" stroke-width="1.5"/>` + line(`M${x} ${y}C${x + 2} ${y - 2} ${x + 3} ${y + 2} ${x} ${y + 2.4}C${x - 4} ${y + 2} ${x - 3} ${y - 3.4} ${x + 1} ${y - 3}`, 1)),
  cool: fill('M-18 -19H17V-15.6H15V-12.4H12V-10H3V-12.4H.6V-15.6H-3V-12.4H-6V-10H-15V-12.4H-18Z', '#111') + fill('M-15 -17.4H-12V-15H-9V-12.6H-12V-15H-15ZM3 -17.4H6V-15H9V-12.6H6V-15H3Z', '#fff'),
};
const mouths = {
  smirk: line('M-2 -6V-3.6M-9.5 -3.4C-8 -.8 -4 -.6 -2 -3.6C0 -.4 5 -.8 7.4 -4.6'),
  shout: fill('M-10 -5C-6 -3.4 3 -3.4 7 -5C9 6 4 12 -1.6 12C-7 12 -12 6 -10 -5Z', '#8f2233') + fill('M-7 7C-5 3 2 3 4.4 7C2 11.6 -5 11.6 -7 7Z', PINK) + line('M-10 -5C-6 -3.4 3 -3.4 7 -5C9 6 4 12 -1.6 12C-7 12 -12 6 -10 -5Z'),
  oh: `<ellipse cx="-2" cy="-1.6" rx="2.6" ry="3" fill="#8f2233" stroke="${INK}" stroke-width="1.4"/>`,
  tongue: line('M-2 -6V-3.6M-9.5 -3.4C-8 -.8 -4 -.6 -2 -3.6C0 -.4 5 -.8 7.4 -4.6') + `<path d="M-1 -1.8H5.4V4C5.4 8.4 -1 8.4 -1 4Z" fill="${PINK}" stroke="${INK}" stroke-width="1.4"/>` + line('M2.2 -1V3.4', 1),
  grit: line('M-9 -2.6L-6.4 -.4L-4 -2.8L-1.6 -.4L.8 -2.8L3.4 -.4L6 -2.8', 1.6),
};
const face = (e: keyof typeof eyes, m: keyof typeof mouths, back = false): Art => ({
  shape: (back ? earsBack : earsUp) + skull + (m === 'shout' ? fill('M-12 0C-12 8 -7 13 -1.6 13C4 13 9 8 9 0Z', CREAM) : ''), detail: (back ? '' : inner) + mask + (e === 'cool' ? '' : brows) + eyes[e] + nose + mouths[m] });

export const rig = {
  ink: INK, line: 2,
  parts: {
    body: { at: [0, -11], z: 10, art: {
      stand: { shape: fill('M-13 3C-17 -8 -13 -26 -8 -31C-3 -35 6 -35 10 -31C15 -25 17 -8 13 3C8 8 -8 8 -13 3Z', TAN), detail: cover('M-2 -31C-8 -22 -8 0 0 5.6C8 7 12 5 13 3C17 -8 15 -25 10 -31Z', CREAM) },
      run: { shape: fill('M-13 3C-17 -8 -13 -26 -8 -31C-3 -35 6 -35 10 -31C15 -25 17 -8 13 3C8 8 -8 8 -13 3Z', TAN), detail: fill('M13 3C17 -8 15 -25 10 -31C6 -24 6 -4 13 3Z', CREAM) },
      loaf: { shape: fill('M-25 -4C-30 -16 -24 -28 -10 -29H8C18 -27 22 -14 19 -4Q-3 -2 -25 -4Z', TAN), detail: fill('M6 -3.4C2 -10 8 -16 19 -14C20 -10 20 -6 19 -4Z', CREAM) + line('M-18 -17C-16 -22 -12 -23.4 -9 -23.6', 1.4, DARK) },
    } },
    tail: { in: 'body', at: [-14, -8], z: 5, art: { curl: { shape: `<circle r="8" fill="${TAN}"/>`, detail: line('M3 -7C-6 -7 -8 3 -1 5C5 6 6 -2 1 -2.4C-2 -2.4 -2 1 0 1', 1.5) } } },
    head: { in: 'body', at: [1, -31], z: 30, art: {
      side: face('side', 'smirk'), smug: face('happy', 'smirk'), shout: face('happy', 'shout'), inhale: face('wide', 'oh'), hurt: face('pain', 'grit'), dead: face('dead', 'tongue'),
      dizzy: face('dizzy', 'tongue'), shock: face('wide', 'grit'), zoom: face('wide', 'tongue', true), cool: face('cool', 'smirk'),
    } },
    bat: { at: [0, 0], z: 25, hidden: true, art: { bat: { shape: fill('M-7 -2.4H6L30 -5C38 -5.6 38 5.6 30 5L6 2.4H-7Q-9 0 -7 -2.4Z', WOOD), detail: line('M-4 -2V2M-1 -2V2M2 -2V2', 1, '#7d4f26') + line('M18 -2.4H28', 1.2, '#e8b77e') } } },
    swoosh: { at: [0, 0], z: 24, hidden: true, art: { bonk: { shape: '', detail: fill('M-6 -78C26 -80 52 -62 59 -30L46 -24C42 -48 22 -66 -6 -78Z', '#fffffff0') } } },
    rocket: { at: [0, 0], z: 9, hidden: true, art: {
      a: { shape: fill('M-6 -4C-8 8 -3 16 0 22C3 16 8 8 6 -4Z', '#ff8a1f') + fill('M-9 -18L-15 -2L-8 -5ZM9 -18L15 -2L8 -5Z', '#d8343f') + fill('M0 -74C9 -64 10 -44 9 -4H-9C-10 -44 -9 -64 0 -74Z', '#f4f4f6'), detail: fill('M0 -74C5 -68 7.6 -61 8.6 -54H-8.6C-7.6 -61 -5 -68 0 -74Z', '#d8343f') + `<circle cy="-40" r="6.4" fill="#f5c431" stroke="${INK}" stroke-width="1.4"/>` + line('M-1.6 -43.4H0C4.4 -43.4 4.4 -36.6 0 -36.6H-1.6ZM-3.4 -40H.6', 1.3) + fill('M-3 -4C-4 4 -1 10 0 13C1 10 4 4 3 -4Z', '#ffe066') },
      b: { shape: fill('M-7 -4C-10 6 -6 9 -4 15C-2 11 0 17 1 26C3 17 9 10 7 -4Z', '#ff8a1f') + fill('M-9 -18L-15 -2L-8 -5ZM9 -18L15 -2L8 -5Z', '#d8343f') + fill('M0 -74C9 -64 10 -44 9 -4H-9C-10 -44 -9 -64 0 -74Z', '#f4f4f6'), detail: fill('M0 -74C5 -68 7.6 -61 8.6 -54H-8.6C-7.6 -61 -5 -68 0 -74Z', '#d8343f') + `<circle cy="-40" r="6.4" fill="#f5c431" stroke="${INK}" stroke-width="1.4"/>` + line('M-1.6 -43.4H0C4.4 -43.4 4.4 -36.6 0 -36.6H-1.6ZM-3.4 -40H.6', 1.3) + fill('M-4 -4C-5 6 0 8 1 16C2 9 5 4 4 -4Z', '#ffe066') },
    } },
    speed: { at: [0, 0], z: 1, hidden: true, art: {
      a: { shape: '', detail: line('M-62 -40H-40M-72 -28H-46M-64 -14H-44', 2.4, '#fff') }, b: { shape: '', detail: line('M-70 -44H-44M-60 -32H-46M-74 -20H-48M-60 -8H-42', 2.4, '#fff') },
      dust: { shape: '', detail: `<circle cx="26" cy="-4" r="5" fill="#fff"/><circle cx="33" cy="-7" r="4" fill="#fff"/><circle cx="-24" cy="-3" r="4" fill="#fff"/>` },
    } },
  },
  limbs: {
    legB: { in: 'body', at: [7, 2], z: 6, len: [5, 5], bend: 1, bones: [tube(5, DARK), tube(4, DARK)], end: { foot }, flat: true },
    legF: { in: 'body', at: [-6, 2], z: 12, len: [5, 5], bend: 1, bones: [tube(5, TAN), tube(4, TAN)], end: { foot }, flat: true },
    armB: { in: 'body', at: [9, -24], z: 8, len: [9, 9], bend: -1, bones: [tube(4.6, DARK), tube(4.2, DARK)], end: { paw } },
    armF: { in: 'body', at: [-7, -23], z: 20, len: [9, 9], bend: -1, bones: [tube(4.8, TAN), tube(4.4, TAN)], end: { paw } },
  },
} satisfies Rig;

type P = Partial<Record<keyof typeof rig.parts, PartPose> & Record<keyof typeof rig.limbs, LimbPose>> & { root?: PartPose };
const on = (base: Pose, change: P): Pose => mix(base, change as Pose);
const stand: Pose = { legF: { to: [-7, -4] }, legB: { to: [8, -4] }, armF: { to: [4, -24] }, armB: { to: [18, -27] } };
/** đứng, thân nghiêng `deg` (dương = về phía trước) nhưng đầu vẫn thẳng */
const lean = (deg: number, change: P): Pose => on(stand, { ...change, body: { rot: deg, ...change.body }, head: { rot: -deg, ...change.head } });
/** ổ bánh mì: thu hết chân tay vào trong */
const loaf = (change: P): Pose => on(stand, { legF: { hide: true }, legB: { hide: true }, armF: { hide: true }, armB: { hide: true }, ...change, body: { art: 'loaf', move: [0, 14], ...change.body }, head: { move: [4, 12], ...change.head }, tail: { move: [-12, -18], ...change.tail } });
/** bốn chân: hông ở `hip`, thân nằm ngang, ngóc `up` độ */
const four = (hip: Vec, up: number, change: P): Pose => on(stand, { ...change, body: { art: 'run', move: [hip[0], hip[1] + 11], rot: 90 - up, ...change.body }, head: { rot: up - 90, ...change.head } });
const flat = (change: P): Pose => on(stand, { legF: { to: [-7, 0] }, legB: { to: [8, 0] }, armF: { to: [-22, -30] }, armB: { to: [24, -30] }, ...change });

/** ôm tên lửa, thân bay lất phất phía sau */
const ride = (flame: 'a' | 'b'): P => ({ rocket: { move: [17, -14], art: flame, z: 15 }, body: { move: [-24, -16], rot: 34 }, head: { art: 'smug', rot: -40 }, legF: { to: [-38, -10], rot: 40 }, legB: { to: [-32, -6], rot: 40 }, armF: { to: [21, -46] }, armB: { to: [24, -56], z: 14 } });

export const poses = {
  idle1: stand,
  idle2: on(stand, { body: { scale: [1.05, 0.96] }, head: { move: [0, 0.6] }, armF: { to: [4, -23] }, armB: { to: [19, -26] } }),
  crouch: loaf({}),
  jumpUp: on(stand, { body: { scale: [0.94, 1.06] }, legF: { to: [-9, 0], rot: 35 }, legB: { to: [4, 0], rot: 35 }, armF: { to: [-14, -52] }, armB: { to: [20, -52] } }),
  jumpDown: on(stand, { legF: { to: [-13, -8], rot: -10 }, legB: { to: [14, -8], rot: -10 }, armF: { to: [-22, -40] }, armB: { to: [25, -40] }, head: { art: 'shock' } }),
  hurt: lean(-20, { legF: { to: [-8, -4] }, legB: { to: [9, -8], rot: -25 }, armF: { to: [-18, -52] }, armB: { to: [16, -50] }, head: { rot: -4, art: 'hurt' } }),
  guard: lean(-8, { armF: { to: [12, -47], z: 40 }, armB: { to: [17, -54], z: 39 } }),
  guardLow: loaf({ head: { move: [1, 13] }, armF: { hide: false, to: [8, -26], z: 40, bend: 1 }, armB: { hide: false, to: [20, -28], z: 39 } }),
  fall1: flat({ root: { rot: -50, move: [22, -14] }, head: { art: 'shock' } }),
  fall2: flat({ root: { rot: -100, move: [38, -22] }, head: { art: 'shock' } }),
  lie: flat({ root: { rot: -90, move: [34, -18] }, armF: { to: [-16, -30] }, armB: { to: [22, -30] } }),
  getUp: loaf({ head: { move: [2, 10], rot: 10, art: 'dizzy' } }),
  ko: flat({ root: { rot: -90, move: [34, -18] }, armF: { to: [-16, -30] }, armB: { to: [22, -30] }, head: { art: 'dead' } }),
  held: on(stand, { legF: { to: [-7, 0] }, legB: { to: [7, 0] }, armF: { to: [-10, -18] }, armB: { to: [14, -18] }, head: { art: 'shock' } }),
  win1: on(stand, { head: { art: 'cool' }, armF: { to: [-15, -24] }, armB: { to: [22, -52] } }),
  win2: on(stand, { head: { art: 'cool', move: [0, 2] }, body: { scale: [1.06, 0.95] }, armF: { to: [-15, -21] }, armB: { to: [24, -46] } }),

  jab0: lean(-8, { armB: { to: [8, -36] }, armF: { to: [-4, -27] } }),
  jab1: lean(8, { armB: { to: [35.5, -42] }, armF: { to: [-6, -26] }, legF: { to: [-9, -4] } }),
  kick0: lean(-10, { legB: { to: [16, -20], rot: -40 }, armF: { to: [-14, -34] }, armB: { to: [12, -34] } }),
  kick1: lean(-34, { body: { move: [-4, -9] }, legB: { to: [53, -41], rot: -84, z: 13 }, legF: { to: [-3, -4] }, armF: { to: [-34, -30] }, armB: { to: [-2, -34] } }),
  // J2: tát bằng tay kia; J3: quay lưng húc mông; K2: song phi hai chân
  slap0: lean(-14, { armF: { to: [-22, -46], z: 31 }, armB: { to: [10, -30] } }),
  slap1: lean(16, { armF: { to: [41.5, -40], z: 31 }, armB: { to: [-6, -24] }, legF: { to: [-12, -4] }, legB: { to: [10, -4] }, head: { art: 'shout' } }),
  butt0: lean(16, { armF: { to: [12, -22] }, armB: { to: [22, -30] }, head: { art: 'smug' } }),
  butt1: on(stand, { root: { scale: [-1, 1] }, body: { move: [-36, -3], rot: 42 }, tail: { scale: 1.25 }, head: { rot: -46, art: 'smug' }, legF: { to: [-24, -4] }, legB: { to: [-10, -4] }, armF: { to: [4, -14] }, armB: { to: [12, -18] } }),
  drop0: loaf({ body: { move: [-6, 4] }, head: { move: [0, 8], art: 'smug' } }),
  drop1: lean(-62, { body: { move: [-12, -24] }, legB: { to: [55, -50], rot: -84, z: 13 }, legF: { to: [55, -36], rot: -84, z: 14 }, armF: { to: [-40, -50] }, armB: { to: [-30, -62] }, head: { art: 'shout' } }),
  launch0: loaf({ armF: { hide: false, to: [18, -6] }, head: { art: 'smug' } }),
  launch1: on(stand, { body: { move: [2, -6], scale: [0.94, 1.06] }, armF: { to: [35.5, -88], z: 31 }, armB: { to: [-14, -30] }, legF: { to: [-12, -4] }, legB: { to: [8, -10], rot: -30 }, head: { art: 'shout', rot: -14 } }),
  dash1: four([-22, -26], 4, { legF: { to: [-42, -8], rot: 40 }, legB: { to: [-36, -12], rot: 40 }, armF: { to: [22, -9] }, armB: { to: [28, -13] }, head: { art: 'zoom' }, speed: { art: 'a' } }),
  dive: lean(38, { armF: { to: [24, -6] }, armB: { to: [30, -12] }, legF: { to: [-26, -44], rot: 60 }, legB: { to: [-18, -52], rot: 60 }, head: { art: 'zoom' } }),
  dizzy1: lean(-9, { armF: { to: [-14, -20] }, armB: { to: [16, -22] }, head: { art: 'dizzy', rot: -10 } }),
  dizzy2: lean(9, { armF: { to: [-2, -20] }, armB: { to: [26, -22] }, head: { art: 'dizzy', rot: 10 } }),
  run1: four([-18, -26], 14, { legF: { to: [-34, -5], rot: 40 }, legB: { to: [-26, -9], rot: 40 }, armF: { to: [20, -8] }, armB: { to: [26, -13] }, head: { art: 'smug' } }),
  run2: four([-16, -28], 14, { legF: { to: [-6, -5], rot: -20 }, legB: { to: [0, -8], rot: -20 }, armF: { to: [4, -8] }, armB: { to: [10, -6] }, head: { art: 'smug', move: [0, -3] } }),
  sweep0: four([-14, -22], 20, { legF: { to: [-20, -4] }, legB: { to: [-10, -4] }, armF: { to: [8, -5] }, armB: { to: [18, -5] }, head: { art: 'smug' } }),
  sweep1: four([-24, -30], -18, { legF: { to: [-30, -4] }, legB: { to: [-18, -4] }, armF: { to: [53.5, -6] }, armB: { to: [47, -9] }, head: { art: 'smug', move: [0, 4] } }),
  airL: on(stand, { legB: { to: [19, -17], rot: -40 }, legF: { to: [-8, -8], rot: 20 }, armF: { to: [-14, -44] }, armB: { to: [20, -46] } }),
  airH0: loaf({ body: { move: [4, -2] }, head: { move: [2, 8], art: 'smug' } }),
  airH1: lean(-24, { body: { move: [0, 7] }, head: { art: 'smug' }, legF: { to: [24, -2], rot: -70 }, legB: { to: [28, -10], rot: -70 }, armF: { to: [-26, -40] }, armB: { to: [12, -48] } }),

  wow0: on(stand, { body: { scale: [1.12, 1] }, head: { scale: [1.1, 1.04], art: 'inhale', move: [-3, 0] }, armF: { to: [-12, -30] }, armB: { to: [18, -32] } }),
  wow1: lean(10, { head: { art: 'shout', move: [2, 0] }, armF: { to: [-22, -36] }, armB: { to: [24, -22] } }),
  wow2: on(stand, { head: { art: 'smug' } }),
  zoom0: four([-18, -28], -14, { legF: { to: [-24, -4] }, legB: { to: [-12, -4] }, armF: { to: [14, -5] }, armB: { to: [20, -5] }, head: { art: 'zoom', move: [0, -2] } }),
  zoom1: four([-34, -24], 4, { legF: { to: [-52, -8], rot: 40 }, legB: { to: [-46, -12], rot: 40 }, armF: { to: [14, -7] }, armB: { to: [20, -11] }, head: { art: 'zoom' }, speed: { art: 'a' } }),
  zoom2: four([-31, -26], 4, { legF: { to: [-22, -6], rot: -20 }, legB: { to: [-16, -9], rot: -20 }, armF: { to: [2, -8] }, armB: { to: [8, -6] }, head: { art: 'zoom', move: [-1, -6] }, speed: { art: 'b' } }),
  zoom3: lean(-22, { legF: { to: [14, -4], rot: -20 }, legB: { to: [20, -4], rot: -20 }, armF: { to: [-22, -12] }, armB: { to: [16, -26] }, body: { move: [-6, 3] }, head: { art: 'dizzy' }, speed: { art: 'dust' } }),
  moon0: loaf({ head: { art: 'smug', move: [-2, 10] }, rocket: { move: [16, 0], art: 'a', scale: 0.8, z: 32 } }),
  moon1: on(stand, ride('a')),
  moon2: on(stand, { ...ride('b'), head: { art: 'smug', move: [-1, -1], rot: -38 } }),
  moon3: on(stand, { legF: { to: [-14, -14], rot: 30 }, legB: { to: [14, -12], rot: -30 }, armF: { to: [-22, -56] }, armB: { to: [24, -56] }, head: { art: 'shock' } }),
  bonk0: lean(-6, { bat: { move: [-10, -36], rot: -122, z: 19 }, armF: { to: [-9, -35] }, armB: { to: [2, -36], z: 21 } }),
  bonk1: lean(-14, { bat: { move: [-4, -78], rot: -150 }, armF: { to: [-6, -76] }, armB: { to: [0, -79] }, head: { art: 'smug' }, legF: { to: [-8, -4] }, legB: { to: [8, -5] } }),
  bonk2: lean(20, { bat: { move: [25, -34], rot: 12 }, swoosh: {}, armF: { to: [22, -33], z: 31 }, armB: { to: [27, -36] }, legF: { to: [-12, -4] }, legB: { to: [12, -4] } }),
  bonk3: lean(6, { bat: { move: [22, -26], rot: 58 }, armF: { to: [18, -27], z: 31 }, armB: { to: [22, -28] }, head: { art: 'smug' } }),
  rain0: on(stand, { head: { art: 'cool' }, armF: { to: [-14, -20] }, armB: { to: [26, -66] }, legF: { to: [-11, -4] }, legB: { to: [12, -4] } }),
  rain1: on(stand, { head: { art: 'cool', rot: -8 }, armF: { to: [-24, -54] }, armB: { to: [27, -58] }, body: { move: [0, -2] } }),
  rain2: on(stand, { head: { art: 'cool', rot: 8 }, armF: { to: [-26, -38] }, armB: { to: [29, -42] }, body: { scale: [1.05, 0.95] } }),
} satisfies Record<string, Pose>;

export const source: CharacterSource = {
  rig, poses, p2: { [TAN]: '#57505e', [DARK]: '#403a47', [CREAM]: '#f3dcc0' }, portrait: { pose: on(stand, { armF: { hide: true }, armB: { hide: true }, tail: { hide: true } }), view: [-29, -81, 60] },
  actions: {
    idle: { poses: ['idle1', 'idle2'], each: 22 }, run: { poses: ['run1', 'run2'], each: 5 },
    dash: ['dash1', 'jumpUp', 'dive'], dizzy: { poses: ['dizzy1', 'dizzy2'], each: 12 }, guard: ['guard'],
    prejump: ['crouch'], jump: ['jumpUp', 'jumpDown'], hitstun: ['hurt'], blockstun: ['guardLow'],
    falling: { poses: ['fall1', 'fall2'], each: 6 }, knockdown: ['lie', 'lie', 'getUp'], grabbed: ['held'], ko: ['ko'], win: { poses: ['win1', 'win2'], each: 9 },
  },
  moves: {
    j2: { startup: ['slap0'], active: ['slap1'], recovery: ['slap1', 'idle1'] },
    j3: { startup: ['butt0'], active: ['butt1'], recovery: ['butt1', 'butt1', 'idle1'] },
    j4: { startup: ['drop0'], active: ['drop1'], recovery: ['drop1', 'getUp', 'getUp', 'idle1'] },
    j1: { startup: ['jab0'], active: ['jab1'], recovery: ['jab1', 'jab0'] }, dashJ: { startup: ['kick0'], active: ['kick1'], recovery: ['kick1', 'kick0', 'idle1'] },
    launch: { startup: ['launch0'], active: ['launch1'], recovery: ['launch1', 'launch1', 'idle1'] }, sweep: { startup: ['sweep0'], active: ['sweep1'], recovery: ['sweep1', 'sweep0', 'crouch'] },
    airJ: { startup: ['jumpUp'], active: ['airL'], recovery: ['airL', 'jumpDown'] }, airJ2: { startup: ['airH0'], active: ['airH1'], recovery: ['airH1', 'jumpDown'] },
    neutralS: { startup: ['wow0'], active: ['wow1'], recovery: ['wow1', 'wow2'] },
    forwardS: { startup: ['zoom0'], active: { poses: ['zoom1', 'zoom2'], each: 3 }, recovery: ['zoom3', 'zoom3', 'idle1'] },
    upS: { startup: ['moon0'], active: { poses: ['moon1', 'moon2'], each: 2 }, recovery: ['moon3', 'moon3', 'getUp'] },
    downS: { startup: ['bonk0', 'bonk1', 'bonk1'], active: ['bonk2'], recovery: ['bonk2', 'bonk3', 'bonk3'] },
    super: { startup: ['rain0'], active: { poses: ['rain1', 'rain2'], each: 6 }, recovery: ['win1', 'win2'] },
  },
};

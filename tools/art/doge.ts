import { mix } from './rig.ts';
import type { Art, Bone, LimbPose, PartPose, Pose, Rig, Vec } from './rig.ts';
import type { CharacterSource } from './sheet.ts';

// Bảng màu lấy trực tiếp từ meme Swole Doge & Cheems
const TAN = '#e5bd70';
const DARK = '#c29244';
const SHADE = '#cf9f52';
const TOAST = '#b96f32'; // mảng lông sẫm cháy cạnh trên lưng/má Cheems
const CREAM = '#f8ebc7';
const INK = '#241811';
const NOSE = '#1c1410';
const PINK = '#ee6d7e';
const TEAR = '#2e9bff';
const TEAR_HI = '#9bd4ff';
const WOOD = '#c98a4b';

const fill = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`;
/** tô kèm viền mảnh cùng màu: che đường chỉ sáng ở chỗ hai mảng màu chung mép */
const cover = (d: string, c: string) => `<path d="${d}" fill="${c}" stroke="${c}" stroke-width=".7"/>`;
const line = (d: string, w = 1.4, c = INK) =>
  `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

// ---- xương cơ bắp cho tay Swole Doge (bắp to phồng kiểu Gigachad, cẳng tay dày)
const upperArm = (c: string, s: string): Bone => (l) => ({
  shape: fill(
    `M-3 -8.2C${l * 0.25} -9.8 ${l * 0.72} -8.8 ${l + 1} -5.6V5.6C${l * 0.72} 8.4 ${l * 0.25} 9 -3 7.6A8.1 8.1 0 0 1 -3 -8.2Z`,
    c,
  ),
  detail: line(`M${l * 0.32} -7.4C${l * 0.56} -4.6 ${l * 0.52} -1 ${l * 0.28} 1.4`, 1.05, s),
});
const foreArm = (c: string, s: string): Bone => (l) => ({
  shape:
    `<circle r="5.4" fill="${c}"/>` +
    fill(
      `M0 -5.4C${l * 0.28} -7.6 ${l * 0.68} -6.4 ${l} -3.8V3.8C${l * 0.68} 6.2 ${l * 0.28} 7 0 5.4Z`,
      c,
    ),
  detail: line(`M${l * 0.25} -2.8Q${l * 0.55} -2.4 ${l * 0.78} -.6`, 0.95, s),
});

// ---- xương chân nhỏ xíu đặc trưng meme Swole Doge (đùi trên thon xuống ống chân bé tí)
const thigh = (c: string): Bone => (l) => ({
  shape: fill(`M-1 -4.8C${l * 0.45} -4.6 ${l * 0.8} -3.6 ${l + 0.6} -2.7V2.7C${l * 0.8} 3.6 ${l * 0.45} 4.6 -1 4.8Z`, c),
});
const shin = (c: string): Bone => (l) => ({
  shape: `<circle r="2.7" fill="${c}"/>` + fill(`M0 -2.7L${l} -1.8V1.8L0 2.7Z`, c),
});

// ---- bàn tay/chân Swole Doge (vuốt nhẹ, bàn chân nhỏ tẹo)
const paw = (c: string): Art => ({
  shape: fill('M-2.2 -4.8C2.6 -6.2 7.2 -5.2 8.8 -2.2C9.8 -.2 9.4 2.4 7.6 4.2C5.2 6.2 .6 5.6 -2.2 4.2Z', c),
  detail:
    fill('M2.6 -4.6C6.4 -5.4 8.6 -3.2 8.8 -.6C8.8 2.4 6.6 4.6 3.2 4.8C4.4 2 4.6 -1.6 2.6 -4.6Z', CREAM) +
    line('M5.4 -2.6L8.2 -2.2M5.8 .4L8.6 .6M5.2 3.2L7.6 3.6', 0.95),
});
const foot: Art = {
  shape: fill('M-3.6 2.4C-4.2 -2.2 3.2 -2.8 6.4 2.4Z', CREAM),
  detail: line('M2.2 .8V2.2M4.4 1V2.2', 0.9),
};

// ---- đầu Swole Doge (nhỏ, mặt Kabosu góc 3/4 nhìn nghiêng, mắt tối, miệng nhếch nhẹ)
const dogeSkull = fill(
  'M-10.2 -3.6C-11 -9.4 -6.8 -12.6 -0.2 -12.6C6.4 -12.6 10.6 -9.4 10.8 -3.4C11 1.6 6.8 4.4 0.4 4.4C-6.2 4.4 -9.8 1.6 -10.2 -3.6Z',
  TAN,
);
const dogeEars =
  fill('M-8.6 -8.6L-7.4 -16.8Q-6.6 -18.2 -5.3 -16.8L-1.8 -11.8Z', TAN) +
  fill('M2.4 -11.8L5.9 -16.8Q7.1 -18 7.8 -16.4L8.9 -8.6Z', TAN);
const dogeEarsBack =
  fill('M-7.2 -10.6L-16.4 -13Q-17.8 -12.2 -16.4 -11L-9.6 -5.2Z', TAN) +
  fill('M1.6 -11.8L-5.8 -17.6Q-7.4 -17.8 -6.8 -15.8L-4.2 -10.6Z', TAN);
const dogeInner =
  fill('M-7.2 -11.2L-6.6 -14.8L-3.8 -12.2Z', '#efd0b0') +
  fill('M3.8 -12.2L6.5 -14.8L7.4 -11Z', '#efd0b0');
// mảng má & mõm kem đặc trưng Doge góc 3/4 hơi chếch về phía trước (+x)
const dogeMask = cover(
  'M-9.8 -3.2C-7.6 -4.8 -4.4 -4.4 -2.8 -2.8C-1.8 -5.8 -0.6 -7.2 1.6 -7.2C3.8 -7.2 5 -5.8 5.8 -2.8C7.4 -4.4 9.6 -4.2 10.7 -2.4C10.6 1.8 6.4 4.2 0.4 4.2C-5.8 4.2 -9.4 1.8 -9.8 -3.2Z',
  CREAM,
);
const dogeBrows =
  `<ellipse cx="-3.6" cy="-9.2" rx="1.9" ry="1.05" transform="rotate(-14 -3.6 -9.2)" fill="${CREAM}"/>` +
  `<ellipse cx="4.8" cy="-9.6" rx="1.9" ry="1.05" transform="rotate(14 4.8 -9.6)" fill="${CREAM}"/>`;
const dogeNose =
  fill('M-0.4 -3.5C-0.4 -5 3.8 -5 3.8 -3.5C3.8 -2.2 2.5 -1.4 1.7 -1.4C0.9 -1.4 -0.4 -2.2 -0.4 -3.5Z', NOSE) +
  `<ellipse cx="0.9" cy="-3.9" rx="0.65" ry="0.35" fill="#fff7"/>`;
const both = (draw: (x: number, y: number) => string) => draw(-3.6, -6.2) + draw(4.8, -6.5);

const eyes = {
  // mắt liếc nghiêng (side-eye) kiểu Kabosu gốc: lòng trắng hẹp, con ngươi đen to lệch về phía đối thủ
  side: both(
    (x, y) =>
      `<g transform="translate(${x} ${y})">` +
      `<path d="M-2.6 .2C-1.8 -2.1 1.7 -2.2 2.6 .1C1.8 2 -1.6 2.1 -2.6 .2Z" fill="#fff" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>` +
      `<ellipse cx="1.05" cy="-.05" rx="1.45" ry="1.55" fill="${NOSE}"/>` +
      `<circle cx="1.45" cy="-.55" r=".42" fill="#fff"/>` +
      `</g>`,
  ),
  wide: both(
    (x, y) =>
      `<circle cx="${x}" cy="${y}" r="2.7" fill="#fff" stroke="${INK}" stroke-width="1"/>` +
      `<circle cx="${x + 0.7}" cy="${y}" r="0.95" fill="${NOSE}"/>`,
  ),
  happy: both((x, y) => line(`M${x - 2.3} ${y + 0.9}Q${x} ${y - 2.6} ${x + 2.3} ${y + 0.9}`, 1.35)),
  dizzy: both(
    (x, y) =>
      `<circle cx="${x}" cy="${y}" r="2.7" fill="#fff" stroke="${INK}" stroke-width="1"/>` +
      line(`M${x} ${y}C${x + 1.1} ${y - 1.1} ${x + 1.6} ${y + 1.1} ${x} ${y + 1.3}C${x - 2.1} ${y + 1.1} ${x - 1.6} ${y - 1.8} ${x + 0.6} ${y - 1.6}`, 0.75),
  ),
  // kính râm pixel "deal with it"
  cool:
    fill('M-9.2 -8.8H9.8V-6.8H8.6V-5.1H6.8V-3.9H2.2V-5.1H0.8V-6.8H-1V-5.1H-2.4V-3.9H-7V-5.1H-8.2V-6.8H-9.2Z', '#111') +
    fill('M-7.4 -7.8H-5.6V-6.4H-3.9V-5.1H-5.6V-6.4H-7.4ZM2.2 -7.8H4V-6.4H5.7V-5.1H4V-6.4H2.2Z', '#fff'),
};

const mouths = {
  smirk:
    line('M1.7 -1.4V-0.2M-1.9 -0.3C-0.8 0.9 0.7 0.8 1.7 -0.2C2.8 0.9 4.8 0.6 6.2 -1.2', 1.0) +
    line('M0.5 2.0Q1.9 2.4 3.1 1.9', 0.8, DARK),
  shout:
    fill('M-3.8 -0.8C-1.2 0.2 3.2 0.2 5.8 -0.8C6.8 4.4 4.2 7.2 1.1 7.2C-2 7.2 -4.8 4.4 -3.8 -0.8Z', '#8f2233') +
    fill('M-2 4.6C-0.8 2.8 2.8 2.8 4 4.6C2.6 6.8 -0.8 6.8 -2 4.6Z', PINK) +
    line('M-3.8 -0.8C-1.2 0.2 3.2 0.2 5.8 -0.8C6.8 4.4 4.2 7.2 1.1 7.2C-2 7.2 -4.8 4.4 -3.8 -0.8Z', 1.05),
  oh: `<ellipse cx="1.6" cy="0.6" rx="1.6" ry="1.9" fill="#8f2233" stroke="${INK}" stroke-width="1"/>`,
  tongue:
    line('M1.7 -1.4V-0.1M-2.2 -0.3C-1.2 1.2 0.6 1.2 1.7 -0.1C2.8 1.2 5.2 0.9 6.6 -1.1', 1.05) +
    `<path d="M1.2 0.6H4.4V3.8C4.4 6 1.2 6 1.2 3.8Z" fill="${PINK}" stroke="${INK}" stroke-width="0.95"/>` +
    line('M2.8 1V3.4', 0.7),
  grit: line('M-2.6 0.2L-1.1 1.4L0.4 0L1.9 1.4L3.4 0L4.9 1.4', 1.15),
};

const dogeFace = (e: keyof typeof eyes, m: keyof typeof mouths, back = false): Art => ({
  shape:
    (back ? dogeEarsBack : dogeEars) +
    dogeSkull +
    (m === 'shout' ? fill('M-4.6 1.6C-4.6 5.6 -2 7.8 1.1 7.8C4.2 7.8 6.8 5.6 6.8 1.6Z', CREAM) : ''),
  detail:
    (back ? '' : dogeInner) +
    dogeMask +
    (e === 'cool' ? '' : dogeBrows) +
    eyes[e] +
    dogeNose +
    mouths[m],
});

// ---- đầu Cheems (mõm dài vểnh về trước, tai cụp thấp, lông má cháy xém, giọt nước mắt xanh kinh điển)
const cheemsSkull = fill(
  'M-10.2 -3.6C-10.8 -9.4 -6.6 -12.6 -0.6 -12.4C4.2 -12.2 7.2 -9.8 8.8 -6.6C10.8 -4.8 13.4 -3.8 13.6 -1.6C13.8 0.8 10.6 2.8 7.8 3.2C4.2 4.4 -1.4 4.4 -5.4 3.4C-8.8 2.4 -10 0 -10.2 -3.6Z',
  TAN,
);
const cheemsEars =
  fill('M-9.2 -8.2L-10.6 -14.2Q-10.2 -15.6 -8.4 -14.4L-3.2 -11.4Z', TOAST) +
  fill('M2.6 -11.2L5.8 -14.6Q7.2 -15 7.4 -13.4L7.2 -8.4Z', TAN);
const cheemsToast = cover(
  'M-10 -2.6C-9.8 -7.8 -6.2 -11.6 -0.6 -11.8C-2.6 -7.6 -4.6 -2.4 -4.2 3.2C-7.8 2.4 -9.8 0.2 -10 -2.6Z',
  TOAST,
);
const cheemsMask = cover(
  'M-4.6 3.2C-3.8 -0.8 -1.6 -3.8 1.8 -4.6C4.8 -5.4 7.8 -4.2 10.6 -3.2C12.4 -2.6 13.4 -2 13.4 -1.2C13.4 0.8 10.2 2.6 7.4 3C4 4.2 -1 4.2 -4.6 3.2Z',
  CREAM,
);
const cheemsNose =
  fill('M10.4 -2.8C10.4 -4 13.4 -3.9 13.6 -2.4C13.6 -1.1 12.6 -0.6 11.7 -0.7C10.8 -0.8 10.4 -1.7 10.4 -2.8Z', NOSE) +
  `<ellipse cx="11.6" cy="-3" rx="0.55" ry="0.3" fill="#fff7"/>`;
const cheemsTear =
  fill('M4.6 -4.6C3.9 -2.8 3.6 -0.8 4.2 0.8C4.8 2.2 6.2 2.2 6.5 0.6C6.7 -0.8 6.1 -2.8 5.4 -4.6Z', TEAR) +
  line('M4.8 -3.4Q4.6 -1.2 4.9 0.2', 0.65, TEAR_HI);
const cheemsSadMouth = line('M11.6 -0.6L10.8 0.5Q8.6 0.8 6.4 1.8', 1.05);
const cheemsEyes = {
  sad:
    fill('M-0.4 -6.6C0.6 -7.8 2.8 -7.8 3.6 -6.2C2.8 -5 0.6 -5 -0.4 -6.6Z', NOSE) +
    fill('M5.4 -6.4C6 -7.4 7.6 -7.3 8.2 -6C7.6 -4.9 6 -5 5.4 -6.4Z', NOSE) +
    line('M-1.2 -7.4L3.8 -6.6M5.2 -6.6L8.8 -7.3', 1.0, TOAST),
  pain: line('M-0.6 -8L3.2 -6.2L-0.6 -4.8M8.8 -7.8L5.4 -6.2L8.8 -4.8', 1.4),
  dizzy:
    `<circle cx="1.6" cy="-6.2" r="2.3" fill="#fff" stroke="${INK}" stroke-width="0.95"/>` +
    line('M1.6 -6.2C2.5 -7 2.9 -5.4 1.6 -5.1C0.1 -5.2 0.3 -7.5 2.1 -7.4', 0.7) +
    `<circle cx="6.8" cy="-6.2" r="2.1" fill="#fff" stroke="${INK}" stroke-width="0.95"/>` +
    line('M6.8 -6.2C7.6 -7 7.9 -5.4 6.8 -5.2C5.4 -5.3 5.7 -7.3 7.3 -7.2', 0.7),
  dead:
    line('M-0.2 -7.8L3.2 -4.6M3.2 -7.8L-0.2 -4.6', 1.45) +
    line('M5.4 -7.6L8.2 -4.8M8.2 -7.6L5.4 -4.8', 1.45),
};
const cheemsFace = (e: keyof typeof cheemsEyes, tear = true, tongue = false): Art => ({
  shape: cheemsEars + cheemsSkull,
  detail:
    cheemsToast +
    cheemsMask +
    cheemsEyes[e] +
    cheemsNose +
    cheemsSadMouth +
    (tongue ? `<path d="M8 1H10.6V3.8C10.6 5.6 8 5.6 8 3.8Z" fill="${PINK}" stroke="${INK}" stroke-width="0.9"/>` : '') +
    (tear ? cheemsTear : ''),
});

// ---- phần thân Swole Doge: vai rộng, ngực vạm vỡ, bụng 6 múi, eo thon
const swoleTorso: Art = {
  shape: fill(
    'M-10.5 2.2C-11.2 -2 -10.8 -7.8 -12.6 -12.6C-15.4 -18.2 -19.2 -22.2 -19.8 -27.4C-19.6 -32.4 -14 -34.2 0.4 -34.2C14.8 -34.2 20.6 -32.2 20.8 -27.2C20.2 -22.2 16.4 -18 13.4 -12.6C11.6 -7.8 11.8 -2 11 2.2C6.4 4.8 -6 4.8 -10.5 2.2Z',
    TAN,
  ),
  detail:
    // vùng lông kem sáng ở giữa ngực + 6 múi bụng giống Swole Doge
    cover(
      'M-7.2 -34.2C-11.2 -28.8 -10.4 -19.2 -6.8 -14.8C-5.8 -8.8 -5.4 -1.8 -4.4 2.8C-1.4 3.6 2.6 3.6 5.6 2.8C6.6 -1.8 7.2 -8.8 8.4 -14.8C12 -19.2 12.8 -28.8 8.8 -34.2Z',
      CREAM,
    ) +
    // khối ngực (pecs) + rãnh giữa
    line('M-15.2 -24.4C-10.8 -18.4 -3.2 -18.2 0.6 -22.2C4.2 -18.2 11.8 -18.4 16.4 -24.4', 1.35, SHADE) +
    line('M0.6 -31.2V-19.8', 1.15, SHADE) +
    // 6 múi bụng (3 hàng x 2) bo tròn mượt mà, không dùng ô vuông cứng
    line(
      'M-5.6 -16.8C-3.4 -17.6 -1 -17.4 0.6 -16.6C2.2 -17.4 4.6 -17.6 6.8 -16.8' +
        'M-5.4 -12.6C-3 -13.2 -0.8 -13 0.6 -12.4C2 -13 4.2 -13.2 6.4 -12.6' +
        'M-4.6 -8.4C-2.6 -9 -0.6 -8.8 0.6 -8.2C1.8 -8.8 3.8 -9 5.6 -8.4' +
        'M-3.6 -4.2C-1.8 -4.6 0 -4.5 0.6 -4C1.4 -4.5 3 -4.6 4.6 -4.2' +
        'M0.6 -17.2V-2.2',
      1.15,
      SHADE,
    ) +
    // đường cơ liên sườn / eo chữ V
    line('M-10.8 -14.6C-8.4 -11 -7.6 -6.2 -7.2 -1.6M11.8 -14.6C9.4 -11 8.6 -6.2 8.2 -1.6', 1.05, DARK),
};

const runTorso: Art = {
  shape: fill(
    'M-12 3C-15 -7 -13 -24 -8 -29C-3 -33 6 -33 10 -29C15 -23 16 -7 12 3C7 7 -7 7 -12 3Z',
    TAN,
  ),
  detail:
    cover('M-1 -29C-6 -20 -6 -2 0 4.6C6 5.6 10 4.2 12 3C16 -7 15 -23 10 -29Z', CREAM) +
    line('M-8 -18C-3 -15 3 -15 9 -18', 1.2, SHADE),
};

// ---- thân Cheems ngồi gù lưng (loaf/crouch) giống hệt bên phải ảnh meme
const cheemsBody: Art = {
  shape: fill(
    'M-21 10.6C-25 1.4 -22.2 -17.8 -11 -24C-1.8 -28.8 11.4 -26.2 15.6 -14.8C19 -5.4 19.6 5.6 15.4 11.4Q-3 13.4 -21 10.6Z',
    TAN,
  ),
  detail:
    // mảng lông nâu cháy sẫm trên lưng/vai Cheems
    cover(
      'M-20.2 8.6C-23.4 -1 -20.8 -16.8 -10.8 -22.6C-4 -26.4 3.4 -25.4 6 -20C-2 -14 -4.6 -2 -2.6 10.2C-10 11.4 -16.6 10.6 -20.2 8.6Z',
      TOAST,
    ) +
    // ngực kem mềm
    cover('M3.8 -20C8.4 -19 13 -14.2 15.2 -6.4C17.4 1.4 16.4 8.2 13.4 10.8C7.6 11.8 2.4 11.4 0.4 9.8C-1.8 1.6 -0.2 -11.4 3.8 -20Z', CREAM) +
    // nếp bụng tròn + chân sau ngồi co lại + hai chân trước bé xíu tựa đất
    line('M-15.4 6.6C-11.2 4.6 -5.8 4.8 -1.8 7.8', 1.2, DARK) +
    fill('M-17 10.6C-14 6.8 -7 6.8 -4.4 10.8Z', TAN) +
    line('M-17 10.6C-14 6.8 -7 6.8 -4.4 10.8', 1.05, INK) +
    fill('M6.8 11.2C6.8 7.2 11.8 7.2 12.2 11.2Z', CREAM) +
    line('M6.8 11.2C6.8 7.2 11.8 7.2 12.2 11.2M9.2 9.4V11.1', 1.0, INK) +
    fill('M12.2 11C12.2 7.4 16.4 7.4 16.8 10.8Z', CREAM) +
    line('M12.2 11C12.2 7.4 16.4 7.4 16.8 10.8M14.6 9.3V10.8', 1.0, INK),
};

export const rig = {
  ink: INK,
  line: 2,
  parts: {
    body: {
      at: [0, -14],
      z: 10,
      art: {
        stand: swoleTorso,
        run: runTorso,
        loaf: cheemsBody,
      },
    },
    // cơ cầu vai dốc hình thang nối đầu nhỏ vào đôi vai khổng lồ (đặc trưng nhất của Swole Doge)
    neck: {
      in: 'body',
      at: [0, -30],
      z: 10,
      art: {
        swole: {
          shape: fill('M-18.8 4.4C-14.2 -1.6 -9.8 -6 -7.2 -13.2H8.4C11 -6 15.8 -1.6 20 4.4Z', TAN),
          detail:
            fill('M-3.8 -12.6C-5.8 -6.4 -8 -1.4 -9.5 4.9H10.6C9.6 -1.4 7.4 -6.4 5.4 -12.6Z', CREAM) +
            line('M-10.2 -3.4L-6.8 1.4M12.2 -3.4L8.6 1.4', 1.15, SHADE),
        },
      },
    },
    tail: {
      in: 'body',
      at: [-11, -3],
      z: 5,
      art: {
        curl: {
          shape: `<circle r="6" fill="${TAN}"/>`,
          detail: line('M2.2 -5C-4.4 -5 -6 2.2 -0.8 3.8C3.8 4.6 4.6 -1.4 0.8 -1.8C-1.4 -1.8 -1.4 0.8 0 0.8', 1.25),
        },
      },
    },
    head: {
      in: 'body',
      at: [2, -41],
      z: 30,
      art: {
        side: dogeFace('side', 'smirk'),
        smug: dogeFace('happy', 'smirk'),
        shout: dogeFace('happy', 'shout'),
        inhale: dogeFace('wide', 'oh'),
        zoom: dogeFace('wide', 'tongue', true),
        shock: dogeFace('wide', 'grit'),
        cool: dogeFace('cool', 'smirk'),
        // các vẻ mặt Cheems khi bị ăn đòn, ngồi, choáng, KO
        cheems: cheemsFace('sad', false),
        hurt: cheemsFace('pain', true),
        cry: cheemsFace('sad', true),
        dizzy: cheemsFace('dizzy', true, true),
        dead: cheemsFace('dead', true, true),
      },
    },
    bat: {
      at: [0, 0],
      z: 25,
      hidden: true,
      art: {
        bat: {
          shape: fill('M-7 -2.4H6L30 -5C38 -5.6 38 5.6 30 5L6 2.4H-7Q-9 0 -7 -2.4Z', WOOD),
          detail: line('M-4 -2V2M-1 -2V2M2 -2V2', 1, '#7d4f26') + line('M18 -2.4H28', 1.2, '#e8b77e'),
        },
      },
    },
    swoosh: {
      at: [0, 0],
      z: 24,
      hidden: true,
      art: {
        bonk: {
          shape: '',
          detail: fill('M-6 -78C26 -80 52 -62 59 -30L46 -24C42 -48 22 -66 -6 -78Z', '#fffffff0'),
        },
      },
    },
    rocket: {
      at: [0, 0],
      z: 9,
      hidden: true,
      art: {
        a: {
          shape:
            fill('M-6 -4C-8 8 -3 16 0 22C3 16 8 8 6 -4Z', '#ff8a1f') +
            fill('M-9 -18L-15 -2L-8 -5ZM9 -18L15 -2L8 -5Z', '#d8343f') +
            fill('M0 -74C9 -64 10 -44 9 -4H-9C-10 -44 -9 -64 0 -74Z', '#f4f4f6'),
          detail:
            fill('M0 -74C5 -68 7.6 -61 8.6 -54H-8.6C-7.6 -61 -5 -68 0 -74Z', '#d8343f') +
            `<circle cy="-40" r="6.4" fill="#f5c431" stroke="${INK}" stroke-width="1.4"/>` +
            line('M-1.6 -43.4H0C4.4 -43.4 4.4 -36.6 0 -36.6H-1.6ZM-3.4 -40H.6', 1.3) +
            fill('M-3 -4C-4 4 -1 10 0 13C1 10 4 4 3 -4Z', '#ffe066'),
        },
        b: {
          shape:
            fill('M-7 -4C-10 6 -6 9 -4 15C-2 11 0 17 1 26C3 17 9 10 7 -4Z', '#ff8a1f') +
            fill('M-9 -18L-15 -2L-8 -5ZM9 -18L15 -2L8 -5Z', '#d8343f') +
            fill('M0 -74C9 -64 10 -44 9 -4H-9C-10 -44 -9 -64 0 -74Z', '#f4f4f6'),
          detail:
            fill('M0 -74C5 -68 7.6 -61 8.6 -54H-8.6C-7.6 -61 -5 -68 0 -74Z', '#d8343f') +
            `<circle cy="-40" r="6.4" fill="#f5c431" stroke="${INK}" stroke-width="1.4"/>` +
            line('M-1.6 -43.4H0C4.4 -43.4 4.4 -36.6 0 -36.6H-1.6ZM-3.4 -40H.6', 1.3) +
            fill('M-4 -4C-5 6 0 8 1 16C2 9 5 4 4 -4Z', '#ffe066'),
        },
      },
    },
    speed: {
      at: [0, 0],
      z: 1,
      hidden: true,
      art: {
        a: { shape: '', detail: line('M-62 -40H-40M-72 -28H-46M-64 -14H-44', 2.4, '#fff') },
        b: { shape: '', detail: line('M-70 -44H-44M-60 -32H-46M-74 -20H-48M-60 -8H-42', 2.4, '#fff') },
        dust: {
          shape: '',
          detail: '<circle cx="26" cy="-4" r="5" fill="#fff"/><circle cx="33" cy="-7" r="4" fill="#fff"/><circle cx="-24" cy="-3" r="4" fill="#fff"/>',
        },
      },
    },
  },
  limbs: {
    legB: {
      in: 'body',
      at: [6.5, 2.5],
      z: 6,
      len: [5, 5],
      bend: 1,
      bones: [thigh(DARK), shin(DARK)],
      end: { foot },
      flat: true,
    },
    legF: {
      in: 'body',
      at: [-6, 2.5],
      z: 9,
      len: [5, 5],
      bend: 1,
      bones: [thigh(TAN), shin(TAN)],
      end: { foot },
      flat: true,
    },
    armB: {
      in: 'body',
      at: [18, -26],
      z: 8,
      len: [13, 12],
      bend: -1,
      bones: [upperArm(DARK, TOAST), foreArm(DARK, TOAST)],
      end: { paw: paw(DARK) },
    },
    armF: {
      in: 'body',
      at: [-17, -26],
      z: 20,
      len: [13, 12],
      bend: 1,
      bones: [upperArm(TAN, SHADE), foreArm(TAN, SHADE)],
      end: { paw: paw(TAN) },
    },
  },
} satisfies Rig;

type P = Partial<Record<keyof typeof rig.parts, PartPose> & Record<keyof typeof rig.limbs, LimbPose>> & {
  root?: PartPose;
};
const on = (base: Pose, change: P): Pose => mix(base, change as Pose);

// Dáng đứng Swole Doge: tay cơ bắp dang rộng, chân nhỏ xíu chạm sàn (y = -2.4 + 2.4 = 0, vẽ nét xuống -2)
const stand: Pose = {
  legF: { to: [-6.5, -2.4] },
  legB: { to: [7, -2.4] },
  armF: { to: [-24, -15] },
  armB: { to: [25, -16] },
  tail: { hide: true },
};
/** đứng, thân nghiêng `deg` (dương = về phía trước) nhưng đầu vẫn thẳng */
const lean = (deg: number, change: P): Pose =>
  on(stand, { ...change, body: { rot: deg, ...change.body }, head: { rot: -deg, ...change.head } });
/** Cheems ngồi buồn rũ rượi */
const loaf = (change: P): Pose =>
  on(stand, {
    legF: { hide: true },
    legB: { hide: true },
    armF: { hide: true },
    armB: { hide: true },
    neck: { hide: true },
    tail: { hide: true },
    ...change,
    body: { art: 'loaf', move: [0, 3], ...change.body },
    head: { art: 'cheems', move: [2, 16], scale: 1.25, ...change.head },
  });
/** bốn chân: hông ở `hip`, thân nằm ngang, ngóc `up` độ */
const four = (hip: Vec, up: number, change: P): Pose =>
  on(stand, {
    neck: { hide: true },
    tail: { hide: false },
    ...change,
    body: { art: 'run', move: [hip[0], hip[1] + 11], rot: 90 - up, ...change.body },
    head: { rot: up - 90, move: [0, 10], scale: 1.15, ...change.head },
  });
const flat = (change: P): Pose =>
  on(stand, {
    legF: { to: [-6, 0] },
    legB: { to: [7, 0] },
    armF: { to: [-30, -34] },
    armB: { to: [32, -34] },
    ...change,
  });

/** ôm tên lửa, thân bay lất phất phía sau */
const ride = (flame: 'a' | 'b'): P => ({
  rocket: { move: [17, -14], art: flame, z: 15 },
  body: { move: [-22, -16], rot: 34 },
  neck: { hide: true },
  tail: { hide: false },
  head: { art: 'smug', rot: -40, move: [0, 8], scale: 1.15 },
  legF: { to: [-36, -10], rot: 40 },
  legB: { to: [-30, -6], rot: 40 },
  armF: { to: [20, -48] },
  armB: { to: [23, -58], z: 14 },
});

export const poses = {
  idle1: stand,
  idle2: on(stand, {
    body: { scale: [1.04, 0.97] },
    head: { move: [0, 0.8] },
    armF: { to: [-25, -16] },
    armB: { to: [26, -17] },
  }),
  crouch: loaf({}),
  jumpUp: on(stand, {
    body: { scale: [0.95, 1.05] },
    legF: { to: [-8, 0], rot: 35 },
    legB: { to: [5, 0], rot: 35 },
    armF: { to: [-22, -56], bend: 1 },
    armB: { to: [24, -58], bend: -1 },
  }),
  jumpDown: on(stand, {
    legF: { to: [-11, -6], rot: -10 },
    legB: { to: [12, -6], rot: -10 },
    armF: { to: [-30, -44] },
    armB: { to: [32, -44] },
    head: { art: 'shock' },
  }),
  // bị đánh / choáng / gục / túm -> mặt Cheems khóc chảy nước mắt xanh!
  hurt: lean(-18, {
    legF: { to: [-7, -2.4] },
    legB: { to: [9, -6], rot: -25 },
    armF: { to: [-28, -50] },
    armB: { to: [22, -52] },
    head: { rot: -4, art: 'hurt', move: [-1, 2], scale: 1.18 },
  }),
  guard: lean(-6, {
    armF: { to: [10, -46], z: 40, bend: 1 },
    armB: { to: [16, -54], z: 39, bend: -1 },
  }),
  guardLow: loaf({
    head: { move: [2, 16], art: 'cry' },
    armF: { hide: false, to: [12, -22], z: 40, bend: 1 },
    armB: { hide: false, to: [18, -26], z: 39, bend: -1 },
  }),
  fall1: flat({ root: { rot: -50, move: [22, -14] }, head: { art: 'hurt', scale: 1.18 } }),
  fall2: flat({ root: { rot: -100, move: [38, -22] }, head: { art: 'hurt', scale: 1.18 } }),
  lie: flat({
    root: { rot: -90, move: [36, -20] },
    armF: { to: [-24, -30] },
    armB: { to: [28, -30] },
    head: { art: 'cry', scale: 1.15 },
  }),
  getUp: loaf({ head: { move: [2, 14], rot: 8, art: 'dizzy' } }),
  ko: flat({
    root: { rot: -90, move: [36, -20] },
    armF: { to: [-24, -30] },
    armB: { to: [28, -30] },
    head: { art: 'dead', scale: 1.2 },
  }),
  held: on(stand, {
    legF: { to: [-6, 0] },
    legB: { to: [7, 0] },
    armF: { to: [-18, -12] },
    armB: { to: [20, -12] },
    head: { art: 'cry', move: [-1, 2], scale: 1.18 },
  }),
  win1: on(stand, {
    head: { art: 'cool' },
    armF: { to: [-25, -48], bend: 1 },
    armB: { to: [26, -50], bend: -1 },
  }),
  win2: on(stand, {
    head: { art: 'cool', move: [0, 1.5] },
    body: { scale: [1.05, 0.96] },
    armF: { to: [-25, -44], bend: 1 },
    armB: { to: [27, -46], bend: -1 },
  }),

  // Các đòn đánh giữ nguyên tọa độ hitbox theo characterSuite.ts
  jab0: lean(-8, { armB: { to: [12, -36] }, armF: { to: [-20, -24] } }),
  jab1: lean(8, { armB: { to: [36, -42], size: 1.15 }, armF: { to: [-22, -22] }, legF: { to: [-8, -2.4] } }),
  grab: lean(6, { armB: { to: [25, -40] }, armF: { to: [18, -34], z: 31 }, legF: { to: [-8, -2.4] } }),
  kick0: lean(-10, { legB: { to: [16, -20], rot: -40 }, armF: { to: [-26, -30] }, armB: { to: [16, -34] } }),
  kick1: lean(-30, {
    body: { move: [-4, -8] },
    legB: { to: [54.5, -41], rot: -84, z: 13, size: 1.15 },
    legF: { to: [-4, -2.4] },
    armF: { to: [-34, -26] },
    armB: { to: [2, -34] },
  }),
  // J2: tát bằng tay trước cơ bắp; J3: quay lưng húc mông; J4: song phi hai chân
  slap0: lean(-14, { armF: { to: [-28, -46], z: 31 }, armB: { to: [14, -26] } }),
  slap1: lean(14, {
    armF: { to: [38.5, -40], z: 31, size: 1.08 },
    armB: { to: [-10, -24] },
    legF: { to: [-10, -2.4] },
    legB: { to: [9, -2.4] },
    head: { art: 'shout' },
  }),
  butt0: lean(16, { armF: { to: [12, -20] }, armB: { to: [24, -28] }, head: { art: 'smug' } }),
  butt1: on(stand, {
    root: { scale: [-1, 1] },
    body: { move: [-38, -2], rot: 40 },
    neck: { hide: true },
    tail: { hide: false, scale: 1.3 },
    head: { rot: -44, move: [0, 8], art: 'smug', scale: 1.1 },
    legF: { to: [-28, -2.4] },
    legB: { to: [-14, -2.4] },
    armF: { to: [-6, -14] },
    armB: { to: [4, -18] },
  }),
  drop0: loaf({ body: { move: [-6, 1] }, head: { move: [2, 15], art: 'smug', scale: 1.15 } }),
  drop1: lean(-58, {
    body: { move: [-12, -22] },
    legB: { to: [56, -48], rot: -84, z: 13 },
    legF: { to: [56, -34], rot: -84, z: 14 },
    armF: { to: [-38, -48] },
    armB: { to: [-28, -58] },
    head: { art: 'shout' },
  }),
  launch0: loaf({ armF: { hide: false, to: [18, -6] }, head: { art: 'smug', scale: 1.15 } }),
  launch1: on(stand, {
    body: { move: [2, -6], scale: [0.95, 1.05] },
    armF: { to: [33.5, -86], z: 31, size: 1.2 },
    armB: { to: [-12, -26] },
    legF: { to: [-10, -2.4] },
    legB: { to: [8, -8], rot: -30 },
    head: { art: 'shout', rot: -14 },
  }),
  dash1: four([-20, -24], 4, {
    legF: { to: [-40, -6], rot: 40 },
    legB: { to: [-34, -10], rot: 40 },
    armF: { to: [22, -8] },
    armB: { to: [28, -12] },
    head: { art: 'zoom' },
    speed: { art: 'a' },
  }),
  dive: lean(36, {
    armF: { to: [24, -6] },
    armB: { to: [30, -12] },
    legF: { to: [-24, -44], rot: 60 },
    legB: { to: [-16, -52], rot: 60 },
    head: { art: 'zoom' },
  }),
  dizzy1: lean(-8, { armF: { to: [-22, -16] }, armB: { to: [20, -18] }, head: { art: 'dizzy', move: [-1, 2], rot: -10, scale: 1.2 } }),
  dizzy2: lean(8, { armF: { to: [-12, -16] }, armB: { to: [30, -18] }, head: { art: 'dizzy', move: [-1, 2], rot: 10, scale: 1.2 } }),
  hug: lean(8, { armF: { to: [27, -36], z: 31 }, armB: { to: [24, -46] }, head: { art: 'smug' } }),
  toss: lean(-14, { armF: { to: [-8, -80], z: 31 }, armB: { to: [6, -82] }, head: { art: 'shout' } }),
  run1: four([-16, -24], 14, {
    legF: { to: [-32, -4], rot: 40 },
    legB: { to: [-24, -8], rot: 40 },
    armF: { to: [20, -8] },
    armB: { to: [26, -12] },
    head: { art: 'smug' },
  }),
  run2: four([-14, -26], 14, {
    legF: { to: [-6, -4], rot: -20 },
    legB: { to: [0, -7], rot: -20 },
    armF: { to: [4, -7] },
    armB: { to: [10, -5] },
    head: { art: 'smug', move: [0, 8] },
  }),
  sweep0: four([-14, -22], 20, {
    legF: { to: [-20, -3] },
    legB: { to: [-10, -3] },
    armF: { to: [8, -5] },
    armB: { to: [18, -5] },
    head: { art: 'smug' },
  }),
  sweep1: four([-22, -28], -16, {
    legF: { to: [-28, -3] },
    legB: { to: [-16, -3] },
    armF: { to: [54, -6], size: 1.1 },
    armB: { to: [47, -9] },
    head: { art: 'smug', move: [0, 12] },
  }),
  airL: on(stand, {
    legB: { to: [25, -17], rot: -40 },
    legF: { to: [-8, -6], rot: 20 },
    armF: { to: [-24, -40] },
    armB: { to: [24, -42] },
  }),
  airH0: loaf({ body: { move: [4, -4] }, head: { move: [2, 15], art: 'smug', scale: 1.15 } }),
  airH1: lean(-24, {
    body: { move: [0, 7] },
    head: { art: 'smug' },
    legF: { to: [28, -1], rot: -70 },
    legB: { to: [32, -9], rot: -70 },
    armF: { to: [-30, -38] },
    armB: { to: [18, -46] },
  }),

  wow0: on(stand, {
    body: { scale: [1.1, 1] },
    head: { scale: [1.18, 1.12], art: 'inhale', move: [-2, 0] },
    armF: { to: [-26, -24] },
    armB: { to: [26, -26] },
  }),
  wow1: lean(10, {
    head: { art: 'shout', move: [2, 0], scale: 1.15 },
    armF: { to: [-28, -34] },
    armB: { to: [28, -22] },
  }),
  wow2: on(stand, { head: { art: 'smug' } }),
  zoom0: four([-16, -26], -12, {
    legF: { to: [-22, -3] },
    legB: { to: [-10, -3] },
    armF: { to: [14, -5] },
    armB: { to: [20, -5] },
    head: { art: 'zoom', move: [0, 8] },
  }),
  zoom1: four([-32, -22], 4, {
    legF: { to: [-50, -6], rot: 40 },
    legB: { to: [-44, -10], rot: 40 },
    armF: { to: [16, -6] },
    armB: { to: [22, -10] },
    head: { art: 'zoom' },
    speed: { art: 'a' },
  }),
  zoom2: four([-23, -24], 4, {
    legF: { to: [-14, -5], rot: -20 },
    legB: { to: [-8, -8], rot: -20 },
    armF: { to: [12, -7] },
    armB: { to: [18, -5] },
    head: { art: 'zoom', move: [-1, 5] },
    speed: { art: 'b' },
  }),
  zoom3: lean(-20, {
    legF: { to: [14, -2.4], rot: -20 },
    legB: { to: [20, -2.4], rot: -20 },
    armF: { to: [-28, -12] },
    armB: { to: [22, -24] },
    body: { move: [-6, 2] },
    head: { art: 'dizzy', scale: 1.2 },
    speed: { art: 'dust' },
  }),
  moon0: loaf({
    head: { art: 'smug', move: [0, 15], scale: 1.15 },
    rocket: { move: [16, 0], art: 'a', scale: 0.8, z: 32 },
  }),
  moon1: on(stand, ride('a')),
  moon2: on(stand, { ...ride('b'), head: { art: 'smug', move: [-1, 7], rot: -38, scale: 1.15 } }),
  moon3: on(stand, {
    legF: { to: [-12, -12], rot: 30 },
    legB: { to: [12, -10], rot: -30 },
    armF: { to: [-28, -54] },
    armB: { to: [30, -54] },
    head: { art: 'shock' },
  }),
  bonk0: lean(-6, {
    bat: { move: [-10, -36], rot: -122, z: 19 },
    armF: { to: [-10, -35] },
    armB: { to: [4, -36], z: 21 },
  }),
  bonk1: lean(-14, {
    bat: { move: [-4, -78], rot: -150 },
    armF: { to: [-8, -76] },
    armB: { to: [2, -79] },
    head: { art: 'smug' },
    legF: { to: [-7, -2.4] },
    legB: { to: [7, -3] },
  }),
  bonk2: lean(20, {
    bat: { move: [25, -34], rot: 12 },
    swoosh: {},
    armF: { to: [22, -33], z: 31 },
    armB: { to: [27, -36] },
    legF: { to: [-10, -2.4] },
    legB: { to: [10, -2.4] },
  }),
  bonk3: lean(6, {
    bat: { move: [22, -26], rot: 58 },
    armF: { to: [18, -27], z: 31 },
    armB: { to: [22, -28] },
    head: { art: 'smug' },
  }),
  rain0: on(stand, {
    head: { art: 'cool' },
    armF: { to: [-24, -20] },
    armB: { to: [28, -64], bend: -1 },
    legF: { to: [-9, -2.4] },
    legB: { to: [10, -2.4] },
  }),
  rain1: on(stand, {
    head: { art: 'cool', rot: -6 },
    armF: { to: [-28, -52], bend: 1 },
    armB: { to: [29, -56], bend: -1 },
    body: { move: [0, -2] },
  }),
  rain2: on(stand, {
    head: { art: 'cool', rot: 6 },
    armF: { to: [-30, -38], bend: 1 },
    armB: { to: [31, -42], bend: -1 },
    body: { scale: [1.05, 0.96] },
  }),
} satisfies Record<string, Pose>;

export const source: CharacterSource = {
  rig,
  poses,
  p2: {
    [TAN]: '#5b5668',
    [DARK]: '#423d4d',
    [SHADE]: '#4d4859',
    [TOAST]: '#332e3d',
    [CREAM]: '#f1e1cb',
  },
  // Chân dung chọn nhân vật: thấy rõ mặt Kabosu nhỏ trên đôi vai & cơ cầu vai khổng lồ của Swole Doge
  portrait: {
    pose: on(stand, { armF: { to: [-22, -16] }, armB: { to: [22, -16] }, tail: { hide: true } }),
    view: [-34, -77, 66],
  },
  actions: {
    idle: { poses: ['idle1', 'idle2'], each: 22 },
    run: { poses: ['run1', 'run2'], each: 5 },
    dash: ['dash1', 'jumpUp', 'dive'],
    dizzy: { poses: ['dizzy1', 'dizzy2'], each: 12 },
    guard: ['guard'],
    prejump: ['crouch'],
    jump: ['jumpUp', 'jumpDown'],
    hitstun: ['hurt'],
    blockstun: ['guardLow'],
    falling: { poses: ['fall1', 'fall2'], each: 6 },
    knockdown: ['lie', 'lie', 'getUp'],
    grabbed: ['held'],
    ko: ['ko'],
    win: { poses: ['win1', 'win2'], each: 9 },
  },
  moves: {
    j2: { startup: ['slap0'], active: ['slap1'], recovery: ['slap1', 'idle1'] },
    j3: { startup: ['butt0'], active: ['butt1'], recovery: ['butt1', 'butt1', 'idle1'] },
    j4: { startup: ['drop0'], active: ['drop1'], recovery: ['drop1', 'getUp', 'getUp', 'idle1'] },
    j1: { startup: ['jab0'], active: ['jab1'], recovery: ['jab1', 'jab0'] },
    dashJ: { startup: ['kick0'], active: ['kick1'], recovery: ['kick1', 'kick0', 'idle1'] },
    launch: { startup: ['launch0'], active: ['launch1'], recovery: ['launch1', 'launch1', 'idle1'] },
    sweep: { startup: ['sweep0'], active: ['sweep1'], recovery: ['sweep1', 'sweep0', 'crouch'] },
    airJ: { startup: ['jumpUp'], active: ['airL'], recovery: ['airL', 'jumpDown'] },
    airJ2: { startup: ['airH0'], active: ['airH1'], recovery: ['airH1', 'jumpDown'] },
    neutralS: { startup: ['wow0'], active: ['wow1'], recovery: ['wow1', 'wow2'] },
    forwardS: { startup: ['zoom0'], active: { poses: ['zoom1', 'zoom2'], each: 3 }, recovery: ['zoom3', 'zoom3', 'idle1'] },
    upS: { startup: ['moon0'], active: { poses: ['moon1', 'moon2'], each: 2 }, recovery: ['moon3', 'moon3', 'getUp'] },
    downS: { startup: ['bonk0', 'bonk1', 'bonk1'], active: ['bonk2'], recovery: ['bonk2', 'bonk3', 'bonk3'] },
    throwJ: { startup: ['jab0'], active: ['grab'], recovery: ['grab', 'jab0'], hold: ['hug', 'toss'], victim: [{ x: 30, y: 38, angle: 0 }, { x: 2, y: 112, angle: 70 }], hit: ['toss'] },
    burst: { startup: ['wow0'], active: ['wow1'], recovery: ['wow1', 'wow2'] },
    airS: { startup: ['bonk1'], active: ['bonk2'], recovery: ['bonk3', 'jumpDown'] },
    ult: { startup: ['wow0'], active: ['wow1'], recovery: ['wow1', 'wow1', 'wow2'] },
    super: { startup: ['rain0'], active: { poses: ['rain1', 'rain2'], each: 6 }, recovery: ['win1', 'win2'] },
  },
};

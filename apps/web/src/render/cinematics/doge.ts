import type { Point } from './brushes.ts';
import { INK, WOW, backdrop, billow, burst, clouds, debris, flash, mixColor, points, rope, say, shades, sky, stars, whip, wind } from './brushes.ts';
import { arc, lerp, noise, outCubic, read, smooth, span, spring, sum, sway } from './engine.ts';
import type { Actor, Cast, Layer, Pen, Scene, Shot, Spot } from './engine.ts';

/** "TO THE MOON". Sáu mốc này là sáu nhịp mất máu: phải khớp với `hits` của super trong packages/sim/src/characters/doge.ts. */
export const HITS = { slam: 84, zap: 208, satellite: 266, land: 318, plant: 342, boom: 412 } as const;
export const LENGTH = 480;
const { slam, zap, satellite, land, plant, boom } = HITS;
const YANK = 42,
  PAD = 70,
  LIFTOFF = 156,
  CLIMB = 174,
  SPACE = 238,
  MOON = 300,
  FALL = 376,
  TOUCH = 446, // nạn nhân rơi xuống nằm
  FLOOR = 305;

/** Ảnh `ride`: thân tên lửa chếch 17° so với phương ngang. */
const TILT = 17,
  UP = TILT - 90;
/** Điểm trên thân tên lửa: s dọc thân về phía mũi, d ra khỏi bụng. */
const along = (s: number, d: number): Point => {
  const r = (TILT * Math.PI) / 180;
  return [9 + s * Math.cos(r) + d * Math.sin(r), 14 - s * Math.sin(r) + d * Math.cos(r)];
};
const SEAT = along(2, 34);
/** miệng ống xả */
const TAIL = along(-34, 0);
/** Điểm (x, y) của thế giới, tính trong hệ của tên lửa. */
const inside = (ship: Pick<Spot, 'x' | 'y' | 'sx' | 'angle'>, x: number, y: number): Point => {
  const r = (-ship.angle * Math.PI) / 180,
    dx = (x - ship.x) / ship.sx,
    dy = (y - ship.y) / ship.sx;
  return [dx * Math.cos(r) - dy * Math.sin(r), dx * Math.sin(r) + dy * Math.cos(r)];
};

/** Ba sợi dây trói người bị bắt vào bụng tên lửa; sợi thứ i siết vào ở khung `at[i]`. */
const straps = (...at: readonly [number, number, number]): Layer => ({
  kind: 'paint',
  id: 'straps',
  on: 'ship',
  draw: (g, f) =>
    [-17, -4, 9].forEach((s, i) => {
      const t = outCubic(span(f, at[i]!, at[i]! + 5)),
        snap = read(spring(at[i]! + 5, 2.4, 6, 4), f);
      if (t <= 0) return;
      const list = Array.from({ length: 9 }, (_, k) => along(s + Math.sin((k / 8) * Math.PI) * (3 + snap), lerp(-6, 54, (k / 8) * t)));
      rope(g, list, 2.3);
    }),
});
const earth = (g: Pen, x: number, y: number, r: number, turn: number): void => {
  g.fillStyle(0x8fd8ff, 0.14).fillCircle(x, y, r * 1.16);
  g.fillStyle(0x8fd8ff, 0.22).fillCircle(x, y, r * 1.07);
  g.fillStyle(0x2f7fd6, 1).fillCircle(x, y, r);
  g.fillStyle(0x56bd68, 1);
  for (const [a, d, q] of [
    [0.4, 0.5, 0.34],
    [2.1, 0.42, 0.4],
    [3.6, 0.55, 0.3],
    [5, 0.35, 0.3],
  ] as const) {
    const cx = x + Math.cos(a + turn) * d * r,
      cy = y + Math.sin(a + turn) * d * r;
    g.fillCircle(cx, cy, q * r * 0.8);
    g.fillCircle(cx + q * r * 0.5, cy + q * r * 0.3, q * r * 0.5);
  }
  g.fillStyle(0xffffff, 0.55);
  for (let i = 0; i < 6; i++)
    g.fillEllipse(x + Math.cos(i * 1.7 - turn) * r * 0.55, y + Math.sin(i * 1.7 - turn) * r * 0.55, r * 0.5, r * 0.11);
};
const moonGround = (g: Pen): void => {
  const y = FLOOR - 8;
  g.fillStyle(0xfff6d8, 0.12).fillEllipse(320, y + 262, 1180, 540);
  g.fillStyle(0xe9e3d2, 1).fillEllipse(320, y + 262, 1150, 524);
  for (let i = 0; i < 15; i++) {
    const x = 20 + ((i * 97) % 600),
      d = noise(i + 80) * 46 + 12 + (x - 320) ** 2 / 1900,
      q = 8 + noise(i + 90) * 22;
    g.fillStyle(0xc4bba4, 1).fillEllipse(x, y + d, q * 2.3, q * 0.7);
    g.fillStyle(0xd6cdb8, 1).fillEllipse(x + 1.5, y + d + 1.6, q * 1.9, q * 0.48);
  }
};
/** Thùng rác làm bệ phóng, gốc ở giữa đáy. */
const can = (g: Pen): void => {
  const box = (color: number, a: number, b: number, c: number, d: number, top: number, bottom: number) =>
    g.fillStyle(color, 1).fillPoints(
      points([
        [a, top],
        [b, top],
        [c, bottom],
        [d, bottom],
      ]),
      true,
    );
  box(INK, -46, 46, 38, -38, -76, 2);
  box(0x8d97a3, -43, 43, 35.5, -35.5, -73, -1);
  box(0xb9c2cc, -34, -16, -13, -28, -73, -1);
  for (const y of [-54, -34, -14]) g.fillStyle(0x69727d, 1).fillRect(-41 + (y + 73) * 0.1, y, 82 - (y + 73) * 0.2, 3.5);
  g.fillStyle(INK, 1).fillRect(-49, -80, 98, 8);
  g.fillStyle(0xaab4bf, 1).fillRect(-47, -78.5, 94, 5);
};
/** Mây giông; `burst` 0..1 là lúc bị húc tung ra. */
const storm = (g: Pen, burst: number): void => {
  const b = outCubic(burst);
  for (let i = 0; i < 15; i++) {
    const a = noise(i + 21) * Math.PI * 2,
      d = Math.sqrt(noise(i + 33));
    g.fillStyle(i % 2 ? 0x4a4668 : 0x5e5a80, 1).fillCircle(
      Math.cos(a) * d * (92 + b * 230),
      Math.sin(a) * d * (34 + b * 190),
      27 * (1 + b * 0.3) * (1 - smooth(burst)),
    );
  }
};
const bolt = (g: Pen, f: number, x: number, y: number): void => {
  const t = f - zap;
  if (t < 0 || t > 24) return;
  for (let j = 0; j < 4; j++) {
    const a = j * 1.65 + 0.5;
    const line = Array.from({ length: 6 }, (_, k): Point => {
      const r = 14 + k * 21,
        side = (noise(j * 9 + k) - 0.5) * 34 * Math.cos(t * 0.5 + j);
      return [x + Math.cos(a) * r - Math.sin(a) * side, y + Math.sin(a) * r + Math.cos(a) * side];
    });
    g.lineStyle(7, 0xfff04a, 0.8 * (1 - t / 24)).strokePoints(points(line));
    g.lineStyle(2.6, 0xffffff, 1 - t / 24).strokePoints(points(line));
  }
};
const probe = (g: Pen): void => {
  for (const x of [-66, 24]) {
    g.fillStyle(INK, 1).fillRect(x - 2, -13, 46, 26);
    g.fillStyle(0x2f66c9, 1).fillRect(x, -11, 42, 22);
    for (const k of [1, 2, 3]) g.fillStyle(0x9fc4ff, 1).fillRect(x + k * 10.5 - 0.6, -11, 1.4, 22);
  }
  g.fillStyle(INK, 1).fillRect(-23, -19, 46, 38);
  g.fillStyle(0xd9dde3, 1).fillRect(-20, -16, 40, 32);
  g.fillStyle(0xf0b13a, 1).fillRect(-20, -4, 40, 9);
};
/** Hố sâu dưới chỗ rơi; vết nứt đỏ thì do lớp `crack` vẽ. */
const crater = (g: Pen, f: number): void => {
  const t = outCubic(span(f, boom, boom + 10)),
    y = FLOOR + 14;
  g.fillStyle(0x17100f, 1).fillEllipse(330, y, 262 * t, 46 * t);
  g.fillStyle(0x3a2a28, 1).fillEllipse(330, y + 3, 226 * t, 33 * t);
  g.fillStyle(0xff7a1f, 0.6 * (1 - 0.7 * span(f, boom + 10, LENGTH))).fillEllipse(330, y + 5, 180 * t, 20 * t);
};

export const dogeScene = ({ foe, calm }: Cast): Scene => {
  /** Gigachad cao hơn Doge nên vẽ nhỏ lại một chút, để người nào cũng nằm vừa bụng tên lửa. */
  const k = foe === 'doge' ? 1 : 0.82,
    panic = foe === 'doge' ? 'panic' : 'fall',
    scared = foe === 'doge' ? 'fall' : 'dizzy';
  const passenger = (more: Partial<Actor> & Pick<Actor, 'pictures'>): Actor => ({
    kind: 'actor',
    id: 'foe',
    who: 'foe',
    pivot: 'middle',
    flip: true,
    on: 'ship',
    x: SEAT[0],
    y: SEAT[1],
    angle: sum(-UP, sway(4, 13)),
    scale: 0.74 * k,
    ...more,
  });
  /** Lửa phụt ở đuôi tên lửa, hai lớp lệch nhịp; `power` 0..1 theo thời gian. */
  const thrust = (power: (f: number) => number): Layer[] =>
    [1, 0.62].map((z, i) => ({
      kind: 'fx',
      id: `thrust${i}`,
      art: 'exhaust',
      on: 'ship',
      each: 3.5,
      phase: i * 3,
      x: TAIL[0],
      y: TAIL[1],
      angle: sum(90 - TILT, sway(3, 7 + i * 4)),
      scale: (f) => 0.02 + z * power(f),
      sy: sum(1.15, sway(0.14, 9 + i * 4)),
    }));
  const night = (f: number) => span(f, CLIMB, SPACE - 8);

  // 1. Quăng dây, ghì lại cho căng, giật một phát rồi ném vọt lên trời
  const leash: Shot = {
    from: 0,
    to: PAD,
    cam: {
      x: [[0, 330], [18, 322], [YANK, 296], [YANK + 14, 320], [PAD, 392, 'in']],
      y: [[0, 210], [YANK, 216], [PAD, 172, 'in']],
      zoom: [[0, 1.22], [YANK - 4, 1.42], [YANK + 10, 1.24], [PAD, 1.16]],
    },
    layers: [
      { kind: 'plate', id: 'stage', image: 'stage', width: 720, x: 320, y: 180 },
      ...billow({ from: 22, x: 420, y: FLOOR + 4, n: 6, gap: 4, wide: 50, size: 0.8, life: 24 }),
      ...billow({ from: YANK, x: 330, y: FLOOR + 4, n: 5, gap: 1, wide: 90, size: 1.2, life: 26 }),
      {
        kind: 'actor',
        id: 'foe',
        who: 'foe',
        pivot: 'middle',
        flip: true,
        scale: 1.5 * k,
        pictures: [[0, 'hurt'], [24, scared], [YANK + 5, panic]],
        x: sum(
          [[0, 440], [21, 446], [YANK - 4, 428], [YANK + 5, 312, 'in'], [PAD, 640, 'line']],
          sway(1.4, 17),
          (f) => 2.2 * Math.sin(f * 1.4) * span(f, 22, 28) * (1 - span(f, YANK - 2, YANK)),
        ),
        y: [[0, FLOOR - 60], [YANK - 2, FLOOR - 60], [YANK + 2, FLOOR - 72], [YANK + 6, FLOOR - 64], [PAD, -130, 'out']],
        angle: [[0, 0], [21, 0], [YANK - 4, 11], [YANK + 5, -18], [PAD, 420, 'line']],
        trail: [2, 4],
      },
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'feet',
        scale: 1.5,
        pictures: [[0, 'crouch'], [13, 'grab'], [YANK + 6, 'jump']],
        x: sum([[0, 214], [11, 204], [18, 222, 'out'], [YANK - 3, 196], [YANK + 9, 216, 'out'], [PAD, 212]], sway(0.8, 21)),
        y: sum(FLOOR, arc(YANK + 6, YANK + 24, 26)),
        angle: [[0, 0], [11, -6], [18, 5, 'out'], [YANK - 3, -13], [YANK + 9, 9, 'out'], [PAD, 0]],
        sy: sum([[0, 1], [11, 0.92], [18, 1], [YANK - 4, 0.94], [YANK + 5, 1.05], [PAD, 1]], spring(YANK + 24, -0.06)),
        trail: [2],
      },
      {
        kind: 'paint',
        id: 'rope',
        from: 13,
        to: YANK + 16,
        alpha: [[YANK + 9, 1], [YANK + 16, 0]],
        draw: (g, f, at) => {
          const a = at('me'),
            b = at('foe'),
            x = a.x + 50,
            y = a.y - 72,
            t = outCubic(span(f, 13, 23)),
            tx = lerp(x, b.x - 6, t),
            ty = lerp(y, b.y - 26, t) - Math.sin(t * Math.PI) * 46,
            sag = 30 * (1 - span(f, 23, 32)) + read(spring(32, 7, 5, 6), f);
          const line = Array.from({ length: 15 }, (_, i): Point => [
            lerp(x, tx, i / 14),
            lerp(y, ty, i / 14) + Math.sin((i / 14) * Math.PI) * sag,
          ]);
          rope(g, line, 3);
          g.lineStyle(5, INK, 1).strokeEllipse(tx + 4, ty, 34, 13);
          g.lineStyle(2.8, 0xe0393e, 1).strokeEllipse(tx + 4, ty, 34, 13);
        },
      },
      burst('hit', 22, 14, 432, 220, 0.6, 1.3),
      burst('ring', YANK + 4, 20, 326, 240, 0.5, 2.4),
      burst('speed', YANK + 8, 18, 420, 150, 1.4, 2.6, { id: 'swoosh', angle: -42 }),
      say('come here fren', 18, YANK + 14, 190, 84, 24, WOW[2]),
      say('YEET', YANK + 6, PAD + 2, 470, 110, 50, WOW[0], { slam: true, tilt: 8 }),
    ],
  };

  // 2. Bệ phóng tự chế: dính vào thân tên lửa, từng sợi dây siết lại, đếm ngược thong thả
  const rumble = (f: number) => span(f, 128, LIFTOFF) * (calm ? 0.3 : 1),
    entry = inside({ x: 292, y: 172, sx: 1.75, angle: UP }, 640, -70);
  const pad: Shot = {
    from: PAD,
    to: CLIMB,
    cam: {
      x: [[PAD, 350], [slam, 322, 'out'], [CLIMB, 316]],
      y: [[PAD, 170], [slam, 184, 'out'], [LIFTOFF, 188], [CLIMB, 150, 'in']],
      zoom: [[PAD, 1], [slam + 6, 1.06], [122, 1.12], [LIFTOFF, 1.24], [CLIMB, 1.02]],
    },
    layers: [
      { kind: 'plate', id: 'city', image: 'launchpad', width: 1240, x: 596, y: 142, near: 0.5 },
      ...thrust((f) => 0.35 * smooth(span(f, 128, 150)) + 1.5 * smooth(span(f, LIFTOFF - 2, LIFTOFF + 7))),
      {
        kind: 'actor',
        id: 'ship',
        who: 'me',
        pivot: 'middle',
        scale: 1.75,
        pictures: [[0, 'ride']],
        x: (f) => 292 + Math.sin(f * 1.7) * 2.4 * rumble(f),
        y: sum(
          [[LIFTOFF, 172], [CLIMB, -330, 'in']],
          (f) => Math.cos(f * 2.1) * 1.8 * rumble(f) + 7 * smooth(span(f, 138, LIFTOFF)),
          sway(1, 24),
        ),
        angle: sum(UP, spring(slam, 7, 14, 8)),
        trail: [2, 4],
      },
      passenger({
        pictures: [[0, panic], [slam, 'hurt'], [slam + 18, scared]],
        x: [[PAD, entry[0]], [slam, SEAT[0], 'in']],
        y: [[PAD, entry[1]], [slam, SEAT[1], 'in']],
        angle: sum([[PAD, -UP + 330], [slam, -UP, 'line']], spring(slam, 12, 8, 6), (f) => 3 * Math.sin(f * 0.5) * span(f, 104, 116)),
        sx: sum(1, spring(slam, -0.12, 9, 5)),
        trail: [2, 4],
      }),
      straps(96, 104, 112),
      {
        kind: 'paint',
        id: 'can',
        x: [[LIFTOFF, 323], [CLIMB, 240, 'out']],
        y: sum(FLOOR + 3, arc(LIFTOFF, CLIMB, 60)),
        angle: sum([[LIFTOFF, 0], [CLIMB, -130, 'line']], (f) => 1.8 * Math.sin(f * 1.3) * rumble(f)),
        draw: can,
      },
      burst('hit', slam, 20, 372, 178, 1.2, 2.6),
      burst('ring', slam, 22, 372, 178, 0.6, 2.6),
      { kind: 'paint', id: 'stars', draw: (g, f) => debris(g, f, { from: slam, x: 372, y: 180, n: 9, power: 5, colors: [0xffffff, 0xffe27a, 0xe0393e], life: 24 }) },
      ...[96, 104, 112].map((at, i) => burst('hit', at + 4, 11, 322 + (i % 2) * 74, 128 + i * 24, 0.4, 0.9)),
      ...billow({ from: 132, x: 322, y: FLOOR + 10, n: 9, gap: 3, wide: 150, size: 1.3, life: 34 }),
      burst('ground', LIFTOFF, 18, 322, FLOOR + 6, 2, 5.4),
      burst('explosion', LIFTOFF - 1, 19, 322, FLOOR - 14, 1, 3),
      ...billow({ from: LIFTOFF, x: 322, y: FLOOR + 14, n: 14, gap: 0.8, wide: 330, size: 2.8, life: 30 }),
      say('SMACK!', slam, slam + 24, 500, 104, 34, WOW[2], { slam: true, tilt: 7 }),
      say('such seatbelt', 98, 130, 512, 150, 21, WOW[0]),
      say('3', 114, 128, 118, 130, 92, '#ffe27a', { slam: true }),
      say('2', 128, 142, 118, 130, 98, '#ffa63c', { slam: true }),
      say('1', 142, 156, 118, 130, 106, '#ff6a3c', { slam: true }),
      say('very safety', 134, 156, 520, 208, 19, WOW[3]),
      say('LIFTOFF!', LIFTOFF, CLIMB + 4, 320, 92, 54, '#ffffff', { slam: true }),
    ],
  };

  // 3. Xuyên mây, thong dong một lúc, rồi húc trúng mây giông
  const climb: Shot = {
    from: CLIMB,
    to: SPACE,
    cam: {
      x: 320,
      y: 180,
      zoom: [[CLIMB, 1.14], [zap, 1.02], [zap + 5, 1.2, 'out'], [zap + 20, 1.12], [SPACE, 1]],
    },
    layers: [
      backdrop(
        'sky',
        (g, f) => {
          sky(g, mixColor(0x1d2a66, 0x070718, night(f)), mixColor(0xf0845c, 0x1c1a4c, night(f)));
          stars(g, 0, f * 5, 0.25 + 0.75 * night(f));
          const color = mixColor(0xf2b8bd, 0x34316a, night(f)),
            shade = mixColor(0xc98499, 0x25235a, night(f));
          clouds(g, { scroll: f * 11, n: 7, size: 0.8, color, shade });
        },
        { y: [[CLIMB, 160], [SPACE, 210]], scale: [[CLIMB, 1], [SPACE, 1.1]] },
      ),
      ...thrust((f) => 0.95 + 0.4 * span(f, SPACE - 12, SPACE)),
      {
        kind: 'actor',
        id: 'ship',
        who: 'me',
        pivot: 'middle',
        scale: 1.7,
        pictures: [[0, 'ride']],
        x: sum([[CLIMB, 268], [zap, 300], [zap + 14, 286], [SPACE, 330]], sway(3, 23)),
        y: sum([[CLIMB, 520], [192, 194, 'out'], [zap, 186], [zap + 9, 216, 'out'], [SPACE - 12, 178], [SPACE, -190, 'in']], sway(2.5, 17)),
        angle: sum([[CLIMB, UP + 2], [zap, UP + 6], [SPACE, UP + 12]], sway(2, 19), spring(zap, 11, 13, 9)),
        trail: [2, 4],
      },
      passenger({
        pictures: [[0, scared], [zap, 'hurt'], [zap + 20, scared]],
        angle: sum(-UP, sway(5, 11), spring(zap, 22, 5, 11)),
      }),
      straps(0, 0, 0),
      {
        kind: 'paint',
        id: 'storm',
        to: zap + 12,
        x: [[CLIMB, 440], [zap, 366, 'line'], [zap + 12, 366]],
        y: [[CLIMB, -230], [zap, 124, 'line'], [zap + 12, 150, 'line']],
        draw: (g, f) => storm(g, span(f, zap, zap + 12)),
      },
      { kind: 'paint', id: 'bolt', draw: (g, f, at) => bolt(g, f, at('foe').x, at('foe').y) },
      burst('explosion', zap, 24, 356, 178, 0.8, 2.4),
      burst('ring', zap, 24, 356, 178, 0.6, 4),
      burst('hit', zap + 7, 13, 318, 128, 0.7, 1.7),
      burst('hit', zap + 13, 13, 404, 206, 0.7, 1.7),
      ...billow({ from: zap, x: 360, y: 190, n: 8, gap: 0.5, wide: 230, size: 1.8, life: 24 }),
      { kind: 'paint', id: 'front', near: 0, draw: (g, f) => wind(g, f, Math.PI / 2, 30, 0xffffff, calm ? 0.12 : 0.4) },
      say('much altitude', 180, zap - 2, 118, 108, 21, WOW[1]),
      say('ZAP!', zap, SPACE - 4, 508, 116, 52, WOW[2], { slam: true, tilt: 6 }),
      say('very cloud', zap + 8, SPACE, 126, 250, 21, WOW[3]),
    ],
  };

  // 4. Trái đất bé dần, vệ tinh đứng chắn đường
  const space: Shot = {
    from: SPACE,
    to: MOON,
    cam: {
      x: [[SPACE, 320], [MOON, 340]],
      y: 180,
      zoom: [[SPACE, 1.1], [satellite, 1], [satellite + 5, 1.14, 'out'], [MOON, 1.05]],
    },
    layers: [
      backdrop(
        'space',
        (g, f) => {
          sky(g, 0x070718, 0x1c1a4c);
          stars(g, -f * 4.5, f * 2.2, 1);
          const r = 26 + 78 * span(f, SPACE, MOON) ** 3;
          g.fillStyle(0xfff6d8, 0.13).fillCircle(566, 58, r * 1.18);
          g.fillStyle(0xe9e3d2, 1).fillCircle(566, 58, r);
          g.fillStyle(0xc4bba4, 1);
          for (let i = 0; i < 7; i++) {
            const a = i * 2.1,
              d = r * (0.3 + 0.4 * noise(i));
            g.fillCircle(566 + Math.cos(a) * d, 58 + Math.sin(a) * d, r * (0.07 + 0.1 * noise(i + 4)));
          }
        },
        { x: [[SPACE, 340], [MOON, 300]], scale: [[SPACE, 1.12], [MOON, 1]] },
      ),
      {
        kind: 'paint',
        id: 'earth',
        near: 0,
        x: [[SPACE, 300], [MOON, 118]],
        y: [[SPACE, 470], [MOON, 292]],
        scale: [[SPACE, 3], [satellite + 4, 0.74, 'out'], [MOON, 0.17]],
        draw: (g, f) => earth(g, 0, 0, 100, f * 0.014),
      },
      ...thrust((f) => 0.8 + 0.5 * span(f, MOON - 18, MOON - 6)),
      {
        kind: 'actor',
        id: 'ship',
        who: 'me',
        pivot: 'middle',
        scale: [[SPACE, 1.75], [satellite, 1.5], [satellite + 14, 1.4], [MOON, 0.42]],
        pictures: [[0, 'ride']],
        x: sum([[SPACE, -130], [satellite, 262, 'out'], [satellite + 14, 292], [MOON, 540, 'in']], sway(2, 19)),
        y: sum([[SPACE, 300], [satellite, 186, 'out'], [satellite + 14, 182], [MOON, 74, 'in']], sway(4, 21)),
        angle: sum([[SPACE, -6], [MOON, -16]], sway(2.5, 22), spring(satellite, -9, 14, 9)),
        trail: [2, 4],
      },
      passenger({
        pictures: [[0, scared], [satellite, 'hurt'], [satellite + 20, scared]],
        angle: sum(-UP, sway(5, 12), spring(satellite, 16, 7, 9)),
      }),
      straps(0, 0, 0),
      {
        kind: 'paint',
        id: 'satellite',
        x: [[SPACE, 760], [satellite, 382, 'line'], [MOON, 480, 'out']],
        y: [[SPACE, 190], [satellite, 246, 'line'], [MOON, 460]],
        angle: [[SPACE, 34], [satellite, 6, 'line'], [MOON, 330, 'line']],
        draw: probe,
      },
      burst('explosion', satellite, 30, 370, 236, 0.8, 2.6),
      burst('ring', satellite, 26, 370, 236, 0.6, 3.4),
      burst('hit', satellite + 8, 16, 430, 268, 0.7, 1.6),
      {
        kind: 'paint',
        id: 'bits',
        draw: (g, f) => debris(g, f, { from: satellite, x: 366, y: 240, n: 24, power: 6, colors: [0xd9dde3, 0x2f66c9, 0xf0b13a, 0xffffff], pull: 0, life: 34 }),
      },
      say('very vacuum', SPACE + 6, satellite + 6, 150, 72, 21, WOW[4]),
      say('CLONK!', satellite, MOON - 6, 486, 170, 46, '#ffffff', { slam: true, tilt: 6 }),
      say('tiny home', satellite + 8, MOON - 2, 126, 240, 18, WOW[1]),
    ],
  };

  // 5. Mặt trăng: cắm cờ, đeo kính, đứng cho oai; người kia trôi mất
  const lying = FLOOR - 12 * 1.55,
    COOL = plant + 14;
  const moon: Shot = {
    from: MOON,
    to: FALL,
    cam: {
      x: [[MOON, 340], [plant, 330], [FALL, 330]],
      y: [[MOON, 180], [plant, 190], [FALL - 10, 178], [FALL, 240, 'in']],
      zoom: [[MOON, 1], [land, 1.02], [plant, 1.14], [FALL - 10, 1.28], [FALL, 1.16]],
    },
    layers: [
      backdrop('moon', (g, f) => {
        sky(g, 0x070718, 0x221f58);
        stars(g, -f * 0.6, 0, 1);
        earth(g, 118, 84, 24, f * 0.014);
      }),
      { kind: 'paint', id: 'ground', draw: moonGround },
      burst('crack', land, 60, 372, FLOOR + 6, 1.2, 1.8),
      {
        kind: 'actor',
        id: 'foe',
        who: 'foe',
        pivot: 'middle',
        flip: true,
        scale: 1.55 * k,
        pictures: [[0, 'fly'], [land, 'lie'], [plant + 1, panic]],
        x: sum([[MOON, 640], [land, 372, 'line'], [plant, 360, 'out'], [plant + 18, 432], [FALL, 520]], (f) => 4 * Math.sin(f * 0.4) * span(f, plant + 8, plant + 16)),
        y: sum([[MOON, -90], [land, lying, 'in'], [plant, lying], [plant + 20, 138, 'out'], [FALL, 96]], arc(land, land + 14, 26)),
        angle: sum([[MOON, 330], [land, 0, 'line'], [plant, 0], [FALL, 230]], (f) => 7 * Math.sin(f * 0.6) * span(f, plant + 6, plant + 14)),
        sy: sum(1, spring(land, -0.16, 9, 5), spring(plant, -0.2, 9, 4)),
        trail: [2, 4],
      },
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'middle',
        scale: 1.6,
        pictures: [[0, 'flag']],
        x: sum([[MOON, 300], [plant, 352]], sway(0.7, 40)),
        y: sum([[MOON, -130], [plant - 9, 116], [plant, FLOOR - 66, 'in']], arc(plant, plant + 14, 8), sway(0.6, 30)),
        angle: sum([[MOON, -14], [plant - 9, -5], [plant, 0, 'in']], sway(0.8, 34)),
        sy: sum(1, spring(plant, -0.07, 10, 5), sway(0.008, 30)),
        trail: [2],
      },
      {
        kind: 'paint',
        id: 'glasses',
        on: 'me',
        from: COOL - 4,
        x: -16,
        y: [[COOL - 4, -150], [COOL + 16, -26.5, 'out']],
        angle: [[COOL - 4, -200], [COOL + 16, 0, 'out']],
        scale: 0.86,
        draw: shades,
      },
      {
        kind: 'fx',
        id: 'glint',
        art: 'glint',
        on: 'me',
        x: -8,
        y: -30,
        from: COOL + 14,
        to: COOL + 32,
        scale: (f) => 0.85 * Math.sin(span(f, COOL + 14, COOL + 32) * Math.PI),
        angle: [[COOL + 14, 0], [COOL + 32, 100, 'line']],
      },
      burst('ground', land, 26, 372, FLOOR + 4, 1.4, 3.4),
      ...billow({ from: land, x: 372, y: FLOOR + 8, n: 6, gap: 1, wide: 130, size: 1.1, life: 28 }),
      burst('ground', plant, 28, 352, FLOOR + 4, 1.4, 4),
      burst('ring', plant, 24, 352, FLOOR - 30, 0.5, 3),
      burst('scream', plant + 18, 18, 452, 140, 0.7, 1.5, { id: 'scream1' }),
      burst('scream', plant + 28, 18, 474, 128, 0.7, 1.5, { id: 'scream2' }),
      say('SPLAT!', land, plant, 500, 176, 40, WOW[2], { slam: true, tilt: 7 }),
      say('one small boop for dog', plant + 3, FALL - 12, 160, 190, 19, WOW[0]),
      say('no return ticket', plant + 20, FALL - 2, 512, 226, 19, WOW[3]),
      say('wow', COOL + 14, FALL - 1, 176, 142, 32, WOW[1]),
    ],
  };

  // 6. Rơi về: Doge nằm khoanh trên tấm chắn nhiệt bằng người
  const day = (f: number) => smooth(span(f, FALL, boom - 8));
  const flames = (list: readonly (readonly [size: number, x: number, turn: number, alpha: number])[], y: number): Layer[] =>
    list.map(([size, x, turn, alpha], i) => ({
      kind: 'fx',
      id: `meteor${y}${i}`,
      art: 'meteor',
      on: 'mass',
      each: 3 + (i % 2),
      phase: i * 1.7,
      x,
      y,
      angle: sum(180 + turn, sway(3, 8 + i * 3)),
      scale: size,
      sy: sum(1, sway(0.1, 7 + i * 2)),
      alpha,
    }));
  const fall: Shot = {
    from: FALL,
    to: boom,
    cam: { x: 320, y: 180, zoom: [[FALL, 1], [boom - 8, 1.06], [boom, 1.2, 'in']] },
    layers: [
      backdrop(
        'sky',
        (g, f) => {
          sky(g, mixColor(0x070718, 0x2b3f8c, day(f)), mixColor(0x221f58, 0xf0845c, day(f)));
          stars(g, 0, -f * 12, 1 - day(f));
          const color = mixColor(0x1a1746, 0xffd3c2, day(f)),
            shade = mixColor(0x15123c, 0xe09a92, day(f));
          clouds(g, { scroll: -f * 22, n: 7, size: 0.9, color, shade });
        },
        { y: [[FALL, 220], [boom, 150, 'line']] },
      ),
      { kind: 'plate', id: 'stage', image: 'stage', width: 720, x: 320, y: [[boom - 13, 580], [boom, 236, 'in']] },
      {
        kind: 'paint', // khối đang rơi: chỉ là cái khung cho người và lửa bám vào
        id: 'mass',
        x: sum([[FALL, 196], [FALL + 20, 300], [boom, 330]], sway(4, 9)),
        y: sum([[FALL, -170], [FALL + 15, 190, 'out'], [boom - 9, 204], [boom, 262, 'in']], sway(4, 13)),
        angle: sum([[FALL, -20], [boom, -4]], sway(3, 21)),
        scale: [[FALL, 1.3], [boom - 8, 1.5], [boom, 1.75, 'in']],
        draw: () => {},
      },
      ...flames([[3.6, 0, 0, 1], [2.9, -26, -9, 0.95], [2.9, 26, 9, 0.95]], 42),
      { kind: 'actor', id: 'foe', who: 'foe', pivot: 'middle', flip: true, on: 'mass', y: 12, scale: 1.05 * k, angle: sway(6, 8), pictures: [[0, 'fly']] },
      { kind: 'actor', id: 'me', who: 'me', pivot: 'middle', on: 'mass', x: 2, y: sum(-29, sway(1.6, 13)), angle: sway(2, 17), pictures: [[0, 'loaf']] },
      { kind: 'paint', id: 'glasses', on: 'me', x: 20, y: -9.5, scale: 0.74, draw: shades },
      ...flames([[1.5, -36, -16, 0.7], [1.7, 0, 0, 0.6], [1.5, 36, 16, 0.7]], 56),
      { kind: 'paint', id: 'wind', near: 0, draw: (g, f) => wind(g, f, -Math.PI / 2, 40, 0xffe9c9, calm ? 0.15 : 0.5) },
      say('very gravity', FALL + 5, boom - 12, 118, 128, 22, WOW[2]),
      say('no refund', FALL + 14, boom - 2, 530, 116, 22, WOW[0]),
      say('MOMMYYY!', FALL + 20, boom, 526, 262, 28, '#ffffff', { slam: true }),
    ],
  };

  // 7. Hố thiên thạch: nổ chồng nhiều lớp, tiền rơi, tạo dáng
  const T = TOUCH - boom;
  const coins = Array.from({ length: 22 }, (_, i): Layer => {
    const vx = (noise(i + 700) - 0.5) * 15,
      vy = 8 + noise(i + 720) * 6;
    return {
      kind: 'fx',
      id: `coin${i}`,
      art: 'coin',
      x: (f) => 330 + vx * (f - boom),
      y: (f) => 290 - vy * (f - boom) + 0.24 * (f - boom) ** 2,
      scale: 0.8 + noise(i + 740) * 0.8,
      sx: (f) => Math.cos((f - boom) * (0.16 + noise(i) * 0.1)),
      angle: (f) => (f - boom) * (i % 2 ? 4 : -4),
    };
  });
  const end: Shot = {
    from: boom,
    to: LENGTH,
    cam: {
      x: 320,
      y: [[boom, 200], [LENGTH, 186]],
      zoom: [[boom, 1.24], [boom + 20, 1.04, 'out'], [LENGTH, 1.14]],
    },
    layers: [
      { kind: 'plate', id: 'stage', image: 'stage', width: 720, x: 320, y: 180 },
      { kind: 'paint', id: 'crater', draw: crater },
      burst('crack', boom, 70, 330, FLOOR + 14, 1.6, 4.2),
      burst('explosion', boom + 1, 40, 330, 230, 1.4, 5.2, { id: 'boomBack', angle: 30 }),
      ...([[-150, 252, 5, 1.9], [160, 240, 8, 2.1], [-70, 150, 11, 1.7], [96, 142, 15, 1.6]] as const).map(([x, y, late, z], i) =>
        burst('explosion', boom + late, 26, 330 + x, y, 0.5, z, { angle: i * 70 }),
      ),
      {
        kind: 'actor',
        id: 'foe',
        who: 'foe',
        pivot: 'middle',
        flip: true,
        scale: 1.55 * k,
        pictures: [[0, 'fly'], [TOUCH, 'lie']],
        x: sum([[boom, 350], [TOUCH, 446, 'line'], [LENGTH, 450]]),
        y: sum([[boom, 270], [TOUCH, lying + 4, 'line']], arc(boom, TOUCH, 185), arc(TOUCH, TOUCH + 11, 14), (f) => 0.8 * Math.sin((f - TOUCH) * 0.5) * span(f, TOUCH, TOUCH + 4)),
        angle: [[boom, 0], [TOUCH, 360, 'line']],
        sy: sum(1, spring(TOUCH, -0.15, 9, 4)),
        trail: [2, 4],
      },
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'middle',
        scale: 1.6,
        pictures: [[0, 'jump'], [boom + T - 9, 'win']],
        x: [[boom, 310], [TOUCH - 6, 214, 'line']],
        y: sum([[boom, 250], [TOUCH - 6, FLOOR - 62, 'line']], arc(boom, TOUCH - 6, 165), sway(0.5, 26)),
        angle: sum([[boom, 0], [TOUCH - 6, -360, 'line']], spring(TOUCH - 6, 3, 12, 6)),
        sy: sum(1, spring(TOUCH - 6, -0.13, 10, 5)),
        trail: [2, 4],
      },
      ...coins,
      ...billow({ from: boom + 3, x: 330, y: FLOOR + 16, n: 14, gap: 0.7, wide: 330, size: 2.4, life: 38 }),
      burst('ground', boom, 34, 330, FLOOR + 8, 2.4, 7),
      ...[0, 5].map((late) => burst('ring', boom + late, 28, 330, 250, 1, 6.5 + late * 0.4)),
      burst('explosion', boom, 34, 330, 246, 2, 4.6),
      {
        kind: 'paint',
        id: 'rubble',
        draw: (g, f) => debris(g, f, { from: boom, x: 330, y: 290, n: 28, power: 8, colors: [0x3a2a28, 0x6b5650, 0xff8a1f], life: 48, pull: 0.2 }),
      },
      burst('ground', TOUCH - 6, 18, 214, FLOOR + 4, 0.7, 1.8),
      burst('ground', TOUCH, 18, 446, FLOOR + 4, 0.7, 1.8),
      say('KABOOM!!!', boom, TOUCH - 2, 320, 92, 62, '#ffe27a', { slam: true }),
      say('such landing. wow.', TOUCH - 8, LENGTH + 8, 462, 150, 23, WOW[1]),
    ],
  };

  return {
    length: LENGTH,
    shots: [leash, pad, climb, space, moon, fall, end],
    quakes: [[YANK + 5, 5], [slam, 9], [LIFTOFF, 10], [zap, 9], [satellite, 9], [land, 10], [plant, 8], [boom, 19]],
    over: [
      flash(0, 1, 9, calm),
      whip(PAD, 'x', [0x182244, 0x3b4a86, 0xf2c27a], calm),
      flash(slam, 1, 6, calm, 0.45),
      whip(CLIMB, 'y', [0xf4ecdf, 0xffffff, 0xf0b08c], calm),
      flash(zap, 1, 9, calm, 0.7, 0xfff7b0),
      whip(SPACE, 'y', [0x14143a, 0x3d3b86, 0xb9b6ff], calm),
      flash(satellite, 1, 6, calm, 0.45),
      flash(MOON, 7, 10, calm, 1, 0xf6f1e2),
      flash(land, 1, 6, calm, 0.4),
      flash(plant, 1, 6, calm, 0.35),
      whip(FALL, 'y', [0x1a1746, 0x4a3f94, 0xff9a5c], calm),
      flash(boom, 2, 10, calm),
      flash(LENGTH, 7, 1, calm),
    ],
  };
};

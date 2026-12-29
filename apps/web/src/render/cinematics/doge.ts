import type { Point } from './brushes.ts';
import { INK, WOW, clouds, debris, flash, mixColor, points, ring, rope, say, shades, sky, smoke, stars, whip, wind } from './brushes.ts';
import { arc, clamp, lerp, noise, outCubic, read, smooth, span, spring, sum, sway } from './engine.ts';
import type { Actor, Cast, Layer, Pen, Scene, Shot, Spot } from './engine.ts';

/** "TO THE MOON". Sáu mốc này là sáu nhịp mất máu: phải khớp với `hits` của super trong packages/sim/src/characters/doge.ts. */
export const HITS = { slam: 56, zap: 134, satellite: 176, land: 208, plant: 226, boom: 300 } as const;
export const LENGTH = 336;
const { slam, zap, satellite, land, plant, boom } = HITS;
const PAD = 46,
  LIFTOFF = 100,
  CLIMB = 114,
  SPACE = 160,
  MOON = 196,
  FALL = 264,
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
  if (t < 0 || t > 15) return;
  for (let j = 0; j < 4; j++) {
    const a = j * 1.65 + 0.5;
    const line = Array.from({ length: 6 }, (_, k): Point => {
      const r = 14 + k * 21,
        side = (noise(j * 9 + k) - 0.5) * 34 * Math.cos(t * 0.5 + j);
      return [x + Math.cos(a) * r - Math.sin(a) * side, y + Math.sin(a) * r + Math.cos(a) * side];
    });
    g.lineStyle(7, 0xfff04a, 0.8 * (1 - t / 15)).strokePoints(points(line));
    g.lineStyle(2.6, 0xffffff, 1 - t / 15).strokePoints(points(line));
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
/** Lửa kéo dài phía trên khối đang rơi. */
const fire = (g: Pen, f: number): void => {
  for (const [w, len, color] of [
    [74, 250, 0xff5a1f],
    [56, 200, 0xff9a2b],
    [36, 150, 0xffd95a],
  ] as const) {
    const edge = (s: 1 | -1) =>
      Array.from({ length: 11 }, (_, k): Point => [
        s * w * (1 - (k / 10) ** 1.5) + Math.sin(f * 0.7 + k * 1.1 + s) * k * 0.9,
        34 - (k / 10) * (len + 14 * Math.sin(f * 0.5)),
      ]);
    g.fillStyle(color, 0.9).fillPoints(points([[0, 48], ...edge(1), ...edge(-1).reverse()]), true);
  }
  for (let i = 0; i < 20; i++) {
    const k = (f * 0.045 + noise(i)) % 1;
    g.fillStyle(i % 2 ? 0xffd95a : 0xff7a1f, (1 - k) * clamp(k * 6)).fillCircle(
      (noise(i + 70) - 0.5) * 130,
      20 - k * 270,
      2 + (1 - k) * 7,
    );
  }
};
/** Vệt nóng ép dưới bụng. */
const shock = (g: Pen, f: number): void => {
  [0xff7a1f, 0xffc34a, 0xfff6c9].forEach((color, i) => {
    const bow = Array.from({ length: 15 }, (_, k): Point => {
      const a = Math.PI * (0.08 + (0.84 * k) / 14);
      return [Math.cos(a) * (74 - i * 3), 4 + Math.sin(a) * (42 - i * 3 + 2 * Math.sin(f * 0.8 + k))];
    });
    g.lineStyle(7 - i * 2, color, 0.75).strokePoints(points(bow));
  });
};
const crater = (g: Pen, f: number): void => {
  const t = outCubic(span(f, boom, boom + 9)),
    y = FLOOR + 14;
  g.lineStyle(3.5, 0x17100f, 1);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.2,
      at = (d: number, w: number): Point => [330 + Math.cos(a + w) * d * t, y + Math.sin(a + w) * d * 0.17 * t];
    g.strokePoints(points([at(110, 0), at(170, 0.06), at(215, -0.03), at(262 + noise(i) * 40, 0.05)]));
  }
  g.fillStyle(0x17100f, 1).fillEllipse(330, y, 262 * t, 46 * t);
  g.fillStyle(0x3a2a28, 1).fillEllipse(330, y + 3, 226 * t, 33 * t);
  g.fillStyle(0xff7a1f, 0.55 * (1 - span(f, boom + 6, LENGTH))).fillEllipse(330, y + 5, 180 * t, 20 * t);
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
  const night = (f: number) => span(f, CLIMB, SPACE - 6);

  // 1. Quăng dây, giật lại, rồi ném vọt lên trời
  const leash: Shot = {
    from: 0,
    to: PAD,
    cam: {
      x: [
        [0, 330],
        [24, 300],
        [38, 320],
        [PAD, 392, 'in'],
      ],
      y: [
        [0, 210],
        [24, 214],
        [PAD, 172, 'in'],
      ],
      zoom: [
        [0, 1.34],
        [24, 1.22],
        [PAD, 1.16],
      ],
    },
    layers: [
      { kind: 'plate', id: 'stage', image: 'stage', width: 720, x: 320, y: 180 },
      {
        kind: 'paint',
        id: 'dust',
        draw: (g, f) => smoke(g, f, { from: 14, x: 380, y: FLOOR, n: 12, gap: 0.9, wide: 70, size: 0.6, life: 22 }),
      },
      {
        kind: 'actor',
        id: 'foe',
        who: 'foe',
        pivot: 'middle',
        flip: true,
        scale: 1.5 * k,
        pictures: [
          [0, 'hurt'],
          [25, panic],
        ],
        x: sum(
          [
            [0, 440],
            [13, 446],
            [25, 306, 'in'],
            [PAD, 620, 'line'],
          ],
          sway(1.4, 17),
        ),
        y: [
          [0, FLOOR - 60],
          [15, FLOOR - 60],
          [20, FLOOR - 68],
          [25, FLOOR - 60],
          [PAD, -130, 'out'],
        ],
        angle: [
          [0, 0],
          [13, 0],
          [25, -16],
          [PAD, 420, 'line'],
        ],
        trail: [2, 4],
      },
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'feet',
        scale: 1.5,
        pictures: [
          [0, 'crouch'],
          [8, 'grab'],
          [25, 'jump'],
        ],
        x: sum(
          [
            [0, 214],
            [7, 208],
            [12, 222, 'out'],
            [24, 200],
            [30, 214, 'out'],
            [PAD, 212],
          ],
          sway(0.8, 21),
        ),
        y: sum(FLOOR, arc(25, 40, 16)),
        angle: [
          [0, 0],
          [7, -5],
          [12, 4, 'out'],
          [24, -15],
          [30, 8, 'out'],
          [PAD, 0],
        ],
        sy: sum(
          [
            [0, 1],
            [7, 0.94],
            [12, 1],
            [23, 0.95],
            [28, 1.05],
            [PAD, 1],
          ],
          spring(40, -0.06),
        ),
        trail: [2],
      },
      {
        kind: 'paint',
        id: 'rope',
        from: 8,
        to: 34,
        alpha: [
          [29, 1],
          [34, 0],
        ],
        draw: (g, f, at) => {
          const a = at('me'),
            b = at('foe'),
            x = a.x + 50,
            y = a.y - 72,
            t = outCubic(span(f, 8, 14)),
            tx = lerp(x, b.x - 6, t),
            ty = lerp(y, b.y - 26, t) - Math.sin(t * Math.PI) * 46,
            sag = 26 * (1 - span(f, 14, 20)) + read(spring(20, 7, 5, 6), f);
          const line = Array.from({ length: 15 }, (_, i): Point => [
            lerp(x, tx, i / 14),
            lerp(y, ty, i / 14) + Math.sin((i / 14) * Math.PI) * sag,
          ]);
          rope(g, line, 3);
          g.lineStyle(5, INK, 1).strokeEllipse(tx + 4, ty, 34, 13);
          g.lineStyle(2.8, 0xe0393e, 1).strokeEllipse(tx + 4, ty, 34, 13);
        },
      },
      say('come here fren', 12, 40, 190, 84, 24, WOW[2]),
    ],
  };

  // 2. Bệ phóng tự chế: dính vào thân tên lửa, ba sợi dây, đếm ngược
  const rumble = (f: number) => span(f, 84, LIFTOFF) * (calm ? 0.3 : 1),
    entry = inside({ x: 292, y: 172, sx: 1.75, angle: UP }, 640, -70);
  const pad: Shot = {
    from: PAD,
    to: CLIMB,
    cam: {
      x: [
        [PAD, 350],
        [slam, 322, 'out'],
        [CLIMB, 316],
      ],
      y: [
        [PAD, 170],
        [slam, 184, 'out'],
        [LIFTOFF, 184],
        [CLIMB, 158, 'in'],
      ],
      zoom: [
        [PAD, 1],
        [60, 1.05],
        [LIFTOFF, 1.14],
        [CLIMB, 1.02],
      ],
    },
    layers: [
      { kind: 'plate', id: 'city', image: 'launchpad', width: 1240, x: 596, y: 142, near: 0.5 },
      {
        kind: 'actor',
        id: 'ship',
        who: 'me',
        pivot: 'middle',
        scale: 1.75,
        pictures: [[0, 'ride']],
        x: (f) => 292 + Math.sin(f * 1.7) * 2 * rumble(f),
        y: sum(
          [
            [LIFTOFF, 172],
            [CLIMB, -330, 'in'],
          ],
          (f) => Math.cos(f * 2.1) * 1.5 * rumble(f) + 5 * smooth(span(f, 88, LIFTOFF)),
          sway(1, 24),
        ),
        angle: sum(UP, spring(slam, 7, 14, 8)),
        trail: [2, 4],
      },
      passenger({
        pictures: [
          [0, panic],
          [slam, 'hurt'],
          [70, scared],
        ],
        x: [
          [PAD, entry[0]],
          [slam, SEAT[0], 'in'],
        ],
        y: [
          [PAD, entry[1]],
          [slam, SEAT[1], 'in'],
        ],
        angle: sum(
          [
            [PAD, -UP + 330],
            [slam, -UP, 'line'],
          ],
          spring(slam, 12, 8, 6),
          (f) => 3 * Math.sin(f * 0.6) * span(f, 66, 74),
        ),
        sx: sum(1, spring(slam, -0.12, 9, 5)),
        trail: [2, 4],
      }),
      straps(61, 66, 71),
      {
        kind: 'paint',
        id: 'can',
        x: [
          [LIFTOFF, 323],
          [CLIMB, 250, 'out'],
        ],
        y: sum(FLOOR + 3, arc(LIFTOFF, CLIMB, 60)),
        angle: sum(
          [
            [LIFTOFF, 0],
            [CLIMB, -130, 'line'],
          ],
          (f) => 1.6 * Math.sin(f * 1.3) * rumble(f),
        ),
        draw: can,
      },
      {
        kind: 'paint',
        id: 'smoke',
        draw: (g, f) => {
          smoke(g, f, { from: 84, x: 322, y: FLOOR + 4, n: 60, gap: 0.5, wide: 260, life: 34, size: 1.15 });
          debris(g, f, { from: slam, x: 372, y: 180, n: 9, power: 5, colors: [0xffffff, 0xffe27a, 0xe0393e], life: 18 });
          ring(g, f, slam, 372, 180, 96, 0xffffff);
        },
      },
      say('SMACK!', slam, 72, 500, 104, 34, WOW[2], { slam: true, tilt: 7 }),
      say('such seatbelt', 66, 92, 512, 150, 21, WOW[0]),
      say('3', 70, 81, 118, 130, 92, '#ffe27a', { slam: true }),
      say('2', 80, 91, 118, 130, 96, '#ffa63c', { slam: true }),
      say('1', 90, 101, 118, 130, 100, '#ff6a3c', { slam: true }),
      say('LIFTOFF!', LIFTOFF, 118, 320, 92, 52, '#ffffff', { slam: true }),
    ],
  };

  // 3. Xuyên mây, húc trúng mây giông
  const climb: Shot = {
    from: CLIMB,
    to: SPACE,
    cam: {
      x: 320,
      y: 180,
      zoom: [
        [CLIMB, 1.12],
        [zap, 1.02],
        [zap + 6, 1.12, 'out'],
        [SPACE, 1],
      ],
    },
    layers: [
      {
        kind: 'paint',
        id: 'sky',
        near: 0,
        draw: (g, f) => {
          sky(g, mixColor(0x1d2a66, 0x070718, night(f)), mixColor(0xf0845c, 0x1c1a4c, night(f)));
          stars(g, 0, f * 5, 0.25 + 0.75 * night(f));
          const color = mixColor(0xf2b8bd, 0x34316a, night(f)),
            shade = mixColor(0xc98499, 0x25235a, night(f));
          clouds(g, { scroll: f * 13, n: 7, size: 0.8, color, shade });
        },
      },
      {
        kind: 'actor',
        id: 'ship',
        who: 'me',
        pivot: 'middle',
        scale: 1.7,
        pictures: [[0, 'ride']],
        x: sum(
          [
            [CLIMB, 268],
            [zap, 300],
            [zap + 10, 286],
            [SPACE, 330],
          ],
          sway(3, 23),
        ),
        y: sum(
          [
            [CLIMB, 520],
            [128, 194, 'out'],
            [zap, 190],
            [zap + 7, 214, 'out'],
            [150, 170],
            [SPACE, -190, 'in'],
          ],
          sway(2.5, 17),
        ),
        angle: sum(
          [
            [CLIMB, UP + 2],
            [zap, UP + 6],
            [SPACE, UP + 12],
          ],
          sway(2, 19),
          spring(zap, 11, 13, 8),
        ),
        trail: [2, 4],
      },
      passenger({
        pictures: [
          [0, scared],
          [zap, 'hurt'],
          [150, scared],
        ],
        angle: sum(-UP, sway(5, 11), spring(zap, 22, 5, 7)),
      }),
      straps(0, 0, 0),
      {
        kind: 'paint',
        id: 'storm',
        x: [
          [CLIMB, 420],
          [zap, 366, 'line'],
        ],
        y: [
          [CLIMB, -190],
          [zap, 130, 'line'],
          [SPACE, 420, 'line'],
        ],
        draw: (g, f) => storm(g, span(f, zap, zap + 16)),
      },
      { kind: 'paint', id: 'bolt', draw: (g, f, at) => bolt(g, f, at('foe').x, at('foe').y) },
      {
        kind: 'paint',
        id: 'front',
        near: 0,
        draw: (g, f) => wind(g, f, Math.PI / 2, 34, 0xffffff, calm ? 0.12 : 0.4),
      },
      say('ZAP!', zap, 152, 508, 116, 50, WOW[2], { slam: true, tilt: 6 }),
      say('much altitude', 118, 142, 118, 108, 21, WOW[1]),
      say('very cloud', 139, 159, 126, 250, 21, WOW[3]),
    ],
  };

  // 4. Trái đất bé dần, vệ tinh đứng chắn đường
  const space: Shot = {
    from: SPACE,
    to: MOON,
    cam: {
      x: [
        [SPACE, 320],
        [MOON, 340],
      ],
      y: 180,
      zoom: [
        [SPACE, 1.1],
        [satellite, 1],
        [satellite + 5, 1.1, 'out'],
        [MOON, 1.05],
      ],
    },
    layers: [
      {
        kind: 'paint',
        id: 'sky',
        near: 0,
        draw: (g, f) => {
          sky(g, 0x070718, 0x1c1a4c);
          stars(g, -f * 6, f * 3, 1);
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
      },
      {
        kind: 'paint',
        id: 'earth',
        near: 0,
        x: [
          [SPACE, 300],
          [MOON, 118],
        ],
        y: [
          [SPACE, 470],
          [MOON, 292],
        ],
        scale: [
          [SPACE, 3],
          [178, 0.74, 'out'],
          [MOON, 0.17],
        ],
        draw: (g, f) => earth(g, 0, 0, 100, f * 0.02),
      },
      {
        kind: 'actor',
        id: 'ship',
        who: 'me',
        pivot: 'middle',
        scale: [
          [SPACE, 1.75],
          [satellite, 1.5],
          [MOON, 0.42],
        ],
        pictures: [[0, 'ride']],
        x: sum(
          [
            [SPACE, -130],
            [satellite, 262, 'out'],
            [184, 290],
            [MOON, 540, 'in'],
          ],
          sway(2, 19),
        ),
        y: sum(
          [
            [SPACE, 300],
            [satellite, 186, 'out'],
            [184, 184],
            [MOON, 74, 'in'],
          ],
          sway(4, 21),
        ),
        angle: sum(
          [
            [SPACE, -6],
            [MOON, -16],
          ],
          sway(2.5, 22),
          spring(satellite, -9, 14, 7),
        ),
        trail: [2, 4],
      },
      passenger({
        pictures: [
          [0, scared],
          [satellite, 'hurt'],
          [190, scared],
        ],
        angle: sum(-UP, sway(5, 12), spring(satellite, 16, 7, 7)),
      }),
      straps(0, 0, 0),
      {
        kind: 'paint',
        id: 'satellite',
        x: [
          [SPACE, 700],
          [satellite, 382, 'line'],
          [MOON, 470, 'out'],
        ],
        y: [
          [SPACE, 200],
          [satellite, 246, 'line'],
          [MOON, 440],
        ],
        angle: [
          [SPACE, 30],
          [satellite, 6, 'line'],
          [MOON, 330, 'line'],
        ],
        draw: probe,
      },
      {
        kind: 'paint',
        id: 'bits',
        draw: (g, f) => {
          const colors = [0xd9dde3, 0x2f66c9, 0xf0b13a, 0xffffff];
          debris(g, f, { from: satellite, x: 366, y: 240, n: 20, power: 7, colors, pull: 0, life: 24 });
          ring(g, f, satellite, 366, 240, 130, 0xffffff);
        },
      },
      say('CLONK!', satellite, 194, 486, 170, 44, '#ffffff', { slam: true, tilt: 6 }),
      say('very vacuum', 164, 184, 150, 72, 21, WOW[4]),
      say('tiny home', 178, 195, 126, 240, 18, WOW[1]),
    ],
  };

  // 5. Mặt trăng: cắm cờ, đeo kính, còn người kia trôi mất
  const lying = FLOOR - 12 * 1.55;
  const moon: Shot = {
    from: MOON,
    to: FALL,
    cam: {
      x: [
        [MOON, 340],
        [plant, 330],
        [FALL, 316],
      ],
      y: [
        [MOON, 180],
        [plant, 190],
        [254, 180],
        [FALL, 250, 'in'],
      ],
      zoom: [
        [MOON, 1],
        [land, 1.02],
        [plant, 1.14],
        [254, 1.22],
        [FALL, 1.1],
      ],
    },
    layers: [
      {
        kind: 'paint',
        id: 'sky',
        near: 0,
        draw: (g, f) => {
          sky(g, 0x070718, 0x221f58);
          stars(g, -f * 0.6, 0, 1);
          earth(g, 118, 84, 24, f * 0.02);
        },
      },
      { kind: 'paint', id: 'ground', draw: moonGround },
      {
        kind: 'actor',
        id: 'foe',
        who: 'foe',
        pivot: 'middle',
        flip: true,
        scale: 1.55 * k,
        pictures: [
          [0, 'fly'],
          [land, 'lie'],
          [plant + 1, panic],
        ],
        x: sum(
          [
            [MOON, 640],
            [land, 372, 'line'],
            [plant, 360, 'out'],
            [242, 424],
            [FALL, 540],
          ],
          (f) => 4 * Math.sin(f * 0.45) * span(f, 232, 240),
        ),
        y: sum(
          [
            [MOON, -90],
            [land, lying, 'in'],
            [plant, lying],
            [242, 128, 'out'],
            [FALL, 74],
          ],
          arc(land, land + 11, 26),
        ),
        angle: sum(
          [
            [MOON, 330],
            [land, 0, 'line'],
            [plant, 0],
            [FALL, 210, 'line'],
          ],
          (f) => 7 * Math.sin(f * 0.7) * span(f, 230, 238),
        ),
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
        x: sum(
          [
            [MOON, 300],
            [plant, 352],
          ],
          sway(0.7, 40),
        ),
        y: sum(
          [
            [MOON, -110],
            [217, 128],
            [plant, FLOOR - 66, 'in'],
          ],
          arc(plant, plant + 11, 8),
          sway(0.6, 30),
        ),
        angle: sum(
          [
            [MOON, -14],
            [217, -5],
            [plant, 0, 'in'],
          ],
          sway(0.8, 34),
        ),
        sy: sum(1, spring(plant, -0.07, 10, 5), sway(0.008, 30)),
        trail: [2],
      },
      {
        kind: 'paint',
        id: 'glasses',
        on: 'me',
        from: 234,
        x: -16,
        y: [
          [234, -150],
          [248, -26.5, 'out'],
        ],
        angle: [
          [234, -200],
          [248, 0, 'out'],
        ],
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
        from: 247,
        to: 261,
        scale: (f) => 0.75 * Math.sin(span(f, 247, 261) * Math.PI),
        angle: [
          [247, 0],
          [261, 100, 'line'],
        ],
      },
      {
        kind: 'paint',
        id: 'dust',
        draw: (g, f) => {
          smoke(g, f, { from: land, x: 372, y: FLOOR + 4, n: 14, gap: 0.3, wide: 150, size: 0.7, life: 20, color: 0xffffff });
          smoke(g, f, { from: plant, x: 352, y: FLOOR + 6, n: 12, gap: 0.3, wide: 140, size: 0.6, life: 20, color: 0xffffff });
          ring(g, f, land, 372, FLOOR, 190, 0xffffff, 0.2);
          ring(g, f, plant, 352, FLOOR, 160, 0xfff04a, 0.2);
        },
      },
      say('SPLAT!', land, 224, 500, 176, 40, WOW[2], { slam: true, tilt: 7 }),
      say('one small boop for dog', plant + 2, 253, 160, 180, 19, WOW[0]),
      say('no return ticket', 240, 262, 506, 206, 19, WOW[3]),
      say('wow', 249, 263, 170, 140, 28, WOW[1]),
    ],
  };

  // 6. Rơi về: Doge nằm khoanh trên tấm chắn nhiệt bằng người
  const day = (f: number) => smooth(span(f, FALL, 292));
  const fall: Shot = {
    from: FALL,
    to: boom,
    cam: {
      x: 320,
      y: 180,
      zoom: [
        [FALL, 1],
        [boom, 1.14, 'in'],
      ],
    },
    layers: [
      {
        kind: 'paint',
        id: 'sky',
        near: 0,
        draw: (g, f) => {
          sky(g, mixColor(0x070718, 0x2b3f8c, day(f)), mixColor(0x221f58, 0xf0845c, day(f)));
          stars(g, 0, -f * 14, 1 - day(f));
          const color = mixColor(0x1a1746, 0xffd3c2, day(f)),
            shade = mixColor(0x15123c, 0xe09a92, day(f));
          clouds(g, { scroll: -f * 26, n: 7, size: 0.9, color, shade });
        },
      },
      {
        kind: 'plate',
        id: 'stage',
        image: 'stage',
        width: 720,
        x: 320,
        y: [
          [288, 580],
          [boom, 236, 'in'],
        ],
      },
      {
        kind: 'paint',
        id: 'meteor',
        x: sum(
          [
            [FALL, 196],
            [282, 300],
            [boom, 330],
          ],
          sway(4, 9),
        ),
        y: sum(
          [
            [FALL, -170],
            [277, 176, 'out'],
            [292, 190],
            [boom, 262, 'in'],
          ],
          sway(4, 13),
        ),
        angle: sum(
          [
            [FALL, -20],
            [boom, -4],
          ],
          sway(3, 21),
        ),
        scale: [
          [FALL, 1.3],
          [boom, 1.75, 'in'],
        ],
        draw: fire,
      },
      {
        kind: 'actor',
        id: 'foe',
        who: 'foe',
        pivot: 'middle',
        flip: true,
        on: 'meteor',
        y: 12,
        scale: 1.05 * k,
        angle: sway(6, 8),
        pictures: [[0, 'fly']],
      },
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'middle',
        on: 'meteor',
        x: 2,
        y: sum(-29, sway(1.6, 13)),
        angle: sway(2, 17),
        pictures: [[0, 'loaf']],
      },
      { kind: 'paint', id: 'glasses', on: 'me', x: 20, y: -9.5, scale: 0.74, draw: shades },
      { kind: 'paint', id: 'shock', on: 'meteor', draw: shock },
      { kind: 'paint', id: 'wind', near: 0, draw: (g, f) => wind(g, f, -Math.PI / 2, 44, 0xffe9c9, calm ? 0.15 : 0.5) },
      say('very gravity', 268, 288, 132, 128, 22, WOW[2]),
      say('no refund', 276, 298, 520, 116, 22, WOW[0]),
      say('MOMMYYY!', 282, 299, 512, 250, 27, '#ffffff', { slam: true }),
    ],
  };

  // 7. Hố thiên thạch
  const coins = Array.from({ length: 18 }, (_, i): Layer => {
    const vx = (noise(i + 700) - 0.5) * 21,
      vy = 9 + noise(i + 720) * 8;
    return {
      kind: 'fx',
      id: `coin${i}`,
      art: 'coin',
      x: (f) => 330 + vx * (f - boom),
      y: (f) => 290 - vy * (f - boom) + 0.42 * (f - boom) ** 2,
      scale: 0.8 + noise(i + 740) * 0.8,
      sx: (f) => Math.cos((f - boom) * (0.2 + noise(i) * 0.14)),
      angle: (f) => (f - boom) * (i % 2 ? 5 : -5),
    };
  });
  const end: Shot = {
    from: boom,
    to: LENGTH,
    cam: {
      x: 320,
      y: [
        [boom, 200],
        [LENGTH, 186],
      ],
      zoom: [
        [boom, 1.18],
        [boom + 14, 1.06, 'out'],
        [LENGTH, 1.12],
      ],
    },
    layers: [
      { kind: 'plate', id: 'stage', image: 'stage', width: 720, x: 320, y: 180 },
      { kind: 'paint', id: 'crater', draw: crater },
      {
        kind: 'actor',
        id: 'foe',
        who: 'foe',
        pivot: 'middle',
        flip: true,
        scale: 1.55 * k,
        pictures: [
          [0, 'fly'],
          [321, 'lie'],
        ],
        x: [
          [boom, 350],
          [321, 436, 'line'],
          [LENGTH, 440],
        ],
        y: sum(
          [
            [boom, 270],
            [321, lying + 4, 'line'],
          ],
          arc(boom, 321, 150),
          arc(321, 330, 14),
        ),
        angle: [
          [boom, 0],
          [321, 360, 'line'],
        ],
        sy: sum(1, spring(321, -0.15, 9, 4)),
        trail: [2, 4],
      },
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'middle',
        scale: 1.6,
        pictures: [
          [0, 'jump'],
          [316, 'win'],
        ],
        x: [
          [boom, 310],
          [319, 222, 'line'],
        ],
        y: sum(
          [
            [boom, 250],
            [319, FLOOR - 62, 'line'],
          ],
          arc(boom, 319, 135),
          sway(0.5, 26),
        ),
        angle: sum(
          [
            [boom, 0],
            [319, -360, 'line'],
          ],
          spring(319, 3, 12, 6),
        ),
        sy: sum(1, spring(319, -0.13, 10, 5)),
        trail: [2, 4],
      },
      ...coins,
      {
        kind: 'paint',
        id: 'blast',
        draw: (g, f) => {
          [0xffffff, 0xffe066, 0xff8a1f].forEach((c, i) => ring(g, f, boom + i * 2.5, 330, FLOOR, 250 + i * 90, c, 0.42, 20));
          smoke(g, f, { from: boom, x: 330, y: FLOOR + 6, n: 26, gap: 0.2, wide: 330, size: 1.2, life: 21 });
          const colors = [0x3a2a28, 0x6b5650, 0xff8a1f];
          debris(g, f, { from: boom, x: 330, y: 290, n: 26, power: 10, colors, life: 34, pull: 0.3 });
        },
      },
      {
        kind: 'fx',
        id: 'star',
        art: 'blast',
        x: 330,
        y: 262,
        from: boom,
        to: boom + 14,
        scale: [
          [boom, 1.2],
          [boom + 12, 4.5, 'out'],
        ],
        angle: [
          [boom, 0],
          [boom + 14, 50, 'line'],
        ],
        alpha: [
          [boom + 4, 1],
          [boom + 14, 0],
        ],
      },
      say('KABOOM!!!', boom, 325, 320, 92, 58, '#ffe27a', { slam: true }),
      say('such landing. wow.', 315, LENGTH + 8, 462, 150, 23, WOW[1]),
    ],
  };

  return {
    length: LENGTH,
    shots: [leash, pad, climb, space, moon, fall, end],
    quakes: [
      [slam, 9],
      [LIFTOFF, 8],
      [zap, 9],
      [satellite, 9],
      [land, 10],
      [plant, 8],
      [boom, 17],
    ],
    over: [
      flash(0, 1, 9, calm),
      whip(PAD, 'x', [0x182244, 0x3b4a86, 0xf2c27a], calm),
      flash(slam, 1, 6, calm, 0.55),
      whip(CLIMB, 'y', [0xf4ecdf, 0xffffff, 0xf0b08c], calm),
      flash(zap, 1, 9, calm, 0.8, 0xfff7b0),
      whip(SPACE, 'y', [0x14143a, 0x3d3b86, 0xb9b6ff], calm),
      flash(satellite, 1, 6, calm, 0.55),
      flash(MOON, 6, 9, calm, 1, 0xf6f1e2),
      flash(land, 1, 6, calm, 0.5),
      flash(plant, 1, 6, calm, 0.45),
      whip(FALL, 'y', [0x1a1746, 0x4a3f94, 0xff9a5c], calm),
      flash(boom, 2, 12, calm),
      flash(LENGTH, 6, 1, calm),
    ],
  };
};

import type { Point } from './brushes.ts';
import { INK, debris, flash, mixColor, points, rays, ring, say, smoke, whip } from './brushes.ts';
import { arc, clamp, lerp, noise, outCubic, smooth, span, spring, sum, sway } from './engine.ts';
import type { Cast, Key, Layer, Pen, Scene, Shot } from './engine.ts';

/** "GIGACHAD MODE". Bốn nhịp gồng rồi một nhát cằm: phải khớp với `hits` của super trong packages/sim/src/characters/gigachad.ts. */
export const BEATS = [60, 92, 124, 156] as const;
export const SLASH = 258;
export const LENGTH = 336;
const BEAT = 32,
  CLOSE = 40,
  QUIET = 186,
  COIL = 214,
  SPLAT = 276,
  FLOOR = 322;
const CAPTIONS = [
  ['goes to the gym', 'the gym comes to him'],
  ['flexes for the camera', 'the camera flexes for him'],
  ['lifts weights', 'lifts YOU'],
  ['faces his problems', 'his problems face his back'],
] as const;

/** cột nhạc phonk dọc đáy màn hình, giật theo nhịp */
const equalizer = (g: Pen, f: number, color: number): void => {
  const t = (((f - BEATS[0]) % BEAT) + BEAT) % BEAT,
    hit = Math.exp(-t / 9) * clamp(t);
  g.fillStyle(color, 1);
  for (let i = 0; i < 34; i++) {
    const wave = 0.5 + 0.5 * Math.sin(i * 1.9 + f * 0.17) * Math.cos(i * 0.7 - f * 0.12);
    g.fillRect(i * 20 - 18, 360 - (8 + (24 + 96 * hit) * wave), 16, 200);
  }
};
const bars = (from: number): Layer => ({
  kind: 'paint',
  id: 'bars',
  near: 0,
  draw: (g, f) => {
    const h = 34 * outCubic(span(f, from, from + 10));
    g.fillStyle(0x000000, 1).fillRect(-10, -10, 660, h + 10);
    g.fillRect(-10, 360 - h, 660, h + 10);
  },
});
const cracks = Array.from({ length: 13 }, (_, i) => {
  const a = (i / 13) * Math.PI * 2 + Math.sin(i * 7.3) * 0.2;
  return Array.from({ length: 6 }, (_, k): Point => {
    const r = 24 + k * (54 + 14 * Math.sin(i * 3.1 + k)),
      b = a + 0.12 * Math.sin(i * 5.7 + k * 2.3);
    return [Math.cos(b) * r, Math.sin(b) * r];
  });
});
/** kính màn hình nứt ra quanh gốc toạ độ; `k` 0..1 */
const glass = (g: Pen, k: number): void => {
  if (k <= 0) return;
  const reach = (i: number, j: number): Point => {
    const [x, y] = cracks[i % cracks.length]![j]!;
    return [x * k, y * k];
  };
  for (const [w, color] of [
    [5, 0x15161b],
    [2.2, 0xffffff],
  ] as const) {
    g.lineStyle(w, color, 1);
    cracks.forEach((l, i) => {
      g.strokePoints(points(l.map((_, j) => reach(i, j))));
      if (i % 4 !== 3) for (const j of [1, 3]) g.strokePoints(points([reach(i, j), reach(i + 1, j)]));
    });
  }
};
/** nhát chém: lưỡi liềm trắng quét từ dưới trái lên trên phải */
const cut = (g: Pen, f: number): void => {
  const t = f - SLASH,
    go = outCubic(span(t, 0, 6)),
    thin = 1 - smooth(span(t, 5, 17));
  if (thin <= 0) return;
  const at = (u: number, w: number): Point => [lerp(-60, 720, u) - w * 0.42, lerp(330, 20, u) + 46 * Math.sin(u * Math.PI) - w * 0.9];
  const edge = (s: 1 | -1, wide: number) =>
    Array.from({ length: 21 }, (_, i): Point => at((i / 20) * go, s * wide * thin * Math.sin((i / 20) * Math.PI)));
  for (const [wide, color] of [
    [34, INK],
    [27, 0xffffff],
  ] as const)
    g.fillStyle(color, 1).fillPoints(points([...edge(1, wide), ...edge(-1, wide).reverse()]), true);
};

export const gigachadScene = ({ foe, calm }: Cast): Scene => {
  const k = foe === 'doge' ? 1.12 : 0.92,
    panic = foe === 'doge' ? 'panic' : 'fall',
    stand = (z: number) => (foe === 'doge' ? 39 : 48) * z;

  // 1. Quay lưng trong phòng gym tối; đèn chớp tắt, đã quay mặt lại
  const entrance: Shot = {
    from: 0,
    to: CLOSE,
    cam: {
      x: 320,
      y: [
        [0, 196],
        [CLOSE, 170, 'in'],
      ],
      zoom: [
        [0, 1.08],
        [30, 1.22],
        [CLOSE, 1.5, 'in'],
      ],
    },
    layers: [
      { kind: 'plate', id: 'gym', image: 'gym', width: 760, x: 320, y: 172, near: 0.5 },
      {
        kind: 'paint',
        id: 'cone',
        draw: (g, f) => {
          g.fillStyle(0x050507, 0.72).fillRect(-80, -80, 800, 520);
          for (let i = 0; i < 6; i++) {
            const w = 14 + i * 9;
            g.fillStyle(0xffffff, 0.055).fillPoints(
              points([
                [320 - w * 0.4, -40],
                [320 + w * 0.4, -40],
                [320 + w * 2.6, FLOOR + 8],
                [320 - w * 2.6, FLOOR + 8],
              ]),
              true,
            );
          }
          g.fillStyle(0xffffff, 0.16).fillEllipse(320, FLOOR + 6, 300, 26);
          for (let i = 0; i < 24; i++)
            g.fillStyle(0xffffff, 0.5).fillCircle(
              240 + ((i * 61) % 160) + Math.sin(f / 9 + i) * 4,
              FLOOR - ((noise(i) * 300 + f * (0.6 + noise(i + 9))) % 300),
              0.9,
            );
        },
      },
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'feet',
        scale: 2.35,
        x: sum(320, sway(1, 40)),
        y: FLOOR,
        sy: sum(1, sway(0.012, 24)),
        pictures: [
          [0, 'back'],
          [26, 'shades'],
        ],
      },
      {
        kind: 'paint',
        id: 'dark',
        near: 0,
        draw: (g, f) => g.fillStyle(0x000000, Math.max(1 - span(f, 0, 10), span(f, 22, 25) * (1 - span(f, 29, 32)))).fillRect(-10, -10, 660, 380),
      },
      bars(0),
      say('GIGACHAD MODE', 6, CLOSE + 2, 320, 292, 34, '#ffffff', { font: 'block', tilt: 0 }),
    ],
  };
  // cận cảnh quai hàm, ánh kim chạy dọc cằm
  const jaw: Shot = {
    from: CLOSE,
    to: BEATS[0],
    cam: {
      x: 320,
      y: 180,
      zoom: [
        [CLOSE, 1],
        [BEATS[0], 1.16],
      ],
    },
    layers: [
      { kind: 'paint', id: 'rays', near: 0.4, draw: (g, f) => rays(g, 330, 170, f * 0.008, 0x0b0b0f, 0x24252c, 18) },
      {
        kind: 'plate',
        id: 'face',
        image: 'me',
        width: 660,
        x: [
          [CLOSE, 270],
          [50, 300, 'out'],
          [BEATS[0], 306],
        ],
        y: sum(250, sway(1.2, 30)),
      },
      {
        kind: 'fx',
        id: 'glint',
        art: 'glint',
        from: 43,
        to: 59,
        x: [
          [43, 290],
          [59, 408],
        ],
        y: [
          [43, 250],
          [59, 158],
        ],
        scale: (f) => 3.2 * Math.sin(span(f, 43, 59) * Math.PI),
        angle: [
          [43, 0],
          [59, 110, 'line'],
        ],
      },
      bars(-20),
    ],
  };

  // 2. Bốn dáng gồng, mỗi nhịp trống một dáng
  const [one, two, three, four] = BEATS;
  /** nâng tạ người: 0 = duỗi thẳng tay, 1 = hạ xuống */
  const rep = (f: number) => span(f, three + 4, three + 7) * (1 - span(f, four - 11, four - 8)) * (0.5 - 0.5 * Math.cos((f - three - 4) * 0.52));
  const size = 1.95,
    foeSize = 1.5 * k,
    onFloor = FLOOR - stand(foeSize),
    held = (f: number) => FLOOR - 94 * size * (1 - 0.13 * rep(f)) - 13;
  const reel = (at: number, x: number): ((f: number) => number) => (f) => x * Math.sin(smooth(span(f, at, at + 19)) * Math.PI);
  const show: Shot = {
    from: one,
    to: QUIET,
    cam: {
      x: [
        [one, 320],
        [three - 6, 320],
        [three, 280],
        [four - 6, 280],
        [four, 320],
      ],
      y: 180,
      zoom: (f) => 1.02 + (calm ? 0 : BEATS.reduce((n, at) => n + (f >= at ? 0.13 * span(f, at, at + 2) * Math.exp((at - f) / 7) : 0), 0)),
    },
    layers: [
      {
        kind: 'paint',
        id: 'rays',
        draw: (g, f) => {
          const light = BEATS.reduce((n, at, i) => (i ? lerp(n, i % 2, span(f, at, at + 3)) : 0), 0) * (calm ? 0.3 : 1);
          rays(g, 225, 190, f * 0.01, mixColor(0x0b0b0f, 0xd2d4da, light), mixColor(0x26272e, 0xf6f6f8, light));
          equalizer(g, f, mixColor(0x5a5d68, 0x8b8e98, light));
          g.fillStyle(mixColor(0x000000, 0x9a9da6, light), 0.75).fillEllipse(320, FLOOR + 20, 900, 54);
          BEATS.forEach((at, i) =>
            [0, 3, 6].forEach((late) => ring(g, f, at + late, 225, 190, 430 - late * 20, i % 2 ? 0x15161b : 0xffffff, 0.62, 17)),
          );
          smoke(g, f, { from: four, x: 480, y: FLOOR, n: 16, gap: 0.3, wide: 130 });
        },
      },
      {
        kind: 'actor',
        id: 'foe',
        who: 'foe',
        pivot: 'middle',
        flip: true,
        scale: foeSize,
        pictures: [
          [0, 'hurt'],
          [one + 17, 'dizzy'],
          [two, 'hurt'],
          [two + 17, 'dizzy'],
          [three - 9, panic],
          [three, 'fly'],
          [four, 'lie'],
          [four + 22, 'getUp'],
        ],
        x: sum(
          [
            [one, 478],
            [three - 11, 478],
            [three, 225, 'line'],
            [four - 10, 225],
            [four, 480, 'line'],
          ],
          reel(one, 54),
          reel(two, 62),
        ),
        y: sum(
          (f) => {
            if (f < three - 11) return onFloor;
            if (f < three) return lerp(onFloor, held(three), span(f, three - 11, three));
            if (f < four - 10) return held(f);
            return lerp(held(four - 10), FLOOR - 14 * foeSize - 24 * smooth(span(f, four + 22, four + 27)), span(f, four - 10, four));
          },
          reel(one, -56),
          reel(two, -64),
          arc(three - 11, three, 95),
          arc(four - 10, four, 80),
          arc(four, four + 13, 30),
        ),
        angle: sum(
          [
            [three - 11, 0],
            [three, 360, 'line'],
            [four - 10, 360],
            [four, 720, 'line'],
          ],
          reel(one, 30),
          reel(two, -34),
          sway(3, 26),
        ),
        trail: [2, 4],
      },
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'feet',
        scale: (f) => size * (1 + BEATS.reduce((n, at) => n + (f >= at ? 0.09 * span(f, at, at + 2) * Math.exp((at - f) / 6) : 0), 0)),
        x: sum(225, sway(1.2, BEAT)),
        y: sum(FLOOR, ...BEATS.map((at) => arc(at - 1, at + 5, 9))),
        sx: (f) => 1 + 0.05 * rep(f),
        sy: sum((f) => 1 - 0.13 * rep(f), sway(0.022, BEAT / 2)),
        pictures: [
          [0, 'flex'],
          [two - 8, 'crouch'],
          [two, 'side'],
          [three - 8, 'crouch'],
          [three - 2, 'lift'],
          [four - 6, 'crouch'],
          [four, 'back'],
        ],
        trail: [2],
      },
      ...BEATS.map(
        (at, i): Layer => ({
          kind: 'fx',
          id: `glint${i}`,
          art: 'glint',
          from: at,
          to: at + 15,
          x: 225 + [66, 78, -58, 70][i]!,
          y: [172, 212, 150, 176][i]!,
          scale: (f) => 1.5 * Math.sin(span(f, at, at + 15) * Math.PI),
          angle: (f) => (f - at) * 6,
        }),
      ),
      bars(0),
      ...CAPTIONS.flatMap(([fan, chad], i): Layer[] => {
        const at = BEATS[i]!,
          to = Math.min(QUIET, at + BEAT - 1);
        return [
          say(`FAN: ${fan}`, at + 1, to, 190, 82, 15, '#c9ccd4', { font: 'block', tilt: -1 }),
          say(`ENJOYER: ${chad}`, at + 6, to, 432, 304, 16, '#ffffff', { font: 'block', tilt: -1 }),
        ];
      }),
    ],
  };

  // 3. Tắt nhạc. Một chữ.
  const quiet: Shot = {
    from: QUIET,
    to: COIL,
    cam: {
      x: 320,
      y: 180,
      zoom: [
        [QUIET, 1],
        [COIL, 1.12],
      ],
    },
    layers: [
      { kind: 'paint', id: 'black', near: 0, draw: (g) => g.fillStyle(0x000000, 1).fillRect(-10, -10, 660, 380) },
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'middle',
        scale: 3.4,
        x: sum(190, sway(1, 40)),
        y: sum(306, sway(1.5, 28)),
        pictures: [[0, 'sigma']],
      },
      say('...', QUIET + 2, QUIET + 13, 460, 160, 60, '#8b8e98', { font: 'block', tilt: 0 }),
      say('YES.', QUIET + 13, COIL + 4, 460, 170, 84, '#ffffff', { font: 'block', tilt: -3, slam: true }),
    ],
  };

  // 4. Mài cằm lấy đà, rồi lao tới
  const strike = SLASH - 5,
    late = (f: number) => span(f, COIL, strike);
  const wind: Shot = {
    from: COIL,
    to: SLASH,
    cam: {
      x: [
        [COIL, 330],
        [strike, 262],
        [SLASH, 340, 'in'],
      ],
      y: [
        [COIL, 184],
        [strike, 206],
        [SLASH, 184, 'in'],
      ],
      zoom: [
        [COIL, 1],
        [strike, 1.4],
        [SLASH, 1.05, 'in'],
      ],
    },
    layers: [
      {
        kind: 'paint',
        id: 'rays',
        draw: (g, f) => {
          rays(g, 304, 210, f * 0.006, 0x050507, mixColor(0x101014, 0x3a3c46, late(f)), 20);
          g.fillStyle(0x000000, 1).fillEllipse(320, FLOOR + 22, 900, 56);
        },
      },
      {
        kind: 'actor',
        id: 'foe',
        who: 'foe',
        pivot: 'middle',
        flip: true,
        scale: 1.6 * k,
        x: sum(478, (f) => Math.sin(f * 1.5) * 2.4 * late(f)),
        y: sum(FLOOR - stand(1.6 * k), sway(1, 20)),
        angle: sway(4, 30),
        pictures: [[0, 'dizzy']],
      },
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'feet',
        scale: 2,
        x: sum(
          [
            [COIL, 236],
            [strike, 208],
            [SLASH, 400, 'in'],
          ],
          (f) => Math.sin(f * 1.8) * 1.2 * late(f),
        ),
        y: FLOOR,
        angle: [
          [COIL, 2],
          [strike, -9],
          [SLASH, 8, 'in'],
        ],
        sy: [
          [COIL, 1],
          [strike, 0.93],
          [SLASH, 1],
        ],
        pictures: [
          [0, 'coil'],
          [strike, 'slash'],
        ],
        trail: [1, 2],
      },
      {
        kind: 'paint',
        id: 'charge',
        draw: (g, f, at) => {
          const x = at('me').x + 72,
            y = FLOOR - 112;
          if (calm || f >= strike) return;
          for (let i = 0; i < 26; i++) {
            const t = (f * 0.05 + noise(i)) % 1, // vệt sáng bị hút về phía cằm
              a = noise(i + 50) * Math.PI * 2,
              r = 230 * (1 - t) ** 1.4 + 12,
              q = r + 36 * (1 - t);
            g.lineStyle(2.2, 0xffffff, t * late(f)).lineBetween(x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a) * q, y + Math.sin(a) * q);
          }
        },
      },
      {
        kind: 'fx',
        id: 'glint',
        art: 'glint',
        on: 'me',
        from: COIL + 6,
        to: strike,
        x: 38,
        y: -58,
        scale: (f) => 1.7 * late(f) * (1 - smooth(span(f, strike - 6, strike))),
        angle: (f) => f * 7,
      },
      bars(-20),
      say('sharpening jawline', COIL + 4, strike, 320, 84, 20, '#ffffff', { font: 'block', tilt: 0 }),
    ],
  };

  // 5. Nhát chém: màu trở lại, nạn nhân bay thẳng vào ống kính
  const fly: Shot = {
    from: SLASH,
    to: SPLAT,
    cam: {
      x: 320,
      y: 180,
      zoom: [
        [SLASH, 1.12],
        [SPLAT, 1],
      ],
    },
    layers: [
      { kind: 'paint', id: 'rays', draw: (g, f) => rays(g, 420, 180, f * 0.02, 0xff4fa3, 0xffd23f) },
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'feet',
        scale: 2,
        x: [
          [SLASH, 410],
          [SLASH + 7, 500, 'out'],
          [SPLAT, 512],
        ],
        y: FLOOR,
        angle: [
          [SLASH, 8],
          [SPLAT, 2, 'out'],
        ],
        pictures: [[0, 'slash']],
        trail: [1, 2, 4],
      },
      {
        kind: 'actor',
        id: 'foe',
        who: 'foe',
        pivot: 'middle',
        flip: true,
        // đứng khựng 4 khung lúc dính chém rồi mới văng
        x: [
          [SLASH + 4, 330],
          [SPLAT, 300, 'line'],
        ],
        y: sum(
          [
            [SLASH + 4, FLOOR - stand(1.6 * k)],
            [SPLAT, 176, 'line'],
          ],
          arc(SLASH + 4, SPLAT, 40),
        ),
        scale: [
          [SLASH + 4, 1.6 * k],
          [SPLAT, 3.9 * k, 'in'],
        ],
        angle: [
          [SLASH + 4, -8],
          [SPLAT, 712, 'line'],
        ],
        pictures: [
          [0, 'hurt'],
          [SLASH + 5, panic],
        ],
        trail: [1, 2],
      },
      { kind: 'paint', id: 'cut', near: 0, draw: cut },
      say('JAWLINE!!!', SLASH + 2, SPLAT + 2, 216, 96, 48, '#ffffff', { font: 'block', slam: true }),
    ],
  };

  // 6. Dính vào kính màn hình rồi tuột xuống; phía sau có người phủi tay
  const slide = (from: number): Key[] => [
    [SPLAT, from],
    [SPLAT + 12, from + 5],
    [SPLAT + 56, from + 390, 'in'],
  ];
  const splat: Shot = {
    from: SPLAT,
    to: LENGTH,
    cam: {
      x: 320,
      y: 180,
      zoom: [
        [SPLAT, 1.05],
        [LENGTH, 1.14],
      ],
    },
    layers: [
      { kind: 'plate', id: 'stage', image: 'stage', width: 720, x: 320, y: 180, near: 0.5 },
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'feet',
        scale: 1.8,
        x: sum(
          [
            [SPLAT, 500],
            [LENGTH, 486],
          ],
          sway(1, 36),
        ),
        y: 312,
        sy: sum(1, sway(0.012, 22), spring(SPLAT + 27, -0.04)),
        angle: (f) => 1.8 * Math.sin((f - SPLAT) * 0.62) * (1 - span(f, SPLAT + 20, SPLAT + 26)),
        pictures: [
          [0, 'dust'],
          [SPLAT + 26, 'shades'],
        ],
      },
      {
        kind: 'fx',
        id: 'glint',
        art: 'glint',
        on: 'me',
        x: 14,
        y: -82,
        from: SPLAT + 30,
        to: SPLAT + 46,
        scale: (f) => 0.9 * Math.sin(span(f, SPLAT + 30, SPLAT + 46) * Math.PI),
        angle: (f) => (f - SPLAT) * 6,
      },
      { kind: 'paint', id: 'glass', near: 0, x: 262, y: 176, draw: (g, f) => glass(g, outCubic(span(f, SPLAT, SPLAT + 5))) },
      {
        kind: 'actor',
        id: 'foe',
        who: 'foe',
        pivot: 'middle',
        flip: true,
        near: 0,
        scale: 3.4 * k,
        x: 262,
        y: slide(176),
        angle: sum(-8, sway(2, 37)),
        sx: sum(1, spring(SPLAT - 1, 0.14, 12, 5)),
        sy: sum(1, spring(SPLAT - 1, -0.12, 12, 5)),
        pictures: [[0, panic]],
      },
      {
        kind: 'paint',
        id: 'shine',
        near: 0,
        draw: (g, f) => {
          g.fillStyle(0xffffff, 0.1);
          for (const x of [60, 150])
            g.fillPoints(
              points([
                [x + 120, -10],
                [x + 170, -10],
                [x - 30, 370],
                [x - 80, 370],
              ]),
              true,
            );
          debris(g, f, { from: SPLAT, x: 262, y: 176, n: 22, power: 11, colors: [0xffffff, 0xcfe8ff], life: 28, pull: 0.45 });
        },
      },
      say('JUST A LITTLE CHIN', SPLAT + 12, LENGTH + 8, 330, 300, 34, '#ffffff', { font: 'block', tilt: -1 }),
    ],
  };

  return {
    length: LENGTH,
    greyUntil: SLASH,
    shots: [entrance, jaw, show, quiet, wind, fly, splat],
    quakes: [...BEATS.map((at) => [at, 8] as const), [SLASH, 9], [SPLAT, 14]],
    over: [
      whip(CLOSE, 'x', [0x0b0b0f, 0x3a3c46, 0xe6e7eb], calm),
      flash(one, 3, 8, calm),
      flash(two, 1, 7, calm, 0.8, 0x000000),
      flash(three, 1, 7, calm, 0.6),
      flash(four, 1, 7, calm, 0.8, 0x000000),
      flash(QUIET, 5, 7, calm, 1, 0x000000),
      flash(COIL, 5, 8, calm, 1, 0x000000),
      flash(SLASH, 2, 9, calm),
      flash(SPLAT, 2, 9, calm),
      flash(LENGTH, 6, 1, calm),
    ],
  };
};

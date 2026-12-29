import { backdrop, billow, burst, debris, flash, mixColor, points, rays, say, strike, whip } from './brushes.ts';
import { arc, clamp, lerp, noise, outCubic, smooth, span, spring, sum, sway } from './engine.ts';
import type { Cast, Key, Layer, Scene, Shot } from './engine.ts';

/** "GIGACHAD MODE". Bốn nhịp gồng rồi một nhát cằm: phải khớp với `hits` của super trong packages/sim/src/characters/gigachad.ts. */
export const BEATS = [84, 124, 164, 204] as const;
export const SLASH = 352;
export const LENGTH = 480;
const BEAT = 40,
  CLOSE = 56,
  QUIET = 244,
  COIL = 280,
  SPLAT = 384,
  FLOOR = 322;
const CAPTIONS = [
  ['goes to the gym', 'the gym comes to him'],
  ['flexes for the camera', 'the camera flexes for him'],
  ['lifts weights', 'lifts YOU'],
  ['faces his problems', 'his problems face his back'],
] as const;

/** Dàn cột nhạc phonk dọc đáy màn hình, chồm lên theo nhịp. */
const equalizer = (from: number, power: (f: number) => number): Layer[] =>
  Array.from({ length: 6 }, (_, i) => ({
    kind: 'fx',
    id: `bass${i}`,
    art: 'bass',
    from,
    each: 4,
    phase: (i * 2.3) % 6,
    x: 32 + i * 116,
    y: 366,
    scale: 1.62,
    sy: (f) => 0.7 + power(f),
  }));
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
export const gigachadScene = ({ foe, calm }: Cast): Scene => {
  const k = foe === 'doge' ? 1.12 : 0.92,
    panic = foe === 'gigachad' ? 'fall' : 'panic',
    stand = (z: number) => (foe === 'doge' ? 39 : 48) * z;

  // 1. Quay lưng trong phòng gym tối; đèn chớp tắt, đã quay mặt lại
  const TURN = 38;
  const entrance: Shot = {
    from: 0,
    to: CLOSE,
    cam: {
      x: 320,
      y: [
        [0, 200],
        [CLOSE, 170],
      ],
      zoom: [
        [0, 1.02],
        [TURN, 1.24],
        [CLOSE - 6, 1.32],
        [CLOSE, 1.6, 'in'],
      ],
    },
    layers: [
      backdrop('scene-gym', { y: 206, near: 0.7 }),
      {
        kind: 'paint',
        id: 'motes', // bụi lơ lửng trong luồng đèn
        draw: (g, f) => {
          for (let i = 0; i < 24; i++)
            g.fillStyle(0xffffff, 0.5).fillCircle(
              240 + ((i * 61) % 160) + Math.sin(f / 9 + i) * 4,
              FLOOR - ((noise(i) * 300 + f * (0.6 + noise(i + 9))) % 300),
              0.9,
            );
        },
      },
      {
        kind: 'fx',
        id: 'glow',
        art: 'glow',
        each: 16,
        x: 330,
        y: FLOOR - 120,
        scale: [
          [TURN, 0.6],
          [TURN + 8, 2.2, 'out'],
          [CLOSE, 2.5],
        ],
        angle: (f) => f * 0.6,
        alpha: (f) => 0.6 * span(f, TURN + 1, TURN + 5),
      },
      // khí thế bốc lên sau lưng từ lúc quay mặt lại
      ...[2.5, 1.9].map((z, i): Layer => ({
        kind: 'fx',
        id: `aura${i}`,
        art: 'aura',
        each: 4,
        phase: i * 3,
        x: 320,
        y: FLOOR + 8,
        scale: z,
        alpha: (f) => 0.75 * span(f, TURN + 2, TURN + 10),
      })),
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
          [TURN, 'sigma_7'],
          [TURN + 9, 'shades'],
        ],
      },
      burst('ground', TURN + 2, 18, 320, FLOOR + 6, 2, 5),
      {
        kind: 'paint',
        id: 'dark',
        near: 0,
        draw: (g, f) =>
          g
            .fillStyle(0x000000, Math.max(1 - span(f, 0, 12), span(f, TURN - 4, TURN - 1) * (1 - span(f, TURN + 2, TURN + 5))))
            .fillRect(-10, -10, 660, 380),
      },
      bars(0),
      say('GIGACHAD MODE', 8, CLOSE + 2, 320, 292, 34, '#ffffff', {
        font: 'block',
        tilt: 0,
      }),
    ],
  };
  // cận cảnh quai hàm, ánh kim chạy dọc cằm
  const SHINE = CLOSE + 6;
  const jaw: Shot = {
    from: CLOSE,
    to: BEATS[0],
    cam: {
      x: 320,
      y: 180,
      zoom: [
        [CLOSE, 1],
        [BEATS[0], 1.18],
      ],
    },
    layers: [
      {
        kind: 'paint',
        id: 'rays',
        near: 0.4,
        draw: (g, f) => rays(g, 330, 170, f * 0.008, 0x0b0b0f, 0x24252c, 18),
      },
      ...[90, 200, 296].map((y, i): Layer => ({
        kind: 'fx',
        id: `speed${i}`,
        art: 'speed',
        each: 5,
        phase: i * 2,
        x: 330 + i * 40,
        y,
        scale: 5,
        alpha: 0.3,
      })),
      {
        kind: 'plate',
        id: 'face',
        image: 'me',
        width: 660,
        x: [
          [CLOSE, 212],
          [CLOSE + 12, 250, 'out'],
          [BEATS[0], 258],
        ],
        y: sum(165, sway(1.2, 30)),
      },
      {
        kind: 'fx',
        id: 'glint',
        art: 'glint',
        from: SHINE,
        to: SHINE + 20,
        x: [
          [SHINE, 200],
          [SHINE + 12, 358],
          [SHINE + 20, 430],
        ],
        y: [
          [SHINE, 188],
          [SHINE + 12, 282],
          [SHINE + 20, 240],
        ],
        scale: (f) => 3.4 * Math.sin(span(f, SHINE, SHINE + 20) * Math.PI),
        angle: [
          [SHINE, 0],
          [SHINE + 20, 110, 'line'],
        ],
      },
      burst('ring', SHINE + 18, 18, 430, 240, 0.4, 4),
      bars(-20),
    ],
  };

  // 2. Bốn dáng gồng, mỗi nhịp trống một dáng
  const [one, two, three, four] = BEATS;
  /** nâng tạ người: 0 = duỗi thẳng tay, 1 = hạ xuống; ba cái, chậm rãi */
  const rep = (f: number) =>
    span(f, three + 6, three + 9) * (1 - span(f, four - 11, four - 8)) * (0.5 - 0.5 * Math.cos((f - three - 6) * 0.48));
  const thump = (f: number, fade: number) =>
    BEATS.reduce((n, at) => n + (f >= at ? span(f, at, at + 2) * Math.exp((at - f) / fade) : 0), 0);
  const size = 1.95,
    foeSize = 1.5 * k,
    onFloor = FLOOR - stand(foeSize),
    held = (f: number) => FLOOR - 101 * size * (1 - 0.13 * rep(f)) - 11;
  const reel =
    (at: number, x: number): ((f: number) => number) =>
    (f) =>
      x * Math.sin(smooth(span(f, at, at + 24)) * Math.PI);
  const show: Shot = {
    from: one,
    to: QUIET,
    cam: {
      x: [
        [one, 320],
        [three - 8, 320],
        [three, 280],
        [four - 8, 280],
        [four, 320],
      ],
      y: 180,
      // mỗi nhịp dộng một cái rồi vẫn trôi chậm vào
      zoom: (f) =>
        1.02 +
        0.05 * (((f - one) % BEAT) / BEAT) * (1 - span((f - one) % BEAT, BEAT - 5, BEAT)) +
        (calm ? 0 : 0.13 * thump(f, 8)),
    },
    layers: [
      {
        kind: 'paint',
        id: 'rays',
        draw: (g, f) => {
          const light = BEATS.reduce((n, at, i) => (i ? lerp(n, i % 2, span(f, at, at + 3)) : 0), 0) * (calm ? 0.3 : 1);
          rays(g, 225, 190, f * 0.01, mixColor(0x0b0b0f, 0xb4b6bd, light), mixColor(0x26272e, 0xd8d9de, light));
          g.fillStyle(mixColor(0x000000, 0x82858e, light), 0.75).fillEllipse(320, FLOOR + 20, 900, 54);
        },
      },
      {
        kind: 'fx',
        id: 'glow',
        art: 'glow',
        each: 16,
        x: 225,
        y: 186,
        scale: (f) => 2.1 + 1.1 * thump(f, 12),
        angle: (f) => f * 0.6,
        alpha: (f) => 0.35 + 0.5 * thump(f, 14),
      },
      ...equalizer(one, (f) => 1.3 * thump(f, 10)),
      ...BEATS.flatMap((at): Layer[] => [
        ...[0, 5].map((late) => burst('ring', at + late, 28, 225, 190, 0.8, 8 - late * 0.4)),
        burst('ground', at, 26, 225, FLOOR + 4, 1.4, 5),
      ]),
      ...[2.2, 1.7].map((z, i): Layer => ({
        kind: 'fx',
        id: `aura${i}`,
        art: 'aura',
        each: 4,
        phase: i * 3,
        x: 225,
        y: FLOOR + 6,
        scale: z,
        sy: (f) => 0.85 + 0.35 * thump(f, 9),
        alpha: 0.7,
      })),
      {
        kind: 'actor',
        id: 'foe',
        who: 'foe',
        pivot: 'middle',
        flip: true,
        scale: foeSize,
        pictures: [
          [0, 'hurt'],
          [one + 22, 'dizzy'],
          [two, 'hurt'],
          [two + 16, 'dizzy'],
          [three - 18, panic],
          [three, 'fly'],
          [four, 'lie'],
          [four + 27, 'getUp'],
        ],
        x: sum(
          [
            [one, 478],
            [three - 19, 478],
            [three, 225, 'line'],
            [four - 10, 225],
            [four, 480, 'line'],
          ],
          reel(one, 54),
          reel(two, 62),
        ),
        y: sum(
          (f) => {
            if (f < three - 19) return onFloor;
            if (f < three) return lerp(onFloor, held(three), span(f, three - 19, three));
            if (f < four - 10) return held(f);
            return lerp(
              held(four - 10),
              FLOOR - 14 * foeSize - 24 * smooth(span(f, four + 27, four + 33)),
              span(f, four - 10, four),
            );
          },
          reel(one, -56),
          reel(two, -64),
          arc(three - 19, three, 80),
          arc(four - 10, four, 80),
          arc(four, four + 15, 30),
          (f) => 0.8 * Math.sin((f - four) * 0.4) * span(f, four + 13, four + 17),
        ),
        angle: sum(
          [
            [three - 19, 0],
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
        scale: (f) => size * (1 + 0.09 * thump(f, 7)),
        x: sum(225, sway(1.2, BEAT)),
        y: sum(FLOOR, ...BEATS.map((at) => arc(at - 1, at + 6, 9))),
        sx: (f) => 1 + 0.05 * rep(f),
        sy: sum((f) => 1 - 0.13 * rep(f), sway(0.022, BEAT / 2)),
        pictures: [
          [0, 'flex'],
          [one + 22, 'curl_4'],
          [two - 9, 'stomp_6'],
          [two, 'side'],
          [two + 15, 'curl_3'],
          [two + 22, 'curl_5'],
          [three - 10, 'crouch'],
          [three - 5, 'grab_5'],
          [three - 2, 'grab_3'],
          [three + 2, 'lift'],
          [four - 9, 'grab_3'],
          [four - 5, 'grab_6'],
          [four, 'back'],
        ],
        trail: [2],
      },
      ...BEATS.map((at, i): Layer => ({
        kind: 'fx',
        id: `glint${i}`,
        art: 'glint',
        from: at + 3,
        to: at + 25,
        x: 225 + [66, 78, -58, 70][i]!,
        y: [172, 212, 150, 176][i]!,
        scale: (f) => 1.6 * Math.sin(span(f, at + 3, at + 25) * Math.PI),
        angle: (f) => (f - at) * 5,
      })),
      burst('hit', three, 16, 225, held(three) + 6, 0.8, 2.2),
      burst('crack', four, 40, 480, FLOOR + 4, 1.2, 1.8),
      ...billow({
        from: four,
        x: 480,
        y: FLOOR + 6,
        n: 7,
        gap: 1,
        wide: 120,
        size: 1.3,
        life: 28,
      }),
      bars(0),
      ...CAPTIONS.flatMap(([fan, chad], i): Layer[] => {
        const at = BEATS[i]!,
          to = Math.min(QUIET, at + BEAT - 1);
        return [
          say(`FAN: ${fan}`, at + 1, to, 270, 82, 15, '#c9ccd4', {
            font: 'block',
            tilt: -1,
          }),
          say(`ENJOYER: ${chad}`, at + 9, to, 432, 304, 16, '#ffffff', {
            font: 'block',
            tilt: -1,
          }),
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
        [COIL, 1.14],
      ],
    },
    layers: [
      {
        kind: 'paint',
        id: 'black',
        near: 0,
        draw: (g) => g.fillStyle(0x000000, 1).fillRect(-10, -10, 660, 380),
      },
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'feet',
        scale: 3.4,
        x: sum(190, sway(1, 40)),
        y: sum(474, sway(1.5, 28)),
        pictures: [
          [0, 'pose_6'],
          [QUIET + 17, 'sigma'],
        ], // nghĩ một lát đã
      },
      burst('ring', QUIET + 17, 22, 460, 170, 0.6, 5, { alpha: 0.5 }),
      say('...', QUIET + 2, QUIET + 17, 460, 160, 60, '#8b8e98', {
        font: 'block',
        tilt: 0,
      }),
      say('YES.', QUIET + 17, COIL + 4, 460, 170, 84, '#ffffff', {
        font: 'block',
        tilt: -3,
        slam: true,
      }),
    ],
  };

  // 4. Mài cằm lấy đà thật lâu, nín một nhịp, rồi lao tới
  const strikeAt = SLASH - 6,
    late = (f: number) => span(f, COIL, strikeAt - 8);
  const windup: Shot = {
    from: COIL,
    to: SLASH,
    cam: {
      x: [
        [COIL, 330],
        [strikeAt, 262],
        [SLASH, 340, 'in'],
      ],
      y: [
        [COIL, 184],
        [strikeAt, 206],
        [SLASH, 184, 'in'],
      ],
      zoom: [
        [COIL, 1],
        [strikeAt, 1.46],
        [SLASH, 1.05, 'in'],
      ],
    },
    layers: [
      backdrop('scene-temple', {
        scale: [
          [COIL, 1],
          [strikeAt, 1.08],
          [SLASH, 1],
        ],
      }),
      strike(COIL + 6, 80, 374, 1.4),
      strike(COIL + 22, 580, 374, 1.4),
      strike(COIL + 36, 396, 366, 1.3, { id: 'far' }),
      strike(COIL + 48, 190, 372, 1.45),
      strike(COIL + 55, 250, 372, 1.35, { angle: -7 }),
      {
        kind: 'fx',
        id: 'glow',
        art: 'glow',
        each: 16,
        x: 232,
        y: FLOOR - 146,
        scale: (f) => 0.4 + 1.9 * late(f),
        angle: (f) => f * 0.8,
        alpha: (f) => 0.4 * late(f),
      },
      ...[2.3, 1.7].map((z, i): Layer => ({
        kind: 'fx',
        id: `aura${i}`,
        art: 'aura',
        on: 'me',
        each: 4,
        phase: i * 3,
        y: 4,
        scale: (f) => (z / 2) * (0.5 + 0.7 * late(f)),
        alpha: (f) => 0.8 * late(f),
      })),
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
            [strikeAt, 206],
            [SLASH, 400, 'in'],
          ],
          (f) => Math.sin(f * 1.8) * 1.2 * late(f),
        ),
        y: FLOOR,
        angle: [
          [COIL, 2],
          [strikeAt, -10],
          [SLASH, 8, 'in'],
        ],
        sy: [
          [COIL, 1],
          [strikeAt, 0.94],
          [SLASH, 1],
        ],
        pictures: [
          [0, 'ascend_0'],
          [COIL + 9, 'coil'],
          [strikeAt - 9, 'ascend_1'],
          [strikeAt - 3, 'cut_1'],
          [strikeAt, 'slash'],
        ],
        trail: [1, 2],
      },
      {
        kind: 'paint',
        id: 'charge',
        draw: (g, f, at) => {
          const x = at('me').x + 14,
            y = FLOOR - 144;
          if (calm || f >= strikeAt) return;
          for (let i = 0; i < 26; i++) {
            const t = (f * 0.04 + noise(i)) % 1, // vệt sáng bị hút về phía cằm
              a = noise(i + 50) * Math.PI * 2,
              r = 230 * (1 - t) ** 1.4 + 12,
              q = r + 36 * (1 - t);
            g.lineStyle(2.2, 0xffffff, clamp(t * late(f) * Math.min(1, (1 - t) * 6))).lineBetween(
              x + Math.cos(a) * r,
              y + Math.sin(a) * r,
              x + Math.cos(a) * q,
              y + Math.sin(a) * q,
            );
          }
        },
      },
      ...[14, 32, 50].map((t) => burst('ring', COIL + t, 18, 232, FLOOR - 146, 2.6, 0.3, { alpha: 0.7 })), // vòng sáng co về phía cằm
      {
        kind: 'fx',
        id: 'glint',
        art: 'glint',
        on: 'me',
        from: COIL + 8,
        to: strikeAt,
        x: 15,
        y: -68,
        scale: (f) => 0.5 * late(f) * (1 - smooth(span(f, strikeAt - 6, strikeAt))),
        angle: (f) => f * 6,
      },
      burst('speed', strikeAt, 12, 380, FLOOR - 90, 2, 4.6),
      bars(-20),
      say('sharpening jawline', COIL + 5, strikeAt - 14, 320, 84, 20, '#ffffff', { font: 'block', tilt: 0 }),
      say('99%', strikeAt - 26, strikeAt, 320, 122, 30, '#ffffff', {
        font: 'block',
        tilt: 0,
        slam: true,
      }),
    ],
  };

  // 5. Nhát chém: màu trở lại; dính chém khựng một nhịp cho kịp nhìn, rồi bay chậm vào ống kính
  const GO = SLASH + 11;
  const fly: Shot = {
    from: SLASH,
    to: SPLAT,
    cam: {
      x: 320,
      y: 180,
      zoom: [
        [SLASH, 1.2],
        [GO, 1.1],
        [SPLAT, 1],
      ],
    },
    layers: [
      backdrop('scene-temple', {
        x: [
          [SLASH, 290],
          [SPLAT, 340, 'line'],
        ],
        scale: 1.2,
      }),
      {
        kind: 'fx',
        id: 'glow',
        art: 'glow',
        each: 12,
        x: 330,
        y: 190,
        scale: [
          [SLASH, 1.4],
          [SLASH + 12, 3.4, 'out'],
          [SPLAT, 3.6],
        ],
        angle: (f) => (f - SLASH) * 1.2,
        alpha: 0.5,
      },
      strike(SLASH + 12, 120, 374, 1.4),
      ...[90, 200, 290].map((y, i): Layer => ({
        kind: 'fx',
        id: `speed${i}`,
        art: 'speed',
        each: 4,
        phase: i * 2,
        x: 330 - i * 30,
        y,
        scale: 5.5,
        alpha: 0.55,
      })),
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'feet',
        scale: 2,
        x: [
          [SLASH, 410],
          [SLASH + 9, 500, 'out'],
          [SPLAT, 516],
        ],
        y: FLOOR,
        angle: [
          [SLASH, 8],
          [SPLAT, 2, 'out'],
        ],
        pictures: [
          [0, 'slash'],
          [SLASH + 14, 'chest_3'],
          [SLASH + 22, 'slash_4'],
        ],
        trail: [1, 2, 4],
      },
      burst('explosion', SLASH, 30, 330, FLOOR - 74, 1, 3.6),
      burst('ring', SLASH, 26, 330, FLOOR - 74, 0.8, 6.4, { alpha: 0.6 }),
      burst('ground', SLASH, 24, 330, FLOOR + 10, 1.6, 4.6),
      {
        kind: 'actor',
        id: 'foe',
        who: 'foe',
        pivot: 'middle',
        flip: true,
        // khựng lại rung bần bật lúc dính chém rồi mới văng
        x: sum(
          [
            [GO, 330],
            [SPLAT, 300, 'line'],
          ],
          (f) => 3 * Math.sin(f * 2) * (1 - span(f, GO - 2, GO)),
        ),
        y: sum(
          [
            [GO, FLOOR - stand(1.6 * k)],
            [SPLAT, 176, 'line'],
          ],
          arc(GO, SPLAT, 40),
        ),
        scale: [
          [GO, 1.6 * k],
          [SPLAT, 3.9 * k, 'in'],
        ],
        angle: [
          [GO, -8],
          [SPLAT, 352, 'line'],
        ],
        pictures: [
          [0, 'hurt'],
          [GO, panic],
        ],
        trail: [1, 2],
      },
      // nhiều lưỡi chém chồng nhau: khác cỡ, khác góc, nổ lệch nhau vài khung
      ...(
        [
          [0, 5.6, -18, 0.75],
          [4, 4.2, 24, 0.55],
          [9, 6.4, -44, 0.45],
          [14, 3.6, 60, 0.55],
        ] as const
      ).map(([t, z, turn, alpha]) =>
        burst('slash', SLASH + t, 22, 330, 178, z * 0.45, z, {
          angle: [
            [SLASH + t, turn - 26],
            [SLASH + t + 22, turn + 16, 'out'],
          ],
          alpha,
        }),
      ),
      ...[4, 9].map((t, i) => burst('hit', SLASH + t, 16, 290 + i * 84, 190 + i * 40, 1, 2.6)),
      say('JAWLINE!!!', SLASH + 2, SPLAT + 2, 320, 96, 48, '#ffffff', {
        font: 'block',
        slam: true,
      }),
    ],
  };

  // 6. Dính vào kính màn hình, ở yên một lúc rồi mới tuột xuống; phía sau có người phủi tay
  const slide: Key[] = [
      [SPLAT, 176],
      [SPLAT + 34, 186],
      [SPLAT + 84, 580, 'in'],
    ],
    POSE = SPLAT + 46,
    BREAK = LENGTH - 22;
  const splat: Shot = {
    from: SPLAT,
    to: LENGTH,
    cam: {
      x: 320,
      y: 180,
      zoom: [
        [SPLAT, 1.03],
        [LENGTH, 1.16],
      ],
    },
    layers: [
      {
        kind: 'plate',
        id: 'stage',
        image: 'stage',
        width: 720,
        x: 320,
        y: 180,
        near: 0.5,
      },
      ...[1.9, 1.4].map((z, i): Layer => ({
        kind: 'fx',
        id: `aura${i}`,
        art: 'aura',
        on: 'me',
        each: 4,
        phase: i * 3,
        y: 3,
        scale: z / 1.8,
        alpha: (f) => 0.85 * span(f, POSE, POSE + 8),
      })),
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
        sy: sum(1, sway(0.012, 22), spring(POSE + 1, -0.04)),
        angle: (f) => 1.8 * Math.sin((f - SPLAT) * 0.5) * (1 - span(f, POSE - 6, POSE)),
        pictures: [
          [0, 'slash_5'],
          [SPLAT + 20, 'dust'],
          [SPLAT + 34, 'sigma_7'],
          [POSE, 'shades'],
          [POSE + 26, 'sigma_11'],
        ],
      },
      burst('ground', POSE + 1, 22, 492, 314, 0.8, 2.6),
      {
        kind: 'fx',
        id: 'glint',
        art: 'glint',
        on: 'me',
        x: 14,
        y: -82,
        from: POSE + 6,
        to: POSE + 28,
        scale: (f) => Math.sin(span(f, POSE + 6, POSE + 28) * Math.PI),
        angle: (f) => (f - SPLAT) * 5,
      },
      // kính nứt ngay lúc va, treo đó cho tới khi vỡ tung ở cuối cảnh
      {
        kind: 'fx',
        id: 'pane',
        art: 'pane',
        near: 0,
        to: BREAK,
        x: 262,
        y: 176,
        scale: [
          [SPLAT, 0.5],
          [SPLAT + 7, 2.5, 'out'],
          [BREAK, 2.62],
        ],
      },
      {
        kind: 'actor',
        id: 'foe',
        who: 'foe',
        pivot: 'middle',
        flip: true,
        near: 0,
        scale: 3.4 * k,
        x: 262,
        y: slide,
        angle: sum(-8, sway(2, 37)),
        sx: sum(1, spring(SPLAT - 1, 0.14, 12, 5)),
        sy: sum(1, spring(SPLAT - 1, -0.12, 12, 5)),
        pictures: [[0, panic]],
      },
      burst('shards', BREAK, LENGTH - BREAK, 262, 176, 1.8, 3.4, { near: 0 }),
      burst('ring', SPLAT, 26, 262, 176, 1, 7, { near: 0 }),
      burst('hit', SPLAT, 18, 262, 176, 2, 5, { near: 0 }),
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
          debris(g, f, {
            from: SPLAT,
            x: 262,
            y: 176,
            n: 26,
            power: 9,
            colors: [0xffffff, 0xcfe8ff],
            life: 40,
            pull: 0.3,
          });
        },
      },
      say('JUST A LITTLE CHIN', SPLAT + 18, LENGTH + 8, 330, 300, 34, '#ffffff', { font: 'block', tilt: -1 }),
    ],
  };

  return {
    length: LENGTH,
    shots: [entrance, jaw, show, quiet, windup, fly, splat],
    quakes: [...BEATS.map((at) => [at, 8] as const), [SLASH, 12], [SPLAT, 14]],
    over: [
      whip(CLOSE, 'x', [0x0b0b0f, 0x3a3c46, 0xe6e7eb], calm),
      flash(one, 3, 8, calm),
      flash(two, 1, 7, calm, 0.7, 0x000000),
      flash(three, 1, 7, calm, 0.5),
      flash(four, 1, 7, calm, 0.7, 0x000000),
      flash(QUIET, 6, 8, calm, 1, 0x000000),
      flash(COIL, 6, 9, calm, 1, 0x000000),
      flash(SLASH, 2, 6, calm),
      flash(SPLAT, 2, 9, calm),
      flash(LENGTH, 7, 1, calm),
    ],
  };
};

import { backdrop, billow, burst, flash, say } from './brushes.ts';
import { outCubic, read, smooth, span, spring, sum, sway } from './engine.ts';
import { ZOOM } from '../../characters/locksmithFx.ts';
import type { Actor, Cast, Key, Layer, Scene, Shot, Sprite, Track } from './engine.ts';

/** "GUESS THE PASSWORD". Sáu mốc này là sáu nhịp mất máu: phải khớp với `hits` của super trong packages/sim/src/characters/locksmith.ts. */
export const HITS = { land: 196, one: 296, two: 328, three: 360, four: 392, boom: 470 } as const;
export const LENGTH = 620;
const { land, one, two, three, four, boom } = HITS;
/** Mốc cắt cảnh: rơi vào hầm két, hành lang, cánh cửa khổng lồ, áp tai vào cửa, cửa bung, yên lặng. */
const FALL = 74,
  HALL = 164,
  DOOR = 250,
  EAR = 344,
  BURST = 460,
  CALM = 548,
  FLOOR = 312;
const GOLD = 0xffe9b0,
  TEAL = 0x9ff5e6;

/** Hai dải đen trên dưới như phim, khép vào trong 10 khung. */
const bars = (from: number, to: number): Layer => ({
  kind: 'paint',
  id: `bars${from}`,
  near: 0,
  from,
  to,
  draw: (g, f) => {
    const h = 30 * outCubic(span(f, from, from + 10));
    g.fillStyle(0x000000, 1)
      .fillRect(-20, -20, 680, 20 + h)
      .fillRect(-20, 360 - h, 680, 40);
  },
});
const shade = (alpha: Track, color = 0x020d12): Layer => ({
  kind: 'paint',
  id: 'shade',
  near: 0,
  alpha,
  draw: (g) => void g.fillStyle(color, 1).fillRect(-20, -20, 680, 400),
});

/** Bốn vòng khoá của cánh cửa: mỗi vòng quay chậm rồi dừng đúng vạch ở nhịp của nó. Góc tính xuyên hai cảnh nên cắt cảnh không bị giật. */
const RINGS = [
  { art: 'vaultOuter', at: one, turn: 150, size: 1.65, mark: 65 },
  { art: 'vaultGear', at: two, turn: -220, size: 1.12, mark: 75 },
  { art: 'vaultInner', at: three, turn: 260, size: 0.88, mark: 68 },
  { art: 'vaultWheel', at: four, turn: -450, size: 0.55, mark: 0 },
] as const;
const ringAngle =
  ({ at, turn }: { at: number; turn: number }): Track =>
  (f) =>
    -turn * (1 - smooth(span(f, DOOR - 30, at))) + read(spring(at, turn > 0 ? 5 : -5, 12, 6), f);
/** Ánh sáng loé lên sau vòng khoá ở mỗi nhịp rồi dịu dần. */
const glowAt =
  (floor: number, peak: number): Track =>
  (f) =>
    [one, two, three, four].reduce((n, at) => Math.max(n, f < at ? 0 : peak * (1 - span(f, at, at + 30)) ** 2), floor);

export const locksmithScene = ({ foe, calm }: Cast): Scene => {
  /** người to thì vẽ nhỏ lại một chút cho vừa cánh cửa */
  const k = foe === 'doge' || foe === 'oiia' ? 1 : 0.84,
    scared = foe === 'gigachad' ? 'hurt_1' : 'panic';
  const me = (more: Partial<Actor> & Pick<Actor, 'pictures'>): Actor => ({ kind: 'actor', id: 'me', who: 'me', pivot: 'feet', scale: 1.5, ...more });
  const victim = (more: Partial<Actor> & Pick<Actor, 'pictures'>): Actor => ({
    kind: 'actor',
    id: 'foe',
    who: 'foe',
    pivot: 'middle',
    flip: true,
    scale: 1.5 * k,
    ...more,
  });
  const fx = (id: string, art: Sprite['art'], more: Partial<Sprite>): Layer => {
    const z = art === 'coinRain' ? ZOOM.coinRain! : /^vault|^tinySafe/.test(art) ? ZOOM.vaultPart! : 1;
    return { kind: 'fx', id, art, ...more, scale: (f) => read(more.scale ?? 1, f) * z };
  };

  // 1. Sàn đấu tối dần. Safecracker vặn cái núm vô hình, một cánh cửa mở ra ngay sau lưng đối thủ và nuốt họ
  const doorway: Shot = {
    from: 0,
    to: FALL,
    cam: {
      x: [
        [0, 320],
        [FALL, 372, 'both'],
      ],
      y: [
        [0, 196],
        [FALL, 214, 'both'],
      ],
      zoom: [
        [0, 1.05],
        [FALL, 1.42, 'both'],
      ],
    },
    layers: [
      { kind: 'plate', id: 'stage', image: 'stage', width: 720, x: 320, y: 180 },
      shade([
        [0, 0],
        [22, 0.68],
      ]),
      fx('light', 'vaultLight', {
        from: 18,
        x: 452,
        y: 226,
        angle: (f) => f * 0.5,
        scale: (f) => 0.3 + 1.1 * smooth(span(f, 18, 46)),
        alpha: (f) => 0.95 * span(f, 18, 34),
      }),
      fx('door', 'backDoor', { from: 14, to: FALL, x: 452, y: FLOOR + 40, scale: 1.75 }),
      victim({
        pictures: [
          [0, 'hurt'],
          [26, scared],
          [44, 'fall'],
        ],
        x: sum(
          [
            [0, 424],
            [40, 416],
            [60, 452, 'in'],
          ],
          sway(1.4, 13),
        ),
        y: sum(
          [
            [0, FLOOR - 64],
            [40, FLOOR - 68],
            [60, 226, 'in'],
          ],
          sway(1, 17),
        ),
        angle: [
          [0, 0],
          [40, 8],
          [60, 200, 'in'],
        ],
        scale: [
          [0, 1.5 * k],
          [42, 1.5 * k],
          [60, 0.24 * k, 'in'],
        ],
        to: 60,
      }),
      me({
        pictures: [
          [0, 'dial_0'],
          [16, 'dial_4'],
          [40, 'dial_5'],
          [62, 'grab_7'],
        ],
        x: sum(238, sway(1.4, 29)),
        y: sum(FLOOR, sway(0.6, 21)),
      }),
      fx('knob', 'dialTurn', { from: 4, to: 40, each: 8, x: 300, y: 226, angle: (f) => f * 7, scale: 0.55 }),
      burst('goldDial', 40, 22, 312, 226, 0.5, 1.1),
    ],
  };

  // 2. Rơi vào giếng két vàng không đáy
  const falling: Shot = {
    from: FALL,
    to: HALL,
    cam: { x: sum(320, sway(8, 120)), y: 180, zoom: 1, angle: sway(1.6, 130) },
    layers: [
      backdrop('scene-l3fall', {
        near: 1,
        angle: (f) => (f - FALL) * 0.22,
        scale: [
          [FALL, 1.12],
          [HALL, 1.7, 'line'],
        ],
      }),
      fx('light', 'vaultLight', { x: 320, y: 180, angle: (f) => f * 0.4, scale: 1.5, alpha: 0.35 }),
      victim({
        pictures: [
          [FALL, 'fall'],
          [FALL + 30, 'fly'],
          [FALL + 58, 'fall'],
        ],
        x: (f) => 320 + 96 * (1 - span(f, FALL, HALL)) * Math.cos((f - FALL) * 0.05 - 0.8),
        y: (f) => 180 + 70 * (1 - span(f, FALL, HALL)) * Math.sin((f - FALL) * 0.05 - 0.8),
        angle: (f) => (f - FALL) * -4.2,
        scale: (f) => k * (0.34 + 2 * (1 - span(f, FALL, HALL)) ** 1.7),
      }),
      me({
        pivot: 'middle',
        pictures: [
          [FALL, 'cool'],
          [FALL + 46, 'sneak_7'],
        ],
        x: sum(
          [
            [FALL, 640],
            [FALL + 34, 520, 'out'],
            [HALL, 486],
          ],
          sway(4, 53),
        ),
        y: sum(
          [
            [FALL, 60],
            [FALL + 34, 176, 'out'],
            [HALL, 206],
          ],
          sway(5, 41),
        ),
        angle: sway(5, 67),
        scale: 1.9,
        flip: true,
      }),
      bars(FALL, HALL),
    ],
  };

  // 3. Hành lang két dài vô tận: đối thủ rơi phịch xuống, chủ nhà thong thả bước ra từ một cánh cửa
  const hall: Shot = {
    from: HALL,
    to: DOOR,
    cam: {
      x: [
        [HALL, 352],
        [DOOR, 300, 'both'],
      ],
      y: [
        [HALL, 176],
        [DOOR, 190, 'both'],
      ],
      zoom: [
        [HALL, 1.06],
        [DOOR, 1.2, 'both'],
      ],
    },
    layers: [
      backdrop('scene-l3hall'),
      fx('door', 'backDoor', { from: HALL + 22, to: DOOR, x: 186, y: FLOOR + 36, scale: 1.65 }),
      victim({
        pictures: [
          [HALL, 'fall'],
          [land, 'lie'],
          [land + 26, 'dizzy'],
        ],
        x: [
          [HALL, 470],
          [land, 432, 'line'],
          [land + 16, 424, 'out'],
          [DOOR, 420],
        ],
        y: sum(
          [
            [HALL, -90],
            [land, FLOOR - 18, 'in'],
            [land + 22, FLOOR - 18],
            [land + 34, FLOOR - 62, 'out'],
          ],
          spring(land, -14, 15, 6),
          sway(0.7, 26),
        ),
        angle: sum(
          [
            [HALL, 300],
            [land, 0, 'line'],
          ],
          sway(1.4, 30),
        ),
      }),
      burst('ground', land, 24, 432, FLOOR + 4, 1, 2.8),
      ...billow({ from: land, x: 432, y: FLOOR + 6, n: 5, gap: 1, wide: 120, size: 0.9, life: 28 }),
      me({
        from: HALL + 48,
        pictures: [
          [HALL + 48, 'win_2'],
          [HALL + 64, 'cool'],
        ],
        x: sum(
          [
            [HALL + 48, 190],
            [HALL + 70, 236, 'out'],
            [DOOR, 240],
          ],
          sway(1, 33),
        ),
        y: sum(FLOOR, sway(0.9, 27)),
        alpha: (f) => 0.8 + 0.2 * span(f, HALL + 48, HALL + 54),
      }),
      bars(HALL, DOOR),
    ],
  };

  /** Cánh cửa to bằng mặt trăng: tranh nền, ánh sáng sau khe và bốn vòng khoá. `zoom` phóng cả cụm quanh tâm cửa. */
  const moonDoor = (zoom: number, x: number, y: number): Layer[] => [
    backdrop('scene-l3door', { near: 1, x, y, scale: zoom }),
    fx('light', 'vaultLight', { x, y, angle: (f) => f * 0.35, scale: 1.9 * zoom, alpha: glowAt(0.25, 0.95) }),
    ...RINGS.map((r): Layer => fx(r.art, r.art, { x, y, angle: ringAngle(r), scale: sum(r.size * zoom, spring(r.at, 0.07 * zoom, 14, 6)) })),
  ];
  /** Vòng thứ i vào khớp: vạch sáng ở đỉnh vòng loé lên. */
  const lockIn = (i: number, zoom: number, x: number, y: number): Layer => {
    const r = RINGS[i]!;
    return burst('goldDial', r.at, 26, x, y - r.mark * r.size * zoom, 0.7, i === 3 ? 2.6 : 1.5);
  };
  /** Bị trói giữa cửa, mỗi nhịp khoá giật một cái. */
  const pinned = (x: number, y: number, scale: number, from: number, clicks: readonly number[]): Layer[] => {
    const jolt: Track[] = clicks.map((at) => spring(at, -9 * scale, 9, 6));
    return [
      victim({
        pictures: [
          [from, scared],
          ...clicks.flatMap((at, i): (readonly [number, string])[] => [
            [at, i % 2 ? 'hurt_2' : 'hurt'],
            [at + 20, scared],
          ]),
        ],
        x: sum(x, sway(1.2, 9)),
        y: sum(y, sway(1.6, 23), ...jolt),
        angle: sway(2.4, 31),
        scale: scale * k,
      }),
      fx('chains', 'chainWrap', { on: 'foe', x: 0, y: 0, scale: 1.15 / k }),
    ];
  };

  // 4. Cánh cửa to bằng mặt trăng, hai vòng ngoài lần lượt vào khớp
  const door: Shot = {
    from: DOOR,
    to: EAR,
    cam: {
      x: [
        [DOOR, 300],
        [EAR, 326, 'both'],
      ],
      y: [
        [DOOR, 214],
        [EAR, 188, 'both'],
      ],
      zoom: [
        [DOOR, 1.3],
        [EAR, 1.02, 'both'],
      ],
    },
    layers: [
      ...moonDoor(1, 320, 176),
      ...pinned(320, 176, 0.95, DOOR, [one, two]),
      lockIn(0, 1, 320, 176),
      lockIn(1, 1, 320, 176),
      me({
        pictures: [
          [DOOR, 'sneak_5'],
          [DOOR + 20, 'listen'],
          [one - 14, 'turn'],
          [one + 10, 'listen'],
          [two - 10, 'turn'],
        ],
        x: sum(172, sway(1, 37)),
        y: sum(322, sway(0.8, 25)),
        scale: 1.25,
        angle: sway(1, 41),
      }),
      bars(DOOR, EAR),
    ],
  };

  // 5. Sát tai vào cửa: hai vòng trong, rồi im phăng phắc, ánh vàng rỉ ra từ khe cửa
  const ear: Shot = {
    from: EAR,
    to: BURST,
    cam: {
      x: [
        [EAR, 338],
        [BURST, 316, 'both'],
      ],
      y: 182,
      zoom: [
        [EAR, 1.04],
        [BURST, 1.2, 'both'],
      ],
    },
    layers: [
      ...moonDoor(1.45, 404, 180),
      ...pinned(404, 180, 1.05, EAR, [three, four]),
      lockIn(2, 1.45, 404, 180),
      lockIn(3, 1.45, 404, 180),
      shade([
        [four + 6, 0],
        [four + 34, 0.62, 'both'],
      ]),
      fx('leak', 'vaultLight', {
        from: four + 20,
        x: 404,
        y: 180,
        angle: (f) => f * 0.5,
        scale: [
          [four + 20, 0.2],
          [BURST - 14, 0.75, 'line'],
          [BURST, 3.4, 'in'],
        ],
        alpha: (f) => span(f, four + 20, four + 40),
      }),
      me({
        pictures: [
          [EAR, 'listen'],
          [three - 12, 'turn'],
          [three + 10, 'listen'],
          [four - 12, 'turn'],
          [four + 24, 'cool'],
        ],
        x: sum(
          [
            [EAR, 176],
            [four + 24, 170],
            [BURST, 162],
          ],
          sway(1.4, 43),
        ),
        y: sum(352, sway(1.2, 29)),
        scale: 2.35,
      }),
      say('click.', four + 26, BURST - 6, 168, 104, 30, '#ffe9b0', { tilt: 0 }),
      bars(EAR, BURST),
    ],
  };

  // 6. Cửa bung: bão vàng và ánh sáng cuốn đối thủ bay thẳng vào ống kính
  const vaultStorm: Shot = {
    from: BURST,
    to: CALM,
    cam: {
      x: 320,
      y: 180,
      zoom: [
        [BURST, 1.34],
        [boom + 34, 1.06, 'out'],
        [CALM, 1],
      ],
      angle: sway(0.8, 90),
    },
    layers: [
      backdrop('scene-l3burst', { near: 1, width: 720 }),
      fx('light', 'vaultLight', {
        x: 326,
        y: 184,
        angle: (f) => f * 0.8,
        scale: (f) => 1.4 + 1.8 * smooth(span(f, boom - 6, boom + 26)),
        alpha: (f) => 0.85 * (1 - 0.6 * span(f, boom + 30, CALM)),
      }),
      // xu tuôn ra hai bên cửa, từng đợt nối nhau
      ...[0, 1, 2, 3].flatMap((i) =>
        [-1, 1].map((side): Layer => {
          const at = boom - 4 + i * 14;
          return fx(`gush${side}${i}`, 'coinRain', {
            from: at,
            to: at + 44,
            x: [
              [at, 326 + side * 40],
              [at + 44, 326 + side * 460, 'line'],
            ],
            y: [
              [at, 190],
              [at + 44, 330 - i * 60, 'line'],
            ],
            angle: side * -74,
            scale: [
              [at, 0.5],
              [at + 44, 2.4, 'line'],
            ],
            alpha: (f) => span(f, at, at + 6) * (1 - span(f, at + 34, at + 44)),
          });
        }),
      ),
      burst('jackpot', boom, 62, 326, 300, ZOOM.jackpot!, 2.3 * ZOOM.jackpot!),
      victim({
        from: boom,
        pictures: [
          [boom, 'fall'],
          [boom + 24, 'fly'],
          [boom + 44, 'fall'],
        ],
        x: [
          [boom, 326],
          [boom + 52, 470],
          [CALM, 720, 'line'],
        ],
        y: [
          [boom, 186],
          [boom + 30, 120],
          [CALM, 210],
        ],
        angle: [
          [boom, 0],
          [CALM, 620, 'line'],
        ],
        scale: [
          [boom, 0.3 * k],
          [boom + 56, 2.4 * k, 'line'],
          [CALM, 3.4 * k, 'line'],
        ],
      }),
      me({
        pictures: [
          [BURST, 'cool'],
          [boom + 30, 'triumph'],
        ],
        x: sum(128, sway(1.6, 31)),
        y: sum(344, sway(1.2, 23)),
        scale: 1.7,
      }),
      say('JACKPOT!', boom + 8, CALM - 14, 320, 108, 60, '#ffe27a', { slam: true }),
    ],
  };

  // 7. Yên lặng. Két bé xíu còn lục đục, chủ nhà vỗ vỗ cho nó ngủ
  const pats: readonly Key[] = [
    [CALM, 0],
    [CALM + 24, 0],
    [CALM + 29, 4, 'both'],
    [CALM + 34, 0, 'both'],
    [CALM + 39, 4, 'both'],
    [CALM + 44, 0, 'both'],
  ];
  const goodnight: Shot = {
    from: CALM,
    to: LENGTH,
    cam: {
      x: [
        [CALM, 330],
        [LENGTH, 364, 'both'],
      ],
      y: [
        [CALM, 186],
        [LENGTH, 212, 'both'],
      ],
      zoom: [
        [CALM, 1.08],
        [LENGTH, 1.34, 'both'],
      ],
    },
    layers: [
      backdrop('scene-l3calm', { near: 1 }),
      fx('safe', 'tinySafe', {
        x: sum(402, (f) => 1.6 * Math.sin(f * 1.1) * (1 - span(f, CALM + 26, CALM + 46))),
        y: 270,
        angle: (f) => 3 * Math.sin(f * 0.9) * (1 - span(f, CALM + 26, CALM + 46)),
        scale: 0.66,
        sy: (f) => 1 - read(pats, f) * 0.02,
      }),
      me({
        pictures: [
          [CALM, 'trap_4'],
          [CALM + 54, 'win_7'],
        ],
        x: sum(338, sway(0.8, 29)),
        y: sum(304, pats, sway(0.6, 21)),
        scale: 1.25,
        angle: (f) => read(pats, f) * 0.8,
      }),
      say('sweet dreams.', CALM + 34, LENGTH + 8, 320, 104, 28, '#ffe9b0', { tilt: 0 }),
      bars(CALM, LENGTH),
    ],
  };

  return {
    length: LENGTH,
    shots: [doorway, falling, hall, door, ear, vaultStorm, goodnight],
    // chỉ hai cú thật nặng mới rung rõ, tiếng khoá thì khẽ thôi
    quakes: [
      [land, 6],
      [one, 2],
      [two, 2],
      [three, 3],
      [four, 3],
      [boom, 14],
    ],
    over: [
      flash(0, 1, 9, calm, 0.6),
      flash(40, 2, 10, calm, 0.35, TEAL),
      flash(FALL, 8, 12, calm, 1, TEAL),
      flash(HALL, 7, 12, calm, 0.9, TEAL),
      flash(DOOR, 6, 14, calm, 0.9, 0x020d12),
      ...[one, two, three, four].map((at) => flash(at, 1, 7, calm, 0.22, GOLD)),
      flash(EAR, 5, 9, calm, 0.8, 0x020d12),
      flash(BURST, 7, 12, calm, 1, GOLD),
      flash(boom, 3, 18, calm, 1),
      flash(CALM, 8, 18, calm, 1, GOLD),
      flash(LENGTH, 7, 1, calm),
    ],
  };
};

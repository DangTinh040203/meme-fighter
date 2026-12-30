import type { Point } from './brushes.ts';
import { INK, backdrop, billow, burst, debris, flash, points, rope, say, whip, wind } from './brushes.ts';
import { compose, lerp, noise, outCubic, read, smooth, span, spring, sum, sway } from './engine.ts';
import type { Actor, Cast, Layer, Scene, Shot, Spot, Track } from './engine.ts';

/** "TO THE MOON". Sáu mốc này là sáu nhịp mất máu: phải khớp với `hits` của super trong packages/sim/src/characters/doge.ts. */
export const HITS = { strap: 62, ignite: 122, sonic: 246, poke: 374, boom: 398, land: 520 } as const;
export const LENGTH = 600;
const { strap, ignite, sonic, poke, boom, land } = HITS;
/** mỗi đoạn một việc: buộc, phóng, xuyên mây, tới gần mặt trăng, nổ, ngồi ngắm sao */
const LIFTOFF = 104,
  STRATO = 202,
  MOON = 296,
  BOOM = 390,
  CRATER = 492,
  FLOOR = 312;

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

/** Ba sợi dây trói người bị bắt vào bụng tên lửa; sợi thứ i siết vào ở khung `at[i]`. */
const straps = (...at: readonly [number, number, number]): Layer => ({
  kind: 'paint',
  id: 'straps',
  on: 'ship',
  draw: (g, f) =>
    [-17, -4, 9].forEach((s, i) => {
      const t = outCubic(span(f, at[i]!, at[i]! + 7)),
        snap = read(spring(at[i]! + 6, 2.4, 7, 5), f);
      if (t <= 0) return;
      rope(
        g,
        Array.from({ length: 9 }, (_, k) => along(s + Math.sin((k / 8) * Math.PI) * (3 + snap), lerp(-6, 54, (k / 8) * t))),
        2.3,
      );
    }),
});
/** chóp mũi mặt trăng trong tranh `d3moon`, chỗ tên lửa chạm vào */
const NOSE: readonly [number, number] = [317, 226];
/** Hai dải đen trên dưới như phim, khép vào trong 14 khung. */
const bars = (from: number, to: number, slow = 14): Layer => ({
  kind: 'paint',
  id: `bars${from}`,
  near: 0,
  from,
  to,
  draw: (g, f) => {
    const h = 32 * smooth(span(f, from, from + slow));
    g.fillStyle(0x000000, 1)
      .fillRect(-20, -20, 680, 20 + h)
      .fillRect(-20, 360 - h, 680, 40);
  },
});
/** Lá cờ đỏ cắm lại trên mặt trăng, không có gió nên chỉ rung nhẹ. Gốc ở chân cán cờ. */
const banner = (from: number, x: number, y: number): Layer => ({
  kind: 'paint',
  id: 'banner',
  from,
  x,
  y,
  angle: spring(from, 5, 26, 14),
  draw: (g, f) => {
    const top = (k: number): number => -118 + 3 * Math.sin(k * 2.6 + f * 0.05) + 5 * k,
      side = [0, 0.25, 0.5, 0.75, 1];
    g.fillStyle(INK, 1).fillRect(-2.6, -120, 5.2, 122);
    g.fillStyle(0xd9dde3, 1).fillRect(-1.3, -119, 2.6, 120);
    g.fillStyle(0x7c1719, 1).fillPoints(
      points([
        ...side.map((k): Point => [2 + 52 * k, top(k) - 2]),
        ...side.toReversed().map((k): Point => [2 + 52 * k, top(k) + 36]),
      ]),
      true,
    );
    g.fillStyle(0xd9343a, 1).fillPoints(
      points([
        ...side.map((k): Point => [2 + 50 * k, top(k)]),
        ...side.toReversed().map((k): Point => [2 + 50 * k, top(k) + 33]),
      ]),
      true,
    );
  },
});

export const dogeScene = ({ foe, calm }: Cast): Scene => {
  /** Người kia cao hơn Doge thì vẽ nhỏ lại một chút, để ai cũng nằm vừa bụng tên lửa. */
  const k = foe === 'doge' || foe === 'oiia' ? 1 : 0.84;
  const ship = (more: Partial<Actor>): Actor => ({
    kind: 'actor',
    id: 'ship',
    who: 'me',
    pivot: 'middle',
    pictures: [[0, 'ride']],
    ...more,
  });
  const passenger = (from: number, more: Partial<Actor> = {}): Actor => ({
    kind: 'actor',
    id: 'foe',
    who: 'foe',
    pivot: 'middle',
    flip: true,
    on: 'ship',
    pictures: [
      [from, 'dizzy'],
      [from + 44, 'hurt'],
    ],
    x: SEAT[0],
    y: SEAT[1],
    angle: sum(-UP, sway(3, 21)),
    scale: 0.74 * k,
    ...more,
  });
  /** Lửa xanh phụt ở đuôi tên lửa; `power` là cỡ theo thời gian. */
  const thrust = (power: Track, more: Partial<Layer> = {}): Layer =>
    ({
      kind: 'fx',
      id: 'thrust',
      art: 'jet',
      on: 'ship',
      each: 4,
      x: TAIL[0],
      y: TAIL[1],
      angle: sum(90 - TILT, sway(1.5, 23)),
      scale: power,
      ...more,
    }) as Layer;

  // 1. Bệ phóng lúc hoàng hôn. Doge ngồi sẵn trên tên lửa, đối thủ bị kéo lên và buộc chặt vào bụng tên lửa
  const pad = { x: 236, y: 196, sx: 1.3, sy: 1.3, angle: UP, alpha: 1 } satisfies Spot;
  const seat = compose(pad, { x: SEAT[0], y: SEAT[1], sx: 1, sy: 1, angle: 0, alpha: 1 });
  const strapped: Shot = {
    from: 0,
    to: LIFTOFF,
    cam: {
      x: [
        [0, 344],
        [LIFTOFF, 312],
      ],
      y: [
        [0, 190],
        [LIFTOFF, 200],
      ],
      zoom: [
        [0, 1.04],
        [LIFTOFF, 1.24],
      ],
    },
    layers: [
      backdrop('scene-d3pad'),
      ship({ x: pad.x, y: sum(pad.y, sway(0.8, 34)), scale: pad.sx, angle: sum(UP, spring(strap, 2.6, 22, 14)) }),
      {
        kind: 'actor',
        id: 'foe',
        who: 'foe',
        pivot: 'middle',
        flip: true,
        pictures: [
          [0, 'hurt'],
          [20, 'fall'],
          [strap - 4, 'dizzy'],
        ],
        x: [
          [0, 486],
          [16, 480],
          [strap - 6, seat.x, 'both'],
          [LIFTOFF, seat.x],
        ],
        y: sum(
          [
            [0, FLOOR - 62],
            [16, FLOOR - 66],
            [strap - 6, seat.y, 'both'],
            [LIFTOFF, seat.y],
          ],
          (f) => -96 * Math.sin(Math.PI * span(f, 16, strap - 6)) ** 2,
          sway(0.8, 34),
        ),
        angle: sum(
          [
            [16, 0],
            [strap - 6, -360, 'both'],
          ],
          sway(2.4, 27),
        ),
        scale: [
          [16, 1.5 * k],
          [strap - 6, 0.74 * k * pad.sx, 'both'],
        ],
      },
      // sợi dây kéo người ta lên
      {
        kind: 'paint',
        id: 'lasso',
        from: 6,
        to: strap,
        draw: (g, f, at) => {
          const a = at('foe'),
            slack = 34 * (1 - span(f, 6, 22)),
            out = outCubic(span(f, 6, 16));
          rope(
            g,
            Array.from({ length: 11 }, (_, i): Point => {
              const t = (i / 10) * out;
              return [lerp(pad.x + 26, a.x, t), lerp(pad.y - 46, a.y, t) + slack * Math.sin(t * Math.PI)];
            }),
            2.6,
          );
        },
      },
      straps(strap - 8, strap - 4, strap),
      burst('bonehit', strap, 20, seat.x, seat.y, 0.5, 1.5),
      ...billow({ from: 66, x: 236, y: FLOOR + 8, n: 6, gap: 6, wide: 120, size: 1, life: 40 }),
      bars(0, LIFTOFF),
      ...['3', '2', '1'].map((t, i) =>
        say(t, strap + 6 + i * 12, strap + 18 + i * 12, 520, 132, 64, '#fff3d0', { slam: true, tilt: 0 }),
      ),
    ],
  };

  // 2. Phóng: lửa và khói khổng lồ nuốt cả bệ phóng, tên lửa chậm chạp nhấc lên rồi vọt khỏi khung hình
  const liftoff: Shot = {
    from: LIFTOFF,
    to: STRATO,
    cam: {
      x: [
        [LIFTOFF, 300],
        [STRATO, 322],
      ],
      y: [
        [LIFTOFF, 232],
        [ignite, 226],
        [STRATO, 150],
      ],
      zoom: [
        [LIFTOFF, 1.42],
        [ignite, 1.36],
        [STRATO, 1.02],
      ],
    },
    layers: [
      backdrop('scene-d3pad'),
      {
        kind: 'fx',
        id: 'blast',
        art: 'liftoff',
        from: ignite - 4,
        to: STRATO + 12,
        x: 246,
        y: FLOOR + 22,
        scale: [
          [ignite - 4, 1.5],
          [ignite + 26, 3.4, 'out'],
          [STRATO, 4.3],
        ],
      },
      thrust([
        [ignite - 6, 0],
        [ignite + 10, 1.5, 'out'],
        [STRATO, 2.3],
      ]),
      ship({
        x: sum(236, (f) => 1.2 * Math.sin(f * 0.9) * span(f, ignite, ignite + 6) * (1 - span(f, 160, 190))),
        y: [
          [LIFTOFF, pad.y],
          [ignite + 14, pad.y - 4],
          [STRATO, -210, 'in'],
        ],
        scale: pad.sx,
        angle: sum(UP, sway(0.7, 31)),
      }),
      passenger(LIFTOFF),
      straps(0, 0, 0),
      // khói cuộn ra trước mặt, dày dần lên
      ...billow({ from: ignite + 4, x: 250, y: FLOOR + 26, n: 12, gap: 4, wide: 380, size: 2.4, life: 58 }),
      bars(LIFTOFF, STRATO, 1),
      say('TO THE MOON!', ignite + 14, STRATO - 8, 420, 82, 44, '#ffe27a', { slam: true, tilt: -5 }),
    ],
  };

  // 3. Tầng bình lưu lúc mặt trời mọc: bay chéo trên biển mây, phá tường âm thanh
  const strato: Shot = {
    from: STRATO,
    to: MOON,
    cam: {
      x: [
        [STRATO, 280],
        [MOON, 352],
      ],
      y: [
        [STRATO, 206],
        [MOON, 164],
      ],
      zoom: [
        [STRATO, 1.24],
        [MOON, 1.06],
      ],
    },
    layers: [
      backdrop('scene-d3strato', {
        width: 860,
        scale: [
          [STRATO, 1.06],
          [MOON, 1, 'line'],
        ],
      }),
      { kind: 'paint', id: 'air', near: 0, draw: (g, f) => wind(g, f, -0.42, 15, 0xfff1dc, calm ? 0.06 : 0.16) },
      thrust(sum(1.25, sway(0.08, 19))),
      ship({
        x: sum(
          [
            [STRATO, 60],
            [sonic, 286],
            [MOON, 470],
          ],
          sway(2, 37),
        ),
        y: sum(
          [
            [STRATO, 336],
            [sonic, 216],
            [MOON, 96],
          ],
          sway(2.4, 29),
        ),
        scale: 1.25,
        angle: sum(TILT - 27, sway(1.4, 41)),
      }),
      passenger(STRATO, { angle: sum(20, sway(4, 21)) }),
      straps(0, 0, 0),
      ...[0, 7].map((late): Layer => ({
        kind: 'fx',
        id: `cone${late}`,
        art: 'ring',
        from: sonic + late,
        to: sonic + late + 34,
        x: 292,
        y: 212,
        angle: -27,
        sx: 0.42,
        scale: [
          [sonic + late, 0.5],
          [sonic + late + 34, 5.6, 'out'],
        ],
        alpha: 0.9,
      })),
      bars(STRATO, MOON, 1),
    ],
  };

  // 4. Mặt trăng khổng lồ có mặt chó, vênh váo. Doge nhảy khỏi tên lửa vẫy tay, tên lửa nhỏ dần rồi chạm nhẹ vào mũi trăng
  const moon: Shot = {
    from: MOON,
    to: BOOM,
    cam: {
      x: [
        [MOON, 312],
        [BOOM, 330],
      ],
      y: [
        [MOON, 190],
        [BOOM, 176],
      ],
      zoom: [
        [MOON, 1],
        [BOOM, 1.16],
      ],
    },
    layers: [
      backdrop('scene-d3moon', {
        near: 1,
        scale: [
          [MOON, 1],
          [BOOM, 1.1],
        ],
      }),
      thrust([
        [MOON, 1.3],
        [poke, 1],
      ]),
      ship({
        to: poke,
        x: [
          [MOON, 96],
          [poke, NOSE[0], 'out'],
        ],
        y: [
          [MOON, 330],
          [poke, NOSE[1], 'out'],
        ],
        scale: [
          [MOON, 1.5],
          [poke, 0.05, 'out'],
        ],
        angle: sum(TILT - 34, sway(1.4, 33)),
      }),
      passenger(MOON, { to: poke, angle: sum(20, sway(4, 21)) }),
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'middle',
        from: MOON + 14,
        pictures: [
          [MOON + 14, 'film_4'],
          [MOON + 40, 'film_3'],
          [poke - 12, 'film_5'],
        ],
        x: sum(
          [
            [MOON + 14, 118],
            [MOON + 46, 150, 'out'],
            [BOOM, 168],
          ],
          sway(2, 47),
        ),
        y: sum(
          [
            [MOON + 14, 400],
            [MOON + 46, 246, 'out'],
            [BOOM, 236],
          ],
          sway(3.5, 39),
        ),
        angle: sum(
          [
            [MOON + 14, -26],
            [BOOM, 10],
          ],
          sway(2, 31),
        ),
        scale: 1.15,
      },
      burst('glint', poke, 16, ...NOSE, 0.3, 1.8, { angle: (f) => f * 5 }),
      burst('ring', poke, 16, ...NOSE, 0.1, 0.9),
      bars(MOON, BOOM, 1),
      say('boop.', poke + 1, BOOM + 1, NOSE[0] + 120, NOSE[1] - 40, 28, '#ffffff', { tilt: 0 }),
    ],
  };

  // 5. Không một tiếng động: mặt trăng vỡ tung, vòng sáng lan khắp trời, đối thủ quay lộn về phía ống kính
  const blast: Shot = {
    from: BOOM,
    to: CRATER,
    cam: {
      x: [
        [BOOM, 322],
        [CRATER, 312],
      ],
      y: [
        [BOOM, 184],
        [CRATER, 180],
      ],
      zoom: [
        [BOOM, 1.62],
        [CRATER, 1.02],
      ],
    },
    layers: [
      backdrop('scene-d3boom', { near: 1, width: 740 }),
      {
        kind: 'fx',
        id: 'beams',
        art: 'glow',
        each: 9,
        from: boom,
        x: 320,
        y: 182,
        angle: (f) => f * 0.5,
        scale: 1.6,
        alpha: (f) => 0.22 * (1 - smooth(span(f, boom + 10, CRATER))),
      },
      ...[0, 14].map((late): Layer => ({
        kind: 'fx',
        id: `halo${late}`,
        art: 'ring',
        from: boom + late,
        to: boom + late + 60,
        x: 320,
        y: 184,
        angle: -14,
        sy: 0.4,
        scale: [
          [boom + late, 0.8],
          [boom + late + 60, 9, 'out'],
        ],
        alpha: 0.6,
      })),
      {
        kind: 'paint',
        id: 'rubble',
        draw: (g, f) =>
          debris(g, f, { from: boom, x: 326, y: 186, n: 30, power: 5, colors: [INK, 0x8b92a0, 0xffd9a0], life: 92, pull: 0 }),
      },
      {
        kind: 'actor',
        id: 'foe',
        who: 'foe',
        pivot: 'middle',
        from: boom + 6,
        pictures: [
          [boom + 6, 'fall'],
          [CRATER - 34, 'hurt_2'],
        ],
        x: [
          [boom + 6, 326],
          [CRATER, 178],
        ],
        y: [
          [boom + 6, 186],
          [CRATER, 262],
        ],
        angle: [
          [boom + 6, 0],
          [CRATER, 430, 'line'],
        ],
        scale: [
          [boom + 6, 0.1],
          [CRATER, 1.9 * k, 'in'],
        ],
      },
      bars(BOOM, CRATER, 1),
      say('w o w', boom + 34, CRATER - 6, 470, 306, 30, '#ffffff', { tilt: 0 }),
    ],
  };

  // 6. Yên lặng. Doge cắm cờ rồi ngồi xuống bên miệng hố, ngắm trái đất và dải ngân hà
  const SIT = land + 30;
  const crater: Shot = {
    from: CRATER,
    to: LENGTH,
    cam: {
      x: [
        [CRATER, 336],
        [LENGTH, 300],
      ],
      y: [
        [CRATER, 186],
        [LENGTH, 178],
      ],
      zoom: [
        [CRATER, 1.16],
        [LENGTH, 1.02],
      ],
    },
    layers: [
      backdrop('scene-d3crater'),
      {
        kind: 'actor',
        id: 'foe',
        who: 'foe',
        pivot: 'middle',
        flip: true,
        pictures: [
          [CRATER, 'fall'],
          [land, 'lie'],
        ],
        x: [
          [CRATER, 540],
          [land, 474],
          [land + 30, 462, 'out'],
        ],
        y: sum(
          [
            [CRATER, 40],
            [land, FLOOR - 14, 'in'],
          ],
          spring(land, -12, 34, 14),
          sway(0.5, 40),
        ),
        angle: [
          [CRATER, -200],
          [land, 0, 'line'],
        ],
        scale: 1.4 * k,
      },
      ...billow({ from: land, x: 474, y: FLOOR + 6, n: 6, gap: 2, wide: 110, size: 0.9, life: 44 }),
      banner(land + 14, 262, FLOOR + 2),
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'feet',
        pictures: [
          [CRATER, 'film_6'],
          [land + 2, 'flag'],
          [land + 16, 'film_7'],
          [SIT, 'film_0'],
          [SIT + 30, 'film_1'],
        ],
        x: sum(
          [
            [CRATER, 120],
            [land + 2, 206],
            [land + 16, 206],
            [SIT, 196],
          ],
          sway(0.6, 44),
        ),
        // bước trên mặt trăng: nhấc lên cao, rơi xuống chậm
        y: (f) => FLOOR - 26 * Math.sin(Math.PI * span(f, CRATER, land)) ** 2 + 0.6 * Math.sin(f * 0.12),
        angle: sum(sway(1.2, 53)),
        scale: 1.4,
      },
      ...[0, 1, 2, 3].map((i): Layer => ({
        kind: 'fx',
        id: `star${i}`,
        art: 'glint',
        near: 0.4,
        x: 130 + 130 * i + 40 * noise(i + 3),
        y: 60 + 50 * noise(i + 9),
        angle: (f) => f * 0.8,
        scale: (f) => 0.12 + 0.1 * Math.sin(f * 0.09 + i * 1.9) ** 2,
        alpha: 0.9,
      })),
      bars(CRATER, LENGTH, 1),
      say('such view.', SIT + 8, LENGTH + 8, 196, 140, 26, '#ffe9b8', { tilt: 0 }),
    ],
  };

  return {
    length: LENGTH,
    shots: [strapped, liftoff, strato, moon, blast, crater],
    quakes: [
      [strap, 3],
      [ignite, 7],
      [sonic, 4],
      [poke, 1],
      [boom, 10],
      [land, 3],
    ],
    over: [
      flash(0, 1, 10, calm),
      flash(ignite, 2, 14, calm, 0.6, 0xffe2b0),
      whip(STRATO, 'y', [0xfff1dc, 0xf2c9a0, 0xffffff], calm),
      flash(sonic, 1, 12, calm, 0.35, 0xfff1dc),
      whip(MOON, 'y', [0x071233, 0x22407a, 0xd8e6ff], calm),
      flash(boom, 6, 16, calm, 0.6, 0xffe8c8), // chớp nhẹ và ngắn, xem khỏi chói mắt
      flash(CRATER, 10, 18, calm, 0.6, 0xc9d6f5),
      flash(LENGTH, 10, 1, calm),
    ],
  };
};

import { backdrop, billow, burst, flash, say, wind } from './brushes.ts';
import { noise, smooth, span, spring, sum, sway } from './engine.ts';
import type { Actor, Cast, Layer, Scene, Shot } from './engine.ts';

/** "WAKE-UP CALL": xe máy vàng trong hẻm đêm, một cú đá tiễn đối thủ bay tới tận bình minh. Ba mốc này phải khớp với `hits` của super trong packages/sim/src/characters/cocky.ts. */
export const HITS = { bump: 196, kick: 300, land: 470 } as const;
export const LENGTH = 590;
const { bump, kick, land } = HITS;
/** phóng xe, dưới ánh trăng, bay qua chân trời, cả xóm gà gáy */
const RIDE = 112,
  MOON = 218,
  SKY = 326,
  DAWN = 414,
  FLOOR = 312;

/** Hai dải đen trên dưới như phim, khép vào từ từ. */
export const bars = (from: number, to: number, slow = 1, tall = 30): Layer => ({
  kind: 'paint',
  id: `bars${from}`,
  near: 0,
  from,
  to,
  draw: (g, f) => {
    const h = tall * smooth(span(f, from, from + slow));
    g.fillStyle(0x000000, 1)
      .fillRect(-20, -20, 680, 20 + h)
      .fillRect(-20, 360 - h, 680, 40);
  },
});

export const cockyScene = ({ foe, calm }: Cast): Scene => {
  /** người to thì vẽ nhỏ lại một chút cho vừa cảnh */
  const k = foe === 'gigachad' || foe === 'locksmith' ? 0.84 : 1;
  const me = (more: Partial<Actor> & Pick<Actor, 'pictures'>): Actor => ({ kind: 'actor', id: 'me', who: 'me', pivot: 'middle', scale: 1.9, ...more });
  const victim = (more: Partial<Actor> & Pick<Actor, 'pictures'>): Actor => ({
    kind: 'actor',
    id: 'foe',
    who: 'foe',
    pivot: 'middle',
    flip: true,
    scale: 1.5 * k,
    ...more,
  });

  // 1. Hẻm vắng, nửa đêm. Đối thủ đứng một mình; đằng sau có ánh đèn xe lớn dần
  const alley: Shot = {
    from: 0,
    to: RIDE,
    cam: {
      x: [
        [0, 344],
        [RIDE, 316],
      ],
      y: [
        [0, 188],
        [RIDE, 200],
      ],
      zoom: [
        [0, 1.02],
        [RIDE, 1.2],
      ],
    },
    layers: [
      backdrop('scene-ck-alley'),
      {
        kind: 'fx',
        id: 'lamp',
        art: 'headlight',
        from: 34,
        near: 0.6,
        x: [
          [34, 150],
          [RIDE, 40, 'in'],
        ],
        y: [
          [34, 226],
          [RIDE, 232],
        ],
        scale: [
          [34, 0.2],
          [80, 1.2],
          [RIDE, 9, 'in'],
        ],
        angle: (f) => f * 0.4,
        alpha: (f) => span(f, 34, 48),
      },
      victim({
        pivot: 'feet',
        pictures: [
          [0, 'win_0'],
          [58, 'hurt'],
          [80, 'hurt_1'],
        ],
        x: sum(
          [
            [0, 404],
            [58, 404],
            [RIDE, 446],
          ],
          sway(1.2, 26),
        ),
        y: sum(FLOOR + 6, sway(0.9, 17)),
        angle: sum(
          [
            [58, 0],
            [RIDE, 5],
          ],
          sway(1, 31),
        ),
      }),
      bars(0, RIDE, 26),
      say('...?', 60, RIDE - 4, 446, 126, 30, '#ffe9b8', { tilt: 0 }),
    ],
  };

  // 2. Cocky phóng tới, bốc đầu xe; đối thủ đứng ngay giữa đường
  const ride: Shot = {
    from: RIDE,
    to: MOON,
    cam: {
      x: 320,
      y: [
        [RIDE, 196],
        [MOON, 176],
      ],
      zoom: [
        [RIDE, 1.24],
        [bump, 1.1],
        [MOON, 1.16],
      ],
    },
    layers: [
      backdrop('scene-ck-ride', {
        width: 1560,
        x: [
          [RIDE, 720],
          [MOON, -80, 'line'],
        ],
      }),
      { kind: 'paint', id: 'air', near: 0, draw: (g, f) => wind(g, f, Math.PI, 26, 0xffe2a0, calm ? 0.08 : 0.2) },
      ...[0, 1, 2, 3, 4, 5].map((i): Layer =>
        burst('dirt', RIDE + 6 + i * 16, 26, 150, FLOOR + 6, 0.5, 1.1, {
          id: `dirt${i}`,
          x: [
            [RIDE + 6 + i * 16, 190],
            [RIDE + 32 + i * 16, -40, 'line'],
          ],
        }),
      ),
      victim({
        from: bump - 34,
        pictures: [
          [bump - 34, 'hurt_1'],
          [bump, 'fly'],
        ],
        x: [
          [bump - 34, 760],
          [bump, 432, 'line'],
          [MOON, 474, 'out'],
        ],
        y: [
          [bump - 34, FLOOR - 58],
          [bump, FLOOR - 62],
          [MOON, -60, 'out'],
        ],
        angle: sum(
          [
            [bump, 0],
            [MOON, -170, 'line'],
          ],
          sway(1, 13),
        ),
      }),
      me({
        pivot: 'feet',
        pictures: [
          [RIDE, 'bike_0'],
          [RIDE + 24, 'bike_1'],
          [RIDE + 50, 'bike_2'],
          [bump - 8, 'bike_3'],
        ],
        x: sum(
          [
            [RIDE, 40],
            [RIDE + 30, 246, 'out'],
            [bump, 300],
            [MOON, 318],
          ],
          sway(2.5, 19),
        ),
        y: sum(FLOOR + 10, sway(1.6, 7)),
        angle: sway(1.2, 23),
        scale: 1.75,
      }),
      burst('kickHit', bump, 26, 424, FLOOR - 76, 1, 2.4),
      burst('plume', bump + 1, 30, 424, FLOOR - 76, 0.8, 1.9),
      bars(RIDE, MOON),
    ],
  };

  // 3. Dưới trăng tròn: Cocky nhảy khỏi xe, treo mình lơ lửng, rồi một cú đá thật chậm
  const moon: Shot = {
    from: MOON,
    to: SKY,
    cam: {
      x: [
        [MOON, 320],
        [SKY, 326],
      ],
      y: [
        [MOON, 214],
        [kick - 20, 160],
        [SKY, 164],
      ],
      zoom: [
        [MOON, 1.02],
        [kick, 1.22],
        [SKY, 1.34],
      ],
      angle: [
        [MOON, -2],
        [SKY, 2],
      ],
    },
    layers: [
      backdrop('scene-ck-wires', { near: 0.5 }),
      victim({
        pictures: [
          [MOON, 'fall'],
          [kick - 30, 'hurt_1'],
          [kick, 'hurt_2'],
        ],
        x: sum(
          [
            [MOON, 372],
            [kick, 398],
            [SKY, 700, 'in'],
          ],
          sway(2, 37),
        ),
        y: sum(
          [
            [MOON, 330],
            [MOON + 40, 138, 'out'],
            [kick, 128],
            [SKY, -20, 'in'],
          ],
          sway(2, 29),
        ),
        angle: [
          [MOON, 150],
          [kick - 30, 6, 'out'],
          [kick, 0],
          [SKY, -200, 'in'],
        ],
        scale: 1.35 * k,
      }),
      me({
        pictures: [
          [MOON, 'bike_5'],
          [MOON + 30, 'rise_2'],
          [kick - 26, 'heel_0'],
          [kick - 3, 'film_5'],
        ],
        x: sum(
          [
            [MOON, 200],
            [MOON + 34, 268, 'out'],
            [kick - 8, 280],
            [kick, 312, 'in'],
            [SKY, 318],
          ],
          sway(1.4, 41),
        ),
        y: sum(
          [
            [MOON, 420],
            [MOON + 34, 190, 'out'],
            [kick - 8, 180],
            [kick, 168, 'in'],
            [SKY, 172],
          ],
          sway(1.6, 33),
        ),
        angle: sum(
          [
            [MOON, -14],
            [kick - 8, -8],
            [kick, 2, 'in'],
            [SKY, 5],
          ],
          sway(1, 27),
        ),
        scale: [
          [MOON, 1.9],
          [kick - 8, 1.7],
          [SKY, 1.75],
        ],
      }),
      burst('kickArc', kick - 5, 26, 352, 150, 1.2, 2, { angle: -24 }),
      burst('kickHit', kick, 24, 396, 128, 1.4, 3.4),
      burst('plume', kick + 1, 25, 396, 128, 1.2, 3.2),
      bars(MOON, SKY),
    ],
  };

  // 4. Bay ngang qua cả thành phố: bên trái còn đêm, bên phải đã sáng
  const sky: Shot = {
    from: SKY,
    to: DAWN,
    cam: {
      x: [
        [SKY, 300],
        [DAWN, 340],
      ],
      y: 180,
      zoom: [
        [SKY, 1.18],
        [DAWN, 1.04],
      ],
    },
    layers: [
      backdrop('scene-ck-horizon', {
        width: 1000,
        near: 0.5,
        x: [
          [SKY, 470],
          [DAWN, 180],
        ],
      }),
      ...Array.from({ length: 7 }, (_, i): Layer => {
        const at = SKY + 6 + i * 10,
          u = span(at, SKY, DAWN);
        return burst('plume', at, 30, 80 + 470 * u, 196 - 380 * u * (1 - u) + 12 * noise(i), 0.5, 0.9, { id: `trail${i}`, alpha: 0.8 });
      }),
      victim({
        pictures: [
          [SKY, 'fly'],
          [SKY + 40, 'fall'],
        ],
        x: [
          [SKY, 40],
          [DAWN, 580, 'line'],
        ],
        y: (f) => 200 - 380 * span(f, SKY, DAWN) * (1 - span(f, SKY, DAWN)),
        angle: (f) => (f - SKY) * 7,
        scale: [
          [SKY, 1.15 * k],
          [DAWN, 0.5 * k],
        ],
      }),
      bars(SKY, DAWN),
    ],
  };

  // 5. Mặt trời lên. Cả xóm gà gáy cùng lúc, đối thủ rơi đúng xuống sân thượng, Cocky thong thả chạy xe tới
  const crowing = (at: number, x: number, y: number, flip: boolean, size: number): Layer =>
    burst('crowWave', at, 34, x, y, size * 0.7, size * 1.3, { sx: flip ? -1 : 1, near: 0.6, alpha: 0.9 });
  const dawn: Shot = {
    from: DAWN,
    to: LENGTH,
    cam: {
      x: [
        [DAWN, 320],
        [land + 30, 330],
        [LENGTH, 290],
      ],
      y: [
        [DAWN, 168],
        [land + 30, 184],
        [LENGTH, 204],
      ],
      zoom: [
        [DAWN, 1],
        [land + 30, 1.06],
        [LENGTH, 1.3],
      ],
    },
    layers: [
      backdrop('scene-ck-roost'),
      crowing(DAWN + 8, 150, 130, false, 0.8),
      crowing(DAWN + 18, 500, 120, true, 0.8),
      crowing(DAWN + 30, 96, 184, false, 1.1),
      crowing(DAWN + 38, 556, 180, true, 1.1),
      victim({
        pictures: [
          [DAWN, 'fall'],
          [land, 'lie'],
        ],
        from: DAWN + 16,
        x: [
          [DAWN + 16, 560],
          [land, 442, 'line'],
          [land + 16, 432, 'out'],
        ],
        y: sum(
          [
            [DAWN + 16, -110],
            [land, FLOOR - 14, 'in'],
          ],
          spring(land, -16, 16, 6),
          sway(0.5, 24),
        ),
        angle: sum(
          [
            [DAWN + 16, -300],
            [land, 0, 'line'],
          ],
          sway(0.5, 31),
        ),
      }),
      burst('dirt', land, 30, 440, FLOOR + 8, 1, 2.4),
      ...billow({ from: land, x: 440, y: FLOOR + 6, n: 6, gap: 1, wide: 130, size: 0.9, life: 28 }),
      me({
        pivot: 'feet',
        from: land + 14,
        pictures: [
          [land + 14, 'bike_0'],
          [land + 32, 'bike_4'],
          [land + 52, 'bike_6'],
        ],
        x: sum(
          [
            [land + 14, -110],
            [land + 48, 214, 'out'],
          ],
          sway(0.8, 33),
        ),
        y: sum(FLOOR + 10, sway(0.8, 21)),
        angle: sway(0.7, 29),
        scale: 1.7,
      }),
      say('GOOD MORNING.', land + 58, LENGTH + 8, 320, 92, 32, '#fff3c4', { tilt: 0 }),
      bars(DAWN, LENGTH),
    ],
  };

  return {
    length: LENGTH,
    shots: [alley, ride, moon, sky, dawn],
    quakes: [
      [bump, 5],
      [kick, 9],
      [land, 6],
    ],
    over: [
      flash(0, 1, 14, calm, 1, 0x000000),
      flash(RIDE, 12, 10, calm, 1, 0xfff0c0),
      flash(bump, 1, 8, calm, 0.35, 0xfff0c0),
      flash(MOON, 10, 12, calm, 1, 0x0b1838),
      flash(kick, 2, 12, calm, 0.55, 0xfff0c0),
      flash(SKY, 10, 14, calm, 1, 0xfff6dc),
      flash(DAWN, 12, 16, calm, 1, 0xffe3b0),
      flash(LENGTH, 10, 1, calm),
    ],
  };
};

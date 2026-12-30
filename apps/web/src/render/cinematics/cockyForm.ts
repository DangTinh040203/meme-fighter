import { backdrop, billow, burst, flash, say } from './brushes.ts';
import { bars } from './cocky.ts';
import { noise, span, spring, sum, sway } from './engine.ts';
import type { Actor, Cast, Layer, Scene, Shot } from './engine.ts';

/** "GONE FISHING": lão gà ngủ gật câu cá, bị phá, một cú đá tách đôi dòng sông rồi ngồi câu tiếp. Hai mốc phải khớp với `hits` của super trong packages/sim/src/characters/cockyForm.ts. */
export const OLD_HITS = { kick: 286, land: 470 } as const;
export const OLD_LENGTH = 580;
const { kick, land } = OLD_HITS;
/** mở mắt, đứng dậy, sông tách đôi, mưa vàng */
const EYE = 122,
  STAND = 184,
  SPLIT = 312,
  RAIN = 408,
  FLOOR = 316;

export const cockyFormScene = ({ foe, calm }: Cast): Scene => {
  const k = foe === 'gigachad' || foe === 'locksmith' ? 0.84 : 1;
  const me = (more: Partial<Actor> & Pick<Actor, 'pictures'>): Actor => ({ kind: 'actor', id: 'me', who: 'me', pivot: 'feet', scale: 1.7, ...more });
  const victim = (more: Partial<Actor> & Pick<Actor, 'pictures'>): Actor => ({
    kind: 'actor',
    id: 'foe',
    who: 'foe',
    pivot: 'middle',
    flip: true,
    scale: 1.5 * k,
    ...more,
  });
  /** vòng nước loang trên mặt sông, chỗ phao câu */
  const ripple = (at: number, x: number, y: number, size: number): Layer => burst('splash', at, 40, x, y, size * 0.6, size, { sy: 0.5, near: 0.7, alpha: 0.6 });

  // 1. Sáng sớm, sông lặng. Lão gà ngủ gật bên cần câu, đối thủ nhảy choi choi bên cạnh
  const river: Shot = {
    from: 0,
    to: EYE,
    cam: {
      x: [
        [0, 330],
        [EYE, 300],
      ],
      y: [
        [0, 176],
        [EYE, 192],
      ],
      zoom: [
        [0, 1],
        [EYE, 1.22],
      ],
    },
    layers: [
      backdrop('scene-cf-river'),
      ripple(20, 330, 232, 0.5),
      ripple(66, 330, 232, 0.6),
      victim({
        pivot: 'feet',
        pictures: [
          [0, 'win_0'],
          [46, 'win_2'],
          [66, 'win_3'],
          [90, 'win_2'],
        ],
        x: sum(
          [
            [0, 520],
            [46, 470],
            [EYE, 452],
          ],
          sway(2, 19),
        ),
        y: (f) => FLOOR - 26 * Math.abs(Math.sin(Math.max(0, f - 44) * 0.15)) - 1.2 * Math.sin(f * 0.3),
        angle: sway(3, 21),
      }),
      me({
        pictures: [
          [0, 'film_0'],
          [34, 'film_1'],
        ],
        x: sum(184, sway(0.6, 57)),
        y: sum(FLOOR, sway(0.7, 43)),
        angle: sway(1.2, 71),
      }),
      say('HEY!', 52, 76, 470, 128, 30, '#ffffff', { tilt: 6 }),
      say('HEY!!', 74, 98, 506, 108, 38, '#ffffff', { tilt: -6 }),
      say('HEY!!!', 96, EYE + 2, 462, 96, 48, '#ffffff', { slam: true }),
      bars(0, EYE, 26),
    ],
  };

  // 2. Một con mắt mở ra
  const eye: Shot = {
    from: EYE,
    to: STAND,
    cam: { x: 320, y: 180, zoom: 1 },
    layers: [
      backdrop('scene-cf-eye', {
        near: 1,
        scale: [
          [EYE, 1],
          [STAND, 1.16, 'line'],
        ],
      }),
      bars(EYE, STAND, 1, 40),
    ],
  };

  // 3. Lão đứng dậy, mọi thứ lặng đi. Đối thủ lùi lại. Rồi một cú đá
  const stand: Shot = {
    from: STAND,
    to: SPLIT,
    cam: {
      x: [
        [STAND, 300],
        [kick, 320],
        [SPLIT, 344],
      ],
      y: [
        [STAND, 192],
        [SPLIT, 186],
      ],
      zoom: [
        [STAND, 1.06],
        [kick - 8, 1.34],
        [SPLIT, 1.2],
      ],
    },
    layers: [
      backdrop('scene-cf-river'),
      {
        kind: 'paint',
        id: 'hush',
        near: 0,
        alpha: [
          [STAND, 0],
          [kick - 30, 0.42],
          [kick, 0.42],
          [kick + 12, 0],
        ],
        draw: (g) => void g.fillStyle(0x04231f, 1).fillRect(-20, -20, 680, 400),
      },
      {
        kind: 'fx',
        id: 'breath',
        art: 'mist',
        each: 7,
        from: STAND + 34,
        to: kick,
        x: 232,
        y: FLOOR - 58,
        scale: [
          [STAND + 34, 0.7],
          [kick, 1.5],
        ],
        alpha: (f) => 0.75 * span(f, STAND + 34, STAND + 56),
      },
      victim({
        pictures: [
          [STAND, 'hurt'],
          [STAND + 42, 'hurt_1'],
          [kick, 'hurt_2'],
        ],
        x: sum(
          [
            [STAND, 430],
            [kick - 14, 420],
            [kick, 408],
            [SPLIT, 760, 'in'],
          ],
          sway(1, 11),
        ),
        y: sum(
          [
            [kick, FLOOR - 62],
            [SPLIT, FLOOR - 120, 'in'],
          ],
          sway(0.8, 17),
        ),
        angle: [
          [kick, 0],
          [SPLIT, -46, 'in'],
        ],
      }),
      me({
        pictures: [
          [STAND, 'film_3'],
          [STAND + 30, 'film_4'],
          [kick - 32, 'one_2'],
          [kick - 4, 'one_4'],
        ],
        x: sum(
          [
            [STAND, 206],
            [kick - 10, 232],
            [kick, 300, 'in'],
            [SPLIT, 306],
          ],
          sway(0.5, 47),
        ),
        y: sum(FLOOR, sway(0.6, 39)),
        angle: sway(0.8, 53),
      }),
      burst('waterThrust', kick, 26, 430, FLOOR - 66, 1.2, 3),
      burst('waterLily', kick, 24, 408, FLOOR - 64, 0.8, 2),
      burst('splash', kick + 2, 24, 300, FLOOR + 6, 1, 2.2),
      bars(STAND, SPLIT),
    ],
  };

  // 4. Cả con sông tách làm đôi, đối thủ bay thẳng tới chân trời
  const split: Shot = {
    from: SPLIT,
    to: RAIN,
    cam: {
      x: 320,
      y: [
        [SPLIT, 200],
        [RAIN, 176],
      ],
      zoom: [
        [SPLIT, 1.26],
        [RAIN, 1.02],
      ],
    },
    layers: [
      backdrop('scene-cf-split', { near: 0.7 }),
      ...[0, 1, 2, 3, 4, 5].map((i): Layer => {
        const u = i / 5,
          at = SPLIT + 4 + i * 8;
        return burst('splash', at, 34, 320 + (i % 2 ? 1 : -1) * (150 - 130 * u), 300 - 130 * u, 1.3 - u, 2 - 1.5 * u, { id: `wave${i}`, near: 0.7 });
      }),
      victim({
        near: 0.7,
        pictures: [
          [SPLIT, 'fall'],
          [SPLIT + 30, 'fly'],
        ],
        x: [
          [SPLIT, 356],
          [RAIN - 18, 321, 'out'],
        ],
        y: [
          [SPLIT, 236],
          [RAIN - 18, 164, 'out'],
        ],
        angle: (f) => (f - SPLIT) * 8,
        scale: [
          [SPLIT, 2.4 * k],
          [RAIN - 18, 0.06 * k, 'out'],
          [RAIN, 0.05 * k],
        ],
      }),
      burst('glint', RAIN - 26, 24, 321, 164, 0.1, 1.2, { near: 0.7, angle: (f) => f * 5, alpha: (f) => 1 - span(f, RAIN - 14, RAIN - 3) }),
      me({
        pictures: [[SPLIT, 'film_6']],
        x: sum(176, sway(0.7, 49)),
        y: sum(346, sway(0.8, 37)),
        angle: sway(0.8, 61),
        scale: 1.9,
      }),
      bars(SPLIT, RAIN),
    ],
  };

  // 5. Nước rơi xuống thành mưa vàng. Lão ngồi câu tiếp, được đúng một con cá con
  const rain: Shot = {
    from: RAIN,
    to: OLD_LENGTH,
    cam: {
      x: [
        [RAIN, 340],
        [land + 20, 336],
        [OLD_LENGTH, 270],
      ],
      y: [
        [RAIN, 176],
        [OLD_LENGTH, 202],
      ],
      zoom: [
        [RAIN, 1],
        [land + 20, 1.06],
        [OLD_LENGTH, 1.34],
      ],
    },
    layers: [
      backdrop('scene-cf-rain'),
      ...Array.from({ length: 9 }, (_, i): Layer => ripple(RAIN + 6 + i * 13, 60 + 520 * noise(i + 70), 214 + 34 * noise(i + 90), 0.35 + 0.3 * noise(i + 30))).map((l, i) => ({ ...l, id: `drop${i}` })),
      victim({
        from: RAIN + 14,
        pictures: [
          [RAIN + 14, 'fall'],
          [land, 'lie'],
        ],
        x: [
          [RAIN + 14, 560],
          [land, 474, 'line'],
          [land + 16, 466, 'out'],
        ],
        y: sum(
          [
            [RAIN + 14, -110],
            [land, FLOOR - 14, 'in'],
          ],
          spring(land, -14, 16, 6),
          sway(0.5, 24),
        ),
        angle: sum(
          [
            [RAIN + 14, -300],
            [land, 0, 'line'],
          ],
          sway(0.5, 31),
        ),
      }),
      burst('splash', land, 34, 470, FLOOR + 8, 1, 2.2),
      ...billow({ from: land, x: 470, y: FLOOR + 6, n: 4, gap: 1, wide: 90, size: 0.7, life: 24 }),
      me({
        pictures: [
          [RAIN, 'film_0'],
          [land + 44, 'film_7'],
        ],
        x: sum(184, sway(0.6, 57)),
        y: sum(FLOOR, sway(0.7, 43)),
        angle: sway(1, 71),
      }),
      say('...SMALL ONE.', land + 56, OLD_LENGTH + 8, 320, 100, 28, '#e8fff6', { tilt: 0 }),
      bars(RAIN, OLD_LENGTH),
    ],
  };

  return {
    length: OLD_LENGTH,
    shots: [river, eye, stand, split, rain],
    quakes: [
      [kick, 9],
      [land, 6],
    ],
    over: [
      flash(0, 1, 14, calm, 1, 0x000000),
      flash(EYE, 8, 10, calm, 1, 0x04231f),
      flash(STAND, 8, 14, calm, 1, 0x04231f),
      flash(kick, 2, 14, calm, 0.6, 0xe8fff6),
      flash(SPLIT, 10, 16, calm, 1, 0xf2fff9),
      flash(RAIN, 14, 18, calm, 1, 0xfff6dc),
      flash(OLD_LENGTH, 10, 1, calm),
    ],
  };
};

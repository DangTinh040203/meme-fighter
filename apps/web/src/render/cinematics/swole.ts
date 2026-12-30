import { INK, backdrop, billow, burst, debris, flash, say, whip, wind } from './brushes.ts';
import { noise, outCubic, smooth, span, spring, sum, sway } from './engine.ts';
import type { Actor, Cast, Layer, Scene, Shot, Track } from './engine.ts';

/** "PLANET BONK", phim của Swole Doge. Sáu mốc này là sáu nhịp mất máu: phải khớp với `hits` của super trong packages/sim/src/characters/dogeForm.ts. */
export const SWOLE_HITS = { quake: 60, upper: 108, tornado: 168, bonk: 300, core: 392, land: 498 } as const;
export const SWOLE_LENGTH = 580;
const { quake, upper, tornado, bonk, core, land } = SWOLE_HITS;
/** dậm đất, cuốn lên trời, vung gậy ngoài vũ trụ, đối thủ thành thiên thạch, hành tinh vỡ đôi, đứng gồng trên đống tro */
const RISE = 124,
  BAT = 212,
  FLY = 312,
  PLANET = 382,
  ASH = 470,
  FLOOR = 312;

const bars = (from: number, to: number, slow = 1): Layer => ({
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
const WHIRL = ['whirl_1', 'whirl_2', 'whirl_3', 'whirl_4', 'whirl_5', 'whirl_6'] as const;
const whirling = (from: number, to: number, each: number): (readonly [number, string])[] =>
  Array.from({ length: Math.ceil((to - from) / each) }, (_, i) => [from + i * each, WHIRL[i % 6]!] as const);

export const swoleScene = ({ foe, calm }: Cast): Scene => {
  const k = foe === 'doge' || foe === 'oiia' ? 1 : 0.84;
  const me = (more: Partial<Actor> & Pick<Actor, 'pictures'>): Actor => ({
    kind: 'actor',
    id: 'me',
    who: 'me',
    pivot: 'feet',
    scale: 1.6,
    ...more,
  });
  const victim = (more: Partial<Actor> & Pick<Actor, 'pictures'>): Actor => ({
    kind: 'actor',
    id: 'foe',
    who: 'foe',
    pivot: 'middle',
    flip: true,
    scale: 1.4 * k,
    ...more,
  });
  const fire = (
    id: string,
    art: 'erupt' | 'slam',
    from: number,
    x: number,
    y: number,
    scale: number,
    more: Partial<Layer> = {},
  ): Layer =>
    ({
      kind: 'fx',
      id,
      art,
      from,
      to: from + 46,
      x,
      y,
      scale: [
        [from, scale * 0.7],
        [from + 46, scale * 1.1, 'out'],
      ],
      ...more,
    }) as Layer;

  // 1. Đất nứt ra dung nham. Một cú dậm hất đối thủ lên, một cú móc tống thẳng lên trời
  const ground: Shot = {
    from: 0,
    to: RISE,
    cam: {
      x: [
        [0, 336],
        [upper, 316],
        [RISE, 330],
      ],
      y: [
        [0, 196],
        [upper, 200],
        [RISE, 150, 'in'],
      ],
      zoom: [
        [0, 1.05],
        [upper, 1.26],
        [RISE, 1.18],
      ],
    },
    layers: [
      backdrop('scene-d3lava'),
      fire('spout0', 'erupt', quake + 4, 118, FLOOR - 6, 2, { near: 0.8 }),
      fire('spout1', 'erupt', quake + 10, 540, FLOOR - 2, 2.4, { near: 0.8 }),
      victim({
        pictures: [
          [0, 'hurt'],
          [quake, 'fall'],
          [quake + 26, 'dizzy'],
          [upper, 'hurt_1'],
        ],
        x: sum(
          [
            [0, 436],
            [quake, 430],
            [upper, 352],
            [RISE, 366],
          ],
          sway(1.4, 19),
        ),
        y: [
          [0, FLOOR - 62],
          [quake, FLOOR - 62],
          [quake + 24, FLOOR - 168, 'out'],
          [upper, FLOOR - 132, 'in'],
          [RISE, -160, 'in'],
        ],
        angle: [
          [quake, 0],
          [upper, -200],
          [RISE, -330, 'line'],
        ],
      }),
      fire('stomp', 'slam', quake, 250, FLOOR + 10, 2),
      me({
        pictures: [
          [0, 'stance'],
          [16, 'flex'],
          [36, 'stomp_1'],
          [quake, 'slam_0'],
          [quake + 26, 'bowl_1'],
          [upper - 3, 'upper'],
        ],
        x: sum(
          [
            [0, 226],
            [quake, 236],
            [upper - 8, 244],
            [upper, 288],
          ],
          sway(1, 31),
        ),
        y: sum((f) => FLOOR - 70 * Math.sin(Math.PI * span(f, 34, quake)), sway(0.6, 23)),
        angle: sum(sway(1, 37), spring(quake, 2, 20, 10)),
        sy: sum(1, spring(quake, -0.05, 18, 8)),
      }),
      ...billow({ from: quake, x: 260, y: FLOOR + 8, n: 7, gap: 2, wide: 240, size: 1.3, life: 40 }),
      burst('burnhit', upper, 24, 352, FLOOR - 128, 0.7, 1.7),
      bars(0, RISE, 14),
    ],
  };

  // 2. Vòi rồng lửa xuyên qua tầng mây, Swole Doge xoay tít kéo đối thủ lên theo
  const swirl = (f: number): number => (f - RISE) * 0.16;
  const rise: Shot = {
    from: RISE,
    to: BAT,
    cam: {
      x: sum(320, sway(6, 150)),
      y: [
        [RISE, 216],
        [BAT, 160],
      ],
      zoom: [
        [RISE, 1.22],
        [BAT, 1.04],
      ],
    },
    layers: [
      backdrop('scene-d3strato', {
        width: 860,
        y: [
          [RISE, 150],
          [BAT, 214, 'line'],
        ],
      }),
      { kind: 'paint', id: 'air', near: 0, draw: (g, f) => wind(g, f, -1.57, 20, 0xffd9b0, calm ? 0.06 : 0.16) },
      { kind: 'fx', id: 'tornado', art: 'twister', each: 4, x: 320, y: 372, scale: sum(2.5, sway(0.08, 41)) },
      victim({
        pictures: [
          [RISE, 'fall'],
          [RISE + 40, 'dizzy'],
          [tornado, 'hurt_2'],
        ],
        x: (f) => 320 + 92 * Math.cos(swirl(f)),
        y: (f) => 148 - 20 * span(f, RISE, BAT) + 22 * Math.sin(swirl(f)),
        scale: (f) => (1.2 + 0.16 * Math.sin(swirl(f))) * k,
        angle: (f) => (f - RISE) * 5,
      }),
      me({
        pivot: 'middle',
        pictures: whirling(RISE, BAT, 5),
        x: sum(320, sway(5, 47)),
        y: sum(
          [
            [RISE, 420],
            [RISE + 30, 232, 'out'],
            [BAT, 214],
          ],
          sway(3, 33),
        ),
        angle: sway(3, 43),
        scale: 1.45,
      }),
      { kind: 'fx', id: 'veil', art: 'twister', each: 4, phase: 3, x: 320, y: 380, scale: sum(2.5, sway(0.08, 37)), alpha: 0.35 },
      burst('burnhit', tornado, 26, 320 + 92 * Math.cos(swirl(tornado)), 138 + 22 * Math.sin(swirl(tornado)), 0.7, 2.2),
      bars(RISE, BAT),
    ],
  };

  // 3. Trước mặt mặt trăng: chỉ gậy lên trời, gồng hết sức rồi vung một phát
  const bat: Shot = {
    from: BAT,
    to: FLY,
    cam: {
      x: [
        [BAT, 300],
        [bonk, 326],
        [FLY, 332],
      ],
      y: 184,
      zoom: [
        [BAT, 1],
        [bonk, 1.3],
        [FLY, 1.26],
      ],
    },
    layers: [
      backdrop('scene-d3moon', { near: 0.35 }),
      {
        kind: 'fx',
        id: 'glow',
        art: 'rays',
        each: 9,
        from: BAT + 34,
        to: bonk,
        x: 196,
        y: 150,
        near: 0.9,
        angle: (f) => f * 0.8,
        scale: (f) => 0.4 + 0.8 * smooth(span(f, BAT + 34, bonk)),
        alpha: (f) => 0.6 * span(f, BAT + 34, BAT + 60),
      },
      victim({
        pictures: [
          [BAT, 'dizzy'],
          [bonk - 26, 'hurt'],
          [bonk, 'hurt_1'],
        ],
        x: sum(
          [
            [BAT, 470],
            [bonk, 398],
            [FLY, 640, 'in'],
          ],
          sway(2, 29),
        ),
        y: sum(
          [
            [BAT, 90],
            [bonk, 196],
            [FLY, 150, 'in'],
          ],
          sway(3, 37),
        ),
        angle: [
          [BAT, -160],
          [bonk, 0],
          [FLY, 130, 'line'],
        ],
        scale: 1.25 * k,
      }),
      me({
        pictures: [
          [BAT, 'call'],
          [BAT + 44, 'megaUp'],
          [bonk - 2, 'megaHit'],
        ],
        x: sum(
          [
            [BAT, 190],
            [bonk - 10, 176],
            [bonk, 204, 'in'],
            [FLY, 214],
          ],
          sway(1.5, 41),
        ),
        y: sum(FLOOR - 14, sway(3, 53)),
        angle: sum(
          [
            [BAT + 44, 0],
            [bonk - 10, -13],
            [bonk, 8, 'in'],
            [FLY, 10],
          ],
          sway(0.8, 23),
        ),
        scale: 1.7,
      }),
      burst('burnhit', bonk, 22, 396, 194, 0.9, 2.2),
      bars(BAT, FLY),
      say('B O N K', bonk + 1, FLY + 1, 470, 92, 58, '#ffd35a', { slam: true, tilt: 6 }),
    ],
  };

  // 4. Đối thủ cháy như thiên thạch, lao chéo xuống
  const fly: Shot = {
    from: FLY,
    to: PLANET,
    cam: {
      x: [
        [FLY, 290],
        [PLANET, 350],
      ],
      y: [
        [FLY, 160],
        [PLANET, 200],
      ],
      zoom: [
        [FLY, 1.05],
        [PLANET, 1.22],
      ],
    },
    layers: [
      backdrop('scene-d3strato', {
        width: 900,
        angle: 5,
        y: [
          [FLY, 214],
          [PLANET, 158, 'line'],
        ],
      }),
      { kind: 'paint', id: 'air', near: 0, draw: (g, f) => wind(g, f, 0.72, 24, 0xffc58a, calm ? 0.08 : 0.24) },
      {
        kind: 'fx',
        id: 'ball',
        art: 'fireball',
        each: 4,
        x: sum(
          [
            [FLY, 80],
            [FLY + 30, 276, 'out'],
            [PLANET, 430, 'in'],
          ],
          sway(1.6, 13),
        ),
        y: sum(
          [
            [FLY, -10],
            [FLY + 30, 146, 'out'],
            [PLANET, 270, 'in'],
          ],
          sway(1.6, 17),
        ),
        scale: [
          [FLY, 2.6],
          [PLANET, 3.8],
        ],
      },
      victim({ pictures: [[FLY, 'fall']], on: 'ball', x: 17, y: 17, scale: 0.3 * k, angle: (f) => (f - FLY) * 4 }),
      bars(FLY, PLANET),
    ],
  };

  // 5. Hành tinh vỡ làm đôi, vòng lửa quét ngang trời
  const planet: Shot = {
    from: PLANET,
    to: ASH,
    cam: {
      x: 320,
      y: [
        [PLANET, 186],
        [ASH, 180],
      ],
      zoom: [
        [PLANET, 1.6],
        [ASH, 1.02],
      ],
    },
    layers: [
      backdrop('scene-d3planet', { near: 1, width: 740 }),
      {
        kind: 'fx',
        id: 'beams',
        art: 'glow',
        each: 9,
        from: core,
        x: 318,
        y: 182,
        angle: (f) => f * -0.6,
        scale: 1.5,
        alpha: (f) => 0.45 * (1 - smooth(span(f, core + 8, ASH))),
      },
      ...[0, 12].map((late): Layer => ({
        kind: 'fx',
        id: `halo${late}`,
        art: 'ring',
        from: core + late,
        to: core + late + 54,
        x: 318,
        y: 184,
        sy: 0.22,
        scale: [
          [core + late, 0.8],
          [core + late + 54, 9.5, 'out'],
        ],
      })),
      burst('burnhit', core, 44, 318, 182, 1.4, 5.2, { angle: (f) => f * 1.2 }),
      {
        kind: 'paint',
        id: 'rubble',
        draw: (g, f) =>
          debris(g, f, { from: core, x: 318, y: 184, n: 30, power: 5, colors: [INK, 0x8a4a2a, 0xffb45a], life: 82, pull: 0 }),
      },
      bars(PLANET, ASH),
      say('PLANET BONK', core + 12, ASH - 4, 320, 304, 46, '#ffb347', { slam: true, tilt: 0 }),
    ],
  };

  // 6. Tro bụi lắng xuống. Swole Doge gồng cho không ai xem
  const drift =
    (i: number): Track =>
    (f) =>
      ((60 + i * 97 + (f - ASH) * (0.5 + 0.4 * noise(i))) % 700) - 30;
  const ash: Shot = {
    from: ASH,
    to: SWOLE_LENGTH,
    cam: {
      x: [
        [ASH, 330],
        [SWOLE_LENGTH, 300],
      ],
      y: [
        [ASH, 188],
        [SWOLE_LENGTH, 180],
      ],
      zoom: [
        [ASH, 1.18],
        [SWOLE_LENGTH, 1.04],
      ],
    },
    layers: [
      backdrop('scene-d3lava'),
      victim({
        pictures: [
          [ASH, 'fall'],
          [land, 'lie'],
        ],
        x: [
          [ASH, 540],
          [land, 474],
          [land + 26, 462, 'out'],
        ],
        y: sum(
          [
            [ASH, -40],
            [land, FLOOR - 28, 'in'],
          ],
          spring(land, -12, 26, 10),
          sway(0.5, 37),
        ),
        angle: [
          [ASH, -240],
          [land, 0, 'line'],
        ],
      }),
      ...billow({ from: land, x: 474, y: FLOOR + 6, n: 6, gap: 2, wide: 120, size: 1, life: 40 }),
      me({
        pictures: [
          [ASH, 'stance'],
          [land + 6, 'win_2'],
          [land + 40, 'win_1'],
        ],
        x: sum(204, sway(0.8, 47)),
        y: sum(FLOOR, sway(0.6, 29)),
        angle: sway(1, 41),
        sy: sum(1, (f) => 0.02 * Math.sin(f * 0.13)),
      }),
      {
        kind: 'paint',
        id: 'embers',
        near: 0.8,
        draw: (g, f) => {
          for (let i = 0; i < 16; i++) {
            const x = (drift(i) as (f: number) => number)(f),
              y = 330 - ((i * 53 + (f - ASH) * (0.7 + noise(i + 30))) % 330);
            g.fillStyle(i % 3 ? 0xffa23c : 0xffe29a, 0.8 * outCubic(span(f, ASH, ASH + 12))).fillCircle(
              x,
              y,
              1.2 + 1.4 * noise(i + 60),
            );
          }
        },
      },
      bars(ASH, SWOLE_LENGTH),
      say('gains.', land + 44, SWOLE_LENGTH + 8, 204, 96, 28, '#ffe9b8', { tilt: 0 }),
    ],
  };

  return {
    length: SWOLE_LENGTH,
    shots: [ground, rise, bat, fly, planet, ash],
    quakes: [
      [quake, 7],
      [upper, 4],
      [tornado, 3],
      [bonk, 6],
      [core, 10],
      [land, 3],
    ],
    over: [
      flash(0, 1, 10, calm),
      flash(quake, 1, 8, calm, 0.35, 0xffd9a0),
      whip(RISE, 'y', [0x3a0d08, 0xd9541e, 0xffd9a0], calm),
      whip(BAT, 'y', [0x071233, 0x22407a, 0xd8e6ff], calm),
      flash(bonk, 1, 10, calm, 0.6, 0xffe2b0),
      whip(FLY, 'x', [0x5a1c0a, 0xf08a3c, 0xffe9c8], calm),
      flash(core, 6, 16, calm, 0.6, 0xffe0b0),
      flash(ASH, 10, 18, calm, 0.6, 0xffb070),
      flash(SWOLE_LENGTH, 10, 1, calm),
    ],
  };
};

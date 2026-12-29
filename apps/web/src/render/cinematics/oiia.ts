import { INK, backdrop, billow, burst, debris, flash, rays, say, whip, wind } from './brushes.ts';
import { noise, outCubic, smooth, span, spring, sum, sway } from './engine.ts';
import type { Actor, Cast, Layer, Scene, Shot, Track } from './engine.ts';

/** "EVERY CAT EVER". Sáu mốc này là sáu nhịp mất máu: phải khớp với `hits` của super trong packages/sim/src/characters/oiia.ts. */
export const HITS = { toss: 66, ram: 132, bonk: 156, pile: 180, boom: 342, land: 436 } as const;
export const LENGTH = 496;
const { toss, ram, bonk, pile, boom, land } = HITS;
const STORM = 78,
  ORBIT = 204,
  EYES = 262,
  DIVE = 294,
  FALL = 336,
  CRATER = 418,
  FLOOR = 312;
const TURN = Math.PI * 2;
/** Mèo quay tít: tám tấm ảnh xoay tròn, mỗi tấm `each` khung. */
const spinning = (from: number, to: number, each: number, first = 0): (readonly [number, string])[] =>
  Array.from({ length: Math.ceil((to - from) / each) }, (_, i) => [from + i * each, `spin_${(i + first) % 8}`] as const);
/** Hai dải đen trên dưới như phim, khép vào trong 8 khung. */
const bars = (from: number, to: number): Layer => ({
  kind: 'paint',
  id: `bars${from}`,
  near: 0,
  from,
  to,
  draw: (g, f) => {
    const h = 34 * outCubic(span(f, from, from + 8));
    g.fillStyle(0x000000, 1)
      .fillRect(-20, -20, 680, 20 + h)
      .fillRect(-20, 360 - h, 680, 40);
  },
});
const shade = (alpha: Track, color = 0x05081c): Layer => ({
  kind: 'paint',
  id: 'shade',
  near: 0,
  alpha,
  draw: (g) => void g.fillStyle(color, 1).fillRect(-20, -20, 680, 400),
});

export const oiiaScene = ({ foe, calm }: Cast): Scene => {
  /** người to thì vẽ nhỏ lại một chút cho vừa cơn bão */
  const k = foe === 'doge' || foe === 'oiia' ? 1 : 0.84;
  const me = (more: Partial<Actor> & Pick<Actor, 'pictures'>): Actor => ({ kind: 'actor', id: 'me', who: 'me', pivot: 'middle', scale: 1.5, ...more });
  const victim = (more: Partial<Actor> & Pick<Actor, 'pictures'>): Actor => ({
    kind: 'actor',
    id: 'foe',
    who: 'foe',
    pivot: 'middle',
    flip: true,
    scale: 1.5 * k,
    ...more,
  });

  // 1. Tối đèn. Mèo đứng xoay, càng lúc càng nhanh, mỗi vòng một chữ
  const oiia = ['O', 'I', 'I', 'A'].map((t, i) =>
    say(t, 10 + i * 12, toss + 6, 176 + i * 96, 84, 76, ['#7fe3ff', '#ffffff', '#ffe27a', '#ff8f7a'][i]!, { slam: true, tilt: i % 2 ? 7 : -7 }),
  );
  const start: Shot = {
    from: 0,
    to: STORM,
    cam: {
      x: [
        [0, 320],
        [toss, 330],
        [STORM, 360, 'in'],
      ],
      y: [
        [0, 200],
        [toss, 214],
        [STORM, 120, 'in'],
      ],
      zoom: [
        [0, 1.05],
        [toss, 1.3],
        [STORM, 1.1],
      ],
    },
    layers: [
      { kind: 'plate', id: 'stage', image: 'stage', width: 720, x: 320, y: 180 },
      shade([
        [0, 0],
        [16, 0.62],
      ]),
      { kind: 'fx', id: 'pull', art: 'gather', from: 14, to: toss, x: 262, y: 232, scale: 2.6, angle: (f) => f * 5 },
      victim({
        pictures: [
          [0, 'hurt'],
          [22, 'dizzy'],
          [toss, 'fall'],
        ],
        x: sum(
          [
            [0, 432],
            [toss - 4, 396],
            [STORM, 470, 'out'],
          ],
          sway(1.6, 15),
        ),
        y: [
          [0, FLOOR - 62],
          [toss, FLOOR - 66],
          [STORM, -90, 'in'],
        ],
        angle: [
          [0, 0],
          [toss, -14],
          [STORM, 160, 'line'],
        ],
      }),
      me({
        pivot: 'feet',
        pictures: [...spinning(0, 24, 4), ...spinning(24, 46, 3, 6), ...spinning(46, STORM, 2, 5)],
        x: sum(262, sway(2, 19)),
        y: sum(FLOOR, sway(1.5, 11)),
        angle: sway(4, 21),
      }),
      ...billow({ from: 20, x: 262, y: FLOOR + 6, n: 9, gap: 5, wide: 130, size: 1, life: 26 }),
      { kind: 'fx', id: 'orb', art: 'orb', each: 2, from: 40, to: toss + 4, x: 340, y: 236, angle: (f) => f * 9, scale: (f) => 0.2 + 1.1 * smooth(span(f, 40, toss)) },
      burst('gust', toss, 22, 380, 236, 1, 3.4),
      ...oiia,
    ],
  };

  // 2. Bão mèo: đối thủ quay như giẻ lau trong máy giặt, ba con mèo lần lượt húc vào
  const foeAt = (f: number): readonly [number, number] => [320 + 70 * Math.sin(f * 0.075), 186 + 26 * Math.sin(f * 0.11)];
  const orbiting = (i: number): Layer => {
    const w = 0.07 + 0.03 * noise(i + 40),
      p = (i / 7) * TURN,
      r = 170 + 110 * noise(i + 50),
      h = 70 + 200 * ((i * 0.37) % 1);
    return {
      kind: 'actor',
      id: `cat${i}`,
      who: 'me',
      pivot: 'middle',
      pictures: spinning(STORM, ORBIT, 3, i),
      x: (f) => 320 + r * Math.cos(f * w + p),
      y: (f) => h + 30 * Math.sin(f * w + p),
      scale: (f) => 0.8 + 0.34 * Math.sin(f * w + p),
      angle: (f) => 18 * Math.sin(f * 0.13 + i),
    };
  };
  const rammer = (at: number, side: 1 | -1, high: number): Actor => {
    const [x, y] = foeAt(at);
    return {
      kind: 'actor',
      id: `ram${at}`,
      who: 'me',
      pivot: 'middle',
      flip: side === -1,
      from: at - 18,
      to: at + 26,
      pictures: [[at - 18, 'sky_6'], ...spinning(at + 2, at + 26, 3)],
      x: [
        [at - 18, x - side * 480],
        [at, x - side * 46, 'line'],
        [at + 26, x - side * 420, 'out'],
      ],
      y: [
        [at - 18, y + high],
        [at, y, 'line'],
        [at + 26, y - 210, 'out'],
      ],
      scale: 1.7,
      angle: [
        [at - 18, side * high * -0.12],
        [at, side * high * -0.12],
        [at + 26, -side * 300, 'line'],
      ],
      trail: [2, 4],
    };
  };
  const storm: Shot = {
    from: STORM,
    to: ORBIT,
    cam: {
      x: sum(320, sway(16, 90)),
      y: [
        [STORM, 214],
        [ORBIT, 160, 'line'],
      ],
      zoom: [
        [STORM, 1.3],
        [STORM + 30, 1.06, 'out'],
        [pile, 1.16],
        [ORBIT, 1.4, 'in'],
      ],
      angle: sway(1.6, 70),
    },
    layers: [
      backdrop('scene-catstorm'),
      { kind: 'paint', id: 'air', near: 0, draw: (g, f) => wind(g, f, -0.12, 26, 0xbfeaff, calm ? 0.12 : 0.3) },
      ...[290, 210, 120].map(
        (y, i): Layer => ({ kind: 'fx', id: `ring${i}`, art: 'swirl', each: 3, phase: i, x: 320, y, sx: 1, sy: 0.3, scale: 2 + i * 0.7, alpha: 0.75, near: 0.7 }),
      ),
      ...[0, 1, 2, 3].map(orbiting),
      victim({
        pictures: [
          [STORM, 'fall'],
          [ram, 'hurt_1'],
          [bonk, 'dizzy'],
          [pile, 'hurt_2'],
        ],
        x: (f) => foeAt(f)[0],
        y: (f) => foeAt(f)[1],
        angle: (f) => (f - STORM) * 9,
      }),
      rammer(ram, 1, 60),
      rammer(bonk, -1, -50),
      rammer(pile, 1, -90),
      ...[4, 5, 6].map(orbiting),
      ...[ram, bonk, pile].map((at) => burst('gust', at, 20, ...foeAt(at), 0.8, 2.6)),
      say('OIIA', ram, ram + 22, 150, 96, 44, '#7fe3ff', { slam: true }),
      say('OIIA', bonk, bonk + 22, 494, 116, 52, '#ffe27a', { slam: true, tilt: 8 }),
      say('OIIAAA!!', pile, ORBIT - 2, 320, 88, 68, '#ffffff', { slam: true }),
    ],
  };

  // 3. Rìa vũ trụ: nhốt đối thủ trong quả cầu to bằng mặt trăng
  const orbit: Shot = {
    from: ORBIT,
    to: EYES,
    cam: {
      x: 320,
      y: [
        [ORBIT, 250],
        [EYES, 168],
      ],
      zoom: [
        [ORBIT, 1.6],
        [ORBIT + 34, 1.08, 'out'],
        [EYES, 1.02],
      ],
    },
    layers: [
      backdrop('scene-catorbit'),
      { kind: 'fx', id: 'moon', art: 'orb', each: 3, x: 321, y: 58, near: 0.4, angle: (f) => f * 2.4, scale: (f) => 3.9 + 0.2 * Math.sin(f * 0.3), alpha: 0.62 },
      victim({
        pictures: [
          [ORBIT, 'dizzy'],
          [ORBIT + 30, 'fall'],
        ],
        near: 0.4,
        x: (f) => 321 + 44 * Math.sin(f * 0.1),
        y: (f) => 70 + 22 * Math.cos(f * 0.13),
        angle: (f) => f * -8,
        scale: 0.62 * k,
      }),
      { kind: 'fx', id: 'pull', art: 'gather', from: ORBIT, to: EYES, x: 320, y: 196, scale: 3.4, angle: (f) => f * 5, alpha: 0.8 },
      ...[-1, 1].flatMap((side) =>
        [0, 1].map(
          (i): Layer =>
            me({
              id: `helper${side}${i}`,
              pictures: spinning(ORBIT, EYES, 3, i * 3),
              x: (f) => 320 + side * (120 + i * 100) + 6 * Math.sin(f * 0.11 + i),
              y: (f) => 262 + i * 22 + 7 * Math.sin(f * 0.16 + i * 2 + side),
              scale: 0.95 - i * 0.2,
            }),
        ),
      ),
      me({
        pictures: [
          [ORBIT, 'moon_0'],
          [ORBIT + 12, 'moon_1'],
        ],
        x: sum(320, sway(3, 23)),
        y: sum(258, sway(6, 37)),
        scale: 1.45,
        angle: sway(3, 17),
      }),
      bars(ORBIT, EYES),
    ],
  };

  // 4. Mắt mèo
  const eyes: Shot = {
    from: EYES,
    to: DIVE,
    cam: { x: 320, y: 180, zoom: 1 },
    layers: [
      backdrop('scene-cateyes', {
        near: 1,
        y: 190,
        scale: [
          [EYES, 1],
          [DIVE, 1.24, 'line'],
        ],
      }),
      ...([
        [232, 166],
        [414, 162],
      ] as const).map(([x, y], i) => burst('glint', EYES + 9 + i * 3, 16, x, y, 0.4, 2.6, { angle: (f) => f * 7, alpha: (f) => 1 - span(f, EYES + 14, EYES + 25) })),
      bars(EYES, DIVE),
      say('oiia.', EYES + 6, DIVE + 1, 320, 334, 26, '#ffffff', { tilt: 0 }),
    ],
  };

  // 5. Bổ xuống trái đất, đẩy cả mặt trăng đi trước
  const dive: Shot = {
    from: DIVE,
    to: FALL,
    cam: {
      x: 320,
      y: 180,
      zoom: [
        [DIVE, 1.25],
        [FALL, 1, 'both'],
      ],
      angle: sway(1.5, 13),
    },
    layers: [
      { kind: 'paint', id: 'sky', near: 0, draw: (g, f) => rays(g, 200, -60, f * 0.01, 0x071233, 0x0d2360, 18) },
      { kind: 'paint', id: 'rush', near: 0, draw: (g, f) => wind(g, f, 0.95, calm ? 20 : 62, 0xcff3ff, calm ? 0.2 : 0.65) },
      me({
        pictures: [[DIVE, 'sky_6']],
        x: sum(
          [
            [DIVE, 90],
            [DIVE + 14, 214, 'out'],
            [FALL, 300, 'in'],
          ],
          sway(2, 5),
        ),
        y: sum(
          [
            [DIVE, -60],
            [DIVE + 14, 84, 'out'],
            [FALL, 150, 'in'],
          ],
          sway(2, 7),
        ),
        angle: sum(62, sway(3, 9)),
        scale: 1.8,
        trail: [2, 4],
      }),
      {
        kind: 'fx',
        id: 'ball',
        art: 'orb',
        each: 2,
        x: [
          [DIVE, 230],
          [DIVE + 14, 372, 'out'],
          [FALL, 440, 'in'],
        ],
        y: [
          [DIVE, 60],
          [DIVE + 14, 226, 'out'],
          [FALL, 300, 'in'],
        ],
        angle: (f) => f * 13,
        scale: [
          [DIVE, 2],
          [FALL - 8, 3],
          [FALL, 7, 'in'],
        ],
      },
      victim({ pictures: [[DIVE, 'fall']], on: 'ball', scale: 0.3 * k, alpha: 1, x: sway(3, 11), y: sway(3, 8), angle: sway(20, 9) }),
    ],
  };

  // 6. Nuốt cả thành phố, rồi đối thủ bay thẳng vào ống kính
  const blast: Shot = {
    from: FALL,
    to: CRATER,
    cam: {
      x: 320,
      y: [
        [FALL, 210],
        [CRATER, 186],
      ],
      zoom: [
        [FALL, 1.9],
        [boom, 2],
        [boom + 26, 1.12, 'out'],
        [CRATER, 1],
      ],
    },
    layers: [
      backdrop('scene-catboom', { near: 1, width: 720 }),
      { kind: 'fx', id: 'beams', art: 'glow', each: 4, from: boom, x: 320, y: 214, angle: (f) => f * 1.2, scale: 1.7, alpha: (f) => 0.55 * (1 - span(f, boom + 30, CRATER)) },
      burst('gust', boom, 34, 320, 206, 1.2, 6.5, { angle: (f) => f * 6 }),
      burst('gust', boom + 12, 40, 320, 206, 1, 7.5, { angle: (f) => -f * 5 }),
      { kind: 'fx', id: 'shock', art: 'ring', from: boom, to: boom + 40, x: 320, y: 226, sy: 0.32, scale: [[boom, 0.6], [boom + 40, 9, 'out']] },
      {
        kind: 'paint',
        id: 'rubble',
        draw: (g, f) => debris(g, f, { from: boom, x: 320, y: 226, n: 34, power: 9, colors: [INK, 0x27437a, 0x9fe6ff], life: 60, pull: 0.12 }),
      },
      victim({
        from: boom + 22,
        pictures: [
          [boom + 22, 'fall'],
          [CRATER - 14, 'hurt_2'],
        ],
        x: [
          [boom + 22, 330],
          [CRATER - 14, 300, 'in'],
          [CRATER, 304],
        ],
        y: [
          [boom + 22, 196],
          [CRATER - 26, 60],
          [CRATER - 14, 176],
          [CRATER, 206],
        ],
        angle: [
          [boom + 22, 0],
          [CRATER - 14, 740, 'line'],
          [CRATER, 746],
        ],
        scale: [
          [boom + 22, 0.12],
          [CRATER - 14, 4.2 * k, 'in'],
          [CRATER, 4.1 * k],
        ],
      }),
      { kind: 'fx', id: 'pane', art: 'pane', near: 0, from: CRATER - 14, x: 320, y: 180, scale: 1.7 },
      say('EVERY. CAT. EVER.', boom + 4, CRATER - 16, 320, 78, 44, '#bff1ff', { slam: true }),
    ],
  };

  // 7. Hố bom. Sáu chục con mèo ngồi nhìn
  const crater: Shot = {
    from: CRATER,
    to: LENGTH,
    cam: {
      x: [
        [CRATER, 330],
        [LENGTH, 312],
      ],
      y: 184,
      zoom: [
        [CRATER, 1.2],
        [LENGTH, 1.04],
      ],
    },
    layers: [
      backdrop('scene-catcrater'),
      victim({
        pictures: [
          [CRATER, 'fall'],
          [land, 'lie'],
        ],
        x: [
          [CRATER, 470],
          [land, 420, 'line'],
          [land + 14, 410, 'out'],
        ],
        y: sum(
          [
            [CRATER, -120],
            [land, FLOOR - 16, 'in'],
          ],
          spring(land, -16, 16, 6),
          sway(0.5, 24),
        ),
        angle: [
          [CRATER, -330],
          [land, 0, 'line'],
        ],
      }),
      burst('ground', land, 22, 420, FLOOR + 6, 1, 3),
      ...billow({ from: land, x: 420, y: FLOOR + 8, n: 7, gap: 0.8, wide: 150, size: 1.1, life: 28 }),
      me({
        pivot: 'feet',
        from: land - 4,
        pictures: [...spinning(land - 4, land + 22, 3), [land + 24, 'win_5'], [land + 38, 'win_6'], [land + 48, 'win_7']],
        x: sum(214, sway(1.5, 31)),
        y: sum(
          [
            [land - 4, -40],
            [land + 24, FLOOR, 'out'],
          ],
          sway(0.8, 19),
        ),
        angle: sway(2, 27),
      }),
      ...billow({ from: land + 20, x: 214, y: FLOOR + 6, n: 4, gap: 1, wide: 60, size: 0.7, life: 20 }),
      say('o i i a i o.', land + 26, LENGTH + 8, 214, 122, 28, '#ffe9b8'),
      bars(CRATER, LENGTH),
    ],
  };

  return {
    length: LENGTH,
    shots: [start, storm, orbit, eyes, dive, blast, crater],
    quakes: [
      [toss, 11],
      [ram, 9],
      [bonk, 9],
      [pile, 12],
      [boom, 22],
      [CRATER - 14, 9],
      [land, 10],
    ],
    over: [
      flash(0, 1, 9, calm),
      flash(toss, 2, 8, calm, 0.8, 0xc9f2ff),
      whip(STORM, 'y', [0x0b1f4a, 0x2f7fd6, 0xc9f2ff], calm),
      ...[ram, bonk, pile].map((at) => flash(at, 1, 6, calm, 0.45, 0xc9f2ff)),
      whip(ORBIT, 'y', [0x050b24, 0x1d4fa0, 0xd8f6ff], calm),
      flash(EYES, 1, 5, calm, 0.7, 0x7fd8ff),
      whip(DIVE, 'x', [0x071233, 0x1d4fa0, 0xffffff], calm),
      flash(boom, 7, 20, calm),
      flash(CRATER - 14, 1, 5, calm, 0.5),
      flash(CRATER, 3, 12, calm, 1, 0xffe9d2),
      flash(land, 1, 6, calm, 0.35),
      flash(LENGTH, 7, 1, calm),
    ],
  };
};

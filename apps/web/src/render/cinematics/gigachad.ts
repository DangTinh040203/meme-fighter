import { backdrop, billow, burst, flash, say, wind } from './brushes.ts';
import { outCubic, smooth, span, spring, sum, sway } from './engine.ts';
import type { Actor, Cast, Layer, Scene, Shot, Track } from './engine.ts';

/** "GIGACHAD MODE". Một cú búng tay, một khoảng im lặng, rồi cả dãy núi lẫn mặt trăng tách đôi. Ba mốc mất máu này phải khớp với `hits` của super trong packages/sim/src/characters/gigachad.ts. */
export const HITS = { flick: 366, split: 440, land: 548 } as const;
export const LENGTH = 600;
const { flick, split, land } = HITS;
const TEMPLE = 78,
  JAW = 204,
  PLAIN = 300,
  MOON = 402,
  DAWN = 498,
  FLOOR = 312;
/** đầu ngón tay chạm trán ở đâu trong đoạn búng tay */
const TOUCH = { x: 330, y: 176 } as const;

/** Hai dải đen trên dưới như phim, khép vào chậm rãi. */
const bars = (from: number, long = 24): Layer => ({
  kind: 'paint',
  id: 'bars',
  near: 0,
  draw: (g, f) => {
    const h = 32 * outCubic(span(f, from, from + long));
    g.fillStyle(0x000000, 1)
      .fillRect(-20, -20, 680, 20 + h)
      .fillRect(-20, 360 - h, 680, 40);
  },
});
const shade = (alpha: Track): Layer => ({
  kind: 'paint',
  id: 'shade',
  near: 0,
  alpha,
  draw: (g) => void g.fillStyle(0x000000, 1).fillRect(-20, -20, 680, 400),
});

export const gigachadScene = ({ foe, calm }: Cast): Scene => {
  /** ba người thấp hơn Gigachad thì vẽ to lên một chút, để ngón tay chạm đúng trán */
  const k = foe === 'gigachad' ? 1 : foe === 'locksmith' ? 1.04 : 1.12;
  const me = (more: Partial<Actor> & Pick<Actor, 'pictures'>): Actor => ({ kind: 'actor', id: 'me', who: 'me', pivot: 'feet', scale: 1.5, ...more });
  const victim = (more: Partial<Actor> & Pick<Actor, 'pictures'>): Actor => ({ kind: 'actor', id: 'foe', who: 'foe', pivot: 'feet', flip: true, scale: 1.5 * k, ...more });
  /** thở: người phồng lên xẹp xuống rất nhẹ */
  const breath = (period: number, phase = 0): Track => sum(1, sway(0.012, period, phase));
  /** chuyển đoạn êm: tối dần rồi sáng dần */
  const dip = (at: number): Layer => flash(at, 12, 20, false, 1, 0x000000);

  // 1. Đèn sàn đấu tắt dần, màu bay mất. Gigachad khoanh tay, không vội
  const hush: Shot = {
    from: 0,
    to: TEMPLE,
    cam: {
      x: 320,
      y: [
        [0, 196],
        [TEMPLE, 212],
      ],
      zoom: [
        [0, 1.04],
        [TEMPLE, 1.22],
      ],
    },
    layers: [
      { kind: 'plate', id: 'stage', image: 'stage', width: 720, x: 320, y: 180 },
      shade([
        [0, 0],
        [34, 0.8],
      ]),
      victim({
        pictures: [
          [0, 'hurt'],
          [26, 'dizzy'],
        ],
        x: sum(438, sway(1.2, 34)),
        y: FLOOR,
        angle: sway(2, 41),
      }),
      { kind: 'fx', id: 'aura', art: 'marbleAura', each: 7, from: 18, x: 214, y: FLOOR + 4, scale: 1.7, alpha: (f) => 0.8 * smooth(span(f, 18, 50)) },
      me({
        pictures: [
          [0, 'sigma_0'],
          [10, 'sigma_1'],
        ],
        x: 214,
        y: FLOOR,
        sy: breath(46),
        angle: sway(0.5, 60),
      }),
      bars(4),
    ],
  };

  // 2. Đền đá trong bão: máy quay ngước chậm từ hai người bé xíu lên bức tượng khổng lồ
  const temple: Shot = {
    from: TEMPLE,
    to: JAW,
    cam: {
      x: 320,
      y: [
        [TEMPLE, 262],
        [TEMPLE + 26, 250],
        [JAW, 118],
      ],
      zoom: [
        [TEMPLE, 1.5],
        [JAW, 1.3],
      ],
    },
    layers: [
      backdrop('scene-g3temple', { near: 0.8, width: 700 }),
      { kind: 'fx', id: 'halo', art: 'glow', each: 9, x: 320, y: 70, near: 0.8, scale: 0.9, angle: (f) => f * 0.15, alpha: (f) => 0.16 + 0.22 * smooth(span(f, 140, 176)) },
      { kind: 'paint', id: 'rain', near: 0, draw: (g, f) => wind(g, f, 1.5, calm ? 6 : 13, 0xffffff, 0.13) },
      victim({
        pictures: [[TEMPLE, 'dizzy']],
        x: sum(372, sway(0.8, 34)),
        y: 330,
        scale: 0.5 * k,
        angle: sway(2, 41),
      }),
      me({ pictures: [[TEMPLE, 'sigma_1']], x: 268, y: 330, scale: 0.5, sy: breath(46), angle: sway(0.5, 60) }),
      bars(-99),
    ],
  };

  // 3. Quai hàm. Một tia sáng chạy dọc mép rồi loé đúng một lần
  const jaw: Shot = {
    from: JAW,
    to: PLAIN,
    cam: { x: 320, y: 180, zoom: 1 },
    layers: [
      backdrop('scene-g3jaw', {
        near: 1,
        width: 660,
        x: [
          [JAW, 340],
          [PLAIN, 318, 'line'],
        ],
        y: [
          [JAW, 142],
          [PLAIN, 106, 'line'],
        ],
        scale: [
          [JAW, 1.1],
          [PLAIN, 1.34, 'line'],
        ],
      }),
      // giọt vàng ở cằm loé lên
      burst('glint', 252, 36, 8, 151, 0.2, 2.6, { on: 'scene-g3jaw', angle: (f) => (f - 252) * 2.4, alpha: (f) => 1 - span(f, 268, 287) }),
      say('mewing.', 238, PLAIN - 8, 320, 336, 22, '#ffffff', { tilt: 0 }),
      bars(-99),
    ],
  };

  // 4. Mặt gương đen trắng. Một ngón tay, rất chậm. Chạm một cái. Im lặng
  const plain: Shot = {
    from: PLAIN,
    to: MOON,
    cam: {
      x: [
        [PLAIN, 320],
        [MOON, 330],
      ],
      y: [
        [PLAIN, 196],
        [flick, 190],
        [MOON, 186],
      ],
      zoom: [
        [PLAIN, 1.05],
        [flick, 1.42],
        [MOON, 1.5],
      ],
    },
    layers: [
      backdrop('scene-g3plain'),
      victim({
        pictures: [
          [PLAIN, 'dizzy'],
          [flick, 'hurt'],
        ],
        x: sum(386, sway(0.7, 34), spring(flick, 5, 14, 9)),
        y: FLOOR,
        angle: sum(sway(1.4, 41), [
          [flick, 0],
          [MOON, 5],
        ]),
      }),
      me({
        pictures: [
          [PLAIN, 'tap_0'],
          [328, 'finger_2'],
          [flick - 1, 'tap_2'],
        ],
        x: [
          [PLAIN, 238],
          [340, 246],
        ],
        y: FLOOR,
        sy: breath(46),
        angle: sway(0.4, 60),
      }),
      { kind: 'fx', id: 'pull', art: 'gravity', each: 5, from: 332, to: flick, ...TOUCH, angle: (f) => f * 3, scale: [[332, 0.9], [flick, 0.08, 'in']], alpha: (f) => 0.8 * smooth(span(f, 332, 346)) },
      burst('glint', flick, 24, TOUCH.x, TOUCH.y, 0.4, 2.2, { angle: (f) => (f - flick) * 3 }),
      { kind: 'fx', id: 'hush', art: 'hoop', from: flick, to: MOON, ...TOUCH, scale: [[flick, 0.2], [MOON, 5.5, 'line']], alpha: (f) => 0.7 * (1 - span(f, flick, MOON)) },
      bars(-99),
    ],
  };

  // 5. Rất xa: một chấm sáng bay vào mặt trăng, một nhịp không có gì, rồi tất cả tách đôi
  const moon: Shot = {
    from: MOON,
    to: DAWN,
    cam: {
      x: 320,
      y: [
        [MOON, 200],
        [DAWN, 176],
      ],
      zoom: [
        [MOON, 1.16],
        [split, 1.24],
        [DAWN, 1.02],
      ],
    },
    layers: [
      backdrop('scene-g3moon', { near: 1, width: 700 }),
      victim({
        pivot: 'middle',
        to: split,
        pictures: [[MOON, 'fall']],
        x: [
          [MOON, 236],
          [split - 6, 322, 'out'],
        ],
        y: [
          [MOON, 320],
          [split - 6, 128, 'out'],
        ],
        angle: (f) => (f - MOON) * 11,
        scale: [
          [MOON, 1.5 * k],
          [split - 6, 0.05, 'out'],
        ],
      }),
      backdrop('scene-g3split', { near: 1, width: 700, from: split, alpha: (f) => span(f, split, split + 5) }),
      { kind: 'fx', id: 'blast', art: 'flick', from: split, to: split + 50, x: 320, y: 134, scale: [[split, 0.7], [split + 50, 3.1, 'out']] },
      ...billow({ from: split + 8, x: 320, y: 262, n: 6, gap: 2, wide: 300, size: 2.4, life: 60 }),
      say('flick.', split + 24, DAWN - 6, 320, 336, 22, '#ffffff', { tilt: 0 }),
      bars(-99),
    ],
  };

  // 6. Bình minh. Màu trở lại, anh đi bộ vào nắng, không ngoái đầu
  const walk = Array.from({ length: Math.ceil((LENGTH - DAWN) / 13) }, (_, i) => [DAWN + i * 13, `away_${i % 4}`] as const);
  const dawn: Shot = {
    from: DAWN,
    to: LENGTH,
    cam: {
      x: 320,
      y: [
        [DAWN, 204],
        [LENGTH, 184],
      ],
      zoom: [
        [DAWN, 1.2],
        [LENGTH, 1.04],
      ],
    },
    layers: [
      backdrop('scene-g3dawn', { near: 0.8, width: 700 }),
      { kind: 'fx', id: 'sun', art: 'glow', each: 9, x: 320, y: 150, near: 0.8, scale: 1.1, angle: (f) => f * 0.2, alpha: 0.32 },
      me({
        pictures: walk,
        x: sum(320, sway(1.6, 26)),
        y: sum(
          [
            [DAWN, 318],
            [LENGTH, 268, 'line'],
          ],
          sway(1, 13),
        ),
        scale: [
          [DAWN, 1.5],
          [LENGTH, 0.92, 'line'],
        ],
      }),
      victim({
        pivot: 'middle',
        from: land - 22,
        pictures: [
          [land - 22, 'fall'],
          [land, 'lie'],
        ],
        x: [
          [land - 22, 560],
          [land, 484, 'line'],
          [land + 16, 474, 'out'],
        ],
        y: sum(
          [
            [land - 22, -90],
            [land, 312, 'in'],
          ],
          spring(land, -12, 16, 6),
          sway(0.5, 24),
        ),
        angle: [
          [land - 22, -300],
          [land, 0, 'line'],
        ],
        scale: 1.4 * k,
      }),
      ...billow({ from: land, x: 480, y: 330, n: 4, gap: 1.5, wide: 90, size: 1, life: 34 }),
      say('stay humble.', land + 8, LENGTH + 8, 320, 336, 22, '#ffe9b8', { tilt: 0 }),
      bars(-99),
    ],
  };

  return {
    length: LENGTH,
    shots: [hush, temple, jaw, plain, moon, dawn],
    quakes: [
      [flick, 1.5],
      [split, 6],
      [land, 3],
    ],
    greyUntil: DAWN,
    over: [
      dip(TEMPLE),
      flash(156, 10, 34, calm, 0.22),
      dip(JAW),
      dip(PLAIN),
      dip(MOON),
      flash(split, 5, 34, calm, 0.85),
      flash(DAWN, 16, 34, calm, 1, 0xfff3d8),
      flash(LENGTH, 12, 1, calm),
    ],
  };
};

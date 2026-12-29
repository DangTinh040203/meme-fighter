import type { CharacterId } from '@meme/sim';
import { INK, billow, burst, debris, flash, mixColor, points, rays, say, whip } from './brushes.ts';
import type { Point } from './brushes.ts';
import { arc, lerp, noise, outCubic, read, smooth, span, spring, sum, sway } from './engine.ts';
import type { Actor, Cast, Key, Layer, Pen, Scene, Shot } from './engine.ts';

/** "SAFE CRACKER": coi đối thủ là một cái két. Năm mốc này là năm nhịp mất máu: phải khớp với `hits` của super trong packages/sim/src/characters/locksmith.ts. */
export const HITS = { slap: 90, one: 170, two: 250, pop: 330, drop: 420 } as const;
export const LENGTH = 480;
const { slap, one, two, pop, drop } = HITS;
const NEAR = 60,
  SPIN = 136,
  WASH = 212,
  PRY = 292,
  ALARM = 376,
  BLAST = drop + 16, // két nổ
  LAND = BLAST + 16, // tiếp đất, đeo kính
  FLOOR = 306;

interface Victim {
  /** nhân thêm vào cỡ để ai cũng cao gần bằng nhau */
  k: number;
  /** nửa chiều cao lúc đứng, px logic */
  half: number;
  idle: string;
  /** đứng trên đất mà lo sốt vó */
  uneasy: string;
  hurt: string;
  panic: string;
  dizzy: string;
  tumble: readonly [string, string, string];
  lie: string;
}
/** Tên ảnh của từng người khi bị đem ra mở khoá. */
const VICTIMS: Readonly<Record<CharacterId, Victim>> = {
  doge: {
    k: 1.1,
    half: 40,
    idle: 'idle',
    uneasy: 'hurt',
    hurt: 'hurt_2',
    panic: 'panic',
    dizzy: 'dizzy',
    tumble: ['fly_1', 'fly_3', 'fly_5'],
    lie: 'lie',
  },
  gigachad: {
    k: 0.92,
    half: 48,
    idle: 'stance',
    uneasy: 'guard',
    hurt: 'hurt_2',
    panic: 'fall',
    dizzy: 'dizzy',
    tumble: ['fly_1', 'fly_3', 'fly_4'],
    lie: 'lie',
  },
  locksmith: {
    k: 1,
    half: 43,
    idle: 'stance',
    uneasy: 'panic',
    hurt: 'hurt_2',
    panic: 'panic',
    dizzy: 'dizzy',
    tumble: ['fly_1', 'fly_3', 'fly_4'],
    lie: 'ko',
  },
  oiia: {
    k: 1,
    half: 43,
    idle: 'stance',
    uneasy: 'hurt',
    hurt: 'hurt_2',
    panic: 'panic',
    dizzy: 'dizzy',
    tumble: ['fly', 'fly_3', 'fall'],
    lie: 'lie',
  },
};

const GOLD = 0xffd23f,
  STEEL = 0xaab4c4;
/** Hầm két: tường toàn ngăn khoá, cánh cửa tròn khổng lồ tâm (x, 142). Có tranh `scene-vault` thì thay hai lớp này bằng một `backdrop`. */
const vault = (x = 320): Layer[] => [
  {
    kind: 'paint',
    id: 'wall',
    near: 0.6,
    draw: (g, f) => {
      g.fillStyle(0x172033, 1).fillRect(-200, -160, 1040, 620);
      for (let i = 0; i < 17; i++)
        for (let j = 0; j < 11; j++) {
          const a = -196 + i * 61,
            b = -156 + j * 41;
          g.fillStyle(mixColor(0x212d45, 0x2b3a58, noise(i * 13 + j)), 1).fillRect(a, b, 56, 36);
          g.fillStyle(0x3d4f73, 1).fillRect(a, b, 56, 2);
          g.fillStyle(0x0f1624, 1).fillCircle(a + 46, b + 19, 2.4);
        }
      const y = 142;
      g.fillStyle(0x0b101b, 1).fillCircle(x, y, 150);
      g.fillStyle(0x56637b, 1).fillCircle(x, y, 142);
      g.fillStyle(0x7d8aa1, 1).fillCircle(x, y, 134);
      g.fillStyle(0x4b576e, 1).fillCircle(x, y, 108);
      g.fillStyle(0x69768e, 1).fillCircle(x, y, 102);
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        g.fillStyle(0x3a4559, 1).fillCircle(x + Math.cos(a) * 121, y + Math.sin(a) * 121 + 1.5, 7);
        g.fillStyle(STEEL, 1).fillCircle(x + Math.cos(a) * 121, y + Math.sin(a) * 121, 5.4);
      }
      // tay quay ba chấu xoay rất chậm
      for (let i = 0; i < 6; i++) {
        const a = f * 0.006 + (i * Math.PI) / 3,
          tip: Point = [x + Math.cos(a) * 62, y + Math.sin(a) * 62];
        g.lineStyle(13, INK, 1).lineBetween(x, y, ...tip);
        g.lineStyle(8, 0xc08b32, 1).lineBetween(x, y, ...tip);
        g.fillStyle(INK, 1).fillCircle(...tip, 9);
        g.fillStyle(0xe5b04c, 1).fillCircle(...tip, 6.4);
      }
      g.fillStyle(INK, 1).fillCircle(x, y, 22);
      g.fillStyle(0xe5b04c, 1).fillCircle(x, y, 18);
      g.fillStyle(0xffe3a1, 1).fillCircle(x - 5, y - 6, 5);
    },
  },
  {
    kind: 'paint',
    id: 'floor',
    draw: (g) => {
      const top = FLOOR - 24;
      g.fillStyle(0x0b101b, 1).fillRect(-240, top - 5, 1120, 300);
      g.fillStyle(0x2a3550, 1).fillRect(-240, top, 1120, 300);
      g.fillStyle(0x3d4d70, 1).fillRect(-240, top, 1120, 4);
      for (let i = -9; i <= 9; i++) g.lineStyle(1.6, 0x1b243a, 1).lineBetween(320 + i * 62, top + 4, 320 + i * 170, 480);
      for (const y of [20, 52, 104]) g.lineStyle(1.6, 0x1b243a, 1).lineBetween(-240, top + y, 880, top + y);
    },
  },
];
/** Núm xoay bạc bán kính `r`, vạch đỏ chỉ lên trên. */
const dial = (g: Pen, r: number, marks = 24): void => {
  g.fillStyle(INK, 1).fillCircle(0, 0, r * 1.1);
  g.fillStyle(0x7b869a, 1).fillCircle(0, 0, r * 1.02);
  g.fillStyle(0xdde3ec, 1).fillCircle(0, 0, r * 0.94);
  for (let i = 0; i < marks; i++) {
    const a = (i / marks) * Math.PI * 2,
      c = Math.cos(a),
      s = Math.sin(a),
      from = i % 4 ? 0.8 : 0.7;
    g.lineStyle(r * (i % 4 ? 0.025 : 0.05), INK, 1).lineBetween(c * r * from, s * r * from, c * r * 0.9, s * r * 0.9);
  }
  g.fillStyle(INK, 1).fillCircle(0, 0, r * 0.6);
  g.fillStyle(0x59657a, 1).fillCircle(0, 0, r * 0.55);
  g.fillStyle(0xb9c2d0, 1).fillCircle(0, 0, r * 0.46);
  g.fillStyle(INK, 1).fillRect(-r * 0.13, -r * 0.5, r * 0.26, r);
  g.fillStyle(0xf2f5f9, 1).fillRect(-r * 0.08, -r * 0.45, r * 0.16, r * 0.9);
  g.fillStyle(0xe0393e, 1).fillTriangle(0, -r * 0.98, -r * 0.12, -r * 0.7, r * 0.12, -r * 0.7);
};
const SAFE = { w: 150, h: 158 } as const;
/** Két đen, gốc ở giữa đáy. `gape` 0..1: khe cửa hé ra, ánh vàng lọt qua. */
const strongbox = (g: Pen, gape: number): void => {
  const { w, h } = SAFE,
    l = -w / 2;
  g.fillStyle(INK, 1).fillRect(l - 4, -h - 4, w + 8, h + 8);
  for (const x of [l + 8, -l - 34]) g.fillRect(x, 0, 26, 12);
  g.fillStyle(0x2b303c, 1).fillRect(l, -h, w, h);
  g.fillStyle(0x454c5d, 1).fillRect(l, -h, w, 7);
  g.fillStyle(0x1d212b, 1).fillRect(-l - 14, -h, 14, h);
  g.fillStyle(gape > 0 ? mixColor(INK, 0xfff0a0, gape * 2) : INK, 1).fillRect(l + 9, -h + 15, w - 32, h - 27);
  const a = l + 12 + gape * 13; // bản lề ở bên phải: khe hở ở bên trái
  g.fillStyle(0x363c4b, 1).fillRect(a, -h + 18, -l - 26 - a, h - 33);
  g.fillStyle(0x525a6e, 1).fillRect(a, -h + 18, -l - 26 - a, 4);
  for (const y of [-h + 34, -46]) {
    g.fillStyle(INK, 1).fillRect(-l - 32, y, 13, 22);
    g.fillStyle(0x8f9aad, 1).fillRect(-l - 30, y + 2, 9, 18);
  }
};
/** Cánh cửa két bay rời ra, gốc ở giữa cánh. */
const door = (g: Pen): void => {
  g.fillStyle(INK, 1).fillRect(-56, -66, 112, 132);
  g.fillStyle(0x363c4b, 1).fillRect(-52, -62, 104, 124);
  g.fillStyle(0x525a6e, 1).fillRect(-52, -62, 104, 5);
  g.fillStyle(INK, 1).fillRect(28, -18, 12, 48);
  g.fillStyle(0xe0393e, 1).fillRect(30, -16, 8, 44);
  dial(g, 22);
};
/** Xu tung toé từ một chỗ ở khung `from`, dùng ảnh đồng xu có sẵn. */
const fountain = (from: number, x: number, y: number, n: number, power: number): Layer[] =>
  Array.from({ length: n }, (_, i): Layer => {
    const vx = (noise(i + 700) - 0.5) * power,
      vy = power * (0.45 + noise(i + 720) * 0.5),
      t = (f: number) => Math.max(0, f - from);
    return {
      kind: 'fx',
      id: `coin${from} ${i}`,
      art: 'coin',
      from,
      x: (f) => x + vx * t(f),
      y: (f) => y - vy * t(f) + 0.24 * t(f) ** 2,
      scale: 0.8 + noise(i + 740) * 0.8,
      sx: (f) => Math.cos(t(f) * (0.16 + noise(i) * 0.1)),
      angle: (f) => t(f) * (i % 2 ? 4 : -4),
    };
  });
/** Mưa xu rơi đều khắp màn hình. */
const rain = (n: number): Layer[] =>
  Array.from({ length: n }, (_, i): Layer => ({
    kind: 'fx',
    id: `rain${i}`,
    art: 'coin',
    near: 0.8,
    x: 20 + ((i * 97) % 600),
    y: (f) => -300 * noise(i + 60) - 30 + (f - LAND + 10) * (7 + 4 * noise(i + 80)),
    from: LAND - 10,
    scale: 0.7 + noise(i + 40) * 0.7,
    sx: (f) => Math.cos(f * (0.14 + noise(i) * 0.1)),
  }));
/** nhịp tim: hai tiếng thịch mỗi 22 khung, 0..1 */
const heart = (f: number): number => {
  const t = (((f - slap) % 22) + 22) % 22,
    thump = (at: number) => Math.exp(-(((t - at) / 1.6) ** 2));
  return thump(5) + 0.6 * thump(10);
};
/** Ba bóng đèn trên đầu màn hình: mỗi nấc khoá mở là một đèn xanh. */
const lamps: Layer = {
  kind: 'paint',
  id: 'lamps',
  near: 0,
  from: SPIN,
  to: ALARM,
  draw: (g, f) => {
    const y = 26 - 60 * (1 - outCubic(span(f, SPIN, SPIN + 12))) - 60 * span(f, ALARM - 12, ALARM);
    g.fillStyle(INK, 1).fillRect(252, y - 18, 136, 36);
    g.fillStyle(0x343c4d, 1).fillRect(255, y - 15, 130, 30);
    [one, two, pop].forEach((at, i) => {
      const x = 280 + i * 40,
        lit = f >= at,
        glow = lit ? 1 - span(f, at, at + 20) : 0;
      if (lit) g.fillStyle(0x7dff8a, 0.3 + 0.4 * glow).fillCircle(x, y, 13 + 9 * glow);
      g.fillStyle(INK, 1).fillCircle(x, y, 11);
      g.fillStyle(lit ? 0x4be36a : 0x7a1f28, 1).fillCircle(x, y, 8.4);
      g.fillStyle(0xffffff, lit ? 0.9 : 0.35).fillCircle(x - 2.6, y - 3, 2.4);
    });
  },
};

export const locksmithScene = ({ foe, calm }: Cast): Scene => {
  const v = VICTIMS[foe],
    size = 1.65 * v.k,
    onFloor = FLOOR - v.half * size;
  const victim = (more: Partial<Actor> & Pick<Actor, 'pictures'>): Actor => ({
    kind: 'actor',
    id: 'foe',
    who: 'foe',
    pivot: 'middle',
    flip: true,
    scale: size,
    ...more,
  });
  /** núm xoay dán trên bụng nạn nhân */
  const belly = (from: number): Layer => ({
    kind: 'paint',
    id: 'dial',
    on: 'foe',
    from,
    y: 5,
    scale: 1 / v.k,
    draw: (g) => dial(g, 12, 12),
  });

  // 1. Ba giờ sáng: rón rén vào hầm két, đèn pin quét trúng một "cái két" biết thở
  const FOUND = 38,
    aim: Key[] = [
      [0, -0.5],
      [14, 0.22],
      [26, -0.34],
      [FOUND, 0],
      [NEAR, -0.02],
    ];
  const sneak: Shot = {
    from: 0,
    to: NEAR,
    cam: {
      x: [
        [0, 290],
        [FOUND, 326],
        [NEAR, 344],
      ],
      y: [
        [0, 186],
        [NEAR, 200],
      ],
      zoom: [
        [0, 1.04],
        [FOUND, 1.14],
        [NEAR, 1.34],
      ],
    },
    layers: [
      ...vault(),
      victim({
        x: sum(462, sway(0.8, 34)),
        y: sum(onFloor, sway(1, 30)),
        sy: sum(1, sway(0.012, 30)),
        pictures: [
          [0, v.idle],
          [FOUND + 8, v.uneasy],
        ],
      }),
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'feet',
        scale: 1.7,
        x: [
          [0, 10],
          [FOUND, 206],
          [NEAR, 240],
        ],
        // mỗi bước nhón cao một cái
        y: (f) => FLOOR - 9 * Math.abs(Math.sin((f / 14) * Math.PI)) * (1 - span(f, FOUND, FOUND + 8)),
        angle: sum(-3, sway(4, 28)),
        sy: sum(1, sway(0.015, 22)),
        pictures: [...Array.from({ length: 6 }, (_, i) => [i * 7, i % 2 ? 'sneak_0' : 'cine_7'] as const), [FOUND + 4, 'stance']],
      },
      {
        kind: 'paint',
        id: 'torch', // ngoài luồng đèn pin thì tối om
        draw: (g, f, at) => {
          const me = at('me'),
            x = me.x + 34,
            y = me.y - 70,
            a = read(aim, f),
            far = (turn: number): Point => [x + Math.cos(a + turn) * 1100, y + Math.sin(a + turn) * 1100],
            up = far(-0.23),
            down = far(0.23);
          g.fillStyle(0x04060c, 0.74);
          g.fillPoints(points([[x, y], up, [up[0], -900], [-600, -900], [-600, y]]), true);
          g.fillPoints(points([[x, y], down, [down[0], 1300], [-600, 1300], [-600, y]]), true);
          g.fillStyle(0xfff2b0, 0.2).fillPoints(points([[x, y], up, down]), true);
          g.fillStyle(0xfffbe0, 0.16).fillPoints(points([[x, y], far(-0.12), far(0.12)]), true);
          g.fillStyle(0xffffff, 0.9).fillCircle(x, y, 5);
        },
      },
      say('3:00 AM', 2, 30, 128, 70, 34, '#ffffff', { font: 'block', tilt: 0 }),
      say('*tippy toe tippy toe*', 8, 36, 196, 318, 18, '#9fb4dd'),
      say('?', FOUND + 4, NEAR + 2, 522, 100, 46, '#ffe27a', { slam: true, tilt: 10 }),
      say('ooh. a talking safe.', FOUND + 2, NEAR + 4, 196, 90, 23, '#ffe27a'),
    ],
  };

  // 2. Dập núm xoay vào bụng, rồi áp ống nghe: thình thịch, tích, tích
  const EAR = slap + 16;
  const install: Shot = {
    from: NEAR,
    to: SPIN,
    cam: {
      x: [
        [NEAR, 330],
        [slap, 352],
        [EAR, 372],
        [SPIN, 388],
      ],
      y: [
        [NEAR, 186],
        [slap, 200],
        [SPIN, 222],
      ],
      zoom: [
        [NEAR, 1.06],
        [slap, 1.18],
        [slap + 6, 1.34, 'out'],
        [EAR + 6, 1.42],
        [SPIN, 1.58],
      ],
    },
    layers: [
      ...vault(),
      victim({
        x: sum(
          [
            [slap, 436],
            [slap + 6, 456, 'out'],
            [EAR, 440],
          ],
          sway(0.7, 27),
        ),
        y: sum(onFloor, sway(0.8, 24)),
        angle: sum(spring(slap, 9, 14, 8), sway(1.5, 40)),
        sx: (f) => 1 + 0.05 * heart(f) * span(f, EAR, EAR + 6),
        sy: sum(1, spring(slap, -0.1, 10, 6)),
        pictures: [
          [0, v.uneasy],
          [slap, v.hurt],
          [slap + 14, v.uneasy],
        ],
      }),
      belly(slap),
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'feet',
        scale: 1.7,
        x: sum(
          [
            [NEAR, 240],
            [slap - 10, 214],
            [slap, 356, 'in'],
            [EAR, 340],
            [SPIN, 344],
          ],
          sway(0.6, 25),
        ),
        y: sum(FLOOR, arc(slap - 9, slap, 22)),
        angle: [
          [NEAR, 0],
          [slap - 10, -13],
          [slap, 9, 'in'],
          [EAR, 0],
        ],
        sy: sum(1, spring(slap, -0.07, 11, 6), sway(0.012, 24)),
        pictures: [
          [0, 'stance'],
          [NEAR + 8, 'punch_4'],
          [slap - 5, 'punch_6'],
          [slap + 9, 'punch_7'],
          [EAR, 'dial_0'],
          [EAR + 8, 'dial_1'],
        ],
        trail: [2, 4],
      },
      {
        kind: 'paint',
        id: 'fresh', // núm xoay giơ cao rồi giáng xuống
        to: slap,
        x: [
          [NEAR, 206],
          [slap - 10, 176],
          [slap, 436, 'in'],
        ],
        y: [
          [NEAR, 190],
          [slap - 10, 146],
          [slap, onFloor + 5 * size, 'in'],
        ],
        angle: [
          [NEAR, 0],
          [slap, 380, 'in'],
        ],
        scale: [
          [NEAR, 0.3],
          [NEAR + 12, 2.4, 'back'],
          [slap - 8, 2.4],
          [slap, 1.65, 'in'],
        ],
        draw: (g) => dial(g, 12, 12),
      },
      burst('explosion', slap, 22, 442, onFloor + 6, 0.4, 1.3),
      burst('ring', slap, 24, 442, onFloor + 6, 0.5, 3.4),
      burst('hit', slap, 16, 442, onFloor, 0.8, 2),
      burst('speed', slap - 7, 12, 372, onFloor, 1, 2),
      ...billow({ from: slap, x: 440, y: FLOOR + 4, n: 5, gap: 1, wide: 90, size: 0.9, life: 24 }),
      {
        kind: 'paint',
        id: 'steth',
        from: EAR,
        alpha: (f) => span(f, EAR, EAR + 4),
        draw: (g, f, at) => {
          const a = at('me'),
            b = at('foe'),
            t = outCubic(span(f, EAR + 1, EAR + 11)),
            x = a.x + 14,
            y = a.y - 82,
            tx = lerp(x, b.x - 6, t),
            ty = lerp(y, b.y + 6 * size, t);
          const tube = Array.from({ length: 13 }, (_, i): Point => [
            lerp(x, tx, i / 12),
            lerp(y, ty, i / 12) + Math.sin((i / 12) * Math.PI) * (22 + 3 * heart(f)),
          ]);
          g.lineStyle(6, INK, 1).strokePoints(points(tube));
          g.lineStyle(3, 0x6d7a92, 1).strokePoints(points(tube));
          g.fillStyle(INK, 1).fillCircle(tx, ty, 9);
          g.fillStyle(0xe6ebf2, 1).fillCircle(tx, ty, 6.4);
          for (const k of [0, 9]) {
            const u = ((f + k) % 22) / 22; // vòng sóng âm toả ra từ chỗ nghe
            g.lineStyle(2, 0xffffff, 0.8 * (1 - u) * t).strokeCircle(tx, ty, 10 + 34 * u);
          }
        },
      },
      {
        kind: 'paint',
        id: 'pulse', // điện tâm đồ chạy dưới đáy màn hình
        near: 0,
        from: EAR,
        draw: (g, f) => {
          const rise = 60 * (1 - outCubic(span(f, EAR, EAR + 10)));
          g.fillStyle(0x04140c, 0.86).fillRect(-10, 316 + rise, 660, 60);
          const line = Array.from({ length: 129 }, (_, i): Point => {
            const u = f - (640 - i * 5) / 9; // vạch bên phải là hiện tại
            return [i * 5, 344 + rise - 20 * heart(u) + 9 * heart(u - 2)];
          });
          g.lineStyle(6, 0x37ff88, 0.25).strokePoints(points(line));
          g.lineStyle(2.4, 0x7dffb0, 1).strokePoints(points(line));
        },
      },
      say('CLANG!', slap, slap + 20, 452, 88, 50, '#ffe27a', { font: 'block', slam: true, tilt: 6 }),
      say('you are a safe now', slap + 14, SPIN - 6, 168, 78, 24, '#ffffff'),
      say('tick', EAR + 6, EAR + 20, 520, 122, 24, '#8dffb8', { tilt: 8 }),
      say('tick', EAR + 15, SPIN + 1, 562, 160, 28, '#8dffb8', { tilt: -8 }),
    ],
  };

  // 3. Vặn nấc một: người quay theo núm
  const crank: Key[] = [
    [SPIN, 0],
    [SPIN + 8, -24],
    [SPIN + 15, 130, 'both'],
    [SPIN + 20, 112],
    [one, 1080, 'in'],
    [one + 14, 1092, 'out'],
    [WASH, 1104],
  ];
  const first: Shot = {
    from: SPIN,
    to: WASH,
    cam: {
      x: [
        [SPIN, 308],
        [WASH, 332],
      ],
      y: 180,
      zoom: [
        [SPIN, 1],
        [one, 1.08],
        [one + 5, 1.24, 'out'],
        [WASH, 1.1],
      ],
    },
    layers: [
      {
        kind: 'paint',
        id: 'rays',
        near: 0.4,
        draw: (g, f) => rays(g, 432, 180, f * 0.012, 0x131b30, mixColor(0x223056, 0x4a63a6, 1 - span(f, one, one + 24)), 16),
      },
      {
        kind: 'paint',
        id: 'giant', // núm khổng lồ sau lưng quay cùng nhịp
        near: 0.7,
        x: 432,
        y: 180,
        angle: sum(crank, spring(one, 9, 10, 8)),
        scale: (f) => 1 + 0.06 * Math.max(0, read(spring(one, 1, 12, 6), f)),
        alpha: 0.9,
        draw: (g) => dial(g, 158, 40),
      },
      {
        kind: 'fx',
        id: 'glow',
        art: 'glow',
        each: 16,
        x: 432,
        y: 180,
        from: one,
        scale: [
          [one, 0.6],
          [one + 12, 2.2, 'out'],
          [WASH, 2.5],
        ],
        alpha: [
          [one, 0.7],
          [WASH, 0.1],
        ],
      },
      victim({
        scale: 1.75 * v.k,
        x: sum(432, (f) => 7 * Math.sin((read(crank, f) * Math.PI) / 180), sway(1, 21)),
        y: sum(180, (f) => -7 * Math.cos((read(crank, f) * Math.PI) / 180), sway(1, 26)),
        angle: sum(crank, spring(one, 24, 10, 9), (f) => 5 * Math.sin((f - one) * 0.28) * span(f, one + 14, one + 24)),
        pictures: [
          [0, v.panic],
          [one, v.hurt],
          [one + 18, v.dizzy],
        ],
        trail: [1, 2],
      }),
      belly(0),
      {
        kind: 'paint',
        id: 'arrows', // vệt cong theo chiều vặn
        x: 432,
        y: 180,
        alpha: (f) => (calm ? 0.4 : 0.85) * span(f, SPIN + 20, one - 8) * (1 - span(f, one, one + 8)),
        draw: (g, f) => {
          for (let i = 0; i < 9; i++) {
            const r = 86 + noise(i + 20) * 96,
              a = noise(i) * 6.3 + f * 0.42,
              arcs = Array.from({ length: 9 }, (_, j): Point => [r * Math.cos(a + j * 0.09), r * Math.sin(a + j * 0.09)]);
            g.lineStyle(2 + noise(i + 4) * 3, 0xffffff, 0.8).strokePoints(points(arcs));
          }
        },
      },
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'feet',
        scale: 2.2,
        x: sum(158, sway(1.2, 22), spring(one, 10, 12, 7)),
        y: 330,
        angle: (f) => 6 * Math.sin((f - SPIN) * 0.38) * (1 - span(f, one, one + 6)),
        sy: sum(1, sway(0.02, 12), spring(one, -0.07, 11, 6)),
        pictures: [
          [0, 'dial_0'],
          [SPIN + 8, 'turn'],
          [SPIN + 15, 'dial_4'],
          [SPIN + 21, 'turn'],
          [SPIN + 27, 'dial_4'],
          [one, 'dial_5'],
          [one + 24, 'dial_3'],
        ],
        trail: [2],
      },
      burst('hit', one, 20, 432, 180, 1.4, 3.4),
      burst('ring', one, 26, 432, 180, 0.8, 6),
      burst('ring', one + 6, 26, 432, 180, 0.6, 4.6, { alpha: 0.6 }),
      {
        kind: 'paint',
        id: 'sparks',
        draw: (g, f) => debris(g, f, { from: one, x: 432, y: 180, n: 20, power: 8, colors: [GOLD, 0xffffff, STEEL], life: 32 }),
      },
      say('righty tighty...', SPIN + 3, one - 6, 150, 116, 25, '#ffffff'),
      say('AAAAAAAA', SPIN + 18, one, 470, 330, 30, '#ffb347', { tilt: 3 }),
      say('CLICK 1!', one, one + 32, 300, 104, 58, '#7dff8a', { font: 'block', slam: true, tilt: -5 }),
      say('the password was "password"', one + 14, WASH + 3, 396, 330, 22, '#ffe27a', { tilt: -2 }),
    ],
  };

  // 4. Nhét hẳn vào két rồi vặn tiếp. Ảnh X-quang: bên trong đang vắt khô
  const EYE = { x: 474, y: 188, r: 122 } as const,
    drum: Key[] = [
      [WASH, 0],
      [WASH + 12, 24],
      [two, 1500, 'in'],
      [two + 16, 1530, 'out'],
      [PRY, 1552],
    ],
    lap = (f: number) => (read(drum, f) * Math.PI) / 180 / 2,
    orbit = (f: number) => 26 * smooth(span(f, WASH + 6, WASH + 22)) * (1 - 0.7 * span(f, two + 6, two + 26));
  const second: Shot = {
    from: WASH,
    to: PRY,
    cam: {
      x: [
        [WASH, 300],
        [PRY, 336],
      ],
      y: [
        [WASH, 188],
        [PRY, 182],
      ],
      zoom: [
        [WASH, 1.02],
        [two, 1.09],
        [two + 5, 1.24, 'out'],
        [PRY, 1.08],
      ],
    },
    layers: [
      ...vault(150),
      {
        kind: 'paint',
        id: 'beam',
        draw: (g, f) => {
          const t = outCubic(span(f, WASH + 2, WASH + 14)),
            [x, y] = [232, 226];
          g.fillStyle(0x7fe3ff, 0.24 + 0.05 * Math.sin(f * 0.5)).fillTriangle(
            x,
            y,
            lerp(x, EYE.x - 20, t),
            lerp(y, EYE.y - EYE.r, t),
            lerp(x, EYE.x - 20, t),
            lerp(y, EYE.y + EYE.r, t),
          );
        },
      },
      {
        kind: 'paint',
        id: 'eye',
        x: EYE.x,
        y: EYE.y,
        scale: [
          [WASH, 0.1],
          [WASH + 14, 1, 'back'],
        ],
        angle: spring(two, 5, 9, 7),
        draw: (g, f) => {
          const { r } = EYE;
          g.fillStyle(INK, 1).fillCircle(0, 0, r + 13);
          g.fillStyle(0x8592a8, 1).fillCircle(0, 0, r + 9);
          g.fillStyle(0xc9d2df, 1).fillCircle(-2, -2, r + 4);
          g.fillStyle(INK, 1).fillCircle(0, 0, r);
          g.fillStyle(0x12365a, 1).fillCircle(0, 0, r - 3);
          for (let i = 0; i < 6; i++) {
            const a = lap(f) + (i * Math.PI) / 3; // gân lồng giặt
            g.lineStyle(9, 0x1c4d7d, 1).lineBetween(
              Math.cos(a) * 52,
              Math.sin(a) * 52,
              Math.cos(a) * (r - 8),
              Math.sin(a) * (r - 8),
            );
          }
        },
      },
      victim({
        on: 'eye',
        scale: 1.2 * v.k,
        x: sum((f) => orbit(f) * Math.cos(lap(f)), spring(two, 16, 9, 7), sway(0.8, 23)),
        y: sum((f) => orbit(f) * Math.sin(lap(f)), sway(1, 19)),
        angle: sum(drum, (f) => 9 * Math.sin((f - two) * 0.22) * span(f, two + 16, two + 26)),
        pictures: [
          [0, v.panic],
          [WASH + 14, v.tumble[0]],
          [WASH + 22, v.tumble[1]],
          [WASH + 30, v.tumble[2]],
          [two, v.hurt],
          [two + 18, v.dizzy],
        ],
        trail: [1, 2],
      }),
      {
        kind: 'paint',
        id: 'suds', // bọt xà phòng và vệt sáng trên mặt kính
        x: EYE.x,
        y: EYE.y,
        alpha: (f) => span(f, WASH + 10, WASH + 16),
        draw: (g, f) => {
          for (let i = 0; i < 20; i++) {
            const a = noise(i) * 6.3 + lap(f) * (0.5 + noise(i + 9) * 0.4),
              r = 44 + noise(i + 30) * 58,
              s = 4 + noise(i + 50) * 8;
            g.fillStyle(0xdff6ff, 0.55).fillCircle(Math.cos(a) * r, Math.sin(a) * r, s);
            g.fillStyle(0xffffff, 0.9).fillCircle(Math.cos(a) * r - s * 0.3, Math.sin(a) * r - s * 0.3, s * 0.3);
          }
          g.lineStyle(8, 0xffffff, 0.35).strokePoints(
            points(Array.from({ length: 12 }, (_, i): Point => [102 * Math.cos(3.4 + i * 0.09), 102 * Math.sin(3.4 + i * 0.09)])),
          );
        },
      },
      burst('pane', two, PRY - two, EYE.x + 22, EYE.y, 0.4, 0.74, { alpha: 0.6 }),
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'feet',
        scale: 2.1,
        x: sum(
          172,
          sway(1, 24),
          (f) => (calm ? 1 : 2.6) * Math.sin(f * 1.7) * span(f, WASH + 20, two) * (1 - span(f, two, two + 4)),
        ),
        y: 326,
        angle: sum(sway(0.8, 20), spring(two, -4, 12, 7)),
        sy: sum(1, sway(0.014, 18), spring(two, -0.06, 11, 6)),
        pictures: [
          [0, 'listen'],
          [WASH + 16, 'turn'],
          [two + 16, 'listen'],
        ],
      },
      burst('explosion', two, 22, EYE.x, EYE.y, 0.6, 2),
      burst('ring', two, 26, EYE.x, EYE.y, 0.8, 6.4),
      burst('ring', two, 22, 236, 232, 0.4, 2.4),
      burst('hit', two, 16, 236, 232, 0.6, 1.4),
      ...[0, 7].map((late) => burst('ground', two + late, 24, 190, 326, 1, 3.4)),
      say('X-RAY VIEW', WASH + 10, two - 2, EYE.x, 338, 17, '#9fe9ff', { font: 'block', tilt: 0 }),
      say('spin cycle: ON', WASH + 14, two - 2, 164, 104, 26, '#ffffff'),
      say('CLICK 2!', two, two + 32, 270, 100, 66, '#7dff8a', { font: 'block', slam: true, tilt: -5 }),
      say('do not tumble dry', two + 14, PRY + 3, 196, 342, 20, '#ffe27a', { tilt: -2 }),
    ],
  };

  // 5. Nấc ba kẹt: lấy chìa khoá vàng khổng lồ ra nạy
  const HEAVES = [PRY + 9, PRY + 20, PRY + 31] as const,
    strain = (f: number) => HEAVES.reduce((n, at) => n + span(f, at, at + 3) * Math.exp(-Math.max(0, f - at) / 6), 0),
    gape = (f: number) => HEAVES.reduce((n, at, i) => n + [0.16, 0.24, 0.3][i]! * outCubic(span(f, at, at + 5)), 0);
  const pry: Shot = {
    from: PRY,
    to: pop,
    cam: {
      x: [
        [PRY, 330],
        [pop, 372],
      ],
      y: [
        [PRY, 184],
        [pop, 212],
      ],
      zoom: [
        [PRY, 1.04],
        [pop - 4, 1.42],
        [pop, 1.6, 'in'],
      ],
    },
    layers: [
      ...vault(),
      {
        kind: 'fx',
        id: 'glow',
        art: 'glow',
        each: 16,
        x: 376,
        y: 226,
        scale: (f) => 0.3 + 1.3 * gape(f),
        angle: (f) => f * 0.9,
        alpha: gape,
      },
      {
        kind: 'paint',
        id: 'box',
        x: sum(446, (f) => (calm ? 0.6 : 2) * Math.sin(f * 1.9) * gape(f)),
        y: FLOOR,
        angle: (f) => 5 * strain(f),
        sy: (f) => 1 + 0.035 * strain(f),
        draw: (g, f) => strongbox(g, gape(f)),
      },
      {
        kind: 'paint',
        id: 'knob',
        on: 'box',
        x: (f) => -4 + 6 * gape(f),
        y: -88,
        angle: [
          [PRY, 0],
          [pop, 210],
        ],
        draw: (g) => dial(g, 25),
      },
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'feet',
        scale: 1.85,
        x: sum(
          [
            [PRY, 250],
            [HEAVES[0], 288, 'in'],
            [pop, 296],
          ],
          (f) => -7 * strain(f),
        ),
        y: FLOOR + 4,
        angle: sum((f) => -7 * strain(f), sway(1, 13)),
        sy: sum(1, (f) => -0.05 * strain(f), sway(0.01, 12)),
        pictures: [
          [0, 'key_4'],
          [HEAVES[0] - 4, 'key_5'],
          [HEAVES[0] + 5, 'key_6'],
          [HEAVES[1], 'key_7'],
          [HEAVES[1] + 6, 'key_6'],
          [HEAVES[2], 'key_7'],
        ],
        trail: [2],
      },
      ...HEAVES.flatMap((at, i) => [
        burst('hit', at, 13, 374, 232 - i * 12, 0.4, 0.9 + i * 0.25),
        burst('ground', at, 16, 300, FLOOR + 6, 0.5, 1.4 + i * 0.3),
      ]),
      {
        kind: 'paint',
        id: 'chips',
        draw: (g, f) => {
          for (const at of HEAVES)
            debris(g, f, { from: at, x: 374, y: 226, n: 8, power: 4, colors: [GOLD, 0xffffff, 0xff8a1f], life: 16 });
        },
      },
      say('*klunk*', HEAVES[0], HEAVES[1] - 1, 212, 88, 26, '#cfd8e8', { tilt: 5 }),
      say('NNNGH', HEAVES[1], HEAVES[2] - 1, 216, 88, 34, '#ffb347', { tilt: -6 }),
      say('NNNNGGGHH', HEAVES[2] - 1, pop + 2, 218, 88, 36, '#ff6a3c', { slam: true, tilt: 4 }),
      say('mmmph! wrong safe!', PRY + 14, pop, 488, 92, 20, '#ffffff', { tilt: 3 }),
    ],
  };

  // 6. Cửa bung: người phọt ra trong ánh vàng, bay chậm cho kịp nhìn
  const jackpot: Shot = {
    from: pop,
    to: ALARM,
    cam: {
      x: [
        [pop, 306],
        [ALARM, 344],
      ],
      y: 180,
      zoom: [
        [pop, 1.26],
        [pop + 14, 1.02, 'out'],
        [ALARM, 1.12],
      ],
    },
    layers: [
      {
        kind: 'paint',
        id: 'rays',
        near: 0.4,
        draw: (g, f) => rays(g, 236, 220, (f - pop) * 0.012, 0xb35f0c, 0xf0a020, 18),
      },
      {
        kind: 'fx',
        id: 'glow',
        art: 'glow',
        each: 16,
        x: 236,
        y: 216,
        scale: [
          [pop, 0.8],
          [pop + 14, 2.5, 'out'],
          [ALARM, 2.8],
        ],
        angle: (f) => (f - pop) * 0.7,
        alpha: 0.75,
      },
      {
        kind: 'paint',
        id: 'ledge',
        draw: (g) => {
          g.fillStyle(0x7a3d08, 1).fillRect(-240, FLOOR + 6, 1120, 200);
          g.fillStyle(0xffd873, 1).fillRect(-240, FLOOR + 6, 1120, 4);
        },
      },
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'feet',
        scale: 2.15,
        x: sum(196, sway(1, 22), spring(pop, -9, 14, 8)),
        y: FLOOR + 18,
        angle: sum(spring(pop, -5, 14, 8), sway(0.8, 26)),
        sy: sum(1, sway(0.014, 16)),
        pictures: [[0, 'open']],
      },
      burst('explosion', pop, 28, 236, 222, 0.8, 3),
      burst('ring', pop, 28, 236, 222, 0.6, 7),
      burst('ring', pop + 7, 28, 236, 222, 0.5, 5, { alpha: 0.6 }),
      ...fountain(pop, 236, 230, 26, 13),
      victim({
        x: sum(
          [
            [pop, 240],
            [pop + 16, 430, 'out'],
            [ALARM, 508],
          ],
          sway(1, 20),
        ),
        y: [
          [pop, 226],
          [pop + 16, 142, 'out'],
          [pop + 28, 134],
          [ALARM, 188],
        ],
        scale: [
          [pop, 0.7 * v.k],
          [pop + 16, 1.8 * v.k, 'out'],
          [ALARM, 1.95 * v.k],
        ],
        angle: [
          [pop, -200],
          [pop + 16, 60, 'out'],
          [ALARM, 210],
        ],
        pictures: [
          [0, v.tumble[0]],
          [pop + 14, v.panic],
          [pop + 32, v.tumble[1]],
        ],
        trail: [2, 4],
      }),
      {
        kind: 'paint',
        id: 'door', // cánh cửa bay thẳng vào ống kính
        from: pop,
        to: pop + 20,
        x: [
          [pop, 262],
          [pop + 20, 700, 'line'],
        ],
        y: [
          [pop, 214],
          [pop + 20, 470, 'in'],
        ],
        scale: [
          [pop, 0.8],
          [pop + 20, 5, 'in'],
        ],
        angle: [
          [pop, 0],
          [pop + 20, 250, 'line'],
        ],
        draw: door,
      },
      say('JACKPOT!!!', pop + 5, ALARM - 2, 214, 74, 52, '#ffffff', { font: 'block', slam: true, tilt: -3 }),
      say('contents: one (1) loser', pop + 20, ALARM + 3, 430, 326, 22, '#ffe27a', { tilt: -2 }),
    ],
  };

  // 7. Chuông báo động. Có người bỏ chạy lên trời, có cái bóng dưới chân to dần
  const UHOH = ALARM + 12,
    HOP = ALARM + 23,
    siren = (f: number) => (calm ? 0.5 : 0.5 + 0.5 * Math.sin((f - ALARM) * 0.34)),
    alert = (from: number, fade: Key[]): Layer => ({
      kind: 'paint',
      id: 'siren',
      near: 0,
      from,
      alpha: fade,
      draw: (g, f) => {
        g.fillStyle(0xff1f2d, 0.1 + 0.16 * siren(f)).fillRect(-20, -20, 680, 400);
        for (const [x, way] of [
          [96, 1],
          [544, -1],
        ] as const) {
          for (const half of [0, Math.PI]) {
            const a = way * (calm ? 0.6 : f * 0.13) + half;
            g.fillStyle(0xff5a4d, 0.26).fillTriangle(
              x,
              22,
              x + Math.cos(a - 0.2) * 760,
              22 + Math.sin(a - 0.2) * 760,
              x + Math.cos(a + 0.2) * 760,
              22 + Math.sin(a + 0.2) * 760,
            );
          }
          g.fillStyle(INK, 1).fillRect(x - 19, -4, 38, 14);
          g.fillStyle(INK, 1).fillCircle(x, 20, 17);
          g.fillStyle(mixColor(0xa01520, 0xff6a5a, siren(f)), 1).fillCircle(x, 20, 13);
          g.fillStyle(0xffffff, 0.8).fillCircle(x - 4, 16, 3.4);
        }
      },
    });
  const alarm: Shot = {
    from: ALARM,
    to: drop,
    cam: {
      x: [
        [ALARM, 300],
        [HOP, 318],
        [drop, 392],
      ],
      y: [
        [ALARM, 190],
        [drop, 200],
      ],
      zoom: [
        [ALARM, 1.04],
        [HOP, 1.1],
        [drop, 1.24],
      ],
    },
    layers: [
      ...vault(),
      {
        kind: 'paint',
        id: 'hoard', // đống xu dưới chân
        draw: (g) => {
          for (let i = 0; i < 46; i++) {
            const x = 344 + noise(i + 10) * 190,
              y = FLOOR + 12 - (1 - Math.abs(x - 439) / 95) * 20 * noise(i + 90);
            g.fillStyle(INK, 1).fillEllipse(x, y, 17, 9);
            g.fillStyle(i % 3 ? GOLD : 0xf0a020, 1).fillEllipse(x, y - 0.6, 13.6, 6);
          }
        },
      },
      {
        kind: 'paint',
        id: 'shadow',
        x: 440,
        y: FLOOR + 4,
        alpha: (f) => 0.65 * span(f, HOP + 2, drop),
        draw: (g, f) => {
          const t = span(f, HOP, drop);
          g.fillStyle(0x000000, 1).fillEllipse(0, 0, 40 + 170 * t, 10 + 26 * t);
        },
      },
      victim({
        x: sum(440, sway(2, 18), (f) => 1.6 * Math.sin(f * 1.6) * span(f, HOP + 4, drop - 6)),
        y: sum(onFloor, sway(1.4, 15)),
        angle: sway(5, 26),
        pictures: [
          [0, v.dizzy],
          [HOP + 4, v.panic],
        ],
      }),
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'feet',
        scale: 1.7,
        to: drop - 5,
        x: sum(
          [
            [HOP, 168],
            [drop - 4, 300, 'line'],
          ],
          (f) => 1.8 * Math.sin(f * 1.5) * span(f, UHOH, UHOH + 3) * (1 - span(f, HOP - 3, HOP)),
          sway(0.8, 19),
        ),
        y: [
          [HOP, FLOOR],
          [drop - 4, -190, 'in'],
        ],
        sy: sum(1, sway(0.02, 14), spring(HOP - 8, -0.08, 16, 8)),
        pictures: [
          [0, 'triumph'],
          [UHOH, 'panic'],
          [HOP, 'rise_2'],
        ],
        trail: [2, 4],
      },
      burst('ground', HOP, 18, 170, FLOOR + 4, 0.7, 2.2),
      {
        kind: 'actor',
        id: 'rider',
        who: 'me',
        pivot: 'feet',
        scale: 1.85,
        from: drop - 10,
        x: sum(440, sway(0.8, 11)),
        y: [
          [drop - 10, -40],
          [drop, FLOOR - 78, 'line'],
        ],
        angle: sway(3, 13),
        pictures: [[0, 'drop_2']],
        trail: [1, 2],
      },
      alert(ALARM, [
        [ALARM, 0],
        [ALARM + 5, 1],
      ]),
      say('WEEE', ALARM + 3, ALARM + 17, 116, 80, 34, '#ff8d85', { font: 'block', tilt: -8 }),
      say('OOOO', ALARM + 11, ALARM + 25, 214, 96, 34, '#ff8d85', { font: 'block', tilt: 8 }),
      say('not my alarm. gotta go.', UHOH + 3, HOP + 14, 176, 318, 21, '#ffffff', { tilt: -2 }),
      say('look up', HOP + 5, drop + 1, 540, 118, 30, '#ffe27a', { tilt: 6 }),
    ],
  };

  // 8. Két rơi trúng đầu, két nổ, đeo kính xoay chìa khoá
  const flat = foe === 'gigachad' ? 15 : 13;
  const crash: Shot = {
    from: drop,
    to: LENGTH,
    cam: {
      x: [
        [drop, 392],
        [BLAST, 360],
        [LENGTH, 306],
      ],
      y: [
        [drop, 204],
        [LENGTH, 190],
      ],
      zoom: [
        [drop, 1.34],
        [drop + 10, 1.14, 'out'],
        [BLAST, 1.1],
        [BLAST + 10, 1.03, 'out'],
        [LENGTH, 1.2],
      ],
    },
    layers: [
      ...vault(),
      burst('nuke', BLAST - 2, 46, 440, FLOOR + 6, 0.5, 0.78),
      {
        kind: 'fx',
        id: 'glow',
        art: 'glow',
        each: 16,
        from: BLAST,
        x: 200,
        y: 210,
        scale: [
          [BLAST, 0.6],
          [LAND + 6, 2],
          [LENGTH, 2.2],
        ],
        angle: (f) => f * 0.5,
        alpha: (f) => 0.45 * span(f, LAND - 4, LAND + 4),
      },
      burst('crack', drop, LENGTH - drop, 440, FLOOR + 8, 1.3, 2.4),
      victim({
        x: sum(440, sway(0.7, 15)),
        y: sum(FLOOR - flat * size + 8, arc(drop, drop + 9, 5), arc(BLAST, BLAST + 22, 70), (f) => 0.7 * Math.sin(f * 0.5)),
        angle: sum(
          [
            [BLAST, 0],
            [BLAST + 22, 360, 'line'],
          ],
          sway(0.8, 17),
        ),
        pictures: [[0, v.lie]],
      }),
      {
        kind: 'actor',
        id: 'rider',
        who: 'me',
        pivot: 'feet',
        scale: 1.85,
        to: BLAST + 2,
        x: sum(440, sway(1, 14), (f) => (calm ? 1 : 3) * Math.sin(f * 2.1) * span(f, drop + 8, BLAST)),
        y: sum(FLOOR - 12, arc(drop + 1, drop + 9, 12), sway(0.6, 9)),
        sy: sum(1, spring(drop, -0.12, 11, 6)),
        angle: sway(1.6, 10),
        pictures: [[0, 'drop_3']],
      },
      {
        kind: 'actor',
        id: 'me',
        who: 'me',
        pivot: 'middle',
        from: BLAST + 1,
        scale: 1.75,
        x: sum(
          [
            [BLAST, 420],
            [LAND, 196, 'line'],
          ],
          sway(0.8, 26),
        ),
        y: sum(
          [
            [BLAST, 190],
            [LAND, FLOOR - 73, 'line'],
          ],
          arc(BLAST, LAND, 96),
          sway(0.7, 22),
        ),
        angle: sum(
          [
            [BLAST, 0],
            [LAND, -360, 'line'],
          ],
          spring(LAND, 3, 12, 6),
        ),
        sy: sum(1, spring(LAND, -0.12, 10, 5)),
        pictures: [
          [0, 'jump_3'],
          [LAND - 3, 'cool'],
        ],
        trail: [2, 4],
      },
      {
        kind: 'fx',
        id: 'glint', // chìa khoá vàng loé sáng
        art: 'glint',
        on: 'me',
        x: 26,
        y: -20,
        from: LAND + 6,
        to: LAND + 24,
        scale: (f) => 1.1 * Math.sin(span(f, LAND + 6, LAND + 24) * Math.PI),
        angle: (f) => (f - LAND) * 6,
      },
      burst('explosion', drop, 24, 440, 244, 0.9, 2.6),
      burst('ring', drop, 26, 440, 260, 0.8, 6.6),
      burst('ground', drop, 26, 440, FLOOR + 6, 1.4, 5),
      burst('ground', drop + 6, 24, 440, FLOOR + 6, 1, 3.6),
      ...billow({ from: drop, x: 440, y: FLOOR + 8, n: 8, gap: 1, wide: 230, size: 1.4, life: 30 }),
      burst('explosion', BLAST - 3, 28, 440, 236, 1, 3.4),
      burst('ring', BLAST, 26, 440, 236, 0.8, 7),
      ...fountain(BLAST - 2, 440, 250, 18, 14),
      ...rain(20),
      {
        kind: 'paint',
        id: 'scrap',
        draw: (g, f) => {
          debris(g, f, {
            from: drop,
            x: 440,
            y: 290,
            n: 16,
            power: 7,
            colors: [0x56637b, 0x2a3550, 0x8592a8],
            life: 30,
            pull: 0.24,
          });
          debris(g, f, {
            from: BLAST,
            x: 440,
            y: 244,
            n: 30,
            power: 9,
            colors: [0x2b303c, INK, 0xe0393e, 0xdde3ec],
            life: 42,
            pull: 0.2,
          });
        },
      },
      burst('ground', LAND, 20, 196, FLOOR + 4, 0.8, 2.2),
      alert(drop, [
        [drop, 1],
        [BLAST, 0.8],
        [BLAST + 12, 0],
      ]),
      say('SAFE!', drop + 1, BLAST - 1, 236, 104, 66, '#ffffff', { font: 'block', slam: true, tilt: -5 }),
      say('ish.', BLAST, LAND + 1, 246, 100, 40, '#ffb347', { slam: true, tilt: 4 }),
      say('CASE CLOSED', LAND + 1, LENGTH + 8, 330, 84, 46, '#ffe27a', { font: 'block', slam: true, tilt: -3 }),
    ],
  };

  return {
    length: LENGTH,
    shots: [sneak, install, first, second, pry, jackpot, alarm, crash],
    quakes: [
      [slap, 9],
      [one, 9],
      [two, 11],
      ...HEAVES.map((at, i) => [at, 3 + i * 2] as const),
      [pop, 13],
      [drop, 18],
      [BLAST, 12],
    ],
    over: [
      lamps,
      flash(0, 1, 9, calm, 1, 0x000000),
      whip(NEAR, 'x', [0x101728, 0x3d4d70, 0xffe9a8], calm),
      flash(slap, 1, 6, calm, 0.5),
      whip(SPIN, 'x', [0x131b30, 0x4a63a6, 0xdde3ec], calm),
      flash(one, 1, 7, calm, 0.5),
      whip(WASH, 'y', [0x12365a, 0x1c4d7d, 0xc9f1ff], calm),
      flash(two, 1, 7, calm, 0.55),
      whip(PRY, 'x', [0x101728, 0x3d4d70, 0xe0393e], calm),
      flash(pop, 2, 8, calm, 0.9, 0xfff0b0),
      whip(ALARM, 'x', [0x8c1420, 0xe0393e, 0xffd23f], calm),
      flash(drop, 1, 6, calm, 0.9),
      flash(BLAST, 1, 7, calm, 0.5, 0xffe9b0),
      flash(LENGTH, 7, 1, calm),
    ],
  };
};

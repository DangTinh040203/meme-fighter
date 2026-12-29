import sheet from '../art/fx/sheet.json' with { type: 'json' };
import { frames } from '../render/moveFx.ts';
import type { MoveFx, MoveFxTable } from '../render/moveFx.ts';
const HIT = frames('hit', 5),
  DUST = frames('dust'),
  CRACK = frames('crack'),
  GROUND = frames('ground'),
  SPEED = frames('speed', 5),
  SLASH = frames('slash'),
  SCREAM = frames('bark'),
  AURA = frames('aura'),
  COIN = ['coin1', 'coin2', 'coin3', 'coin4'],
  STAR = ['gigachadStar2', 'gigachadStar1', 'gigachadStar2'];

/** Hình to được đóng vào ảnh đúng cỡ tấm gốc cho nhẹ, lúc vẽ mới phóng lên chừng này lần. */
export const ZOOM: Readonly<Record<string, number>> = {
  coinRain: 1.36,
  jackpot: 1.57,
  vaultPart: 1.43,
  bigLock: 1.22,
  inkStamp: 1.29,
  ruler: 1.215,
  scaffold: 1.22,
  wrecker: 1.36,
  fileWave: 1.5,
  tower: 2.16,
};
const zoomed = <T extends Partial<MoveFxTable>>(table: T): T =>
  Object.fromEntries(
    Object.entries(table).map(([move, list]) => [
      move,
      (list as readonly MoveFx[]).map((e) => {
        const z = ZOOM[e.sprites[0]!.replace(/\d+$/, '')];
        return z ? { ...e, scale: (e.scale ?? 1) * z, ...(e.scaleTo === undefined ? {} : { scaleTo: e.scaleTo * z }) } : e;
      }),
    ]),
  ) as unknown as T;

const pow = (at: number, x: number, y: number, scale = 1, shake = 0): MoveFx => ({
  at,
  frames: 14,
  sprites: HIT,
  x,
  y,
  scale,
  scaleTo: scale * 1.4,
  follow: true,
  shake,
});
const puff = (at: number, x: number, vx: number, scale = 0.8, y = 5): MoveFx => ({
  at,
  frames: 16,
  sprites: DUST,
  x,
  y,
  vx,
  vy: 0.4,
  scale,
  scaleTo: scale * 1.7,
  fade: true,
  behind: true,
});
const ring = (at: number, x: number, scale: number, shake = 0): MoveFx => ({
  at,
  frames: 15,
  sprites: GROUND,
  x,
  y: 3,
  scale: scale * 0.6,
  scaleTo: scale * 1.6,
  fade: true,
  shake,
});
const wave = (at: number, x: number, y: number, scale: number, shake = 0): MoveFx => ({
  at,
  frames: 14,
  sprites: frames('ring', 5),
  x,
  y,
  scale: scale * 0.4,
  scaleTo: scale * 1.5,
  fade: true,
  shake,
});
const crack = (at: number, x: number, scale = 1): MoveFx => ({
  at,
  frames: 24,
  sprites: CRACK,
  x,
  y: -2,
  scale,
  scaleTo: scale * 1.3,
  fade: true,
  behind: true,
});
const gleam = (at: number, x: number, y: number, scale = 0.7): MoveFx => ({
  at,
  frames: 12,
  sprites: STAR,
  x,
  y,
  scale,
  spin: 8,
  follow: true,
});
/** vệt chìa khoá vàng quét */
const swing = (at: number, x: number, y: number, scale: number, angle: number, vx = 1.5): MoveFx => ({
  at,
  frames: 11,
  sprites: SLASH,
  x,
  y,
  vx,
  scale: scale * 0.65,
  scaleTo: scale,
  angle,
  fade: true,
});
const rush = (at: number, x: number, y: number, frames = 10, angle = 0): MoveFx => ({
  at,
  frames,
  sprites: SPEED,
  x,
  y,
  angle,
  follow: true,
  behind: true,
  fade: true,
});
/** xu văng ra, vừa bay vừa lật */
const coin = (at: number, x: number, y: number, vx: number, vy: number, life = 20): MoveFx => ({
  at,
  frames: life,
  sprites: COIN,
  each: 2,
  x,
  y,
  vx,
  vy,
  scale: 0.7,
  fade: true,
});
const alarm = (at: number, x: number, y: number, vx: number, angle: number, scale: number): MoveFx => ({
  at,
  frames: 13,
  sprites: SCREAM,
  x,
  y,
  vx,
  angle,
  scale: scale * 0.6,
  scaleTo: scale * 1.5,
  fade: true,
});
/** Hình trong sheet chung; tấm nào chưa có thì bỏ qua. */
const art = (sprites: readonly string[], more: Omit<MoveFx, 'sprites'>): MoveFx[] =>
  sprites.every((s) => sheet.poses.includes(s)) ? [{ sprites, ...more }] : [];
/** cụm khói tím xám của kẻ trộm */
const smoke = (at: number, x: number, scale = 0.8, more: Partial<MoveFx> = {}): MoveFx[] =>
  art(frames('smoke'), {
    at,
    frames: 24,
    x,
    y: 0,
    scale: scale * 0.7,
    scaleTo: scale * 1.3,
    fade: true,
    ...more,
  });
/** bụi nhỏ ở bàn chân lúc rón rén */
const step = (at: number, x: number, scale = 0.7): MoveFx[] =>
  art(frames('step'), {
    at,
    frames: 14,
    x,
    y: 0,
    vx: -0.5,
    scale,
    fade: true,
    behind: true,
  });
/** vệt vàng lao vun vút */
const streak = (at: number, x: number, y: number, angle = 0, scale = 0.7): MoveFx[] =>
  art(frames('streak'), {
    at,
    frames: 12,
    x,
    y,
    angle,
    scale: scale * 0.8,
    scaleTo: scale * 1.2,
    follow: true,
    behind: true,
    fade: true,
  });
/** giấy bản vẽ bay tứ tung */
const sheetFly = (at: number, x: number, y: number, vx: number, vy: number, spin: number, scale = 0.9): MoveFx[] =>
  art(['paper1', 'paper2', 'paper3', 'paper2'], {
    at,
    frames: 34,
    each: 4,
    x,
    y,
    vx,
    vy,
    spin,
    scale,
    scaleTo: scale * 0.8,
    fade: true,
  });

/* Hình riêng của Safecracker và Day Job (tools/art/pictures/fx/locksmith.ts), mỗi tấm sáu ô. */
const cells = (name: string, ...list: readonly number[]): string[] => list.map((n) => `${name}${n}`);
/** Ba dây xích quấn quanh đối thủ, ổ khoá nằm giữa: dây sau to và nghiêng hơn dây trước. */
const chained = (at: number, frames: number, scale: number, angle: number, foe: number): MoveFx[] => [
  { at, frames: 5, sprites: cells('chainLock', 4, 5), x: 0, y: 44, foe, follow: true, scale: scale * 1.35, scaleTo: scale, angle },
  { at: at + 5, frames, sprites: cells('chainLock', 6), x: 0, y: 44, foe, follow: true, scale, angle },
];
/** Núm vàng bật tách một cái: vòng vạch xanh và mảnh vàng toé ra. */
const click = (at: number, x: number, y: number, scale: number, more: Partial<MoveFx> = {}): MoveFx => ({
  at,
  frames: 15,
  sprites: frames('goldDial').slice(3),
  x,
  y,
  scale: scale * 0.7,
  scaleTo: scale,
  fade: true,
  ...more,
});
/** Núm vàng đang được vặn, ngay trước bàn tay. */
const turning = (at: number, life: number, x: number, y: number, scale: number): MoveFx => ({
  at,
  frames: life,
  sprites: frames('goldDial', 3),
  x,
  y,
  scale: scale * 0.6,
  scaleTo: scale,
  follow: true,
});

/** Một đoạn thác xu trút từ trên trời xuống sàn; nhiều đoạn nối đuôi nhau thành cơn mưa. */
const pour = (at: number, x: number, scale: number, behind: boolean): MoveFx => ({
  at,
  frames: 28,
  sprites: cells('coinRain', 1),
  x,
  y: 330,
  vy: -11,
  ground: true,
  scale,
  behind,
});
/** Vầng sáng sau lưng lúc tung tuyệt chiêu: vòng cửa két quay chậm trước quầng sáng vàng. */
const halo = (at: number, life: number, size: number): MoveFx[] => [
  {
    at,
    frames: life,
    sprites: cells('vaultPart', 5),
    x: 0,
    y: 46,
    scale: size * 0.5,
    scaleTo: size * 1.1,
    spin: -0.7,
    follow: true,
    behind: true,
    alpha: 0.75,
  },
  { at, frames: life, sprites: cells('vaultPart', 2), x: 0, y: 46, scale: size * 0.4, scaleTo: size, spin: 1.2, follow: true, behind: true },
];

/** Hiệu ứng riêng của từng chiêu của Safecracker. Mốc khung khớp với packages/sim/src/characters/locksmith.ts. */
export const locksmithFx = zoomed<MoveFxTable>({
  // ổ khoá đấm như quả đấm sắt
  j1: [pow(6, 48, 50, 0.6), gleam(6, 44, 56, 0.5)],
  j2: [swing(6, 30, 50, 0.45, -20), pow(7, 50, 50, 0.8), gleam(8, 48, 58, 0.6)],
  // chìa khoá vàng to bằng cánh tay vung ngang
  j3: [swing(8, 30, 44, 0.6, 8), pow(8, 56, 42, 0.8), gleam(8, 58, 48, 0.7), puff(8, -12, -1, 0.6)],
  // cạy hai nhịp: nhịp đầu cắm vào, nhịp sau bật tung ra xu
  j4: [
    pow(11, 52, 38, 0.7),
    ring(11, 46, 0.6),
    swing(18, 40, 46, 0.75, -48, 1),
    pow(19, 60, 42, 1.2, 3),
    crack(19, 56, 0.8),
    puff(19, 40, -1.6),
    puff(19, 70, 1.8),
    coin(19, 58, 48, 1.8, 4.4),
    coin(20, 54, 46, -1, 5, 22),
    coin(21, 60, 44, 3, 3.2, 18),
  ],
  // hất tung nắp két
  launch: [
    puff(7, 14, -1.1),
    swing(9, 22, 58, 0.8, -66, 0.6),
    pow(9, 34, 62, 0.8),
    rush(9, 26, 66, 10, -90),
    gleam(10, 32, 104, 1),
    coin(10, 32, 84, 1, 4.6, 22),
    coin(11, 28, 80, -1.2, 4, 20),
  ],
  // quờ chân tìm chìa khoá rơi
  sweep: [puff(9, 34, 2), puff(11, 56, 1.6, 0.7), puff(13, 18, -1.2, 0.6), ring(9, 46, 0.9), gleam(9, 66, 12, 0.6)],
  // hích vai phá cửa
  dashJ: [puff(3, -12, -1.6), rush(4, -22, 46, 12), puff(7, -16, -1.4, 0.7), pow(7, 52, 44, 1), wave(7, 54, 44, 0.8)],
  // đá bay chân đất
  airJ: [rush(4, 2, 28, 10, 20), pow(6, 34, 20, 0.7), gleam(7, 38, 24, 0.5)],
  airJ2: [rush(7, 16, 52, 11, 90), pow(9, 22, 8, 0.8), wave(9, 22, 6, 0.7)],
  // quăng xích có ổ khoá: ổ khoá bay là viên đạn, trúng thì xích quấn quanh người họ (`sparks` trong skins.ts)
  neutralS: [gleam(4, -16, 72, 0.6), rush(11, 22, 44, 9), click(12, 34, 40, 0.5), puff(12, 6, -1, 0.6)],
  // mở cửa ngay trên không, bước vào; cửa thứ hai hiện ra sau lưng họ, bước ra rồi đạp cửa sập vào người
  forwardS: [
    { at: 1, frames: 11, sprites: cells('backDoor', 1, 2, 3, 4), x: 6, y: -20, scale: 0.9, behind: true },
    { at: 7, frames: 6, sprites: cells('backDoor', 3, 4), x: -4, y: -20, scale: 0.9, scaleTo: 1, behind: true },
    { at: 13, frames: 15, sprites: cells('backDoor', 5, 5, 6), x: 14, y: -20, scale: 0.95, scaleTo: 1.1, behind: true },
    puff(13, 12, -1.6, 0.7),
  ],
  // quăng chìa khoá vàng làm móc, giật cả hai lên trời, tới đỉnh thì đá
  upS: [
    { at: 5, frames: 4, sprites: cells('keyHook', 1, 2, 3), x: 62, y: 66, angle: 24, scale: 0.72, follow: true },
    { at: 9, frames: 5, sprites: cells('keyHook', 4), x: 62, y: 66, angle: 24, scale: 0.78, follow: true },
    { at: 14, frames: 13, sprites: cells('keyHook', 5, 6), x: 22, y: 26, scale: 0.8, follow: true, behind: true, fade: true },
    rush(10, -20, 40, 14, -58),
    puff(9, 0, -1.4, 0.9),
    ...streak(11, -10, 36, -58),
    swing(20, 30, 40, 0.7, 10, 1),
    click(21, 48, 34, 0.7),
  ],
  // rón rén đặt két xuống sàn; lúc két bập thì vẽ theo sự kiện, không phải ở đây
  downS: [...step(2, 6), puff(7, 50, -1.2, 0.7), puff(7, 84, 1.3, 0.7), ring(7, 66, 0.9), click(7, 66, 22, 0.55)],
  // vặn núm vô hình rồi TÁCH một cái, ngay sau lưng người ta
  extra: [
    turning(1, 7, 36, 46, 0.75),
    { ...click(8, 38, 48, 1.25), frames: 18 },
    ring(8, 34, 1),
    puff(8, 20, -1.6),
    puff(8, 52, 1.6),
    coin(8, 38, 44, 2, 4.2),
    coin(9, 34, 44, -1, 4.8, 22),
  ],
  // trùm áo choàng đen: khói cuộn vào người, tách một cái là không còn ai ở nhà
  support: [
    {
      at: 2,
      frames: 14,
      sprites: AURA,
      each: 3,
      x: 0,
      y: 0,
      scale: 1,
      scaleTo: 0.5,
      follow: true,
      behind: true,
      fade: true,
    },
    ...[0, 1, 2, 3].map((k): MoveFx => ({
      at: 2 + k * 2,
      frames: 12,
      sprites: frames('ring', 5),
      x: 0,
      y: 40,
      scale: 1.5 - k * 0.2,
      scaleTo: 0.2,
      follow: true,
      fade: true,
    })),
    ...smoke(5, -14, 0.8),
    ...smoke(7, 14, 0.8),
    ...smoke(13, 0, 0.9, { behind: true, frames: 40, vy: 0.5 }),
    wave(13, 0, 42, 1.3, 3),
    gleam(13, 6, 70, 1),
    {
      at: 14,
      frames: 24,
      sprites: STAR,
      each: 3,
      x: -18,
      y: 30,
      vx: -0.6,
      vy: 1.2,
      scale: 0.5,
      spin: 9,
      fade: true,
    },
    {
      at: 15,
      frames: 24,
      sprites: STAR,
      each: 3,
      x: 22,
      y: 48,
      vx: 0.7,
      vy: 1,
      scale: 0.4,
      spin: -9,
      fade: true,
    },
  ],
  // giật mặt nạ: chớp sáng, giấy tờ bay kín trời, kỹ sư bước ra
  transform: [
    {
      at: 1,
      frames: 46,
      sprites: AURA,
      each: 3,
      x: 0,
      y: 0,
      scale: 0.9,
      scaleTo: 1.25,
      follow: true,
      behind: true,
      fade: true,
    },
    ...[2, 5, 8].map((at): MoveFx => ({
      at,
      frames: 11,
      sprites: frames('ring', 5),
      x: 0,
      y: 44,
      scale: 2.2,
      scaleTo: 0.2,
      follow: true,
      fade: true,
      sfx: 'whoosh',
    })),
    {
      at: 3,
      frames: 12,
      sprites: SPEED,
      x: -34,
      y: 40,
      vx: 2,
      scale: 0.9,
      fade: true,
    },
    {
      at: 3,
      frames: 12,
      sprites: SPEED,
      x: 34,
      y: 40,
      vx: -2,
      angle: 180,
      scale: 0.9,
      fade: true,
    },
    {
      at: 13,
      frames: 34,
      sprites: ['rays2', 'rays3', 'rays4', 'rays5'],
      x: 0,
      y: 44,
      scale: 0.3,
      scaleTo: 0.95,
      spin: 1,
      follow: true,
      behind: true,
      fade: true,
    },
    // chớp sáng, vòng sóng và chữ to do effects.ts vẽ
    crack(13, 0, 1.3),
    ...smoke(13, -26, 0.8, { behind: true, vx: -1.6 }),
    ...smoke(13, 26, 0.8, { behind: true, vx: 1.6 }),
    ...[
      [-3.2, 3.4],
      [-2.2, 5],
      [-1, 5.8],
      [0.4, 6.2],
      [1.4, 5.4],
      [2.4, 4.6],
      [3.4, 3],
      [-3.6, 1.8],
      [3.8, 1.6],
    ].flatMap(([vx, vy], k) => sheetFly(13 + (k % 3), 0, 46 + (k % 4) * 8, vx!, vy!, (k % 2 ? 1 : -1) * (7 + k), 0.9 + (k % 3) * 0.2)),
    ...art(['blueprint1', 'blueprint2', 'blueprint3'], {
      at: 14,
      frames: 30,
      each: 3,
      x: -46,
      y: 40,
      vx: -1.6,
      vy: 3.4,
      fade: true,
    }),
    ...art(['blueprint2', 'blueprint3', 'blueprint1'], {
      at: 15,
      frames: 30,
      each: 3,
      x: 0,
      y: 44,
      vx: 1.7,
      vy: 3.8,
      fade: true,
    }),
    ...streak(16, 0, 66, 90, 1),
    gleam(22, 16, 74, 1.4),
    gleam(28, -12, 56, 0.9),
  ],
  // lúc giữ người actionFrame đứng yên, nên hiệu ứng nằm ở khung buông tay
  throwJ: [puff(7, 20, -1.4), puff(7, 44, 1.6), ring(7, 34, 0.9), click(7, 40, 50, 0.8)],
  // chuông báo động réo ra bốn phía
  burst: [
    wave(3, 0, 60, 2, 4),
    wave(8, 0, 60, 1.6),
    ring(3, 0, 1.8),
    crack(3, 0, 1),
    alarm(3, 26, 92, 2.6, -14, 1),
    alarm(3, -26, 92, -2.6, 194, 1),
    alarm(9, 26, 84, 2.6, 6, 0.9),
    alarm(9, -26, 84, -2.6, 174, 0.9),
    puff(3, -36, -1.8, 1),
    puff(3, 36, 1.8, 1),
  ],
  // ném chùm chìa khoá (chìa rơi là viên đạn); chạm đất thì chìa cắm quanh chân họ như đinh
  airS: [
    rush(8, 34, 2, 12, 90),
    click(8, 30, 26, 0.45),
    { at: 19, frames: 22, sprites: cells('keyNail', 4, 5, 6), x: 0, y: -4, foe: 70, ground: true, scale: 0.8, scaleTo: 0.95 },
  ],
  // vặn núm ba lần, mỗi lần một vòng xích siết lại; rồi ổ khoá khổng lồ hạ xuống và sập
  ult: [
    ...halo(3, 80, 0.72),
    ...[11, 23, 35].flatMap((at, k) => [
      turning(at - 7, 7, 44, 50, 0.6 + k * 0.12),
      click(at, 48, 50, 0.65 + k * 0.15),
      ...chained(at, 58 - at, 0.86 + k * 0.14, [0, 52, -52][k]!, 240),
    ]),
    { at: 38, frames: 18, sprites: cells('bigLock', 1), x: 0, y: 176, vy: -5, foe: 240, follow: true, scale: 0.5, scaleTo: 1.05 },
    { at: 56, frames: 5, sprites: cells('bigLock', 2, 3), x: 0, y: 74, foe: 240, follow: true, scale: 1.05, scaleTo: 1.2 },
    { at: 61, frames: 26, sprites: cells('bigLock', 4, 5, 6), x: 0, y: 70, foe: 240, scale: 1.3, scaleTo: 1.9, shake: 4 },
    { at: 58, frames: 24, sprites: GROUND, x: 0, y: 2, foe: 240, ground: true, scale: 1, scaleTo: 2.2, fade: true, behind: true },
  ],
  // khoanh tay lơ lửng trước vòng cửa két; bảy đợt xu trút xuống, rồi cả kho vàng đổ ụp
  airUlt: [
    { ...halo(4, 78, 0.8)[0]!, sfx: 'whoosh' },
    ...halo(4, 78, 0.8).slice(1),
    ...[0, 1, 2, 3].flatMap((k) => [pour(7 + k * 17, 100, 1.2, true), pour(12 + k * 15, 58, 1, false)]),
    ...[13, 20, 27, 34, 41, 48, 55].map((at, k): MoveFx => ({
      at,
      frames: 14,
      sprites: cells('jackpot', 1, 2, 5),
      x: 40 + ((k * 37) % 80),
      y: -6,
      ground: true,
      scale: 0.36,
      scaleTo: 0.5,
      fade: true,
      sfx: 'thud',
    })),
    { at: 69, frames: 40, sprites: frames('jackpot'), x: 78, y: -8, ground: true, scale: 1, scaleTo: 1.4, shake: 5, sfx: 'boom' },
    { at: 69, frames: 30, sprites: CRACK.slice(1), x: 78, y: -4, ground: true, scale: 1.3, scaleTo: 1.7, fade: true, behind: true },
  ],
  super: [ring(5, 0, 1.4), rush(5, 0, 46, 10), turning(1, 5, 34, 56, 0.7), click(6, 40, 56, 0.9)],
});

/** Thước gấp bung thẳng từ tay ra tới `reach` px (mép vùng trúng), rồi gấp lại. Hình gốc dài 170 px, đầu trái nằm sát mép trái ô. */
export const RULER = 170;
const ruler = (hit: number, reach: number, y: number, angle = 0): MoveFx[] => {
  const scale = (reach - 14) / RULER,
    turn = (angle * Math.PI) / 180,
    x = 14 + ((reach - 14) / 2) * Math.cos(turn),
    at = { x, y: y - ((reach - 14) / 2) * Math.sin(turn), angle, scale: Math.round(scale * 100) / 100, follow: true } as const;
  return [
    { at: hit - 2, frames: 2, sprites: cells('ruler', 1, 2), ...at },
    { at: hit, frames: 6, sprites: cells('ruler', 3), ...at },
    { at: hit + 6, frames: 4, sprites: cells('ruler', 2, 1), ...at },
  ];
};
/** Vòng compa xanh có vạch chia, quay chậm sau lưng lúc Day Job tung tuyệt chiêu. */
const draft = (at: number, life: number): MoveFx => ({
  at,
  frames: life,
  sprites: cells('inkHit', 4),
  x: 0,
  y: 46,
  scale: 0.9,
  scaleTo: 1.7,
  spin: 1.4,
  follow: true,
  behind: true,
});
/** Sóng hồ sơ dâng lên rồi cuộn mãi, không xẹp xuống giữa chừng. */
const SURGE = cells('fileWave', 1, 2, 3, 4, 5, 6, 5, 4, 5, 6, 5, 4);
const stamp = (at: number, x: number, scale: number, more: Partial<MoveFx> = {}): MoveFx[] => [
  { at: at - 5, frames: 5, sprites: cells('inkStamp', 1, 2), x, y: -4, ground: true, scale, ...more },
  { at, frames: 22, sprites: cells('inkStamp', 3, 4, 5, 6), x, y: -4, ground: true, scale, scaleTo: scale * 1.15, ...more },
];

/** Day Job: không còn khói hay chìa khoá, chỉ còn giấy tờ và đồ nghề bằng ánh sáng xanh bản vẽ. */
export const dayJobFx = zoomed<Partial<MoveFxTable>>({
  j1: ruler(8, 98, 45),
  j2: [...ruler(9, 112, 42), ...sheetFly(9, 80, 46, 1.4, 3, 9, 0.6)],
  j3: [...ruler(11, 130, 38), puff(11, -12, -1, 0.6), ...sheetFly(12, 100, 40, 2, 3.4, -10, 0.7)],
  launch: [puff(9, 14, -1.1), rush(10, 26, 66, 10, -90), gleam(11, 34, 108, 1), ...sheetFly(10, 30, 84, 1, 4.6, 9, 0.8)],
  sweep: [...ruler(10, 114, 8), puff(10, 60, 2), puff(12, 100, 1.6, 0.7)],
  dashJ: [puff(3, -12, -1.6), rush(4, -22, 46, 12), puff(8, -16, -1.4, 0.7), wave(9, 60, 44, 0.8), ...sheetFly(9, 40, 50, -1.6, 3.6, 8)],
  airJ: ruler(7, 66, 18, 8),
  airJ2: [...ruler(10, 82, 30, 30), ...sheetFly(11, 40, 10, 1.4, 3, 9, 0.7)],
  // quăng ba bản vẽ liền tay, bản nào cũng "bản cuối cùng"
  neutralS: [12, 19, 26].flatMap((at, k) => [
    rush(at - 2, 20, 40 + k * 4, 8),
    ...sheetFly(at, 22, 46, -0.8 + k * 0.5, 3.4 + k * 0.4, k % 2 ? 9 : -9, 0.6),
    puff(at, 2 - k * 4, -1, 0.5),
  ]),
  // con dấu khổng lồ nện xuống
  extra: [...stamp(12, 72, 1), puff(12, 10, -1.6, 0.8)],
  // thước dây phóng 230 px, móc họ rồi cuộn về
  forwardS: [
    { at: 13, frames: 5, sprites: cells('ruler', 4), x: 121, y: 34, scale: 1.26, follow: true },
    { at: 18, frames: 9, sprites: cells('ruler', 5), x: 121, y: 34, scale: 1.26, scaleTo: 1, follow: true },
    { at: 27, frames: 7, sprites: cells('ruler', 6), x: 100, y: 34, scale: 1, follow: true, fade: true },
    puff(14, -10, -1.4, 0.7),
  ],
  // dàn giáo tự mọc lên dưới chân, đội cả hai người lên trời
  upS: [
    { at: 3, frames: 11, sprites: frames('scaffold', 3), x: 6, y: -4, ground: true, scale: 0.72, scaleTo: 0.8, behind: true },
    { at: 14, frames: 11, sprites: cells('scaffold', 4, 5), x: 6, y: -4, ground: true, scale: 0.8, behind: true },
    { at: 25, frames: 5, sprites: cells('scaffold', 6), x: 6, y: -4, ground: true, scale: 0.8, behind: true, fade: true },
    ring(6, 0, 1.4),
    puff(6, -24, -1.6),
    puff(6, 24, 1.6),
    swing(20, 30, 36, 0.7, 10, 1),
  ],
  // giơ tay gọi cần cẩu: quả tạ là viên đạn
  downS: [gleam(5, 8, 100, 1), rush(13, -30, 46, 14), puff(14, -20, -1.6), puff(16, 30, 1.4)],
  airS: [rush(8, 20, 30, 10, 12), ...sheetFly(8, 10, 40, -1.4, 2.6, 9, 0.6), ...sheetFly(12, 10, 40, -1, 3, -9, 0.6)],
  // búng tay: sóng hồ sơ cuộn tới, rồi con dấu hạn chót giáng xuống đầu họ
  ult: [
    draft(2, 58),
    { at: 6, frames: 58, sprites: SURGE, each: 5, x: 58, y: -6, vx: 1.3, ground: true, scale: 0.55, scaleTo: 1.15 },
    { at: 16, frames: 48, sprites: SURGE, each: 5, x: 36, y: -6, vx: 1.9, ground: true, scale: 0.45, scaleTo: 1, behind: true },
    ...[12, 24, 36, 48].map((at, k): MoveFx => ({
      at,
      frames: 12,
      sprites: frames('inkHit', 4),
      x: 0,
      y: 40 + (k % 2) * 16,
      foe: 250,
      scale: 0.5,
      scaleTo: 0.8,
      fade: true,
    })),
    { at: 48, frames: 10, sprites: cells('inkStamp', 1), x: 0, y: 60, vy: -4, foe: 250, ground: true, scale: 1.1, scaleTo: 1.5 },
    ...stamp(64, 0, 1.5, { foe: 250, shake: 4 }),
  ],
  // năm chiếc máy bay giấy khổng lồ lao chéo xuống, rồi cuộn bản vẽ to như cây cột rơi thẳng đứng
  airUlt: [
    draft(2, 62),
    ...[13, 21, 29, 37, 45].flatMap((at, k): MoveFx[] => [
      {
        at: at - 9,
        frames: 9,
        sprites: cells('planFly', 4, 5, 6),
        each: 3,
        x: -20 + k * 8 - 40,
        y: 100 + 90,
        vx: 11,
        vy: -13,
        ground: true,
        scale: 0.9 + k * 0.08,
        angle: 50,
        sfx: 'whoosh',
      },
      { at, frames: 13, sprites: frames('inkHit', 5), x: 39 + k * 8, y: 40 + (k % 2) * 34, ground: true, scale: 0.6 + k * 0.05, scaleTo: 1, fade: true },
    ]),
    { at: 49, frames: 12, sprites: cells('planFly', 1, 2, 3), each: 3, x: 66, y: 250, vy: -17, ground: true, scale: 2.2, angle: 90 },
    { at: 61, frames: 34, sprites: cells('tower', 4, 5, 6), x: 66, y: -8, ground: true, scale: 0.75, scaleTo: 1, shake: 5, sfx: 'boom' },
    { at: 61, frames: 24, sprites: GROUND, x: 66, y: 2, ground: true, scale: 1.2, scaleTo: 2.6, fade: true },
  ],
  // dàn giáo mọc kín quanh họ, năm nhịp siết, rồi cả toà nhà rơi xuống
  super: [
    draft(2, 92),
    { at: 14, frames: 24, sprites: frames('scaffold', 4), x: 0, y: -6, foe: 620, ground: true, scale: 0.9, scaleTo: 1.1, behind: true },
    { at: 38, frames: 54, sprites: cells('scaffold', 5), x: 0, y: -6, foe: 620, ground: true, scale: 1.1, behind: true },
    ...[24, 34, 44, 54, 64].map((at, k): MoveFx => ({
      at,
      frames: 13,
      sprites: frames('inkHit', 5),
      x: k % 2 ? 14 : -14,
      y: 30 + k * 12,
      foe: 620,
      scale: 0.6,
      scaleTo: 1,
      fade: true,
      sfx: 'thud',
    })),
    { at: 74, frames: 18, sprites: cells('tower', 1), x: 0, y: 250, vy: -14, foe: 620, ground: true, scale: 1, scaleTo: 1.15, sfx: 'whoosh' },
    { at: 92, frames: 42, sprites: cells('tower', 2, 3, 4, 5, 6), x: 0, y: -8, foe: 620, ground: true, scale: 1.15, scaleTo: 1.45, shake: 6, sfx: 'boom' },
  ],
  // cà phê: người tỉnh hẳn
  support: [gleam(13, 26, 66, 0.9), wave(13, 0, 42, 1.1), puff(14, -14, -1.2, 0.7), ...streak(16, -10, 40)],
  throwJ: [puff(9, 20, -1.4), puff(9, 44, 1.6), ring(9, 34, 0.9), ...sheetFly(9, 34, 60, -1.4, 3.6, 9), ...sheetFly(10, 34, 60, 1.6, 4, -9)],
  burst: [wave(3, 0, 60, 2, 4), ring(3, 0, 1.8), alarm(3, 26, 92, 2.6, -14, 1), alarm(3, -26, 92, -2.6, 194, 1), puff(3, -36, -1.8, 1), puff(3, 36, 1.8, 1)],
});

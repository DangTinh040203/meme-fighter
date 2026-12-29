/** Máy dựng cảnh theo mốc: mọi giá trị tính thẳng từ thời điểm `f` (khung, có phần lẻ), nên màn hình 60, 120 hay 144 Hz đều mượt và tua lại vẫn y hệt. Không đụng tới Phaser. */
import type Phaser from 'phaser';
import type { CharacterId } from '@meme/sim';
import type { FxName } from './fxArt.ts';

export type Pen = Phaser.GameObjects.Graphics;
export interface Cast {
  me: CharacterId;
  foe: CharacterId;
  /** người chơi muốn ít chuyển động: bớt chớp, bớt vạch tốc độ */
  calm: boolean;
}
/** Cách đi tới một mốc. `flow` (mặc định): lượn qua các mốc giữa mà không khựng lại; `back`: vọt quá đà rồi lắng; `cut`: nhảy ngay khi tới mốc. */
export type Ease = 'flow' | 'line' | 'in' | 'out' | 'both' | 'back' | 'cut';
export type Key = readonly [at: number, value: number, ease?: Ease];
export type Track = number | readonly Key[] | ((f: number) => number);

export const clamp = (v: number): number => Math.max(0, Math.min(1, v));
/** 0..1 khi f đi từ a tới b */
export const span = (f: number, a: number, b: number): number => clamp((f - a) / (b - a));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (t: number): number => t * t * (3 - 2 * t);
export const outCubic = (t: number): number => 1 - (1 - t) ** 3;
/** số "ngẫu nhiên" cố định theo i */
export const noise = (i: number): number => {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
const EASES: Record<Exclude<Ease, 'flow'>, (t: number) => number> = {
  line: (t) => t,
  in: (t) => t ** 3,
  out: outCubic,
  both: smooth,
  back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
  cut: (t) => (t < 1 ? 0 : 1),
};
export function read(t: Track, f: number): number {
  if (typeof t === 'number') return t;
  if (typeof t === 'function') return t(f);
  const first = t[0]!,
    last = t[t.length - 1]!;
  if (f <= first[0]) return first[1];
  if (f >= last[0]) return last[1];
  const i = t.findIndex((k) => k[0] > f),
    a = t[i - 1]!,
    b = t[i]!,
    n = b[0] - a[0],
    u = (f - a[0]) / n;
  const ease = b[2] ?? 'flow';
  if (ease !== 'flow') return lerp(a[1], b[1], EASES[ease](u));
  /** đà lúc đi ngang mốc j: 0 ở hai đầu và ở chỗ quay ngược, nên không bao giờ lố */
  const speed = (j: number) => {
    const p = t[j - 1],
      q = t[j]!,
      r = t[j + 1];
    if (!p || !r || (q[2] ?? 'flow') !== 'flow' || (r[2] ?? 'flow') !== 'flow') return 0;
    const l = (q[1] - p[1]) / (q[0] - p[0]),
      m = (r[1] - q[1]) / (r[0] - q[0]);
    return l * m <= 0 ? 0 : (2 * l * m) / (l + m);
  };
  return (
    a[1] * (1 + 2 * u) * (1 - u) ** 2 +
    n * speed(i - 1) * u * (1 - u) ** 2 +
    b[1] * u * u * (3 - 2 * u) -
    n * speed(i) * u * u * (1 - u)
  );
}
export const sum =
  (...tracks: Track[]): Track =>
  (f) =>
    tracks.reduce<number>((n, t) => n + read(t, f), 0);
/** đung đưa: biên độ, số khung mỗi vòng, lệch pha (vòng) */
export const sway =
  (size: number, period: number, phase = 0): Track =>
  (f) =>
    size * Math.sin((f / period + phase) * Math.PI * 2);
/** cú nảy tắt dần từ khung `at` */
export const spring =
  (at: number, size: number, period = 9, fade = 7): Track =>
  (f) =>
    f < at ? 0 : size * Math.sin(((f - at) / period) * Math.PI * 2) * Math.exp((at - f) / fade);
/** cung bay: nhô lên `height` px ở giữa đoạn a..b (y hướng xuống nên là số âm) */
export const arc =
  (a: number, b: number, height: number): Track =>
  (f) =>
    -4 * height * span(f, a, b) * (1 - span(f, a, b));

/** Chỗ đứng của một lớp. x, y hướng xuống, gốc là góc trên trái của khung 640 x 360. */
export interface Spot {
  x: number;
  y: number;
  sx: number;
  sy: number;
  /** độ, xuôi kim đồng hồ */
  angle: number;
  alpha: number;
}
export const compose = (p: Spot, c: Spot): Spot => {
  const r = (p.angle * Math.PI) / 180,
    x = c.x * p.sx,
    y = c.y * p.sy;
  return {
    x: p.x + x * Math.cos(r) - y * Math.sin(r),
    y: p.y + x * Math.sin(r) + y * Math.cos(r),
    sx: p.sx * c.sx,
    sy: p.sy * c.sy,
    angle: p.angle + c.angle,
    alpha: p.alpha * c.alpha,
  };
};

interface Moves {
  id: string;
  x?: Track;
  y?: Track;
  scale?: Track;
  /** nhân thêm vào `scale` theo từng chiều: co giãn */
  sx?: Track;
  sy?: Track;
  angle?: Track;
  alpha?: Track;
  /** chỉ hiện trong khoảng này của cảnh */
  from?: number;
  to?: number;
  /** đi theo lớp khác: toạ độ tính trong hệ của lớp đó */
  on?: string;
  /** máy quay tác động bao nhiêu phần: 1 = cùng mặt phẳng với nhân vật, 0 = dán lên màn hình */
  near?: number;
}
export type Who = 'me' | 'foe';
/** Nhân vật: nối tiếp các tấm ảnh, chỗ đổi ảnh được che bằng hoà hình và một cái nhún. */
export interface Actor extends Moves {
  kind: 'actor';
  who: Who;
  pictures: readonly (readonly [at: number, name: string])[];
  flip?: boolean;
  /** quay và co giãn quanh bàn chân, hay quanh giữa tấm ảnh */
  pivot: 'feet' | 'middle';
  /** bóng mờ: vẽ lại chỗ của chừng này khung trước */
  trail?: readonly number[];
}
export interface Sprite extends Moves {
  kind: 'fx';
  art: FxName;
  /** lặp vòng, mỗi hình chừng này khung; bỏ trống = chiếu đúng một lượt trong khoảng from..to */
  each?: number;
  /** bắt đầu vòng lặp từ hình thứ mấy, để nhiều lớp không chạy trùng nhau */
  phase?: number;
}
/** Ảnh nguyên tấm (sàn đấu, chân dung), rộng `width` px logic ở scale 1, gốc ở giữa. */
export interface Plate extends Moves {
  kind: 'plate';
  /** 'stage' = sàn đang đấu, 'me'/'foe' = chân dung, còn lại là tên texture trong `scenery` của skins.ts */
  image: string;
  width: number;
}
export interface Words extends Moves {
  kind: 'words';
  text: string;
  size: number;
  color: string;
  font?: 'comic' | 'block';
}
export interface Paint extends Moves {
  kind: 'paint';
  /** vẽ bằng nét; `at` cho biết lớp khác trong cùng cảnh đang ở đâu */
  draw: (g: Pen, f: number, at: (id: string) => Spot) => void;
}
export type Layer = Actor | Sprite | Plate | Words | Paint;
export interface Shot {
  from: number;
  to: number;
  cam: { x: Track; y: Track; zoom: Track; angle?: Track };
  layers: readonly Layer[];
}
export interface Scene {
  length: number;
  shots: readonly Shot[];
  /** lớp phủ dán lên màn hình: chớp, quét máy, khung đen */
  over: readonly Layer[];
  /** rung tắt dần sau mỗi cú va: [khung, px] */
  quakes: readonly (readonly [at: number, size: number])[];
  /** đen trắng tới khung này */
  greyUntil?: number;
}

export const shotAt = (s: Scene, f: number): Shot => s.shots.find((x) => f < x.to) ?? s.shots[s.shots.length - 1]!;
export const isOn = (l: Layer, f: number): boolean => f >= (l.from ?? -Infinity) && f < (l.to ?? Infinity);

const FADE = 4;
const SETTLE = 9;
/** Tấm ảnh đang hiện, tấm cũ đang tan (`old`), và mức nhún che chỗ đổi (0..1). */
export function pictureAt(
  l: Actor,
  f: number,
): { name: string; alpha: number; old: string | null; oldAlpha: number; dip: number } {
  let i = 0;
  while (i + 1 < l.pictures.length && l.pictures[i + 1]![0] <= f) i++;
  const [at, name] = l.pictures[i]!,
    old = i > 0 ? l.pictures[i - 1]![1] : null,
    k = old === null ? 1 : clamp((f - at) / FADE);
  // tấm mới đè dần lên tấm cũ, tấm cũ tan sau nửa nhịp: thân người không bao giờ trong suốt
  const from = Math.max(at, l.from ?? -Infinity),
    settle = Math.min(SETTLE, (l.pictures[i + 1]?.[0] ?? Infinity) - from), // xong trước khi đổi tấm kế tiếp
    dip = old === null || f - from >= settle ? 0 : Math.sin(((f - from) / settle) * Math.PI) ** 2;
  return { name, alpha: clamp(k * 2), old: k < 1 ? old : null, oldAlpha: clamp(1.4 - 1.6 * k), dip };
}
/** Hình đang chiếu của một hiệu ứng `n` hình, và hình kế tiếp đang hiện dần lên trên nó. Lượt cuối thì tự tan. */
export function frameAt(
  l: Sprite,
  n: number,
  from: number,
  to: number,
  f: number,
): { now: number; alpha: number; next: number; nextAlpha: number } {
  if (n === 1) return { now: 0, alpha: 1, next: 0, nextAlpha: 0 };
  const u = l.each ? Math.max(0, f - from) / l.each + (l.phase ?? 0) : Math.min(n - 0.001, span(f, from, to) * n),
    now = Math.trunc(u) % n,
    k = u % 1;
  if (!l.each && now === n - 1) return { now, alpha: 1 - k, next: now, nextAlpha: 0 };
  return { now, alpha: clamp(2 - 2 * k), next: (now + 1) % n, nextAlpha: clamp(2 * k) };
}
/** Chỗ của một lớp trong thế giới của cảnh, chưa tính máy quay. */
export function spotOf(shot: Pick<Shot, 'layers'>, l: Layer, f: number): Spot {
  const z = read(l.scale ?? 1, f),
    dip = l.kind === 'actor' ? pictureAt(l, f).dip : 0;
  const own: Spot = {
    x: read(l.x ?? 0, f),
    y: read(l.y ?? 0, f),
    sx: z * read(l.sx ?? 1, f) * (1 + 0.07 * dip),
    sy: z * read(l.sy ?? 1, f) * (1 - 0.07 * dip),
    angle: read(l.angle ?? 0, f),
    alpha: clamp(read(l.alpha ?? 1, f)),
  };
  if (!l.on) return own;
  const parent = shot.layers.find((p) => p.id === l.on);
  if (!parent) throw new Error(`lớp "${l.id}" bám vào "${l.on}" không có trong cảnh`);
  return compose({ ...spotOf(shot, parent, f), alpha: 1 }, own);
}
/** Khung nhìn của một lớp có độ gần `near`. */
export function cameraOf(scene: Scene, shot: Shot, f: number, near: number, calm: boolean): Spot {
  let dx = 0,
    dy = 0;
  for (const [at, size] of calm ? [] : scene.quakes) {
    const t = f - at;
    if (t < 0 || t >= 24) continue;
    const k = size * Math.exp(-t / 6) * span(t, 24, 16) * near;
    dx += k * Math.sin(t * 1.5);
    dy += k * Math.sin(t * 1.9);
  }
  const zoom = 1 + (read(shot.cam.zoom, f) - 1) * near,
    view: Spot = {
      x: 320 + dx,
      y: 180 + dy,
      sx: zoom,
      sy: zoom,
      angle: read(shot.cam.angle ?? 0, f) * near,
      alpha: 1,
    };
  const move: Spot = {
    x: -320 - (read(shot.cam.x, f) - 320) * near,
    y: -180 - (read(shot.cam.y, f) - 180) * near,
    sx: 1,
    sy: 1,
    angle: 0,
    alpha: 1,
  };
  return compose(view, move);
}
/** Chỗ của một lớp trên màn hình. */
export const onScreen = (scene: Scene, shot: Shot, l: Layer, f: number, calm = false): Spot =>
  compose(cameraOf(scene, shot, f, l.near ?? 1, calm), spotOf(shot, l, f));

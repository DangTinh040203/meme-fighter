/** Tiếng đấm, tiếng gió, tiếng nổ: tính ra sóng âm bằng công thức nên không cần tải file nào. */
export const RATE = 32000;
export const SFX = [
  'light',
  'medium',
  'heavy',
  'whoosh',
  'block',
  'hop',
  'land',
  'thud',
  'freeze',
  'boom',
  'crack',
  'click',
  'pick',
  'zoom',
  'power',
  'hush',
  'munch',
  'heal',
  'poof',
  'squeak',
  'clank',
  'snap',
  'rise',
  'fizzle',
  'horn',
  'splash',
  'flare',
] as const;
export type Sfx = (typeof SFX)[number];
/** ồn trắng nhưng lần nào chạy cũng ra đúng dãy số đó */
function noise(seed: number): () => number {
  let s = seed;
  return () => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return s / 0x3fffffff - 1;
  };
}
interface Layer {
  /** giây */
  at?: number;
  long: number;
  gain: number;
  /** nốt trượt từ `from` Hz tới `to` Hz; không có thì là tiếng ồn */
  tone?: readonly [from: number, to: number];
  /** ồn qua bộ lọc: 1 = sắc, 0.02 = trầm đục; trượt từ số đầu tới số sau */
  cut?: readonly [from: number, to: number];
  /** to dần trong bao nhiêu giây đầu */
  rise?: number;
  square?: boolean;
}
const RECIPES: Record<Sfx, readonly Layer[]> = {
  light: [
    { long: 0.09, gain: 0.7, cut: [0.7, 0.15] },
    { long: 0.1, gain: 0.6, tone: [240, 90] },
  ],
  medium: [
    { long: 0.13, gain: 0.8, cut: [0.6, 0.08] },
    { long: 0.18, gain: 0.8, tone: [190, 60] },
  ],
  heavy: [
    { long: 0.05, gain: 0.8, cut: [0.95, 0.5] },
    { long: 0.28, gain: 0.8, cut: [0.45, 0.03] },
    { long: 0.38, gain: 1, tone: [150, 38] },
  ],
  whoosh: [{ long: 0.2, gain: 0.45, cut: [0.06, 0.4], rise: 0.09 }],
  block: [
    { long: 0.05, gain: 0.5, cut: [0.9, 0.4] },
    { long: 0.16, gain: 0.35, tone: [880, 620], square: true },
    { long: 0.12, gain: 0.4, tone: [300, 180] },
  ],
  hop: [{ long: 0.13, gain: 0.4, tone: [260, 560] }],
  land: [{ long: 0.1, gain: 0.5, cut: [0.2, 0.03] }],
  thud: [
    { long: 0.22, gain: 0.7, cut: [0.25, 0.02] },
    { long: 0.25, gain: 0.8, tone: [110, 40] },
  ],
  freeze: [
    { long: 0.6, gain: 0.5, tone: [160, 1500], rise: 0.4 },
    { long: 0.6, gain: 0.35, cut: [0.03, 0.9], rise: 0.45 },
    { at: 0.6, long: 0.5, gain: 0.9, cut: [0.6, 0.02] },
    { at: 0.6, long: 0.5, gain: 0.9, tone: [120, 32] },
  ],
  boom: [
    { long: 0.08, gain: 0.9, cut: [1, 0.6] },
    { long: 1.1, gain: 0.9, cut: [0.4, 0.01] },
    { long: 0.9, gain: 1, tone: [95, 26] },
  ],
  crack: [
    { long: 0.3, gain: 0.7, cut: [1, 0.3] },
    { at: 0.05, long: 0.25, gain: 0.3, tone: [2100, 1300], square: true },
    { long: 0.3, gain: 0.6, tone: [170, 50] },
  ],
  click: [{ long: 0.045, gain: 0.4, tone: [620, 820] }],
  pick: [
    { long: 0.08, gain: 0.45, tone: [520, 540] },
    { at: 0.07, long: 0.16, gain: 0.45, tone: [780, 800] },
  ],
  // Zoomies: hai cú vút lên nối nhau, như xe đồ chơi tăng số
  zoom: [
    { long: 0.2, gain: 0.4, tone: [320, 980], rise: 0.05 },
    { at: 0.16, long: 0.3, gain: 0.45, tone: [420, 1650], rise: 0.05 },
    { at: 0.05, long: 0.4, gain: 0.35, cut: [0.08, 0.6], rise: 0.2 },
  ],
  // Sigma Grindset: tiếng gầm trầm dồn lên rồi nện một cái
  power: [
    { long: 0.45, gain: 0.5, tone: [55, 120], rise: 0.35, square: true },
    { at: 0.38, long: 0.4, gain: 0.9, tone: [140, 42] },
    { at: 0.38, long: 0.2, gain: 0.6, cut: [0.5, 0.05] },
  ],
  // Nobody Home: hơi gió hút vào rồi tắt
  hush: [
    { long: 0.5, gain: 0.45, cut: [0.5, 0.03], rise: 0.12 },
    { long: 0.45, gain: 0.22, tone: [900, 210], rise: 0.08 },
  ],
  // một miếng bánh quy
  munch: [
    { long: 0.07, gain: 0.7, cut: [0.8, 0.25] },
    { at: 0.09, long: 0.06, gain: 0.5, cut: [0.6, 0.2] },
    { long: 0.08, gain: 0.3, tone: [210, 150] },
  ],
  heal: [
    { long: 0.18, gain: 0.3, tone: [660, 670] },
    { at: 0.08, long: 0.26, gain: 0.3, tone: [990, 1000] },
  ],
  poof: [
    { long: 0.26, gain: 0.7, cut: [0.5, 0.05], rise: 0.02 },
    { long: 0.16, gain: 0.35, tone: [520, 140] },
  ],
  // đồ chơi cao su bị bóp: Doge giả
  squeak: [
    { long: 0.1, gain: 0.35, tone: [900, 1500], square: true },
    { at: 0.1, long: 0.14, gain: 0.35, tone: [1450, 820], square: true },
  ],
  // két đặt xuống sàn
  clank: [
    { long: 0.2, gain: 0.7, tone: [130, 60] },
    { long: 0.26, gain: 0.25, tone: [740, 700], square: true },
    { long: 0.08, gain: 0.5, cut: [0.8, 0.3] },
  ],
  // cửa két sập, rồi chốt gài
  snap: [
    { long: 0.06, gain: 0.9, cut: [1, 0.6] },
    { long: 0.3, gain: 0.9, tone: [180, 50] },
    { long: 0.35, gain: 0.3, tone: [980, 930], square: true },
    { at: 0.16, long: 0.09, gain: 0.45, tone: [1500, 1350], square: true },
  ],
  // biến hình: dồn lực, nổ, rồi ngân
  rise: [
    { long: 0.55, gain: 0.45, tone: [90, 720], rise: 0.45 },
    { long: 0.55, gain: 0.4, cut: [0.02, 0.8], rise: 0.5 },
    { at: 0.55, long: 0.9, gain: 0.9, tone: [130, 30] },
    { at: 0.55, long: 0.6, gain: 0.8, cut: [0.8, 0.02] },
    { at: 0.57, long: 0.8, gain: 0.25, tone: [523, 526] },
    { at: 0.57, long: 0.8, gain: 0.2, tone: [784, 788] },
  ],
  fizzle: [
    { long: 0.45, gain: 0.35, tone: [620, 90] },
    { long: 0.35, gain: 0.35, cut: [0.4, 0.03] },
  ],
  // xe giao hàng: còi bíp bíp rồi tiếng máy rồ tới
  horn: [
    { long: 0.14, gain: 0.4, tone: [590, 580], square: true },
    { at: 0.2, long: 0.28, gain: 0.4, tone: [590, 570], square: true },
    { at: 0.35, long: 0.9, gain: 0.4, tone: [70, 130], rise: 0.5, square: true },
    { at: 0.35, long: 0.9, gain: 0.3, cut: [0.04, 0.15], rise: 0.5 },
  ],
  // té nước
  splash: [
    { long: 0.22, gain: 0.6, cut: [0.55, 0.08], rise: 0.015 },
    { at: 0.03, long: 0.16, gain: 0.2, tone: [420, 180] },
  ],
  // lửa phụt: hơi nóng réo lên rồi bùng
  flare: [
    { long: 0.9, gain: 0.55, cut: [0.02, 0.35], rise: 0.8 },
    { at: 0.9, long: 0.7, gain: 0.8, cut: [0.3, 0.04], rise: 0.05 },
    { at: 0.9, long: 0.5, gain: 0.5, tone: [110, 45] },
  ],
};
export function synth(name: Sfx): Float32Array<ArrayBuffer> {
  const layers = RECIPES[name],
    out = new Float32Array(Math.ceil(Math.max(...layers.map((l) => (l.at ?? 0) + l.long)) * RATE));
  layers.forEach((l, k) => {
    const n = Math.floor(l.long * RATE),
      start = Math.floor((l.at ?? 0) * RATE),
      hiss = noise(7919 * (k + 1) + name.length * 131);
    let phase = 0,
      low = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n,
        up = l.rise ? Math.min(1, i / (l.rise * RATE)) : Math.min(1, i / 32);
      const fade = up * (1 - t) ** (l.rise ? 1 : 2.2);
      let v: number;
      if (l.tone) {
        phase += (l.tone[0] * (l.tone[1] / l.tone[0]) ** t) / RATE;
        const w = Math.sin(phase * Math.PI * 2);
        v = l.square ? Math.sign(w) * 0.5 : w;
      } else {
        const [a, b] = l.cut ?? [1, 1],
          c = a + (b - a) * t;
        low += (hiss() - low) * c;
        v = low * Math.min(3, 1 / Math.sqrt(c)) * 0.6;
      }
      out[start + i]! += v * fade * l.gain;
    }
  });
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i]! * 1.3); // dồn đỉnh sóng cho đanh, không bao giờ vỡ tiếng
  return out;
}

# Giai đoạn 5 - Hình, tiếng, phát hành: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nhân vật được vẽ thật, có âm thanh, có màn cài đặt và tay cầm, và có một link để bạn bè chơi qua internet.

**Architecture:** Hình là các bộ phận SVG ghép như con rối; một script Node vẽ chúng thành sprite sheet, và file ảnh đó được commit. Âm thanh được tổng hợp bằng WebAudio ngay trong trình duyệt, không có file âm thanh nào. Lobby chạy trên Cloud Run, web tĩnh trên Firebase Hosting, TURN theo phương án chủ dự án chọn.

**Tech Stack:** như [giai đoạn 1](2026-12-28-phase-1-core-fight.md), thêm @resvg/resvg-js 2.6.2, firebase-tools 16.0.1, gcloud CLI.

**Spec:** [docs/superpowers/specs/2026-12-28-meme-fighter-design.md](../specs/2026-12-28-meme-fighter-design.md), mục 6.3, 10.3, 11, 13, 16.

> **Đang viết:** các task vẽ hình (A) sẽ được thêm vào file này. Các task S (âm thanh) và R bên dưới đã xong và đã chạy thử trên bản nháp.

## Global Constraints

- Mọi ràng buộc của giai đoạn 1 vẫn áp dụng.
- Không dùng ảnh chụp, file âm thanh hay giai điệu có bản quyền. Nhân vật là tranh biếm hoạ, không giống thật một người nào.
- Khoá bí mật (TURN, GCP) không bao giờ nằm trong repo, trong log hay bị gửi xuống trình duyệt.
- Không tạo tài nguyên tốn tiền trên GCP hay Cloudflare khi chưa hỏi chủ dự án.

## Review Focus

1. Khoá TURN sai, hết hạn hoặc dịch vụ TURN treo: trận vẫn bắt đầu bằng STUN, không kẹt ở màn chờ. (Task R3)
2. Trình duyệt chặn `localStorage` hoặc dữ liệu cài đặt bị hỏng: game vẫn chạy với giá trị mặc định. (Task R1)
3. Deploy bản mới khi bạn bè còn mở bản cũ: trang chính không bị lưu cache nên tải lại là có bản mới; ai còn mở tab cũ thì lobby từ chối vào phòng và nhắc bấm F5 (giai đoạn 4). (Task R4, bước 4)
4. Rút tay cầm giữa trận: nhân vật nhả hết nút, không tự đi mãi. (Task R2)
5. Đổi phím sang phím đang dùng hoặc phím hệ thống: không hành động nào mất phím, `Esc` và `F5` vẫn dùng được. (Task R1)

## Thứ tự và chạy song song

| Sóng | Task | Ghi chú |
|---|---|---|
| 1 | R1, R2; S1 rồi S2 và S3 | chạy song song được với giai đoạn 3 và 4 |
| 1b | S4 rồi S5 | cần R1; S5 sửa `FightScene.ts` và `gameHost.ts` nên không chạy cùng lúc với task vẽ hình; cuối S5 chủ dự án nghe thử |
| 2 | R3 | cần lobby của giai đoạn 4 và lựa chọn TURN của chủ dự án |
| 3 | R4 | cần chủ dự án đã cài và đăng nhập gcloud, firebase |
| 4 | R5 | chơi thật với bạn bè |

---

> **Các task âm thanh (S).** Thứ tự: S1, rồi S2 và S3 song song, rồi S4, rồi S5. S4 và S5 cần R1 đã xong. S5 sửa `FightScene.ts` và `gameHost.ts`, nên không chạy cùng lúc với task vẽ hình nào sửa hai file đó.
>
> Mọi tiếng được tính ra bằng code, không có file âm thanh. `sounds.ts` là bảng công thức; `synth.ts` dựng mỗi tiếng đúng một lần thành `AudioBuffer`; `director.ts` quyết định lúc nào kêu gì; `engine.ts` phát ra loa. "ĐÁNH!" và "wow" cũng là tiếng tổng hợp. Không dùng `speechSynthesis`: giọng tuỳ máy từng người, tải chậm, không chỉnh được âm lượng chung.
>
> Agent không nghe được, test chỉ đo. Vui hay không thì chủ dự án nghe ở bước cuối của S5.

### Task S1: Bảng công thức âm thanh

**Files:**
- Create: `apps/web/src/audio/{types,sounds,measure}.ts`
- Modify: `apps/web/src/characters/skins.ts`
- Test: `apps/web/test/sounds.test.ts`

**Interfaces:**
- Consumes: `Skin`, `skins`, `MoveId`
- Produces: hai file dưới đây (chép nguyên, số đã cân trên bản nháp), và

```ts
export function loudness(x: Float32Array, seconds: number): number; // dB, của đoạn dài `seconds` to nhất
export interface Measure { peak: number; dc: number; loud: number; laptop: number; first: number; last: number; finite: boolean }
export function measure(x: Float32Array, window?: number): Measure; // window mặc định 0,1 giây; first, last: |mẫu đầu|, |mẫu cuối|
// skins.ts: lúc ra chiêu, lúc viên đạn xuất hiện, lúc trúng
export interface MoveCues { start?: SoundId; spawn?: SoundId; hit?: SoundId }
export interface Skin { /* như cũ, thêm */ cues: Partial<Record<MoveId, MoveCues>> }
// doge:     neutralS spawn wow; forwardS start zoom; upS start rocket; downS start swing, hit bonk; super hit coin
// gigachad: neutralS spawn shockwave; forwardS start swing, hit slam; upS start zoom; downS start hmm
```

```ts
// apps/web/src/audio/types.ts
export const RATE = 48000;
/** Một số, hoặc các điểm [giây tính từ lúc lớp bắt đầu, giá trị]. */
export type Curve = number | readonly (readonly [t: number, v: number])[];
export interface Layer {
  w: 'sine' | 'triangle' | 'square' | 'sawtooth' | 'noise';
  f?: Curve; mul?: readonly number[]; vib?: readonly [hz: number, cents: number];      // cao độ, bội âm, rung
  at?: number; a?: number; hold?: number; d?: number; g: Curve;                        // bắt đầu, lên, giữ, tắt (giây); độ mạnh
  lp?: Curve; hp?: Curve; bp?: Curve; q?: number;                                      // bộ lọc
  say?: readonly (readonly [t: number, f1: number, f2: number, f3: number])[];         // khẩu hình (formant)
  drive?: number; rep?: readonly [n: number, every: number, ratio: number];            // làm gắt; lặp lại
}
export interface Part { inst: readonly Layer[]; notes: string; roots?: string; g?: number }
export interface Tune { bpm: number; beats: number; parts: readonly Part[] }
export interface Track extends Tune { loud: number }
/** `loud`: độ to phải đạt, dB. `pri`: độ ưu tiên khi hết chỗ. `room`: [giây vang, độ vang]. */
export interface Sound { len: number; loud: number; pri: 0 | 1 | 2 | 3; room?: readonly [number, number]; layers?: readonly Layer[]; tune?: Tune }
```

```ts
// apps/web/src/audio/sounds.ts
import type { Layer, Sound, Track } from './types.ts';
type I = readonly Layer[];
// Trống và HEY ghi f bằng Hz; nhạc cụ khác ghi hệ số nhân với cao độ nốt.
const KICK: I = [{ w: 'sine', f: [[0, 190], [0.05, 62], [0.2, 46]], d: 0.2, g: 1, drive: 3 }, { w: 'noise', hp: 3000, d: 0.008, g: 0.25 }];
const CLAP: I = [{ w: 'noise', bp: 1500, q: 1.1, d: 0.2, g: 1.6, rep: [3, 0.011, 1] }], HAT: I = [{ w: 'noise', hp: 8000, d: 0.06, g: 0.5 }];
const BASS808: I = [{ w: 'sine', f: [[0, 1.6], [0.035, 1]], hold: 0.12, d: 0.42, g: 1, drive: 7 }];
const COWBELL: I = [{ w: 'square', mul: [1, 1.485], f: 1, bp: 2300, q: 0.9, d: 0.24, g: 0.7, drive: 2 }];
const LEAD: I = [{ w: 'sawtooth', mul: [1, 1.006], f: [[0, 0.944], [0.045, 1]], vib: [6, 18], lp: [[0, 4200], [0.2, 1100]], q: 2, hold: 0.04, d: 0.24, g: 0.4 }];
const VINA: I = [{ w: 'sawtooth', f: 1, lp: [[0, 1500], [0.09, 300]], q: 4, d: 0.13, g: 0.8, drive: 2 }];
const HEY: I = [{ w: 'sawtooth', mul: [1, 1.03], f: [[0, 300], [0.16, 225]], say: [[0, 560, 1850, 2600], [0.14, 420, 2150, 2800]], a: 0.015, hold: 0.09, d: 0.1, g: 1.3 }];
const BRASS: I = [{ w: 'sawtooth', mul: [1, 1.004, 0.5], f: 1, lp: [[0, 700], [0.05, 3200], [0.3, 1500]], q: 1, a: 0.02, hold: 0.1, d: 0.22, g: 0.5 }];
const wah = (hold: number): I => [{ w: 'sawtooth', mul: [1, 1.005], f: [[0, 1], [hold, 0.985], [hold + 0.3, 0.9]], vib: [5.5, 45], lp: [[0, 500], [0.1, 1600], [hold + 0.3, 600]], q: 2, a: 0.03, hold, d: 0.35, g: 0.6 }];
const BOOM: I = [{ w: 'sine', f: [[0, 190], [0.07, 74], [0.9, 43]], d: 1, g: 1, drive: 4 },
  { w: 'sawtooth', mul: [1, 1.01], f: [[0, 440], [0.06, 148], [0.6, 87]], lp: [[0, 2400], [0.4, 260]], d: 0.7, g: 0.9, drive: 3 }, { w: 'noise', bp: [[0, 1500], [0.2, 380]], q: 0.6, d: 0.4, g: 2.4 }];

export const SOUNDS = {
  uiMove: { len: 0.06, loud: -30, pri: 0, layers: [{ w: 'triangle', f: [[0, 620], [0.03, 740]], d: 0.05, g: 1 }] },
  uiConfirm: { len: 0.24, loud: -24, pri: 1, layers: [{ w: 'sine', f: [[0, 260], [0.08, 880]], d: 0.1, g: 1 }, { w: 'triangle', f: 1175, at: 0.07, d: 0.16, g: 0.6 }] },
  beep: { len: 0.2, loud: -16, pri: 2, layers: [{ w: 'square', mul: [1, 2], f: 660, lp: 5000, hold: 0.09, d: 0.09, g: 0.6 }] },
  danh: { len: 0.95, loud: -12, pri: 3, room: [0.8, 0.25], layers: [{ w: 'sawtooth', f: 125, lp: 280, g: [[0, 0], [0.02, 0.5], [0.06, 0.5], [0.07, 0]] }, { w: 'noise', bp: 3600, q: 2, at: 0.062, d: 0.02, g: 0.5 },
    { w: 'sawtooth', mul: [1, 1.012], f: [[0, 135], [0.14, 150], [0.4, 262]], say: [[0, 420, 1750, 2700], [0.05, 860, 1450, 2550], [0.17, 800, 1650, 2600], [0.28, 380, 2250, 2900], [0.46, 280, 2200, 2900]], at: 0.066, g: [[0, 0], [0.012, 3], [0.18, 3], [0.29, 1.6], [0.42, 1.1], [0.48, 0]], drive: 2 },
    { w: 'sine', f: [[0, 150], [0.1, 62]], at: 0.066, d: 0.4, g: 0.7, drive: 2 }, { w: 'noise', hp: 5200, at: 0.066, d: 0.7, g: 0.12 }] },
  hitLight: { len: 0.2, loud: -16, pri: 1, layers: [{ w: 'noise', bp: [[0, 3000], [0.06, 1300]], q: 0.7, d: 0.14, g: 1.8, rep: [2, 0.011, 1] }, { w: 'sine', f: [[0, 330], [0.06, 140]], d: 0.16, g: 0.6 }] },
  hitHeavy: { len: 1.05, loud: -11, pri: 2, room: [1, 0.3], layers: BOOM },
  slam: { len: 1.2, loud: -10, pri: 3, room: [1.1, 0.35], layers: [...BOOM, { w: 'square', mul: [1, 1.48, 2.63], f: 410, bp: 1900, q: 1, at: 0.09, d: 0.12, g: 0.22, rep: [4, 0.085, 0.93] }] },
  block: { len: 0.2, loud: -17, pri: 1, layers: [{ w: 'sine', mul: [1, 1.52, 2.9], f: [[0, 980], [0.02, 830]], d: 0.17, g: 0.8 }, { w: 'triangle', f: [[0, 260], [0.05, 170]], d: 0.12, g: 0.4 }, { w: 'noise', bp: 2400, q: 1, d: 0.03, g: 0.9 }] },
  armor: { len: 0.75, loud: -15, pri: 2, layers: [{ w: 'sine', mul: [1, 1.47, 2.09, 2.76, 3.65, 5.4], f: 560, d: 0.7, g: 0.5 }, { w: 'noise', hp: 4500, d: 0.03, g: 0.6 }] },
  counter: { len: 1, loud: -12, pri: 3, room: [1, 0.25], layers: [{ w: 'noise', bp: [[0, 2200], [0.2, 9000]], q: 3, d: 0.3, g: 0.9 }, { w: 'sine', mul: [1, 1.5, 2.01, 2.74, 3.76], f: 1240, d: 0.85, g: 0.35 }, { w: 'sine', f: [[0, 160], [0.4, 48]], at: 0.05, d: 0.5, g: 0.9, drive: 3 }] },
  bonk: { len: 0.55, loud: -12, pri: 2, layers: [{ w: 'sine', mul: [1, 2.42, 4.1], f: [[0, 690], [0.02, 520], [0.2, 470]], d: 0.2, g: 1 }, { w: 'noise', bp: 1500, d: 0.018, g: 1 }, { w: 'triangle', f: [[0, 210], [0.45, 330]], vib: [17, 420], at: 0.07, a: 0.02, d: 0.42, g: 0.3 }] },
  wow: { len: 0.66, loud: -14, pri: 2, layers: [{ w: 'noise', bp: 1500, a: 0.05, hold: 0.3, d: 0.25, g: 0.05 }, { w: 'sawtooth', f: [[0, 190], [0.2, 330], [0.6, 150]], vib: [6, 25], lp: [[0, 700], [0.09, 1000], [0.2, 5000], [0.33, 3500], [0.55, 700]],
    say: [[0, 290, 620, 2200], [0.09, 330, 720, 2300], [0.2, 880, 1380, 2700], [0.33, 780, 1150, 2600], [0.55, 320, 660, 2200]], g: [[0, 0], [0.05, 1.6], [0.2, 3], [0.4, 2.2], [0.62, 0]] }] },
  coin: { len: 0.32, loud: -20, pri: 1, layers: [{ w: 'sine', mul: [1, 1.34, 1.79, 2.41, 2.93], f: 2730, d: 0.24, g: 0.5, rep: [2, 0.045, 1.19] }, { w: 'noise', hp: 7000, d: 0.012, g: 0.4 }] },
  shockwave: { len: 0.8, loud: -13, pri: 2, layers: [{ w: 'sawtooth', mul: [1, 1.01], f: [[0, 120], [0.6, 44]], lp: [[0, 2400], [0.6, 260]], q: 5, d: 0.75, g: 0.8, drive: 3 }, { w: 'noise', bp: [[0, 1400], [0.6, 260]], q: 0.7, a: 0.02, d: 0.65, g: 1.6 }] },
  clash: { len: 0.45, loud: -16, pri: 1, layers: [{ w: 'sine', f: [[0, 380], [0.03, 1700]], d: 0.05, g: 1 }, { w: 'noise', bp: [[0, 3600], [0.35, 500]], q: 1.5, d: 0.38, g: 0.8 }, { w: 'square', f: 1400, lp: 5000, at: 0.05, d: 0.03, g: 0.25, rep: [6, 0.045, 1.12] }] },
  grab: { len: 0.26, loud: -18, pri: 2, layers: [{ w: 'noise', bp: [[0, 700], [0.09, 3000]], q: 1.4, a: 0.05, d: 0.08, g: 0.9 }, { w: 'sawtooth', f: [[0, 170], [0.12, 105]], say: [[0, 480, 1050, 2400], [0.12, 640, 1150, 2500]], at: 0.08, a: 0.008, hold: 0.04, d: 0.12, g: 1.6 }] },
  riser: { len: 0.5, loud: -15, pri: 3, layers: [{ w: 'noise', bp: [[0, 350], [0.49, 7000]], q: 2, g: [[0, 0], [0.47, 0.9], [0.49, 0]] }, { w: 'sawtooth', mul: [1, 1.5], f: [[0, 98], [0.49, 880]], vib: [24, 90], lp: [[0, 400], [0.49, 6000]], g: [[0, 0.05], [0.47, 0.5], [0.49, 0]] }] },
  land: { len: 0.16, loud: -20, pri: 0, layers: [{ w: 'triangle', f: [[0, 340], [0.05, 130]], d: 0.12, g: 1 }, { w: 'noise', bp: 700, q: 0.7, d: 0.1, g: 2 }] },
  ko: { len: 1.8, loud: -9, pri: 3, room: [1.4, 0.35], layers: [...BOOM, { w: 'sine', f: [[0, 1650], [1.05, 240]], vib: [8, 45], at: 0.18, a: 0.03, hold: 0.85, d: 0.12, g: 0.22 }, { w: 'triangle', f: 5200, d: 0.07, g: 0.14, rep: [16, 0.037, 0.955] }, { w: 'noise', bp: 480, q: 1.5, at: 1.25, d: 0.12, g: 0.9 }] },
  swing: { len: 0.17, loud: -24, pri: 0, layers: [{ w: 'noise', bp: [[0, 900], [0.07, 3200], [0.16, 1100]], q: 1.4, g: [[0, 0], [0.07, 1], [0.16, 0]] }] },
  zoom: { len: 0.42, loud: -19, pri: 1, layers: [{ w: 'sawtooth', f: [[0, 150], [0.16, 520], [0.4, 120]], lp: [[0, 700], [0.16, 2600], [0.4, 500]], q: 3, g: [[0, 0], [0.14, 0.8], [0.4, 0]] }, { w: 'noise', bp: [[0, 500], [0.16, 2500], [0.4, 600]], q: 1.2, g: [[0, 0], [0.14, 0.6], [0.4, 0]] }] },
  rocket: { len: 0.7, loud: -17, pri: 1, layers: [{ w: 'noise', bp: [[0, 300], [0.6, 2600]], q: 0.8, a: 0.03, hold: 0.2, d: 0.45, g: 0.9 }, { w: 'sine', f: [[0, 220], [0.65, 1900]], vib: [11, 60], a: 0.03, hold: 0.3, d: 0.35, g: 0.35 }] },
  hmm: { len: 0.5, loud: -20, pri: 1, layers: [{ w: 'sawtooth', f: [[0, 92], [0.2, 100], [0.46, 80]], say: [[0, 250, 1000, 2200], [0.46, 250, 1050, 2200]], g: [[0, 0], [0.06, 1], [0.35, 1], [0.48, 0]], drive: 1.5 }] },
  victory: { len: 2, loud: -13, pri: 3, tune: { bpm: 150, beats: 5, parts: [{ inst: BRASS, notes: 'C5 . C5 C5 F5 . . A5 . . G5 . C6 . . . . . . .' }, { inst: BRASS, notes: 'F4 . F4 F4 A4 . . C5 . . E5 . F5 . . . . . . .', g: 0.7 }, { inst: KICK, notes: 'X . . . X . . X . . X . X . . . . . . .' }] } },
  draw: { len: 3, loud: -15, pri: 3, tune: { bpm: 120, beats: 6, parts: [{ inst: wah(0.2), notes: 'Bb3 . . . A3 . . . Ab3 . . . . . . . . . . . . . . .' }, { inst: wah(1), notes: '. . . . . . . . . . . . G3 . . . . . . . . . . .' }] } },
} satisfies Record<string, Sound>;
export type SoundId = keyof typeof SOUNDS;

export const MUSIC = {
  phonk: { bpm: 120, beats: 4, loud: -14, parts: [{ inst: KICK, notes: 'X . . X . . X . X . . X . . X .' }, { inst: BASS808, g: 0.8, notes: 'F1 . . F1 . . Ab1 . Db2 . . C2 . . Eb1 .' }, { inst: CLAP, notes: '. . . . X . . . . . . . X . . .' },
    { inst: HAT, notes: 'x . X . x . X x x . X . x X x X' }, { inst: COWBELL, g: 2.4, notes: 'F4 . F4 Ab4 . F4 . Eb4 F4 . C4 . Db4 . C4 Eb4' }] },
  stage: { bpm: 140, beats: 64, loud: -27, parts: [{ inst: KICK, notes: 'X . . .', g: 0.8 }, { inst: CLAP, notes: '. . . . X . . .', g: 0.6 }, { inst: HAT, notes: '. . X .', g: 0.8 },
    { inst: VINA, notes: '. . 0 0 . . 0 12', roots: 'D2 D2 Bb1 Bb1 F2 F2 C2 C2', g: 0.8 }, { inst: HEY, notes: `${'. '.repeat(116)}X . . . X . . . . . . .` },
    { inst: LEAD, notes: `D5 . A4 . D5 . F5 . G5 . F5 . D5 . . . A4 . C5 . D5 . . . F5 D5 C5 . A4 . . . D5 . F5 . G5 . A5 . G5 . F5 . D5 . . . F5 . G5 F5 D5 . C5 . D5 . . . . . A4 C5
      A5 . G5 . F5 . G5 . A5 . . . C6 . A5 . G5 . F5 . D5 . F5 . G5 . . . A5 G5 F5 . G5 . . G5 . . G5 . A5 . G5 . F5 . D5 . C5 . D5 . F5 . G5 . C5 . . . . . . .
      D6 . . D6 . . C6 . A5 . . . G5 . A5 . C6 . . C6 . . A5 . G5 . . . F5 . G5 . A5 . . A5 . . G5 . F5 . . . D5 . F5 . G5 . F5 . D5 . C5 . D5 . . . . . . .
      F5 . F5 G5 A5 . G5 . F5 . D5 . C5 . . . F5 . F5 G5 A5 . C6 . A5 . G5 . F5 . . . G5 . . A5 . . G5 . . F5 . . D5 . F5 . G5 . A5 G5 F5 . D5 . C5 . . . A4 . C5 .` }] },
} satisfies Record<string, Track>;
export type TrackId = keyof typeof MUSIC;
```

**Luật chốt:** độ to theo ITU BS.1770, không có cổng lọc: qua hai bộ lọc `[b0, b1, b2, a1, a2]` = `[1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585]` và `[1, -2, 1, -1.99004745483398, 0.99007225036621]`, rồi `-0.691 + 10 * log10(trung bình bình phương)`; cửa sổ trượt mỗi lần 1/8 độ dài của nó. `laptop` là độ to khi loa mất tiếng trầm: thêm trước đó hai highpass 180 Hz (công thức RBJ), Q 0,541 và 1,307.

- [ ] **Step 1: Viết test**

```ts
// apps/web/test/sounds.test.ts
import { expect, test } from 'vitest';
import { loudness, measure } from '../src/audio/measure.ts';
import { MUSIC, SOUNDS } from '../src/audio/sounds.ts';
import { RATE } from '../src/audio/types.ts';
import type { Tune } from '../src/audio/types.ts';

const sine = (hz: number) => Float32Array.from({ length: RATE }, (_, i) => Math.sin((2 * Math.PI * hz * i) / RATE));
const seconds = (t: Tune) => (t.beats * 60) / t.bpm;

test('thước đo độ to đúng chuẩn, loa laptop mất tiếng trầm', () => {
  expect([60, 997, 10_000].map((hz) => loudness(sine(hz), 0.5).toFixed(1))).toEqual(['-6.6', '-3.0', '0.3']);
  expect([90, 180, 997].map((hz) => measure(sine(hz), 0.5).laptop.toFixed(1))).toEqual(['-28.9', '-7.0', '-3.0']);
});
test('độ dài khớp nhịp trận đấu, bản nhạc không thiếu hay gõ sai nốt', () => {
  expect([SOUNDS.riser.len, seconds(MUSIC.phonk)]).toEqual([30 / 60, 120 / 60]); // dừng hình 30 khung, cảnh Gigachad Mode 120 khung
  expect([seconds(SOUNDS.victory.tune), seconds(SOUNDS.draw.tune)]).toEqual([SOUNDS.victory.len, SOUNDS.draw.len]);
  for (const t of [MUSIC.phonk, MUSIC.stage, SOUNDS.victory.tune, SOUNDS.draw.tune]) for (const [i, p] of t.parts.entries()) {
    const notes = p.notes.trim().split(/\s+/);
    expect([(t.beats * 4) % notes.length, notes.filter((n) => !/^(\.|x|X|\d+|[A-G]b?\d)$/.test(n))], `${t.bpm} BPM, bè ${i}`).toEqual([0, []]);
  }
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run apps/web/test/sounds.test.ts`. Expected: FAIL, không tìm thấy module.
- [ ] **Step 3: Chép hai file, viết `measure.ts`, thêm `cues`. Chạy lại Step 2 tới khi PASS (2 passed).**
- [ ] **Step 4: Commit** (người điều phối): `feat(web): sound recipes and loudness meter`

---

### Task S2: Dựng tiếng từ công thức

**Files:**
- Create: `apps/web/src/audio/{synth,debug}.ts`
- Modify: `apps/web/src/main.ts`
- Test: `e2e/audio-sounds.spec.ts`

**Interfaces:**
- Consumes: mọi thứ của S1
- Produces:

```ts
export function renderSound(s: Sound): Promise<AudioBuffer>; // 1 kênh, dài đúng `len` giây
export function renderMusic(t: Track): Promise<AudioBuffer>; // dài đúng beats * 60 / bpm giây, nối vòng liền mạch
// debug.ts, gắn vào window.__meme.audio khi địa chỉ có ?debug=1
export const audioDebug: () => { SOUNDS; MUSIC; renderSound; renderMusic; measure; loudness };
export type AudioDebug = ReturnType<typeof audioDebug>;
```

**Luật chốt:**
- Mỗi lớp là một chuỗi nút, đúng thứ tự: nguồn, `say`, lowpass, highpass, bandpass, đường bao, `drive`, rồi cộng chung vào highpass 28 Hz. Mặc định `at 0, a 0.002, hold 0, d 0.1, q 0.7`.
- Đường cong nối các điểm bằng `exponentialRampToValueAtTime`. Riêng `g`: là số thì đi thẳng từ 0 lên `g` trong `a`, giữ `hold`, rồi giảm theo đường mũ về `g / 1000` trong `d`; là các điểm thì nối thẳng, điểm cuối là lúc hết lớp.
- Bội âm thứ i (từ 0) có tần số `f * mul[i]`, độ mạnh `1 / (1 + i / 2)`. `vib` là dao động sin cộng vào `detune`. `drive` k: `tanh(kx) / tanh(k)`, oversample 2x. `rep`: lặp cả lớp n lần cách nhau `every` giây, lần k nhân cao độ với `ratio ** k`.
- `say`: ba bandpass song song chạy theo F1, F2, F3, Q bằng F chia 80, 110, 170, độ mạnh 1, -0,7, 0,35.
- `noise` và tiếng vang lấy từ bộ sinh số có hạt giống cố định, không dùng `Math.random`. `room`: ConvolverNode với ồn giảm 60 dB trong chừng đó giây, cộng thêm vào tiếng gốc. 8 ms cuối mờ dần về 0.
- Cuối cùng đưa về đúng `loud`: `y = 0.7 * tanh(g * x / 0.7)`, dò `g` tới khi lệch dưới 0,05 dB. Đo bằng cửa sổ 0,1 giây; nhạc thì cả bài. Giữa hai lượt nhường luồng chính bằng `setTimeout`, nếu không menu khựng.
- Nốt nhạc: 4 bước mỗi phách, mẫu ngắn thì lặp lại. `.` nghỉ, `X` mạnh, `x` nhẹ (0,55), `Db5` tên nốt (A4 = 440 Hz), số nguyên là số nửa cung tính từ nốt trong `roots` (mỗi nốt gốc dùng cho 16 bước).
- **Không dựng cả bài bằng một đồ thị nút: bản nháp mất 116 giây.** Dựng mỗi cặp nhạc cụ và cao độ một lần, rồi cộng mảng mẫu vào vị trí `round(bước * độ dài / số bước)`. Với nhạc, đuôi nốt vượt cuối bài thì cộng vào đầu bài. Cả bộ 27 tiếng phải xong trong khoảng 2 giây.

- [ ] **Step 1: Viết test**

```ts
// e2e/audio-sounds.spec.ts
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { AudioDebug } from '../apps/web/src/audio/debug.ts';
type W = { __meme: { audio: AudioDebug }; bank: Record<string, Float32Array> };

let page: Page;
test.beforeAll(async ({ browser }) => {
  page = await browser.newPage(); await page.goto('/?debug=1');
  await page.evaluate(async () => {
    const w = window as unknown as W, { SOUNDS, MUSIC, renderSound, renderMusic } = w.__meme.audio; w.bank = {};
    for (const [id, s] of Object.entries(SOUNDS)) w.bank[id] = (await renderSound(s)).getChannelData(0);
    for (const [id, t] of Object.entries(MUSIC)) w.bank[id] = (await renderMusic(t)).getChannelData(0);
  });
});
test.afterAll(() => page.close());

test('mọi tiếng: đúng độ dài và độ to, không vỡ, không lệch DC, không lách cách ở hai đầu', async () => {
  const rows = await page.evaluate(() => {
    const { bank, __meme: { audio: { SOUNDS, MUSIC, measure } } } = window as unknown as W;
    const row = (id: string, len: number, loud: number, loop: boolean) => ({ id, len, loud, loop, got: bank[id]!.length / 48000, m: measure(bank[id]!, loop ? len : 0.1) });
    return [...Object.entries(SOUNDS).map(([id, s]) => row(id, s.len, s.loud, false)), ...Object.entries(MUSIC).map(([id, t]) => row(id, (t.beats * 60) / t.bpm, t.loud, true))];
  });
  expect(rows.length).toBe(27);
  expect(rows.filter(({ len, loud, loop, got, m }) => !(m.finite && m.peak <= 0.708 && Math.abs(m.dc) < 0.002 && Math.abs(m.loud - loud) < 0.2 && Math.abs(got - len) < 0.0001 && (loop || (m.first < 0.001 && m.last < 0.001))))).toEqual([]);
});
/** [độ to trên loa laptop (dB), độ sáng (Hz), năng lượng ở 40% cuối (dB)]. Lệch là đã hiểu sai một luật ở trên, dù độ to vẫn đúng. */
const PRINT: Record<string, readonly [number, number, number]> = {
  danh: [-12.1, 758, -34.8], hitLight: [-16.1, 4602, -45.7], hitHeavy: [-14.7, 661, -31.1], coin: [-20, 4593, -39.1], wow: [-14, 771, -7.6], grab: [-18.1, 1464, -25],
  ko: [-12.7, 709, -32.2], riser: [-15, 2863, -1.3], victory: [-15.3, 871, -7.8], phonk: [-18.2, 957, -4.5], stage: [-29.9, 1351, -4],
};
test('nghe giống bản nháp đã cân', async () => {
  const got = await page.evaluate((ids) => ids.map((id) => {
    const { bank, __meme: { audio: { MUSIC, measure } } } = window as unknown as W, x = bank[id]!; let change = 0, all = 0, end = 0;
    x.forEach((v, i) => { all += v * v; if (i) change += (v - x[i - 1]!) ** 2; if (i > x.length * 0.6) end += v * v; });
    return [measure(x, id in MUSIC ? x.length / 48000 : 0.1).laptop, (Math.asin(Math.sqrt(change / all) / 2) * 48000) / Math.PI, 10 * Math.log10(end / all)] as const;
  }), Object.keys(PRINT));
  expect(Object.entries(PRINT).map(([id, want], i) => ({ id, want, got: got[i]! })).filter(({ want, got: g }) => Math.abs(g[0] - want[0]) > 0.4 || Math.abs(g[1] / want[1] - 1) > 0.04 || Math.abs(g[2] - want[2]) > 1)).toEqual([]);
});
test('nhạc nối vòng không vấp, đuôi nốt cuối chảy tiếp về đầu bài', async () => {
  const seams = await page.evaluate(async () => {
    const { bank, __meme: { audio: { renderMusic } } } = window as unknown as W;
    const tail = await renderMusic({ bpm: 120, beats: 2, loud: -20, parts: [{ inst: [{ w: 'sine', f: 1, a: 0.01, hold: 0.6, d: 0.3, g: 1 }], notes: '. . . . . . Bb3 .' }] });
    return [bank.stage!, bank.phonk!, tail.getChannelData(0)].map((x) => {
      const n = x.length, step = (i: number) => Math.abs(x[(i + 1) % n]! - x[i % n]!); let near = 0;
      for (let i = n - 240; i < n + 240; i++) if (i !== n - 1) near = Math.max(near, step(i));
      return step(n - 1) / near;
    });
  });
  for (const jump of seams) expect(jump).toBeLessThan(1.05); // bước nhảy ở chỗ nối không lớn hơn các bước quanh nó
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npm run e2e -- audio-sounds`. Expected: FAIL, `window.__meme` chưa có `audio`.
- [ ] **Step 3: Viết `synth.ts`, `debug.ts`, nối vào `main.ts` tới khi PASS (3 passed).** Test giữa trượt thì sửa cách dựng, không sửa số trong test.
- [ ] **Step 4: Commit** (người điều phối): `feat(web): render every sound in the browser`

---

### Task S3: Lúc nào kêu tiếng gì

**Files:**
- Create: `apps/web/src/audio/director.ts`
- Modify: `apps/web/src/match/match.ts` (chỉ khi chưa gộp giai đoạn 4: thêm `readonly confirmedFrame: number` vào `Match`, `LocalMatch` trả `state.frame`)
- Test: `apps/web/test/director.test.ts`

**Interfaces:**
- Consumes: `Match`, `GameEvent`, `GameState`, `effectKey`, `SOUNDS`, `Skin.cues`
- Produces:

```ts
export const MAX_VOICES = 8, MAX_SAME = 3;
export interface AudioOut {
  play(slot: number, id: SoundId, o: { gain: number; rate: number; pan: number }): void; // ô đang kêu thì tiếng cũ tắt
  music(track: TrackId | null, at: number): void; // bắt đầu từ giây `at` của bài
  duck(level: number): void;                      // hạ nhạc nền, 1 là bình thường
  stopAll(): void;
}
export class AudioDirector {
  constructor(out: AudioOut, pair: readonly [Skin, Skin]);
  update(match: Pick<Match, 'state' | 'confirmedFrame'>, events: readonly GameEvent[]): void; // mỗi lần vẽ gọi một lần
  pause(on: boolean): void; dispose(): void;
}
```

**Luật chốt:**
- **Tiếng ngắn theo sự kiện, phát ngay** dù khung đó mới là dự đoán. **Tiếng dài và nhạc đọc từ `state`**, chỉ phát khi khung bắt đầu của nó không lớn hơn `confirmedFrame`: `frame - phaseFrame`, với cảnh cinematic là `frame - cinematic.frame`. Sự kiện `ko`, `roundEnd`, `matchEnd`, `cinematicStart` vì vậy bị bỏ qua.

| Sự kiện | Tiếng (rate mặc định lệch tối đa 3% theo `frame % 5` cho đỡ máy móc) |
|---|---|
| `fight`, `superFreeze`, `projectileClash` | `danh`, `riser`, `clash` |
| `armor`, `counter`, `grab`, `land` | tiếng cùng tên; `knockdown` là `land` rate 0,7, gain 2 |
| `moveStart` | `cues.start`; đòn thường là `swing`, rate 1,25 (nhẹ) hoặc 0,85 (mạnh) |
| `projectileSpawn` | `cues.spawn` |
| `hit` | `cues.hit`; không có thì đòn nhẹ là `hitLight`, rate thêm 0,04 mỗi đòn combo (tối đa 6 lần), còn lại `hitHeavy`. `coin` lên nửa cung mỗi đồng: `2 ** (((value - 1) % 12) / 12)` |
| `block` | `block`; đỡ mưa xu là `coin` rate 0,75, gain 0,5 |
| `cinematicHit` | `hitHeavy` rate `1 + 0.05 * value`; cú thứ 4 là `slam` |

- Theo `state`, mỗi mốc một lần: `intro` cứ 50 khung một `beep`; `roundEnd` là `ko` nếu có người hết máu, hết giờ thì `draw`; `matchEnd` là `victory`, hoà thì `draw`.
- Nhạc: `matchEnd` im; cinematic đã xác nhận là `phonk`; còn lại `stage`. Vào giữa chừng thì bắt đầu đúng chỗ (`cinematic.frame / 60`, `frame / 60`). `duck` 0,35 trong `roundEnd`, 0,25 khi dừng hình hoặc cinematic chưa xác nhận.
- Chống phát trùng: bỏ sự kiện có `effectKey` đã gặp, sự kiện cũ hơn 12 khung, và cùng một tiếng cách nhau dưới 5 khung (tính theo lúc phát hoặc theo khung của sự kiện: đoán sai 1 khung thì vẫn là cú đánh đó).
- 8 ô tiếng, mỗi loại tối đa 3 ô (đủ 3 thì thay cái cũ nhất). Hết ô thì thay tiếng cũ nhất trong nhóm `pri` thấp nhất; cả nhóm đó vẫn cao hơn tiếng mới thì bỏ tiếng mới. `pan` = `(x / 32000 - 1) * 0.6`, chặn ở ±0,5.
- `pause(true)` tắt nhạc và bỏ qua mọi `update` cho tới `pause(false)`: `FightScene` vẫn vẽ khi tạm dừng, không làm vậy thì nhạc bật lại ngay.

- [ ] **Step 1: Viết test**

```ts
// apps/web/test/director.test.ts
import { expect, test } from 'vitest';
import { Btn, createMatch } from '@meme/sim';
import type { CharacterId, GameEvent, GameState } from '@meme/sim';
import { AudioDirector, MAX_SAME, MAX_VOICES } from '../src/audio/director.ts';
import type { AudioOut } from '../src/audio/director.ts';
import { SOUNDS } from '../src/audio/sounds.ts';
import type { SoundId } from '../src/audio/sounds.ts';
import { skins } from '../src/characters/skins.ts';
import { LocalMatch } from '../src/match/match.ts';
const { RIGHT, LEFT, LIGHT, HEAVY, SPECIAL } = Btn;

/** Đầu ra giả ghi lại mọi lệnh. `at` là một lần vẽ ở khung `frame`, đã xác nhận tới `confirmedFrame`; trả về các lệnh mới. */
function setup(p1: CharacterId = 'doge', p2: CharacterId = 'gigachad') {
  const log: string[] = [], plays: { slot: number; id: SoundId; rate: number }[] = [];
  const out: AudioOut = { play: (slot, id, o) => { log.push(id); plays.push({ slot, id, rate: o.rate }); }, music: (t, s) => log.push(`nhạc ${t ?? 'tắt'} ${s.toFixed(2)}`), duck: (v) => log.push(`nền ${v}`), stopAll: () => log.push('tắt hết') };
  const director = new AudioDirector(out, [skins[p1], skins[p2]]);
  const at = (frame: number, events: GameEvent[] = [], change: Partial<GameState> = {}, confirmedFrame = frame) => {
    const from = log.length; director.update({ state: Object.assign(createMatch(p1, p2), { phase: 'fight', frame }, change), confirmedFrame }, events); return log.slice(from);
  };
  return { log, plays, director, at };
}
const hit = (frame: number, o: Partial<GameEvent> = {}): GameEvent => ({ frame, type: 'hit', fighter: 0, move: 'standH', x: 32000, y: 0, value: 1, ...o });

/** Đánh thật bằng sim, mỗi tick một lần vẽ. `most(id)`: nhiều nhất mấy tiếng (loại đó) kêu cùng lúc. */
function play(p1: CharacterId, p2: CharacterId, input: (frame: number) => readonly [number, number], frames: number) {
  const t = setup(p1, p2), slots: { id: SoundId; until: number }[] = [], busy: SoundId[][] = []; let f = 0;
  const m = new LocalMatch({ characters: [p1, p2], sources: [{ read: () => input(f)[0], dispose() {} }, { read: () => input(f)[1], dispose() {} }], rules: { infiniteTime: true, autoRefill: true } });
  for (; f < frames; f++) {
    m.tick(); const n = t.plays.length; t.director.update(m, m.drainEvents());
    for (const p of t.plays.slice(n)) slots[p.slot] = { id: p.id, until: f + (SOUNDS[p.id].len / p.rate) * 60 };
    busy.push(slots.filter((s) => s && s.until > f).map((s) => s.id));
  }
  return { ...t, most: (id?: SoundId) => Math.max(...busy.map((b) => b.filter((x) => !id || x === id).length)) };
}

test('rollback chạy lại: không phát trùng, lệch một khung cũng không, quá cũ thì bỏ', () => {
  const { at } = setup(); at(90);
  expect(at(100, [hit(100)], {}, 95)).toEqual(['hitHeavy']);
  expect(at(103, [hit(100)], {}, 100)).toEqual([]);
  expect(at(106, [hit(101)], {}, 103)).toEqual([]);
  expect(at(130, [hit(130)])).toEqual(['hitHeavy']);
  expect(at(200, [hit(180)])).toEqual([]);
});
test('phonk chờ khung mở cảnh được xác nhận rồi vào đúng chỗ trong bài', () => {
  const { at } = setup('gigachad', 'doge'), scene = (frame: number) => ({ cinematic: { attacker: 0 as const, frame } });
  expect(at(199)).toEqual(['nhạc stage 3.32']);
  expect(at(203, [], scene(3), 198)).toEqual(['nền 0.25']); // cảnh mở ở khung 200, mới là dự đoán
  expect(at(204, [], {}, 199)).toEqual(['nền 1']);          // đoán sai: phonk chưa từng kêu
  expect(at(218, [], scene(8), 210)).toEqual(['nhạc phonk 0.13']);
  expect(at(330)).toEqual(['nhạc stage 5.50']);
});
test('KO chờ xác nhận, mỗi hiệp một lần; hết trận thì tắt nhạc', () => {
  const { at } = setup(), fighters = createMatch('doge', 'gigachad').fighters; fighters[1].hp = 0; at(500);
  const end = (phaseFrame: number) => ({ phase: 'roundEnd' as const, phaseFrame, fighters });
  expect(at(503, [], end(2), 500)).toEqual(['nền 0.35']);
  expect(at(505, [], end(4), 501)).toEqual(['ko']);
  expect(at(506, [], end(5), 502)).toEqual([]);
  expect(at(621, [], { phase: 'matchEnd', winner: 0 })).toEqual(['victory', 'nhạc tắt 10.35', 'nền 1']);
});
test('hết 8 ô thì tiếng quan trọng giành chỗ của tiếng phụ', () => {
  const { at, plays } = setup(), e = (type: GameEvent['type'], move: GameEvent['move'] = null) => hit(100, { type, move }); at(90);
  at(100, [e('moveStart', 'standL'), e('land'), e('hit', 'standL'), e('block'), e('projectileClash'), e('moveStart', 'forwardS'), e('moveStart', 'upS'), e('armor'), e('grab'), e('counter')]);
  expect(plays.map((p) => p.slot)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 0, 1]); // grab đè tiếng vung tay, counter đè tiếng tiếp đất
  expect(at(106, [hit(106, { type: 'moveStart' })])).toEqual([]);
});
test('mưa xu thật: 12 tiếng cao dần, không quá 3 tiếng chồng nhau', () => {
  const rain = play('doge', 'gigachad', (f) => [f === 200 ? HEAVY | SPECIAL : 0, 0], 420), rates = rain.plays.filter((p) => p.id === 'coin').map((p) => p.rate);
  expect([rates.length, rates[0], rates.every((r, i) => i === 0 || r > rates[i - 1]!), rain.most('coin') <= MAX_SAME]).toEqual([12, 1, true, true]);
});
test('Gigachad Mode thật: đúng thứ tự tiếng và nhạc', () => {
  expect(play('gigachad', 'doge', (f) => [f < 260 ? RIGHT : f === 262 ? HEAVY | SPECIAL : 0, 0], 430).log)
    .toEqual(['beep', 'nhạc stage 0.02', 'beep', 'beep', 'danh', 'riser', 'nền 0.25', 'nền 1', 'grab', 'nhạc phonk 0.00', 'hitHeavy', 'hitHeavy', 'hitHeavy', 'slam', 'nhạc stage 6.97']);
});
test('bấm loạn 60 giây không quá 8 tiếng; tạm dừng thì im dù cảnh vẫn vẽ; dispose thì im hẳn', () => {
  const keys = [LIGHT, HEAVY, SPECIAL, RIGHT | SPECIAL, LEFT, RIGHT, HEAVY | SPECIAL, 0];
  const t = play('doge', 'doge', (f) => [keys[(Math.trunc(f / 5) * 7) % 8]!, keys[(Math.trunc(f / 6) * 3) % 8]!], 3600);
  expect(t.most()).toBeLessThanOrEqual(MAX_VOICES);
  t.at(5000); t.director.pause(true); expect([t.log.at(-1), t.at(5001, [hit(5001)])]).toEqual(['nhạc tắt 0.00', []]);
  t.director.pause(false); expect(t.at(5002)).toEqual(['nhạc stage 83.37']);
  t.director.dispose(); t.director.dispose(); expect([t.at(5100, [hit(5100)]), t.log.filter((x) => x === 'tắt hết').length]).toEqual([[], 1]);
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run apps/web/test/director.test.ts`. Expected: FAIL, không tìm thấy module.
- [ ] **Step 3: Viết `director.ts` tới khi PASS (7 passed).**
- [ ] **Step 4: Commit** (người điều phối): `feat(web): audio director that survives rollback`

---

### Task S4: Bộ trộn và mở khoá âm thanh

**Files:**
- Create: `apps/web/src/audio/{mixer,engine,soundboard}.ts`
- Modify: `apps/web/src/audio/debug.ts`, `apps/web/src/main.ts`
- Test: `apps/web/test/mixer.test.ts`, `e2e/audio-engine.spec.ts`

**Interfaces:**
- Consumes: `renderSound`, `renderMusic`, `AudioOut`, `MAX_VOICES`, `DEFAULTS`
- Produces:

```ts
export interface Levels { volume: { master: number; music: number; sfx: number }; muted: boolean } // Settings của R1 khớp sẵn
export function busGains(l: Levels): { master: number; music: number; sfx: number };
export interface Mixer { sfx: AudioNode; music: AudioNode; duck: GainNode; out: AudioNode; apply(l: Levels): void }
export function createMixer(ctx: BaseAudioContext): Mixer;
export interface PlayOptions { when: number; gain?: number; rate?: number; pan?: number; loop?: boolean; offset?: number; fadeIn?: number }
export function playBuffer(ctx: BaseAudioContext, to: AudioNode, buffer: AudioBuffer, o: PlayOptions): (at: number, fade: number) => void; // trả về hàm tắt êm
export class AudioEngine implements AudioOut {
  readonly bank: Map<SoundId | TrackId, AudioBuffer>; ctx: AudioContext | null; mixer: Mixer | null; // null tới khi mở khoá
  load(): Promise<void>; unlockOn(target: EventTarget): void; apply(l: Levels): void; ui(id: SoundId): void;
}
export function soundboard(engine: AudioEngine): HTMLElement; // trang /?sounds=1: mỗi tiếng một nút, và nút tắt nhạc
// audioDebug(engine) thêm: engine, createMixer, playBuffer
```

**Luật chốt:**
- Đường đi: nhạc → `duck` → music; hiệu ứng → sfx; cả hai → master → DynamicsCompressor (threshold -3, knee 0, ratio 20, attack 0,001, release 0,12) → gain 0,82 → loa. WebAudio bắt bộ nén tự nâng 1,7 dB; thiếu 0,82 thì kéo hết các thanh là vỡ tiếng (đo được +0,75 dBFS).
- Hệ số của thanh trượt là `(phần trăm / 100) ** 2`; riêng nhạc nhân thêm 3,24, vì công thức được cân khi nhạc và hiệu ứng cùng hệ số mà mặc định của R1 là 50 và 90. Thiếu số này thì nhạc mặc định nhỏ hơn đòn nhẹ 21 dB, coi như không nghe thấy. Đổi mức bằng `setTargetAtTime` 0,02 giây.
- `AudioContext` (48 kHz) chỉ tạo khi người chơi bấm thật: nghe `keydown`, `pointerdown`, `pointerup` ở pha capture, kiểm tra `navigator.userActivation.hasBeenActive`, gọi `resume()`, và nghe tiếp cho tới khi `running`. `Esc` không tính là bấm. Tạo sớm hơn thì Chrome in cảnh báo.
- Trước lúc đó mọi hàm gọi được mà không lỗi; nhạc xin lúc còn khoá hoặc chưa dựng xong thì nhớ lại, được là kêu. Không mở được thiết bị thì game vẫn chạy, chỉ im tiếng.
- `load()` dựng lần lượt, hiệu ứng trước, nhạc sau. Đổi bài thì mờ dần 0,12 giây; chiếm ô thì 0,02 giây. Tiếng menu dùng ô riêng (ô 8). Tab bị ẩn thì `suspend()`, hiện lại thì `resume()`.

- [ ] **Step 1: Viết test**

```ts
// apps/web/test/mixer.test.ts
import { expect, test } from 'vitest';
import { busGains } from '../src/audio/mixer.ts';
import { DEFAULTS } from '../src/settings/settings.ts';

const at = (master: number, music: number, sfx: number, muted = false) => busGains({ volume: { master, music, sfx }, muted });
test('ở mức mặc định của Cài đặt, nhạc và hiệu ứng giữ đúng tương quan đã cân', () => {
  const g = busGains(DEFAULTS);
  expect(g.music / g.sfx).toBeCloseTo(1, 2);
});
test('kéo về 0 hoặc tắt tiếng là im hẳn, nửa thanh còn một phần tư', () => {
  expect([at(100, 0, 0).music, at(100, 0, 0).sfx, at(80, 50, 90, true).master]).toEqual([0, 0, 0]);
  expect([at(50, 50, 50).master, at(50, 50, 50).sfx, at(100, 50, 100).music / at(100, 100, 100).music]).toEqual([0.25, 0.25, 0.25]);
});
```

```ts
// e2e/audio-engine.spec.ts
import { expect, test } from '@playwright/test';
import type { AudioDebug } from '../apps/web/src/audio/debug.ts';
type W = { __meme: { audio: AudioDebug } };
const engine = 'window.__meme.audio.engine';

test('chưa bấm gì thì im và không lỗi; Esc không mở khoá; phím thường thì mở', async ({ page }) => {
  const problems: string[] = []; page.on('pageerror', (e) => problems.push(String(e))); page.on('console', (m) => { if (m.type() !== 'log') problems.push(m.text()); });
  await page.addInitScript('const A = AudioContext; window.made = 0; window.AudioContext = class extends A { constructor(o) { super(o); window.made++; } }');
  await page.goto('/?debug=1&sounds=1');
  // Chrome tính `page.evaluate` là một cú bấm của người dùng, nên ở đây phải hỏi qua CDP.
  const cdp = await page.context().newCDPSession(page);
  const ask = async (expression: string): Promise<unknown> => { const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
  await expect.poll(() => ask(`${engine}.bank.size`), { timeout: 20_000 }).toBe(27);
  await ask(`${engine}.play(0, 'hitHeavy', { gain: 1, rate: 1, pan: 0 }); ${engine}.ui('uiMove'); ${engine}.duck(0.5); ${engine}.duck(1); ${engine}.stopAll()`);
  await page.keyboard.press('Escape');
  expect([await ask('window.made'), await ask('navigator.userActivation.hasBeenActive')]).toEqual([0, false]);
  await ask(`${engine}.music('stage', 0)`); // xin nhạc lúc còn khoá
  await page.keyboard.press('KeyJ');
  await expect.poll(() => ask(`${engine}.ctx?.state`)).toBe('running');
  await ask(`(() => { const { ctx, mixer } = ${engine}; window.tap = ctx.createAnalyser(); mixer.out.connect(window.tap); })()`);
  await expect.poll(() => ask('(() => { const d = new Float32Array(2048); window.tap.getFloatTimeDomainData(d); return Math.max(...d); })()')).toBeGreaterThan(0.02);
  await page.keyboard.press('KeyK'); await page.mouse.click(5, 700);
  expect([await ask('window.made'), problems]).toEqual([1, []]);
});
test('mưa xu cùng phonk, KO và tiếng hô, mọi thanh ở 100: không vỡ tiếng, từng đồng xu vẫn tách bạch', async ({ page }) => {
  await page.goto('/?debug=1&sounds=1');
  await page.waitForFunction(() => (window as unknown as W).__meme.audio.engine.bank.size === 27, null, { timeout: 20_000 });
  const r = await page.evaluate(async () => {
    const { engine: { bank }, createMixer, playBuffer } = (window as unknown as W).__meme.audio;
    const render = async (crowd: boolean) => {
      const ctx = new OfflineAudioContext(1, 48000 * 3, 48000), mix = createMixer(ctx); mix.apply({ volume: { master: 100, music: 100, sfx: 100 }, muted: false });
      for (let k = 0; k < 12; k++) playBuffer(ctx, mix.sfx, bank.get('coin')!, { when: 0.5 + (k * 7) / 60, rate: 2 ** (k / 12) }); // cách nhau 7 khung như trong trận
      if (crowd) { playBuffer(ctx, mix.music, bank.get('phonk')!, { when: 0, loop: true }); for (const id of ['ko', 'danh', 'slam', 'hitHeavy', 'counter'] as const) playBuffer(ctx, mix.sfx, bank.get(id)!, { when: 0.9 }); }
      return (await ctx.startRendering()).getChannelData(0);
    };
    const coins = await render(false), db = (from: number, to: number) => { let s = 0; for (let i = Math.round(from * 48000); i < to * 48000; i++) s += coins[i]! ** 2; return 10 * Math.log10(s / ((to - from) * 48000)); };
    const drops = Array.from({ length: 11 }, (_, k) => { const t = 0.5 + (k * 7) / 60; return Math.max(...[0, 1, 2, 3, 4, 5].map((i) => db(t + i / 100, t + (i + 1) / 100))) - db(t + 7 / 60 - 0.01, t + 7 / 60); });
    return { peak: (await render(true)).reduce((a, v) => Math.max(a, Math.abs(v)), 0), drop: Math.min(...drops) };
  });
  expect(r.peak).toBeLessThan(0.95);
  expect(r.drop).toBeGreaterThan(8); // đồng trước nhỏ đi ít nhất 8 dB rồi đồng sau mới rơi
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run apps/web/test/mixer.test.ts` và `npm run e2e -- audio-engine`. Expected: cả hai FAIL.
- [ ] **Step 3: Viết `mixer.ts`, `engine.ts`, `soundboard.ts`, nối vào `main.ts` tới khi PASS (2 và 2 passed).**
- [ ] **Step 4: Commit** (người điều phối): `feat(web): audio engine, mixer and soundboard page`

---

### Task S5: Nối vào game và nghe thử

**Files:**
- Create: `apps/web/src/audio/uiSounds.ts`
- Modify: `apps/web/src/main.ts`, `apps/web/src/render/{gameHost,FightScene}.ts`, `apps/web/src/ui/app.ts`, `apps/web/src/ui/screens/{select,settings}.ts`, `docs/playtest.md`
- Test: `e2e/audio-match.spec.ts`

**Interfaces:**
- Consumes: `AudioEngine`, `AudioDirector`, `SettingsStore`, `App`, `GameHost`, `FightScene`
- Produces:

```ts
export function createGameHost(parent: HTMLElement, audio: AudioOut): GameHost;
export type UiAudio = Pick<AudioEngine, 'ui' | 'music'>;
// App: constructor(root, host, settings, audio: UiAudio), thêm readonly audio: UiAudio
export function uiSounds(root: HTMLElement, engine: Pick<AudioEngine, 'ui'>): void;
```

**Luật chốt:**
- `main.ts`: `unlockOn(window)`, gọi `load()` không chờ, `apply(settings.value)` rồi `settings.onChange`.
- `gameHost`: `play` tạo `AudioDirector` mới, `pause(on)` gọi `director.pause(on)`, `stop` gọi `dispose`. Cấu hình Phaser thêm `audio: { noAudio: true }`, nếu không Phaser tự mở `AudioContext` thứ hai.
- `FightScene` gọi `drainEvents()` đúng một lần mỗi lần vẽ rồi đưa cùng mảng đó cho director và hiệu ứng; gọi hai lần thì bên sau không nhận được gì.
- Với `?debug=1`, `App.startMatch` thêm `match`, `skip` vào `window.__meme` có sẵn; gán object mới là mất `audio`.
- Menu không có nhạc. Riêng màn Cài đặt phát `stage` để nghe thử khi kéo thanh, rời màn thì tắt.
- `uiSounds` nghe chung ở `#ui`: phím đưa focus từ nút này sang nút khác là `uiMove`; bấm nút hoặc kéo xong một thanh là `uiConfirm`. Màn chọn nhân vật điều khiển bằng phím nên tự gọi `app.audio.ui`: con trỏ thật sự di chuyển thì `uiMove`, chốt nhân vật thì `uiConfirm`.

- [ ] **Step 1: Viết test**

```ts
// e2e/audio-match.spec.ts
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { AudioDebug } from '../apps/web/src/audio/debug.ts';
type W = { __meme: { audio: AudioDebug }; heard: string[] };

/** Đỉnh tín hiệu ra loa trong `ms` mili giây, sau khi chờ 0,3 giây cho tiếng cũ tắt. */
const level = (page: Page, ms: number) => page.evaluate(async (time) => {
  await new Promise((r) => setTimeout(r, 300));
  const { ctx, mixer } = (window as unknown as W).__meme.audio.engine; if (!ctx || !mixer) return -1;
  const tap = ctx.createAnalyser(), d = new Float32Array(tap.fftSize), end = performance.now() + time; let top = 0; mixer.out.connect(tap);
  while (performance.now() < end) { await new Promise((r) => setTimeout(r, 20)); tap.getFloatTimeDomainData(d); for (const v of d) top = Math.max(top, Math.abs(v)); }
  mixer.out.disconnect(tap); return top;
}, ms);
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('kéo thanh âm lượng nghe ngay; vào trận có nhạc; tạm dừng, về menu thì im; chỉ một AudioContext', async ({ page }) => {
  await page.addInitScript('const A = AudioContext; window.made = 0; window.AudioContext = class extends A { constructor(o) { super(o); window.made++; } }');
  await page.goto('/?debug=1');
  await page.waitForFunction(() => (window as unknown as W).__meme.audio.engine.bank.size === 27, null, { timeout: 20_000 });
  await button(page, 'Cài đặt').click();
  await page.getByLabel('Hiệu ứng').fill('0'); await page.getByLabel('Nhạc').fill('100');
  const full = await level(page, 1200); expect(full).toBeGreaterThan(0.2);
  await page.getByLabel('Nhạc').fill('50');
  const half = await level(page, 1200); expect(half / full).toBeGreaterThan(0.15); expect(half / full).toBeLessThan(0.4); // nửa thanh còn 1/4
  await page.getByLabel('Tắt tiếng').check(); expect(await level(page, 300)).toBeLessThan(0.001);
  await page.getByLabel('Tắt tiếng').uncheck(); expect(await level(page, 900)).toBeGreaterThan(0.03);
  await button(page, 'Xong').click(); expect(await level(page, 300)).toBeLessThan(0.001);
  await button(page, '2 người 1 máy').click(); await page.keyboard.press('KeyJ'); await page.keyboard.press('Comma');
  await page.waitForFunction('window.__meme.match?.state.frame > 5'); expect(await level(page, 900)).toBeGreaterThan(0.03);
  await page.keyboard.press('Escape'); expect(await level(page, 300)).toBeLessThan(0.001);
  await button(page, 'Chơi tiếp').click(); expect(await level(page, 900)).toBeGreaterThan(0.03);
  await page.keyboard.press('Escape'); await button(page, 'Về màn chính').click(); expect(await level(page, 300)).toBeLessThan(0.001);
  expect(await page.evaluate('window.made')).toBe(1);
});
test('menu có tiếng khi dùng bàn phím', async ({ page }) => {
  await page.goto('/?debug=1'); await button(page, 'Luyện tập').waitFor();
  await page.evaluate(() => { const w = window as unknown as W; w.heard = []; w.__meme.audio.engine.ui = (id) => { w.heard.push(id); }; });
  await page.keyboard.press('Tab'); await page.keyboard.press('Enter');                                      // sang nút Luyện tập, bấm
  await page.keyboard.press('KeyA'); await page.keyboard.press('KeyD'); await page.keyboard.press('KeyJ');   // đang ở mép trái, sang Gigachad, chốt
  expect(await page.evaluate('window.heard')).toEqual(['uiMove', 'uiConfirm', 'uiMove', 'uiConfirm']);
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npm run e2e -- audio-match`. Expected: FAIL.
- [ ] **Step 3: Viết `uiSounds.ts` và nối vào các file trên.** Run: `npm run check && npm run e2e`. Expected: tất cả PASS.
- [ ] **Step 4: Commit** (người điều phối): `feat(web): sound in menus and matches`
- [ ] **Step 5: Chủ dự án nghe thử.** Mở `npm run dev`, vào `/?sounds=1` bấm từng nút, rồi đánh một trận. Ghi câu trả lời vào `docs/playtest.md`:
  1. "ĐÁNH!" và "wow" có nghe ra chữ không?
  2. Đòn nặng có đã tai trên loa laptop không? KO, "bonk", mưa xu có buồn cười không?
  3. Nhạc nền nghe 3 phút có bực không? Có át tiếng đánh không?
  4. Gigachad Mode có ra chất phonk không? Nhạc này 120 nhịp mỗi phút để vừa đúng một vòng 2 giây và bốn cú đánh rơi vào phách; phonk thường nhanh hơn, 130 đến 145.
- [ ] **Step 6: Sửa theo góp ý, chỉ trong `sounds.ts`.** Đổi công thức thì chạy lại `npm run e2e -- audio-sounds` và cập nhật số của tiếng đó trong `PRINT`. Commit: `fix(web): tune sounds after listening`

---

### Task R1: Cài đặt và đổi phím

**Files:**
- Create: `apps/web/src/settings/{settings,keyLabel}.ts`, `apps/web/src/ui/screens/settings.ts`
- Modify: `apps/web/src/main.ts`, `apps/web/src/ui/app.ts`, `apps/web/src/ui/screens/{title,select}.ts`, màn online (dùng `inputDelay`)
- Test: `apps/web/test/settings.test.ts`, `apps/web/test/keyLabel.test.ts`, `e2e/settings.spec.ts`

**Interfaces:**
- Consumes: `Action`, `Bindings`, `P1_KEYS`, `P2_KEYS`, `KeyboardSource`, `App`, `Screen`
- Produces:

```ts
export type KeyPair = readonly [Bindings, Bindings];
export interface Settings { volume: { master: number; music: number; sfx: number }; muted: boolean; inputDelay: number; keys: KeyPair }
export const DEFAULTS: Settings; // 80 / 50 / 90, không tắt tiếng, 2 khung, phím mặc định
export function parseSettings(text: string | null): Settings;
export class SettingsStore {
  constructor(storage: Pick<Storage, 'getItem' | 'setItem'>);
  get value(): Settings; update(change: Partial<Settings>): void; onChange(fn: (s: Settings) => void): () => void;
}
export function rebind(keys: KeyPair, player: 0 | 1, action: Action, code: string): KeyPair;
export function keyLabel(code: string): string;
// App nhận thêm: constructor(root, host, settings: SettingsStore), readonly settings: SettingsStore
export function settingsScreen(app: App, o: { back(): void }): Screen;
```

**Luật chốt:**
- Lưu ở `localStorage`, khoá `meme.settings`. Mục nào hỏng hoặc ngoài khoảng (âm lượng 0 đến 100, độ trễ 0 đến 4, số nguyên) thì mục đó về mặc định. Trình duyệt cấm lưu trữ thì vẫn chơi được.
- Đổi sang phím đang dùng cho việc khác: hai hành động đổi phím cho nhau; nếu hành động kia còn phím thứ hai thì chỉ mất phím bị lấy. Không gán được `Escape`, `Enter`, `Tab`, `F1` đến `F12`, phím Windows, và sự kiện có `code` rỗng (Unikey).
- Màn chọn nhân vật cũng dùng phím trái, phải, Nhẹ đã đổi.
- Bố cục: ba thanh trượt `Âm lượng chung`, `Nhạc`, `Hiệu ứng`; ô `Tắt tiếng`; `Độ trễ phím khi online` 0 đến 4 khung kèm chú thích `Mạng xa hoặc hay giật thì tăng lên 3, 4`; bảng phím hai cột `Người 1`, `Người 2`; `Đặt lại mặc định`; `Xong`. Nút phím có `aria-label` dạng `Người 1, Nhẹ: J`; đang chờ thì chữ là `Bấm phím mới…`, `Esc` để thôi.

- [ ] **Step 1: Viết test**

```ts
// apps/web/test/settings.test.ts
import { describe, expect, test, vi } from 'vitest';
import { P1_KEYS, P2_KEYS } from '../src/input/keyboard.ts';
import { DEFAULTS, SettingsStore, parseSettings, rebind } from '../src/settings/settings.ts';

const memory = (start: string | null = null) => { let v = start; return { getItem: () => v, setItem: (_k: string, x: string) => { v = x; } }; };

test('lưu rồi mở lại vẫn còn, người nghe được báo ngay', () => {
  const disk = memory(), a = new SettingsStore(disk), heard = vi.fn(), stop = a.onChange(heard);
  a.update({ inputDelay: 4, volume: { master: 10, music: 0, sfx: 100 } });
  expect(heard).toHaveBeenCalledTimes(1);
  stop(); a.update({ muted: true });
  expect(heard).toHaveBeenCalledTimes(1);
  expect(new SettingsStore(disk).value).toEqual({ ...DEFAULTS, inputDelay: 4, muted: true, volume: { master: 10, music: 0, sfx: 100 } });
});
test.each([null, '', '{hỏng', '[]', '7', '{"volume":{"master":999,"sfx":"to"},"inputDelay":2.5,"muted":"có","keys":[{"left":[]}]}'])('dữ liệu hỏng %s thì dùng mặc định', (text) => {
  expect(parseSettings(text)).toEqual(DEFAULTS);
});
test('chỉ sai một mục thì giữ các mục còn lại', () => {
  expect(parseSettings('{"volume":{"master":-1,"music":7},"inputDelay":3}')).toEqual({ ...DEFAULTS, inputDelay: 3, volume: { ...DEFAULTS.volume, music: 7 } });
});
test('trình duyệt cấm lưu trữ thì vẫn đổi được trong phiên', () => {
  const no = () => { throw new Error('bị chặn'); }, s = new SettingsStore({ getItem: no, setItem: no });
  s.update({ muted: true });
  expect(s.value.muted).toBe(true);
});
describe('đổi phím', () => {
  const keys = [P1_KEYS, P2_KEYS] as const;
  test('phím trống thì gán thẳng', () => {
    expect(rebind(keys, 0, 'light', 'KeyU')).toEqual([{ ...P1_KEYS, light: ['KeyU'] }, P2_KEYS]);
  });
  test('phím đang dùng thì hai hành động đổi chỗ, không ai mất phím', () => {
    expect(rebind(keys, 0, 'light', 'KeyK')[0]).toMatchObject({ light: ['KeyK'], heavy: ['KeyJ'] });
    const [p1, p2] = rebind(keys, 0, 'light', 'Numpad1'); // P2 còn phím dấu phẩy nên chỉ mất Numpad1
    expect([p1.light, p2.light]).toEqual([['Numpad1'], ['Comma']]);
  });
  test('không gán được phím hệ thống và phím Unikey nuốt', () => {
    for (const code of ['Escape', 'Enter', 'F1', 'F5', 'Tab', '']) expect(rebind(keys, 0, 'light', code)).toEqual(keys);
  });
});
```

```ts
// apps/web/test/keyLabel.test.ts
import { expect, test } from 'vitest';
import { keyLabel } from '../src/settings/keyLabel.ts';
test('tên phím dễ đọc', () => {
  expect(['KeyA', 'Digit5', 'Numpad1', 'ArrowLeft', 'Comma', 'ShiftLeft', 'Space'].map(keyLabel)).toEqual(['A', '5', 'Số 1', '←', ',', 'Shift trái', 'Cách']);
});
```

```ts
// e2e/settings.spec.ts
import { expect, test } from '@playwright/test';

test('đổi phím Nhẹ của P1 sang U: dùng được ngay và tải lại trang vẫn còn', async ({ page }) => {
  await page.goto('/?debug=1');
  await page.getByRole('button', { name: 'Cài đặt' }).click();
  await page.getByRole('button', { name: 'Người 1, Nhẹ: J', exact: true }).click();
  await page.keyboard.press('KeyU');
  await expect(page.getByRole('button', { name: 'Người 1, Nhẹ: U', exact: true })).toBeVisible();
  await page.screenshot({ path: 'test-results/settings.png' });
  await page.reload();
  await page.getByRole('button', { name: '2 người 1 máy' }).click();
  await page.keyboard.press('KeyU'); await page.keyboard.press('Comma'); // màn chọn nhân vật cũng theo phím mới
  await page.waitForFunction('window.__meme?.match');
  await page.evaluate('window.__meme.skip(150)');
  await page.keyboard.press('KeyU');
  await page.waitForFunction(`window.__meme.match.state.fighters[0].move === 'standL'`, null, { timeout: 3000 });
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run apps/web/test/settings.test.ts apps/web/test/keyLabel.test.ts`. Expected: FAIL, không tìm thấy module.
- [ ] **Step 3: Viết `settings.ts` và `keyLabel.ts` tới khi PASS.**
- [ ] **Step 4: Viết màn Cài đặt và nối vào các màn khác.** Run: `npm run e2e`. Expected: PASS; xem ảnh `test-results/settings.png`.
- [ ] **Step 5: Commit** (người điều phối): `feat(web): settings screen, key rebinding and saved preferences`

---

### Task R2: Tay cầm

**Files:** Create `apps/web/src/input/gamepad.ts`. Modify `apps/web/src/ui/screens/title.ts` và màn online. Test `apps/web/test/gamepad.test.ts`.

**Interfaces:**
- Consumes: `InputSource`, `Btn`
- Produces:

```ts
export type PadLike = Pick<Gamepad, 'connected' | 'axes'> & { readonly buttons: readonly { readonly pressed: boolean }[] };
export type ReadPads = () => readonly (PadLike | null)[]; // mặc định: navigator.getGamepads
export class GamepadSource implements InputSource { constructor(nth: number, pads?: ReadPads) } // tay cầm thứ nth đang cắm
export class AnySource implements InputSource { constructor(...sources: InputSource[]) }        // gộp nhiều nguồn
export function padsForVersus(pads?: ReadPads): [number | null, number | null];
```

**Luật chốt:** `X` là Nhẹ, `A` là Mạnh, `B` là Chiêu (nút 2, 0, 1 theo sơ đồ chuẩn của trình duyệt). D-pad hoặc cần trái, ngưỡng 0,5. Chơi một mình hoặc online: tay cầm đầu tiên dùng song song với bàn phím P1. Hai người một máy: có một tay cầm thì của P2 (đỡ chen chúc trên bàn phím), có hai thì mỗi người một. Menu chỉ dùng bàn phím và chuột.

- [ ] **Step 1: Viết test**

```ts
// apps/web/test/gamepad.test.ts
import { expect, test } from 'vitest';
import { Btn, createMatch } from '@meme/sim';
import { AnySource, GamepadSource, padsForVersus } from '../src/input/gamepad.ts';
import type { PadLike, ReadPads } from '../src/input/gamepad.ts';
import type { InputSource } from '../src/input/keyboard.ts';

const s = createMatch('doge', 'gigachad');
const first = (pads: ReadPads): InputSource => new GamepadSource(0, pads);
const pad = (pressed: number[], axes: number[] = [0, 0]): PadLike => ({ connected: true, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: pressed.includes(i) })) });

test('D-pad, cần trái và ba nút X, A, B', () => {
  const read = (p: PadLike) => first(() => [p]).read(s);
  expect([14, 15, 12, 13, 2, 0, 1].map((b) => read(pad([b])))).toEqual([Btn.LEFT, Btn.RIGHT, Btn.UP, Btn.DOWN, Btn.LIGHT, Btn.HEAVY, Btn.SPECIAL]);
  expect([read(pad([], [0.9, 0])), read(pad([], [-0.9, 0.9])), read(pad([], [0.4, -0.4]))]).toEqual([Btn.RIGHT, Btn.LEFT | Btn.DOWN, 0]);
});
test('tay cầm rút ra thì nhả hết nút, cắm lại dùng tiếp', () => {
  let pads: (PadLike | null)[] = [null, pad([2])]; const g = first(() => pads);
  expect(g.read(s)).toBe(Btn.LIGHT);
  pads = [null, null]; expect(g.read(s)).toBe(0);
  pads = [pad([0])]; expect(g.read(s)).toBe(Btn.HEAVY);
});
test('bàn phím và tay cầm dùng cùng lúc', () => {
  const any = new AnySource({ read: () => Btn.LEFT, dispose() {} }, first(() => [pad([0])]));
  expect(any.read(s)).toBe(Btn.LEFT | Btn.HEAVY);
});
test('2 người 1 máy: một tay cầm thì của P2, hai thì mỗi người một', () => {
  expect([[], [pad([])], [pad([]), null, pad([])]].map((p) => padsForVersus(() => p))).toEqual([[null, null], [null, 0], [0, 1]]);
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run apps/web/test/gamepad.test.ts`. Expected: FAIL.
- [ ] **Step 3: Viết `gamepad.ts` và nối vào chỗ tạo trận.** Run: `npm run check && npm run e2e`. Expected: PASS.
- [ ] **Step 4: Commit** (người điều phối): `feat(web): gamepad support`

---

### Task R3: TURN, cho mạng không nối thẳng được

> **Chủ dự án chọn trước khi làm task này.** Phương án B được đề xuất. Chỉ làm một.
>
> | | A. Tự dựng coturn (thiết kế ban đầu) | B. Cloudflare TURN |
> |---|---|---|
> | Tiền | khoảng 11 đến 12$ mỗi tháng, kể cả khi không ai chơi | miễn phí 1.000 GB mỗi tháng, sau đó 0,05$ mỗi GB |
> | Máy chủ phải trông | một máy ảo Linux ở Singapore | không có |
> | Cần thêm | không | một tài khoản Cloudflare (có thể bị hỏi thẻ) |

**Files:**
- Create: `apps/lobby/src/turn.ts`; phương án A thêm `infra/turn/{create.ps1,startup.sh}`
- Modify: `apps/lobby/src/{ice,main}.ts`, `apps/web/src/net/peerLink.ts`
- Test: `apps/lobby/test/turn.test.ts`

**Interfaces:**
- Consumes: `IceServer`, danh sách STUN của `ice.ts`
- Produces: `type IceProvider = () => Promise<IceServer[]>`; `TTL_SECONDS = 43_200`; B: `cloudflareIce(o: { keyId: string; secret: string; fetch?: typeof fetch; timeoutMs?: number /* 3000 */ }): IceProvider`; A: `coturnIce(o: { host: string; secret: string; now?: () => number }): IceProvider`

**Luật chốt:**
- Khoá cấp cho người chơi có hạn 12 giờ, xin mới ở mỗi trận. Không xin được thì trận vẫn bắt đầu với riêng STUN. Khoá gốc không bao giờ xuất hiện trong log hay gửi cho trình duyệt.
- Biến môi trường của lobby: B dùng `TURN_KEY_ID`, `TURN_SECRET`; A dùng `TURN_HOST`, `TURN_SECRET`. Thiếu thì chỉ dùng STUN, để chạy trên máy mình không cần gì thêm.
- `?relay=1` ép đi qua TURN (`iceTransportPolicy: 'relay'`) để thử.
- A: máy `e2-micro` ở `asia-southeast1-b`, Debian 12, IP tĩnh; mở `tcp:3478`, `udp:3478`, `udp:49152-49999`; cấu hình coturn `use-auth-secret`, `external-ip=<công khai>/<nội bộ>`, `min-port=49152`, `max-port=49999`, `no-multicast-peers`, và `denied-peer-ip` cho `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `127.0.0.0/8` để không ai mượn nó chui vào mạng nội bộ của GCP.

- [ ] **Step 1: Viết test** (chỉ giữ phần của phương án được chọn)

```ts
// apps/lobby/test/turn.test.ts
import { afterEach, expect, test, vi } from 'vitest';
import { STUN, cloudflareIce, coturnIce } from '../src/turn.ts';

afterEach(() => { vi.restoreAllMocks(); });
const reply = (status: number, body: string) => vi.fn<typeof fetch>(async () => new Response(body, { status }));
const TURN = [{ urls: ['turn:turn.cloudflare.com:3478?transport=udp'], username: 'u', credential: 'c' }];

test('Cloudflare: xin khoá 12 giờ và trả nguyên danh sách máy chủ', async () => {
  const fetch = reply(201, JSON.stringify({ iceServers: TURN }));
  expect(await cloudflareIce({ keyId: 'id1', secret: 'k1abc\n', fetch })()).toEqual(TURN);
  const [url, init] = fetch.mock.calls[0]!;
  expect(url).toBe('https://rtc.live.cloudflare.com/v1/turn/keys/id1/credentials/generate-ice-servers');
  expect(init).toMatchObject({ method: 'POST', body: '{"ttl":43200}', headers: { authorization: 'Bearer k1abc' } });
});
test.each([[500, '{}'], [201, 'không phải JSON'], [201, '{}'], [401, JSON.stringify({ iceServers: TURN })]])('Cloudflare trả %i %s thì vẫn đánh được bằng STUN, không lộ khoá trong log', async (status, body) => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  expect(await cloudflareIce({ keyId: 'id1', secret: 'k1abc', fetch: reply(status, body) })()).toEqual(STUN);
  expect(warn).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(warn.mock.calls)).not.toContain('k1abc');
});
test('Cloudflare treo thì bỏ sau thời gian chờ', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const hang: typeof fetch = (_u, init) => new Promise((_ok, no) => { init!.signal!.addEventListener('abort', () => no(new Error('hết giờ'))); });
  expect(await cloudflareIce({ keyId: 'id1', secret: 'k1abc', fetch: hang, timeoutMs: 20 })()).toEqual(STUN);
});
test('coturn: tên có hạn 12 giờ và mật khẩu HMAC-SHA1', async () => {
  expect(await coturnIce({ host: '203.0.113.7', secret: 'bi-mat', now: () => 1_700_000_000_000 })()).toEqual([
    ...STUN, { urls: ['turn:203.0.113.7:3478?transport=udp', 'turn:203.0.113.7:3478?transport=tcp'], username: '1700043200:meme', credential: 'awNI6gK1OMYOFeFI+kK2N1e4j+8=' },
  ]);
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run apps/lobby/test/turn.test.ts`. Expected: FAIL.
- [ ] **Step 3: Viết `turn.ts`, nối vào `main.ts`, thêm `?relay=1`.** Run: `npm run check`. Expected: PASS.
- [ ] **Step 4: Thử với khoá thật.** Chạy lobby trên máy với hai biến môi trường, mở hai trình duyệt bằng `?relay=1`, tạo phòng và đánh. Expected: vào được trận. Đây là cách duy nhất biết TURN có chạy hay không.
- [ ] **Step 5: Commit** (người điều phối): `feat(lobby): TURN relay credentials`

---

### Task R4: Đưa lên mạng

**Files:**
- Create: `infra/deploy.ts`, `infra/config.json`, `infra/lobby/Dockerfile`, `firebase.json`, `.firebaserc`, `docs/deploy.md`
- Modify: `package.json` (script `deploy`: `node infra/deploy.ts`; devDependency `firebase-tools` 16.0.1), `.gitignore` (`infra/.out/`)

**Interfaces:**
- Consumes: `npm run build -w @meme/lobby` (ra `apps/lobby/dist/lobby.mjs` chạy một mình được), `/healthz` và xử lý `SIGTERM` của lobby, biến `VITE_LOBBY_URL` của web
- Produces: `npm run deploy -- setup | secret | lobby | web [--dry-run]`

**Luật chốt:** (`P` là `projectId` trong `infra/config.json`, vùng `asia-southeast1`)
- `--dry-run` in ra từng lệnh, không chạy. Lệnh nào lỗi thì dừng ngay. Trên Windows gọi `gcloud`, `firebase` qua `cmd /c`.
- `setup`, chạy một lần:

```
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com --project P
gcloud projects add-iam-policy-binding P --member=serviceAccount:SO_DU_AN-compute@developer.gserviceaccount.com --role=roles/run.builder
gcloud iam service-accounts create meme-lobby --project P
```

- `secret`: hỏi khoá TURN bằng ô nhập ẩn, đưa vào `gcloud secrets create turn-secret --data-file=- --project P` qua stdin (không ghi ra file, không in ra), rồi cấp `roles/secretmanager.secretAccessor` trên riêng khoá này cho `meme-lobby@P.iam.gserviceaccount.com`.
- `lobby`: build, chép `lobby.mjs` và `Dockerfile` vào `infra/.out/lobby/`, rồi:

```
gcloud run deploy meme-lobby --source infra/.out/lobby --project P --region asia-southeast1 --quiet
  --service-account meme-lobby@P.iam.gserviceaccount.com --allow-unauthenticated
  --min-instances=0 --max-instances=1 --concurrency=250 --cpu=1 --memory=512Mi --timeout=3600
  --set-env-vars=TURN_KEY_ID=... --update-secrets=TURN_SECRET=turn-secret:latest
```

- `Dockerfile`: `FROM node:26-slim`, `WORKDIR /app`, `COPY lobby.mjs .`, `USER node`, `CMD ["node", "lobby.mjs"]`.
- `web`: hỏi địa chỉ lobby bằng `gcloud run services describe meme-lobby --region asia-southeast1 --project P --format=value(status.url)`, đổi `https` thành `wss`, build với `VITE_LOBBY_URL`, rồi `firebase deploy --only hosting --project P`. Luôn deploy lobby trước web.
- `firebase.json`: `public` là `apps/web/dist`; `Cache-Control` là `no-cache` cho `/` và `/index.html`, `max-age=31536000, immutable` cho `/assets/**`. Nếu trang chính bị lưu cache, hai người sẽ chạy hai bản khác nhau và không vào được phòng của nhau.

- [ ] **Step 1: Viết `infra/deploy.ts` và các file cấu hình.** Run: `npm run deploy -- lobby --dry-run`. Expected: in đúng các lệnh ở trên, không chạy lệnh nào.
- [ ] **Step 2: Kiểm tra những việc chủ dự án phải tự làm đã xong** (danh sách trong `2026-12-28-overview.md`). Run: `gcloud auth list` và `npx firebase projects:list`. Expected: thấy tài khoản và dự án. Chưa có thì dừng và nhờ chủ dự án.
- [ ] **Step 3: Hỏi chủ dự án rồi mới chạy lệnh tạo tài nguyên thật.** Run: `npm run deploy -- setup`, `secret`, `lobby`, `web`.
- [ ] **Step 4: Kiểm tra bản thật.** `curl -s <địa chỉ lobby>/healthz` trả `ok`. `curl -sI https://P.web.app/` có `cache-control: no-cache`; một file trong `/assets/` có `immutable`. Mở web, tạo phòng, vào phòng bằng link ở một trình duyệt khác.
- [ ] **Step 5: Đặt cảnh báo tiền 5$.** Run: `gcloud billing budgets create --billing-account=MA_THANH_TOAN --display-name="meme-fighter" --budget-amount=5USD --threshold-rule=percent=0.5 --threshold-rule=percent=1.0`. Cảnh báo chỉ gửi mail, không tự tắt dịch vụ.
- [ ] **Step 6: Viết `docs/deploy.md`** (deploy lại thế nào, xem log ở đâu, tắt hết để khỏi tốn tiền ra sao) và commit: `chore: deploy scripts for Cloud Run and Firebase Hosting`

---

### Task R5: Chơi thật với bạn bè

**Files:** Modify `docs/playtest.md`

- [ ] **Step 1: Chủ dự án gửi link cho một người bạn ở mạng khác** (tốt nhất một người dùng 4G). Ghi lại: vào phòng mất mấy bước, ping, có giật không, có câu báo lỗi nào khó hiểu không.
- [ ] **Step 2: Cả hai mở bằng `?relay=1` và đánh lại một trận**, để chắc TURN chạy ngoài mạng thật.
- [ ] **Step 3: Đánh tối thiểu 10 trận.** Không trận nào được hiện `Lỗi đồng bộ`. Nếu có, lấy log ở hai máy, dùng superpowers:systematic-debugging.
- [ ] **Step 4: Chỉnh âm lượng, chữ meme và số liệu theo góp ý.** Mỗi thay đổi số liệu phải sửa kèm bảng test của giai đoạn 1 hoặc 2.

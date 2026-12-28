# Giai đoạn 4 - Online: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hai người ở hai máy tạo phòng, gửi link, vào phòng và đánh nhau qua mạng mà không thấy giật.

**Architecture:** Lobby (Node, WebSocket) chỉ ghép phòng và chuyển tín hiệu. Trận đấu chạy thẳng giữa hai trình duyệt qua WebRTC, chỉ gửi nút bấm; mỗi máy tự chạy cùng một sim và dùng rollback khi đoán sai nút của đối thủ.

**Tech Stack:** như [giai đoạn 1](2026-12-28-phase-1-core-fight.md), thêm ws 8.23.4, zod 4.6.7, esbuild 0.28.2.

**Spec:** [docs/superpowers/specs/2026-12-28-meme-fighter-design.md](../specs/2026-12-28-meme-fighter-design.md), mục 8, 9, 16.

> **Đang viết:** các task lobby, WebRTC và màn hình online (O) cùng phần Review Focus sẽ được thêm vào file này. Các task N bên dưới đã xong và đã chạy thử trên bản nháp.

## Global Constraints

- Mọi ràng buộc của giai đoạn 1 vẫn áp dụng.
- Dữ liệu nhận từ mạng luôn bị coi là không đáng tin: sai một trường thì bỏ cả gói.

## Thứ tự

Làm N1 rồi tới N2. Cả hai chạy song song được với lobby, WebRTC và các màn hình online; chỉ task nào import `@meme/netcode` mới phải đợi N2. Trong N1, `packet.ts` và `timeSync.ts` độc lập với nhau, giao cho hai subagent cũng được.

---

### Task N1: Gói tin và đồng bộ thời gian

**Files:**
- Create: `packages/netcode/package.json`, `packages/netcode/tsconfig.json`, `packages/netcode/src/{packet,timeSync}.ts`
- Modify: `tsconfig.json` (thêm `{ "path": "packages/netcode" }` vào `references`), `package-lock.json` (do `npm install`)
- Test: `packages/netcode/test/{packet,timeSync}.test.ts`

**Interfaces:**
- Produces (chỉ dùng bên trong gói):

```ts
export interface Packet { senderFrame: number; senderAdvantage: number; ackFrame: number; startFrame: number; inputs: Uint8Array }
export function encodePacket(matchId: number, p: Packet): Uint8Array;
/** null = bỏ cả gói. lastLocal, lastRemote: khung mới nhất đã có input của mình, của đối thủ; chưa có thì -1 */
export function decodePacket(bytes: Uint8Array, expected: { matchId: number; lastLocal: number; lastRemote: number; maxRollback: number }): Packet | null;
export class TimeSync { onPacket(senderFrame: number, senderAdvantage: number): void; sample(localFrame: number): number; shouldSkip(): boolean }
```

**Luật chốt:**
- `package.json`: `{ "name": "@meme/netcode", "version": "0.0.0", "private": true, "type": "module", "exports": "./src/index.ts", "devDependencies": { "@meme/sim": "*" } }`. `tsconfig.json`: `{ "extends": "../../tsconfig.base.json", "include": ["src", "test"] }`, không đặt `rootDir` vì test import `@meme/sim`. Code trong `src/` chỉ import file của chính nó.
- Gói tin, little endian: byte 0 `u8` loại = 1; 1 `u8` matchId; 2 `u32` senderFrame; 6 `i8` senderAdvantage; 7 `u32` ackFrame; 11 `u32` startFrame; 15 `u8` số input; từ byte 16, mỗi input 1 byte.
- `senderFrame` là số khung bên gửi đã chạy. `startFrame` là khung của input đầu tiên trong gói. `ackFrame` là khung **đang chờ**, đầu trận bằng 0; đừng ghi "khung cuối đã nhận", vì lúc chưa nhận gì số đó là -1, `u32` không chứa được và hai bên kẹt ở khung 8.
- Sai một điều dưới đây thì bỏ cả gói, không dùng phần nào: dài ít nhất 16 byte; loại 1; đúng matchId; tối đa 32 input và độ dài đúng bằng 16 + số input; `startFrame <= lastRemote + 1`; `ackFrame <= lastLocal + 1`; `senderFrame <= lastLocal + 1 + maxRollback`; `startFrame + số input - 1 <= lastLocal + maxRollback + 4` (4 là `inputDelay` lớn nhất). Gói 0 input, gói cũ và gói trùng đều hợp lệ và vô hại.
- `TimeSync`: `onPacket` gọi với mỗi gói hợp lệ, `sample` gọi đúng một lần mỗi tick và trả về số để gửi ở `senderAdvantage`. Mình đi trước `advantage = localFrame - senderFrame` khung, tính theo `senderFrame` lớn nhất đã thấy (gói có số nhỏ hơn thì lờ đi), kẹp trong -127 đến 127. Chưa thấy gói nào thì `sample` trả về -128.
- Mỗi lần `sample`, nếu có gói mới từ lần trước tới giờ và đối thủ không gửi -128, lấy một mẫu `(advantage - senderAdvantage của đối thủ) / 2`, giữ 30 mẫu gần nhất. Không có gói mới mà vẫn lấy mẫu thì sau khi mất mạng cả hai cùng tưởng mình đi trước và cùng chờ nhau.
- `shouldSkip` (true = bỏ tick này, chỉ hỏi khi không bị đứng hình) là true khi đủ 30 mẫu, trung bình lớn hơn 1 và lần bỏ trước cách đây ít nhất 10 tick. Bỏ xong thì trừ 1 vào cả 30 mẫu, để không bỏ lố.

- [ ] **Step 1: Viết test**

```ts
// packages/netcode/test/packet.test.ts
import { expect, test } from 'vitest';
import { decodePacket, encodePacket } from '../src/packet.ts';

const packet = { senderFrame: 300, senderAdvantage: -3, ackFrame: 299, startFrame: 290, inputs: Uint8Array.of(0, 17, 127) };
const make = (change: Partial<typeof packet> = {}) => encodePacket(7, { ...packet, ...change }), good = make(), zeros = (n: number) => new Uint8Array(n);
const read = (bytes: Uint8Array) => decodePacket(bytes, { matchId: 7, lastLocal: 301, lastRemote: 289, maxRollback: 8 });
test('đúng từng byte, đọc lại ra đúng gói cũ', () => {
  expect([...good]).toEqual([1, 7, 44, 1, 0, 0, 253, 43, 1, 0, 0, 34, 1, 0, 0, 3, 0, 17, 127]);
  expect(read(Uint8Array.of(9, 9, ...good).subarray(2))).toEqual(packet); // gói có thể là một đoạn của buffer lớn hơn
});
test.each([
  ['đủ 16 byte đầu', make({ inputs: zeros(0) }), good.slice(0, 15)], ['không cụt', good, good.slice(0, 18)], ['không thừa', good, Uint8Array.of(...good, 0)],
  ['đúng loại', good, good.with(0, 2)], ['đúng trận', good, good.with(1, 8)],
  ['tối đa 32 input', make({ startFrame: 280, inputs: zeros(32) }), make({ startFrame: 280, inputs: zeros(33) })],
  ['startFrame', make({ startFrame: 290 }), make({ startFrame: 291 })], ['ackFrame', make({ ackFrame: 302 }), make({ ackFrame: 303 })],
  ['senderFrame', make({ senderFrame: 310 }), make({ senderFrame: 311 })], ['khung cuối', make({ inputs: zeros(24) }), make({ inputs: zeros(25) })],
])('%s: sát giới hạn thì nhận, quá thì bỏ cả gói', (_rule, ok, bad) => { expect([read(ok) !== null, read(bad)]).toEqual([true, null]); });
```

```ts
// packages/netcode/test/timeSync.test.ts
import { expect, test } from 'vitest';
import { TimeSync } from '../src/timeSync.ts';

/** Mạng không trễ, mình đi trước `lead` khung, sau tick `until` thì hết gói. Trả về các tick bị bỏ. */
function skips(lead: number, told = () => -lead, until = 300): number[] {
  const t = new TimeSync(), out: number[] = [];
  for (let tick = 1; tick <= 300; tick++) { if (tick <= until) t.onPacket(tick, told()); t.sample(tick + lead); if (t.shouldSkip()) { out.push(tick); lead--; } }
  return out;
}
test.each([[5, [30, 40, 50, 60]], [2, [30]], [1, []], [0, []], [-5, []]])('đi trước %i khung thì bỏ các tick %j', (lead, ticks) => { expect(skips(lead)).toEqual(ticks); });
test('không lấy mẫu khi đối thủ gửi -128, và ở tick không có gói mới', () => { expect([skips(9, () => -128), skips(0, () => 0, 40)]).toEqual([[], []]); });
test('chưa nghe gì thì gửi -128, còn số thật kẹp trong -127..127; gói cũ đến muộn bị lờ đi', () => {
  const t = new TimeSync(), before = t.sample(9);
  t.onPacket(900, 0); t.onPacket(890, 0);
  expect([before, t.sample(903), t.sample(0), t.sample(2000)]).toEqual([-128, 3, -127, 127]);
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run packages/netcode`. Expected: FAIL (`Cannot find module '../src/packet.ts'`).
- [ ] **Step 3: Tạo khung gói, chạy `npm install`, viết `packet.ts` và `timeSync.ts`, chạy lại.** Expected: PASS, `npm run check` sạch.
- [ ] **Step 4: Commit** (người điều phối): `feat(netcode): packet codec and time sync`

---

### Task N2: `RollbackSession` và mạng giả lập

**Files:**
- Create: `packages/netcode/src/session.ts`, `packages/netcode/src/index.ts` (chỉ xuất `RollbackSession`, `RollbackOptions`, `RollbackSim`, `Transport`)
- Test: `packages/netcode/test/session.test.ts`, `packages/netcode/test/network.test.ts`, `packages/netcode/test/harness.ts`

**Interfaces:**
- Consumes: `packet.ts`, `timeSync.ts`; riêng test dùng `@meme/sim`
- Produces:

```ts
export interface Transport { send(bytes: Uint8Array): void; onReceive(handler: (bytes: Uint8Array) => void): void }
export interface RollbackSim<S> { step(state: S, p1: number, p2: number): void; clone(state: S): S; hash(state: S): number }
export interface RollbackOptions<S> {
  sim: RollbackSim<S>; initialState: S; localPlayer: 0 | 1; transport: Transport; matchId: number; inputDelay?: number /* 2 */; maxRollback?: number /* 8 */;
  onStep?(state: S, frame: number, resim: boolean): void; onChecksum?(frame: number, hash: number): void; onDesync?(frame: number): void;
}
export class RollbackSession<S> {
  constructor(o: RollbackOptions<S>); get state(): S; get frame(): number; get confirmedFrame(): number;
  advance(readInput: () => number): 'advanced' | 'stalled' | 'skipped'; verifyChecksum(frame: number, hash: number): void;
}
```

**Luật chốt:**
- `advance()` được gọi mỗi tick 60 Hz, kể cả khi đang đứng hình, và luôn làm theo thứ tự: (1) rollback nếu có khung đoán sai; (2) phát checksum; (3) `sync.sample(frame)`; (4) `frame > lastRemote + maxRollback` thì `stalled`; (5) nếu không, `sync.shouldSkip()` thì `skipped`; (6) nếu không, gọi `readInput()`, chạy một khung, `advanced`; (7) kết quả nào cũng gửi một gói, kèm số vừa lấy ở bước 3.
- Hàm nhận gói chỉ ghi lại dữ liệu; `state`, `frame`, `confirmedFrame` chỉ đổi trong `advance()`. `confirmedFrame = min(lastRemote, frame - 1)`, đầu trận là -1.
- Input đọc ở khung F có hiệu lực ở khung `F + inputDelay`. Những khung đầu trận chưa có phím thì input là 0, cũng gửi đi như input thật, nên hai bên khác `inputDelay` vẫn khớp.
- Mỗi gói chứa **mọi** input chưa được xác nhận, cũ nhất trước, tối đa 32. Nhiều nhất chỉ cần 2 × `maxRollback` + `inputDelay` của cả hai bên, tức 24 khi cả hai để 4. Nếu chỉ gửi 10 input mới nhất thì mất 10 gói liền là kẹt vĩnh viễn. Khung được xác nhận chỉ tăng, gói cũ không kéo lùi được.
- Đoán input đối thủ = input thật cuối cùng của họ, chưa có thì 0. Nhớ input đã dùng ở từng khung, kể cả khi chạy lại; input thật khác số đó thì quay về khung sai sớm nhất và chạy lại với `resim = true`. Snapshot chụp bằng `sim.clone` **trước khi** chạy mỗi khung, kể cả khi chạy lại, trong vòng `maxRollback + 1` ô.
- Checksum khung 60, 120, 180... là hash của state sau đúng chừng ấy khung, phát khi mọi input trước đó đã là thật. Hash của đối thủ đến sớm hay muộn hơn của mình đều được: giữ cả hai loại trong `Map`, có đủ đôi mà lệch thì gọi `onDesync`.
- Dặn phần online: hai bên cùng `maxRollback` (tối đa 12), `inputDelay` 0 đến 4; `matchId` chỉ dùng byte thấp, mỗi lần đánh lại tăng 1; `state` là object khác sau mỗi rollback, đừng giữ lại; chỉ coi là hết trận khi khung ra `matchEnd` <= `confirmedFrame`; sau đó vẫn gọi `advance()` thêm 120 tick, nếu không bên kia có thể thiếu input cuối và đứng hình mãi.

- [ ] **Step 1: Viết test với đối thủ gõ tay**

```ts
// packages/netcode/test/session.test.ts
import { expect, test } from 'vitest';
import { RollbackSession } from '../src/index.ts';
import { encodePacket } from '../src/packet.ts';

/** Mình là P1; gói của đối thủ do test viết tay. State là danh sách cặp input đã chạy. */
function solo() {
  const sent: number[][] = [], resims: number[] = [], handlers: ((bytes: Uint8Array) => void)[] = [];
  const session = new RollbackSession<[mine: number, theirs: number][]>({
    sim: { step: (s, a, b) => { s.push([a, b]); }, clone: (s) => [...s], hash: (s) => s.length }, initialState: [], localPlayer: 0, matchId: 256 + 7, inputDelay: 0,
    transport: { send: (bytes) => { sent.push([...bytes]); }, onReceive: (handler) => { handlers.push(handler); } }, onStep: (_state, frame, resim) => { if (resim) resims.push(frame); },
  });
  const hear = (startFrame: number, ...inputs: number[]) => { handlers[0]!(encodePacket(7, { senderFrame: startFrame + inputs.length, senderAdvantage: 0, ackFrame: 0, startFrame, inputs: Uint8Array.from(inputs) })); };
  return { session, sent, resims, hear };
}
test('đoán đối thủ giữ input cuối; đoán sai thì chạy lại từ đúng khung sai, ở lần advance() kế tiếp', () => {
  const { session, resims, hear } = solo(), theirs = () => session.state.map((pair) => pair[1]);
  const tick = () => { session.advance(() => 0); return session.confirmedFrame; };
  hear(0, 5, 5); // đến trước khi mình chạy tới khung 1
  expect([tick(), tick(), tick(), tick()]).toEqual([0, 1, 1, 1]);
  hear(2, 5, 6); // khung 2 đoán đúng, khung 3 đoán sai
  expect([theirs(), session.confirmedFrame]).toEqual([[5, 5, 5, 5], 1]);
  expect([tick(), theirs(), resims]).toEqual([3, [5, 5, 5, 6, 6], [3]]);
});
test('tick nào cũng gửi gói, nhưng chỉ tick chạy được mới đọc phím: phím bấm lúc đứng hình hay bỏ tick không mất', () => {
  const { session, sent, hear } = solo(), reads: number[] = [];
  const results = Array.from({ length: 60 }, (_, tick) => { if (tick > 10) hear(tick - 11, 0); return session.advance(() => { reads.push(tick); return tick; }); });
  expect([results.slice(7, 10), new Set(results).size, sent.length]).toEqual([['advanced', 'stalled', 'stalled'], 3, 60]);
  expect(sent[9]).toEqual([1, 7, 8, 0, 0, 0, 128, 0, 0, 0, 0, 0, 0, 0, 0, 8, 0, 1, 2, 3, 4, 5, 6, 7]); // mọi input chưa được xác nhận, cũ nhất trước
  const advanced = results.flatMap((r, tick) => (r === 'advanced' ? [tick] : []));
  expect([reads, session.state.map((pair) => pair[0])]).toEqual([advanced, advanced]);
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run packages/netcode/test/session.test.ts`. Expected: FAIL (`Cannot find module '../src/index.ts'`).
- [ ] **Step 3: Viết `session.ts` và `index.ts`, chạy lại.** Expected: PASS.
- [ ] **Step 4: Thêm mạng giả lập và test nghiệm thu**

```ts
// packages/netcode/test/harness.ts
import { RollbackSession, type RollbackSim } from '../src/index.ts';

export const TICK = 1000 / 60;
const rng = (seed: number) => () => (seed = (seed * 48271) % 2147483647) / 2147483647; // cùng seed thì cùng dãy số trong (0, 1)
type Pair<T> = readonly [T, T];
export interface Game<S> { sim: RollbackSim<S>; start(): S; keys: Pair<readonly number[]> } // keys[p]: các input mà p bấm ngẫu nhiên
const bytes = Array.from({ length: 256 }, (_, i) => i);
/** Sim đồ chơi: state ghi lại mọi cặp input đã chạy, nên sai một byte ở khung nào thì mọi hash về sau đều lệch. */
export const tape: Game<number[]> = {
  sim: { step: (s, a, b) => { s.push((a << 8) | b); }, clone: (s) => s.slice(), hash: (s) => s.reduce((h, v) => Math.imul(h ^ v, 0x01000193), 0x811c9dc5) >>> 0 },
  start: () => [], keys: [bytes, bytes],
};
export interface NetOptions<S> {
  seed?: number; frames?: number; latency?: number; hashLatency?: number; change?: number; // độ trễ một chiều, ms; change: xác suất đổi phím ở mỗi khung
  delay?: Pair<number>; start?: Pair<number>; rate?: Pair<number>; // inputDelay; giờ bắt đầu, ms; độ dài tick so với chuẩn
  lost?: { from: number; to: number; by: Pair<boolean> }; // ms; by[p]: mọi gói p gửi trong lúc đó đều mất
  junk?(real: Uint8Array, rand: () => number, sent: readonly Uint8Array[]): Uint8Array[]; // gói rác, đến ngay trước gói thật
  onStep?(peer: number, state: S, frame: number): void; // peer 2: bản chạy thẳng để đối chiếu
}
/** Hai bên với hai đồng hồ ảo, mạng lệch ±15 ms và mất 5% gói. Chạy tới khi cả hai đã xác nhận đủ `frames` khung. */
export function play<S>(game: Game<S>, o: NetOptions<S>) {
  const { seed = 1, frames = 3600, latency = 50, hashLatency = latency, change = 1 / 6, delay = [2, 2], start = [0, 5], rate = [1, 1], lost } = o;
  const net = rng(seed * 7919), hands = [rng(seed * 104_729), rng(seed * 1_299_709)], held = [0, 0], used = delay.map((d) => new Array<number>(d).fill(0));
  const receive: ((bytes: Uint8Array) => void)[] = [], sent: Uint8Array[][] = [[], []], hashes: number[][] = [[], []], desyncs: number[][] = [[], []];
  const next = [...start], gaps: number[] = [], ticks = [0, 1].map(() => ({ advanced: [] as number[], stalled: [] as number[], skipped: [] as number[] })); // giờ của từng tick, ms
  let mail: { to: number; at: number; open(): void }[] = [], now = 0, steps = 0, maxSteps = 0, maxInputs = 0;
  const read = (p: 0 | 1) => { const keys = game.keys[p], rand = hands[p]!; if (rand() < change) held[p] = keys[Math.floor(rand() * keys.length)]!; used[p]!.push(held[p]!); return held[p]!; };
  const send = (p: 0 | 1, packet: Uint8Array) => {
    const dropped = net() < 0.05, at = now + Math.max(0, latency + net() * 30 - 15);
    maxInputs = Math.max(maxInputs, packet[15]!);
    if (dropped || (lost?.by[p] && now >= lost.from && now < lost.to)) return;
    const packets = [...(o.junk?.(packet, net, sent[p]!) ?? []), packet];
    sent[p]!.push(packet); mail.push({ to: 1 - p, at, open: () => { for (const b of packets) receive[1 - p]!(b); } });
  };
  const sessions: RollbackSession<S>[] = ([0, 1] as const).map((p) => new RollbackSession<S>({
    sim: game.sim, initialState: game.start(), localPlayer: p, matchId: 7, inputDelay: delay[p],
    transport: { send: (packet) => { send(p, packet); }, onReceive: (handler) => { receive[p] = handler; } },
    onStep: (state, frame) => { steps++; o.onStep?.(p, state, frame); }, onDesync: (frame) => { desyncs[p]!.push(frame); },
    onChecksum: (frame, hash) => { hashes[p]!.push(hash); mail.push({ to: 1 - p, at: now + hashLatency, open: () => { sessions[1 - p]!.verifyChecksum(frame, hash); } }); },
  }));
  while (now < frames * TICK * 2 + 10_000 && hashes.some((h) => h.length < frames / 60)) {
    const p = next[0]! <= next[1]! ? 0 : 1, arrived = (m: { to: number; at: number }) => m.to === p && m.at <= next[p]!, due = mail.filter(arrived).sort((x, y) => x.at - y.at);
    mail = mail.filter((m) => !arrived(m)); now = next[p]!; steps = 0;
    for (const m of due) m.open();
    ticks[p]![sessions[p]!.advance(() => read(p))].push(now);
    next[p] = now + TICK * rate[p]; maxSteps = Math.max(maxSteps, steps); gaps.push(Math.abs(sessions[0]!.frame - sessions[1]!.frame));
  }
  const truth: number[] = [], state = game.start(); // chạy thẳng từ đầu bằng đúng các input đã đọc: hash hai bên phải trùng với bản này
  for (let f = 0; f < frames; f++) { game.sim.step(state, used[0]![f] ?? 0, used[1]![f] ?? 0); o.onStep?.(2, state, f); if (f % 60 === 59) truth.push(game.sim.hash(state)); }
  return { ticks, gaps, maxSteps, maxInputs, hashes, truth, desyncs };
}
```

```ts
// packages/netcode/test/network.test.ts
import { expect, test } from 'vitest';
import { Btn, cloneState, createMatch, hashState, step, type GameState } from '@meme/sim';
import { TICK, play, tape, type NetOptions } from './harness.ts';

declare const process: { env: Record<string, string | undefined> };
const seeds = Array.from({ length: Number(process.env.NET_SEEDS ?? 2) }, (_, i) => Number(process.env.NET_FIRST ?? 1) + i);
type Options = NetOptions<number[]>;
type Row = [name: string, latencies: number[], options: Options, limits: { stalled?: number; resumed?: number; gap?: number; skips?: [min: number, max: number][] }];
const ALL = [0, 50, 100, 150], late = 10 * TICK + 5;
const cut = (from: number, ticks: number, both: boolean): Options => ({ frames: from / TICK + 600, lost: { from, to: from + ticks * TICK, by: [true, both] } });
/** Mỗi gói giả có input ngẫu nhiên và sai đúng một trường; kèm gói nhiễu, gói cụt, gói thừa, gói trùng, gói cũ. */
const junk: Options['junk'] = (real, rand, sent) => {
  const n = (k: number) => Math.floor(rand() * k), noise = (k: number) => Array.from({ length: k }, () => n(256));
  const fake = (at: number, ...bytes: number[]) => { const b = Uint8Array.of(...real.slice(0, 16), ...noise(real.length - 16)); b.set(bytes, at); return b; };
  return [Uint8Array.from(noise(n(80))), real.slice(0, n(real.length)), Uint8Array.of(...real, 0), real, sent[n(sent.length)] ?? real, fake(0, 2), fake(1, 8),
    fake(2, ...noise(4)), fake(7, ...noise(4)), fake(11, ...noise(4)), fake(15, 33 + n(200))].filter(() => rand() < 0.5);
};
test.each<Row>([
  ['người thường chơi', ALL, {}, { skips: [[0, 3], [0, 3]] }],
  ['đổi phím mỗi khung, trễ tới 100 ms', [0, 50, 100], { change: 1 }, { stalled: 0.01 }],
  ['đổi phím mỗi khung, trễ 150 ms', [150], { change: 1 }, { stalled: 0.08 }],
  ['đổi phím mỗi khung, trễ 150 ms, inputDelay 4', [150], { change: 1, delay: [4, 4] }, { stalled: 0.015 }],
  ...([[0, 4], [4, 0]] as const).map((delay): Row => [`inputDelay ${delay[0]} gặp ${delay[1]}`, [0, 50, 100], { delay }, {}]),
  ...[10, 12, 30, 120].map((n): Row => [`mất mạng một chiều ${n} tick`, ALL, { ...cut(5000, n, false), delay: [4, 4] }, {}]),
  ['mất hẳn mạng 1 giây', ALL, cut(20_000, 60, true), { resumed: 20, skips: [[0, 5], [0, 5]] }],
  ['vào trận lệch 10 tick: chỉ bên vào trước phải chờ', [0, 50], { frames: 1800, start: [0, late] }, { gap: 2, skips: [[1, 9], [0, 0]] }],
  ['đồng hồ nhanh hơn 0,5%: chỉ bên nhanh phải chờ', [0, 50], { rate: [1 / 1.005, 1] }, { gap: 3, skips: [[15, 20], [0, 0]] }],
  ['gói rác, gói cũ, gói của trận khác', ALL, { frames: 900, start: [0, late], junk }, { gap: 5 }],
])('%s', (_name, latencies, options, { stalled = 1, resumed = 30, gap = 14, skips = [[0, 14], [0, 14]] }) => {
  for (const latency of latencies) for (const seed of seeds) {
    const r = play(tape, { ...options, latency, seed }), [a, b] = r.ticks.map((p) => p.skipped) as [number[], number[]], back = options.lost?.to ?? 0;
    const seen = {
      steps: r.maxSteps, inputs: r.maxInputs, gap: Math.max(...r.gaps.slice(320)), skips: [a.length, b.length], // gap: lệch khung, tính từ khoảng tick 160
      together: a.filter((x) => b.some((y) => Math.abs(x - y) <= 10 * TICK)).length, // hai bên cùng chờ nhau trong 10 tick
      stalled: Math.max(...r.ticks.map((p) => p.stalled.length / (p.advanced.length + p.stalled.length + p.skipped.length))),
      resumed: Math.max(...r.ticks.map((p) => p.advanced.find((ms) => ms >= back)! - back)) / TICK, // số tick để chạy lại sau khi có mạng
    };
    const ok = seen.steps <= 9 && seen.inputs <= 24 && seen.gap <= gap && !seen.together && seen.stalled <= stalled && seen.resumed <= resumed && seen.skips.every((n, p) => n >= skips[p]![0] && n <= skips[p]![1]);
    expect([r.hashes, r.desyncs, { ...seen, ok }], `${latency} ms, seed ${seed}`).toEqual([[r.truth, r.truth], [[], []], { ...seen, ok: true }]);
  }
});
test.each([[0, 0], [1, 0], [0, 2000], [1, 2000]])('bên %i sai một bit ở khung 1000, hash đến trễ %i ms: cả hai báo desync từ khung 1020', (bad, hashLatency) => {
  for (const seed of seeds) {
    const r = play(tape, { seed, frames: 1800, hashLatency, onStep: (p, s, f) => { if (p === bad && f === 1000) s[1000]! ^= 1; } });
    expect(r.desyncs.map((d) => d[0]), `seed ${seed}`).toEqual([1020, 1020]);
  }
});
test('sim thật: Doge gặp Gigachad, đủ mọi chiêu, trễ 100 ms, 60 hash khớp', () => {
  const { LEFT, RIGHT, UP, DOWN, LIGHT, HEAVY, SPECIAL } = Btn, seen = new Set<string>(), many = (n: number, ...keys: number[]) => Array.from({ length: n }, () => keys).flat();
  const p1 = [0, LEFT, UP | RIGHT, DOWN, LIGHT, HEAVY, DOWN | LIGHT, DOWN | HEAVY, SPECIAL, RIGHT | SPECIAL, UP | SPECIAL, DOWN | SPECIAL, HEAVY | SPECIAL, ...many(7, RIGHT)];
  const p2 = [...p1, ...many(5, RIGHT | SPECIAL, HEAVY | SPECIAL)].map((k) => (k & ~3) | ((k & 1) << 1) | ((k & 2) >> 1)); // đổi trái với phải
  const start = () => createMatch('doge', 'gigachad', { infiniteTime: true, autoRefill: true }); // hết trận thì sim đứng yên và hash luôn khớp, nên trận này không bao giờ hết
  for (let seed = seeds[0]!; seed <= seeds.at(-1)! + 4; seed++) { // ít nhất 6 trận: bấm loạn thì không phải trận nào cũng túm được
    const r = play<GameState>({ sim: { step, clone: cloneState, hash: hashState }, start, keys: [p1, p2] }, { seed, latency: 100, onStep: (p, s) => { if (p === 2) for (const e of s.events) seen.add(e.type); } });
    expect([r.truth.length, r.hashes, r.desyncs], `seed ${seed}`).toEqual([60, [r.truth, r.truth], [[], []]]);
  }
  expect([...seen]).toEqual(expect.arrayContaining(['hit', 'projectileSpawn', 'superFreeze', 'grab', 'cinematicStart']));
});
```

- [ ] **Step 5: Chạy.** Run: `npx vitest run packages/netcode`. Expected: PASS trong khoảng 5 giây. Trước khi gộp, chạy thêm 20 seed khác (1 đến 2 phút): `NET_SEEDS=20 NET_FIRST=100 npx vitest run packages/netcode --testTimeout=120000`.
- [ ] **Step 6: Phá thử rồi trả lại**, để biết test có bắt được lỗi: chỉ gửi 10 input mới nhất thì các dòng `mất mạng` phải trượt; phát checksum trước rollback thì cả `network.test.ts` phải trượt; lấy mẫu đồng bộ ở mọi tick thì `timeSync.test.ts` và các dòng `mất mạng` dài phải trượt.
- [ ] **Step 7: Commit** (người điều phối): `feat(netcode): rollback session tested on a simulated bad network`

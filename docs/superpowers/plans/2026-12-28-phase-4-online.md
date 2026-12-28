# Giai đoạn 4 - Online: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hai người ở hai máy tạo phòng, gửi link, vào phòng và đánh nhau qua mạng mà không thấy giật.

**Architecture:** Lobby (Node, WebSocket) chỉ ghép phòng và chuyển tín hiệu. Trận đấu chạy thẳng giữa hai trình duyệt qua WebRTC, chỉ gửi nút bấm; mỗi máy tự chạy cùng một sim và dùng rollback khi đoán sai nút của đối thủ.

**Tech Stack:** như [giai đoạn 1](2026-12-28-phase-1-core-fight.md), thêm ws 8.23.4, zod 4.6.7, esbuild 0.28.2.

**Spec:** [docs/superpowers/specs/2026-12-28-meme-fighter-design.md](../specs/2026-12-28-meme-fighter-design.md), mục 8, 9, 16.

> Mọi task đã được chạy thử trên bản nháp. Những chỗ chưa kiểm chứng được liệt kê ở cuối file.

## Global Constraints

- Mọi ràng buộc của giai đoạn 1 vẫn áp dụng.
- Dữ liệu nhận từ mạng luôn bị coi là không đáng tin: sai một trường thì bỏ cả gói.

## Review Focus

1. Mạng trễ và rơi gói: hai máy vẫn ra cùng một trận. (O6 `hai người bấm loạn, mạng trễ 100 ms…`; O8 `hai người đánh online…`)
2. Hai nhà mạng không nối thẳng được: báo cách sửa rồi về phòng, không treo. (O8 `không nối thẳng được hai máy…`)
3. Một người chuyển sang tab khác: trận không đứng, không bị xử thua oan. (O6 `tab mình đang ẩn thì không đếm 5 giây…`; O7 `tab của khách bị ẩn…`)
4. Rớt mạng vài giây hoặc Cloud Run cắt socket: phòng còn nguyên, trận không ảnh hưởng. (O2 `rớt mạng: giữ chỗ 30 giây…`; O4 `rớt mạng: tự nối lại…`)
5. Mất gói đúng lúc KO cuối: cả hai vẫn thấy cùng kết quả. (O6 `một bên rớt gói 1 giây đúng lúc hết trận…`)

## Thứ tự và chạy song song

| Sóng | Task | Ghi chú |
|---|---|---|
| 1 | N1 gói tin | trong N1, `packet.ts` và `timeSync.ts` giao cho hai agent cũng được |
| 2 | N2 rollback, O1 tin nhắn chung | O1 sau N1 vì cùng sửa `tsconfig.json` và `package-lock.json` |
| 3 | O2 luật phòng, O4 nối với sảnh, O5 nối thẳng hai máy | song song, không cần đợi N2 |
| 4 | O3 máy chủ sảnh, O6 trận online | O3 cần O2; O6 cần N2 |
| 5 | O7 bắt đầu, đánh lại, tab ẩn | cần O5, O6 |
| 6 | O8 màn hình, test hai trình duyệt, chơi thử | cần tất cả |

Trong một sóng song song, subagent không tự commit; người điều phối kiểm tra rồi commit từng task. Mỗi lệnh `vitest` chỉ đưa một bộ lọc: đưa nhiều có thể bỏ sót file.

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

---

### Task O1: Tin nhắn chung

**Files:**
- Create: `packages/protocol/{package.json,tsconfig.json}`, `packages/protocol/src/index.ts`, `apps/lobby/{package.json,tsconfig.json}`
- Modify: `package.json` (devDependency `esbuild` 0.28.2), `tsconfig.json` (thêm hai `references`), `apps/web/package.json` (thêm `@meme/netcode`, `@meme/protocol`: `*`), `package-lock.json`
- Test: `packages/protocol/test/protocol.test.ts`

**Interfaces:**
- Produces:

```ts
export const MAX_PAYLOAD = 16 * 1024, PING_MS = 20_000, CLOSE_IDLE = 4000;
export const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export type ClientMessage; export type ServerMessage; export type PeerMessage; export type ErrorCode; // z.infer từ schema cùng tên
export type RoomView; export type RoomSummary; export type IceServer; // IceServer: { urls: string | string[]; username?; credential? }
export function parseClient(raw: string): ClientMessage | null; // parseServer, parsePeer tương tự; sai thì null, không ném lỗi
export function roomCodeFrom(text: string): string | null;      // nhận chữ thường, dấu cách, gạch ngang, cả đường link
```

**Luật chốt:** `import * as z from 'zod'`, `z.discriminatedUnion('type', …)`. Field lạ bị bỏ.
- Client gửi: `hello {nickname, build, resume?}`, `list_rooms`, `create_room {name, isPublic}`, `join_room {code}`, `leave_room`, `pick_character {character}`, `set_ready {ready}`, `start_match`, `signal {data}`, `match_over {matchId}`, `ping {rttMs}`.
- Server gửi: `welcome {playerId, inRoom}`, `room_list {rooms: {code, name, host, hostRttMs}[]}`, `room_state {room, you: 0|1}`, `room_closed {reason: host_left|expired|lost}`, `match_starting {matchId, characters, iceServers}`, `signal {data}`, `error {code}`, `pong`. `room` là `{code, name, isPublic, phase: waiting|playing, players: [P, P|null]}`, `P` là `{nickname, character|null, ready, online}`. `lost` chỉ do client tự sinh.
- Giữa hai người chơi (kênh tin cậy, tối đa 1024 ký tự): `ready`, `start {matchId, characters}`, `checksum {matchId, frame, hash}`, `rematch {matchId}`, `leave`. Không có độ trễ phím trong `start`, vì mỗi người được chọn số riêng.
- `ErrorCode`: `bad_message`, `not_allowed`, `already_in_room`, `room_not_found`, `room_full`, `build_mismatch`, `not_ready`, `server_busy`.
- Giới hạn: tên người cắt khoảng trắng, 1 đến 16; tên phòng 1 đến 30; `build` 1 đến 40; mã `/^[A-HJ-NP-Z2-9]{5}$/`; nhân vật `/^[a-z0-9]{1,16}$/` (sảnh không biết danh sách nhân vật); `matchId` 0 đến 255; `rttMs` nguyên 0 đến 60000 hoặc `null`; `signal.data` 1 đến 12000 ký tự, sảnh không đọc bên trong.
- `apps/lobby/package.json`: script `dev` `node --watch src/main.ts`, `build` `node build.ts`, `start` `node dist/lobby.mjs`; `ws` 8.23.4, `@types/ws` 8.18.2. `packages/protocol` dùng `zod` 4.6.7. `tsconfig` của lobby có `"types": ["node"]`.

- [ ] **Step 1: Viết test**

```ts
// packages/protocol/test/protocol.test.ts
import { expect, test } from 'vitest';
import { CODE_LETTERS, parseClient, parsePeer, parseServer, roomCodeFrom } from '../src/index.ts';
const client = (message: object) => parseClient(JSON.stringify(message));
test('tin đúng thì đọc được, tên được cắt khoảng trắng, field lạ bị bỏ', () => {
  expect(client({ type: 'hello', nickname: '  Tuấn Anh ', build: 'dev', hack: 1 })).toEqual({ type: 'hello', nickname: 'Tuấn Anh', build: 'dev' });
  expect(client({ type: 'ping', rttMs: null })).toEqual({ type: 'ping', rttMs: null });
});
test.each([
  ['không phải JSON', '{nope'], ['JSON nhưng không phải object', '7'], ['type lạ', '{"type":"drop_tables"}'], ['thiếu type', '{}'],
  ['tên toàn khoảng trắng', '{"type":"hello","nickname":"   ","build":"dev"}'], ['tên 17 ký tự', `{"type":"hello","nickname":"${'a'.repeat(17)}","build":"dev"}`],
  ['mã phòng có số 0', '{"type":"join_room","code":"ABCD0"}'], ['mã phòng chữ thường', '{"type":"join_room","code":"abcde"}'],
  ['tín hiệu 12.001 ký tự', JSON.stringify({ type: 'signal', data: 'x'.repeat(12_001) })], ['matchId 256', '{"type":"match_over","matchId":256}'],
  ['ping số lẻ', '{"type":"ping","rttMs":1.5}'],
])('từ chối: %s', (_name, raw) => { expect(parseClient(raw)).toBeNull(); });
test('tin giữa hai người chơi: giới hạn hash và độ dài', () => {
  const start = { type: 'start', matchId: 3, characters: ['doge', 'gigachad'] };
  expect(parsePeer(JSON.stringify(start))).toEqual(start);
  expect(parsePeer(JSON.stringify({ ...start, characters: ['doge'] }))).toBeNull();
  expect(parsePeer(JSON.stringify({ type: 'checksum', matchId: 3, frame: 60, hash: 0xffffffff }))).not.toBeNull();
  expect(parsePeer(JSON.stringify({ type: 'ready', pad: 'x'.repeat(1100) }))).toBeNull();
  expect(parseServer('{"type":"error","code":"room_full"}')).toEqual({ type: 'error', code: 'room_full' });
});
test('mã phòng lấy được từ chữ thường, dấu cách và cả đường link', () => {
  expect(['abcde', ' ab-c de ', 'https://meme.web.app/?room=ABCDE', 'http://x/?debug=1&room=abcde#a'].map(roomCodeFrom)).toEqual(Array(4).fill('ABCDE'));
  expect(['ABCD', 'ABCDEF', 'ABCD0', 'ABCDI', '', 'https://x/?room='].map(roomCodeFrom)).toEqual(Array(6).fill(null));
  expect([CODE_LETTERS.length, /[01OI]/.test(CODE_LETTERS)]).toEqual([32, false]);
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npm install`, rồi `npx vitest run packages/protocol/test/protocol.test.ts`. Expected: FAIL.
- [ ] **Step 3: Viết `index.ts`, chạy lại.** Expected: PASS, 14 test.
- [ ] **Step 4: Commit** (người điều phối): `feat(protocol): lobby and peer messages`

---

### Task O2: Luật phòng

**Files:** Create `apps/lobby/src/roomStore.ts`. Test `apps/lobby/test/roomStore.test.ts`.

**Interfaces:**

```ts
export interface Limits { silentMs: number; idleMs: number; waitingMs: number; lostMs: number; maxRooms: number }
export const LIMITS: Limits; // 60 giây, 15 phút, 30 phút, 30 giây, 200 phòng
export interface StoreOptions { now(): number; newCode(): string; newId(): string; limits?: Partial<Limits> }
export interface Mail { to: string; message: ServerMessage }
export class RoomStore {
  constructor(o: StoreOptions); get size(): { players: number; rooms: number };
  hello(m: Extract<ClientMessage, { type: 'hello' }>): { id: string; mail: Mail[] };
  seen(id: string): void;                                              // socket còn sống
  handle(id: string, m: ClientMessage, ice?: IceServer[]): Mail[];     // ice chỉ dùng cho start_match
  disconnect(id: string, how: 'left' | 'lost'): Mail[];
  sweep(): { mail: Mail[]; drop: { id: string; why: 'silent' | 'idle' }[] }; // gọi mỗi giây
}
```

**Luật chốt:** Không socket, không đồng hồ thật.
- Chủ phòng là slot 0. Chủ rời thì phòng đóng, khách rời thì phòng chờ người khác. Vào phòng xét lỗi theo thứ tự: không có, đủ người, khác bản.
- Đổi nhân vật thì mất Sẵn sàng. `matchId` tăng 1 mỗi trận, chia dư 256.
- `lost` giữ chỗ 30 giây, `hello.resume` (bằng `playerId` cũ) lấy lại đúng chỗ. Cloud Run cắt socket sau tối đa 60 phút, không có luật này thì phòng mất oan. `left` thì rời ngay.
- Phòng chờ hết hạn sau 30 phút tính từ lần bấm cuối của người trong phòng; `ping` và `list_rooms` không tính là bấm.
- Luật 15 phút không làm gì chỉ áp dụng cho người ngoài phòng; người chờ bạn trong phòng theo luật 30 phút.
- Danh sách tối đa 50 phòng. Sinh mã trùng quá 100 lần thì `server_busy`.

- [ ] **Step 1: Viết test**

```ts
// apps/lobby/test/roomStore.test.ts
import { expect, test } from 'vitest';
import type { ClientMessage, ServerMessage } from '@meme/protocol';
import { RoomStore } from '../src/roomStore.ts';
import type { Mail } from '../src/roomStore.ts';

const MIN = 60_000;
const CREATE: ClientMessage = { type: 'create_room', name: 'Phòng', isPublic: true };
/** Sảnh với đồng hồ giả. Người chơi là p1, p2, ... theo thứ tự hello; mã phòng lần lượt AAAAA, BBBBB, ... */
function lobby(codes = ['AAAAA', 'BBBBB', 'CCCCC']) {
  let now = 0, ids = 0, n = 0;
  const store = new RoomStore({ now: () => now, newId: () => `p${++ids}`, newCode: () => codes[n++ % codes.length]! });
  const brief = (mail: Mail[]) => mail.map(({ to, message: m }) => `${to} ${m.type}${'code' in m ? `:${m.code}` : 'reason' in m ? `:${m.reason}` : ''}`);
  const hello = (build = 'v1', resume?: string) => store.hello({ type: 'hello', nickname: 'Tí', build, ...(resume && { resume }) });
  const say = (id: string, ...messages: ClientMessage[]) => brief(messages.flatMap((m) => store.handle(id, m)));
  const state = (id: string) => store.handle(id, { type: 'set_ready', ready: false }).map((m) => m.message).find((m): m is Extract<ServerMessage, { type: 'room_state' }> => m.type === 'room_state')?.room;
  const sweepAfter = (ms: number, alive: string[] = []) => { now += ms; for (const id of alive) store.handle(id, { type: 'ping', rttMs: 40 }); const { mail, drop } = store.sweep(); return [...brief(mail), ...drop.map((d) => `${d.id} drop:${d.why}`)]; };
  return { store, hello, say, state, sweepAfter, brief };
}
const pick: ClientMessage = { type: 'pick_character', character: 'doge' }, ready: ClientMessage = { type: 'set_ready', ready: true }, start: ClientMessage = { type: 'start_match' }, leave: ClientMessage = { type: 'leave_room' };
const join = (code = 'AAAAA'): ClientMessage => ({ type: 'join_room', code });
/** p1 là chủ, p2 là khách; `playing` thì đã bấm Bắt đầu (matchId 1). */
function room(playing = false) {
  const l = lobby(); l.hello(); l.hello(); l.say('p1', CREATE, pick); l.say('p2', join(), pick);
  if (playing) { l.say('p1', ready); l.say('p2', ready); l.say('p1', start); }
  return l;
}
test('từ tạo phòng tới bắt đầu: cả hai nhận cùng một tin match_starting', () => {
  const l = room();
  l.say('p2', { type: 'pick_character', character: 'gigachad' }, ready);
  expect(l.say('p1', ready)).toEqual(['p1 room_state', 'p2 room_state']);
  const message = { type: 'match_starting', matchId: 1, characters: ['doge', 'gigachad'], iceServers: [{ urls: 'stun:x' }] };
  expect(l.store.handle('p1', start, [{ urls: 'stun:x' }])).toEqual([{ to: 'p1', message }, { to: 'p2', message }]);
});
test.each<[string, (l: ReturnType<typeof lobby>) => string[], string[]]>([
  ['vào phòng không có', (l) => l.say('p3', join('ZZZZZ')), ['p3 error:room_not_found']],
  ['vào phòng đủ người', (l) => l.say('p3', join()), ['p3 error:room_full']],
  ['vào phòng khác phiên bản', (l) => { l.say('p2', leave); l.hello('v2'); return l.say('p4', join()); }, ['p4 error:build_mismatch']],
  ['một người tạo hai phòng', (l) => l.say('p1', CREATE), ['p1 error:already_in_room']],
  ['đang ở phòng mà vào phòng khác', (l) => { l.say('p3', CREATE); return l.say('p2', join('BBBBB')); }, ['p2 error:already_in_room']],
  ['bắt đầu khi khách chưa sẵn sàng', (l) => l.say('p1', ready, start).slice(2), ['p1 error:not_ready']],
  ['bắt đầu khi chỉ có một mình', (l) => { l.say('p2', leave); return l.say('p1', ready, start).slice(1); }, ['p1 error:not_ready']],
  ['khách bấm bắt đầu', (l) => l.say('p2', start), ['p2 error:not_allowed']],
  ['rời phòng khi không ở phòng nào', (l) => l.say('p3', leave), []],
])('sai lúc: %s', (_name, act, expected) => { const l = room(); l.hello(); expect(act(l)).toEqual(expected); });
test('đổi nhân vật thì mất Sẵn sàng, đang đánh thì không đổi được', () => {
  const l = room(); l.say('p1', ready);
  l.say('p1', { type: 'pick_character', character: 'gigachad' });
  expect(l.say('p2', ready)).toHaveLength(2);
  expect(l.say('p1', start)).toEqual(['p1 error:not_ready']);
  expect(room(true).say('p2', pick, ready)).toEqual(['p2 error:not_allowed', 'p2 error:not_allowed']);
});
test('hai người rời cùng lúc, thứ tự nào cũng không lỗi và không sót phòng', () => {
  const a = room(); expect([a.say('p1', leave), a.say('p2', leave), a.store.size.rooms]).toEqual([['p2 room_closed:host_left'], [], 0]);
  const b = room(); expect([b.say('p2', leave), b.say('p1', leave), b.store.size.rooms]).toEqual([['p1 room_state'], [], 0]);
});
test('rời giữa trận: chủ đi thì phòng đóng, khách đi thì phòng chờ người khác', () => {
  expect(room(true).say('p1', leave)).toEqual(['p2 room_closed:host_left']);
  const l = room(true); l.say('p2', leave);
  expect(l.state('p1')).toMatchObject({ phase: 'waiting', players: [{ character: 'doge', ready: false }, null] });
});
test('tín hiệu chỉ chuyển cho người kia và chỉ khi đang vào trận', () => {
  const signal: ClientMessage = { type: 'signal', data: '{"sdp":1}' };
  expect(room(true).store.handle('p2', signal)).toEqual([{ to: 'p1', message: signal }]);
  expect(room().say('p2', signal)).toEqual([]);
});
test('match_over: đúng trận thì cả hai về phòng và giữ nhân vật, gửi lại lần nữa thì không sao', () => {
  const l = room(true), over = (matchId: number): ClientMessage => ({ type: 'match_over', matchId });
  expect([l.say('p1', over(9)), l.say('p2', over(1)), l.say('p1', over(1))]).toEqual([[], ['p1 room_state', 'p2 room_state'], []]);
  expect(l.state('p1')).toMatchObject({ phase: 'waiting', players: [{ character: 'doge', ready: false }, { character: 'doge', ready: false }] });
});
test('rớt mạng: giữ chỗ 30 giây, nối lại đúng chỗ, quá hạn thì coi như rời', () => {
  const l = room(true);
  expect(l.brief(l.store.disconnect('p1', 'lost'))).toEqual(['p1 room_state', 'p2 room_state']);
  expect(l.sweepAfter(29_000, ['p2'])).toEqual([]);
  expect(l.brief(l.hello('v1', 'p1').mail)).toEqual(['p1 welcome', 'p1 room_state', 'p2 room_state']);
  expect(l.sweepAfter(29_000, ['p1', 'p2'])).toEqual([]);
  l.store.disconnect('p1', 'lost');
  expect(l.sweepAfter(30_000, ['p2'])).toEqual(['p2 room_closed:host_left', 'p1 drop:silent']);
  expect(l.hello('v1', 'p1').id).toBe('p3');
});
test('phòng chờ 30 phút không ai bấm gì thì đóng; bấm thì tính lại từ đầu', () => {
  const l = room(), alive = ['p1', 'p2'];
  expect(l.sweepAfter(29 * MIN, alive)).toEqual([]);
  l.say('p2', ready);
  expect(l.sweepAfter(29 * MIN, alive)).toEqual([]);
  expect(l.sweepAfter(MIN, alive)).toEqual(['p1 room_closed:expired', 'p2 room_closed:expired']);
});
test('ngoài phòng 15 phút chỉ ping và xem danh sách thì bị ngắt; im lặng 60 giây cũng vậy', () => {
  const l = room(true); l.hello(); l.hello();
  l.say('p3', { type: 'list_rooms' });
  expect(l.sweepAfter(59_999, ['p1', 'p2', 'p3'])).toEqual([]);
  expect(l.sweepAfter(1, ['p1', 'p2', 'p3'])).toEqual(['p4 drop:silent']);
  expect(l.sweepAfter(14 * MIN, ['p1', 'p2', 'p3'])).toEqual(['p3 drop:idle']); // p1, p2 đang đánh
});
test('danh sách chỉ có phòng công khai còn chỗ, mới nhất trước, kèm ping của chủ phòng', () => {
  const l = room(); for (let i = 0; i < 3; i++) l.hello();
  l.say('p3', CREATE, { type: 'ping', rttMs: 35 }); l.say('p4', { ...CREATE, isPublic: false });
  expect(l.store.handle('p5', { type: 'list_rooms' })).toEqual([{ to: 'p5', message: { type: 'room_list', rooms: [{ code: 'BBBBB', name: 'Phòng', host: 'Tí', hostRttMs: 35 }] } }]);
});
test('mã trùng thì sinh mã khác, hết mã thì báo sảnh đông', () => {
  const l = lobby(['AAAAA', 'AAAAA', 'BBBBB']); for (let i = 0; i < 3; i++) l.hello();
  l.say('p1', CREATE); l.say('p2', CREATE);
  expect(l.state('p2')).toBeUndefined(); // chưa chọn nhân vật nên set_ready bị từ chối
  expect(l.say('p3', join('BBBBB'))).toEqual(['p2 room_state', 'p3 room_state']);
  const full = lobby(['AAAAA']); full.hello(); full.hello(); full.say('p1', CREATE);
  expect(full.say('p2', CREATE)).toEqual(['p2 error:server_busy']);
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run apps/lobby/test/roomStore.test.ts`. Expected: FAIL.
- [ ] **Step 3: Viết `roomStore.ts`, chạy lại.** Expected: PASS.
- [ ] **Step 4: Commit** (người điều phối): `feat(lobby): room rules`

---

### Task O3: Máy chủ sảnh

**Files:** Create `apps/lobby/src/{ice,server,main}.ts`, `apps/lobby/build.ts`. Test `apps/lobby/test/server.test.ts`.

**Interfaces:**
- Consumes: `RoomStore` (O2)
- Produces:

```ts
// ice.ts (giai đoạn 5 thêm TURN dựa trên ba tên này)
export type { IceServer } from '@meme/protocol';
export type IceProvider = () => Promise<IceServer[]>;
export const STUN: IceServer[]; // [{ urls: 'stun:stun.l.google.com:19302' }]
// server.ts
export interface LobbyOptions { port: number; host?: string; ice?: IceProvider; limits?: Partial<Limits>; sweepMs?: number; pingMs?: number; helloMs?: number }
export function startLobby(o: LobbyOptions): Promise<{ readonly port: number; close(): Promise<void> }>;
```

**Luật chốt:**
- `start_match`: hỏi `ice()` trước, có kết quả mới gọi `store.handle`, vì trong lúc chờ khách có thể đã rời. `ice()` hỏng thì dùng `STUN`.
- Tin đầu phải là `hello`, trong 10 giây, quá hạn đóng mã 1008. Tin hỏng hoặc nhị phân: `error bad_message`. `maxPayload` là `MAX_PAYLOAD`.
- Server gọi `ws.ping()` mỗi 20 giây, `pong` tính là còn sống: tab ẩn bị bóp hẹn giờ nhưng trình duyệt vẫn tự trả lời.
- Mã đóng 1000, 1001 là `left` (Chrome gửi 1001 khi đóng tab hoặc F5, đo được 29 đến 132 ms); mã khác là `lost`. `idle` đóng mã 4000, `silent` thì `terminate()`.
- Socket mới dùng `resume` thì cắt socket cũ. `close()`: gửi 1012 cho mọi người, sau 2 giây cắt hẳn.
- `/healthz` và `/health` trả `ok`, đường khác 404. Có `/health` vì Cloud Run có thể giữ riêng các đường dẫn kết thúc bằng `z` (chưa kiểm chứng).
- `main.ts`: cổng `PORT`, mặc định 8787; host `HOST`, mặc định `0.0.0.0` nếu có `PORT`, không thì `127.0.0.1`; in `lobby listening on <cổng>`; `SIGTERM`, `SIGINT` thì `close()` rồi thoát mã 0.
- `build.ts`: esbuild gộp thành một file ESM `dist/lobby.mjs`, `platform: 'node'`, `target: 'node26'`, `banner` tạo `require` bằng `createRequire` vì `ws` là CommonJS.

- [ ] **Step 1: Viết test**

```ts
// apps/lobby/test/server.test.ts
import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { WebSocket } from 'ws';
import type { ClientMessage, ServerMessage } from '@meme/protocol';
import { startLobby } from '../src/server.ts';
import type { LobbyOptions, LobbyServer } from '../src/server.ts';

let running: LobbyServer | null = null;
afterEach(async () => { await running?.close(); running = null; });
const open = async (o: Partial<LobbyOptions> = {}) => { running = await startLobby({ port: 0, host: '127.0.0.1', ...o }); return running.port; };

class Player {
  readonly seen: ServerMessage[] = []; readonly ws: WebSocket; closed: number | null = null;
  constructor(port: number, hello: object | null = {}, autoPong = true) {
    this.ws = new WebSocket(`ws://127.0.0.1:${port}`, { autoPong });
    this.ws.on('message', (d) => this.seen.push(JSON.parse(d.toString()) as ServerMessage));
    this.ws.on('close', (code) => { this.closed = code; });
    if (hello) this.ws.on('open', () => this.say({ type: 'hello', nickname: 'Tí', build: 'v1', ...hello }));
  }
  say(message: ClientMessage): void { this.ws.send(JSON.stringify(message)); }
  last<T extends ServerMessage['type']>(type: T): Extract<ServerMessage, { type: T }> { const m = this.seen.findLast((x) => x.type === type); if (!m) throw new Error(`chưa có ${type}`); return m as Extract<ServerMessage, { type: T }>; }
  got<T extends ServerMessage['type']>(type: T) { return expect.poll(() => this.seen.some((x) => x.type === type) && this.last(type), { timeout: 3000 }); }
}
/** Hai người đã ở chung phòng. */
async function pair(port: number) {
  const a = new Player(port); await a.got('welcome').toBeTruthy();
  a.say({ type: 'create_room', name: 'Phòng', isPublic: false }); await a.got('room_state').toBeTruthy();
  const b = new Player(port); await b.got('welcome').toBeTruthy();
  b.say({ type: 'join_room', code: a.last('room_state').room.code }); await b.got('room_state').toMatchObject({ you: 1 });
  return { a, b };
}
test('hai người thật: vào phòng, bắt đầu, chuyển tín hiệu WebRTC cho nhau', async () => {
  const { a, b } = await pair(await open());
  expect(a.last('room_state').room.code).toMatch(/^[A-HJ-NP-Z2-9]{5}$/);
  for (const p of [a, b]) { p.say({ type: 'pick_character', character: 'doge' }); p.say({ type: 'set_ready', ready: true }); }
  await expect.poll(() => a.last('room_state').room.players.map((p) => p?.ready)).toEqual([true, true]);
  a.say({ type: 'start_match' });
  await b.got('match_starting').toMatchObject({ matchId: 1 });
  a.say({ type: 'signal', data: 'offer' }); b.say({ type: 'signal', data: 'answer' });
  await b.got('signal').toEqual({ type: 'signal', data: 'offer' }); await a.got('signal').toEqual({ type: 'signal', data: 'answer' });
});
test('hỏi máy chủ ICE ở mỗi trận; hỏi không được thì vẫn vào trận bằng STUN', async () => {
  const turn = [{ urls: ['turn:x'], username: 'u', credential: 'c' }]; let asked = 0;
  const { a, b } = await pair(await open({ ice: async () => { if (asked++) throw new Error('hỏng'); return turn; } }));
  const begin = async () => { a.seen.length = b.seen.length = 0; for (const p of [a, b]) { p.say({ type: 'pick_character', character: 'doge' }); p.say({ type: 'set_ready', ready: true }); } await expect.poll(() => a.seen.some((m) => m.type === 'room_state' && m.room.players.every((p) => p?.ready))).toBe(true); a.say({ type: 'start_match' }); };
  await begin(); await b.got('match_starting').toMatchObject({ matchId: 1, iceServers: turn });
  a.say({ type: 'match_over', matchId: 1 }); await b.got('room_state').toMatchObject({ room: { phase: 'waiting' } });
  await begin(); await b.got('match_starting').toMatchObject({ matchId: 2, iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
});
test('tin hỏng thì báo lỗi, tin quá 16 KB thì ngắt đúng người đó', async () => {
  const { a, b } = await pair(await open());
  a.ws.send('{nope'); await a.got('error').toEqual({ type: 'error', code: 'bad_message' });
  a.seen.length = 0; a.ws.send(Buffer.from([1, 2])); await a.got('error').toEqual({ type: 'error', code: 'bad_message' });
  b.ws.send('x'.repeat(16 * 1024 + 1));
  await expect.poll(() => b.closed).toBe(1009);
  await expect.poll(() => a.last('room_state').room.players[1]?.online).toBe(false);
  expect(a.ws.readyState).toBe(WebSocket.OPEN);
});
test('chưa hello thì không làm được gì và bị ngắt sau thời hạn', async () => {
  const p = new Player(await open({ helloMs: 200 }), null);
  p.ws.on('open', () => p.say({ type: 'list_rooms' }));
  await p.got('error').toEqual({ type: 'error', code: 'not_allowed' });
  await expect.poll(() => p.closed).toBe(1008);
});
test('không làm gì thì bị ngắt với mã 4000; trả lời ping tự động đủ để không bị coi là im lặng', async () => {
  const p = new Player(await open({ limits: { idleMs: 600, silentMs: 300 }, sweepMs: 20, pingMs: 100 }));
  const t = performance.now();
  await expect.poll(() => p.closed, { timeout: 3000 }).toBe(4000);
  expect(performance.now() - t).toBeGreaterThan(500);
});
test('socket chết không lời báo: người kia thấy mất kết nối, nối lại bằng resume thì về đúng chỗ', async () => {
  const port = await open({ limits: { silentMs: 60_000 } }), { a, b } = await pair(port);
  a.ws.terminate();
  await expect.poll(() => b.last('room_state').room.players[0].online).toBe(false);
  const again = new Player(port, { resume: a.last('welcome').playerId });
  await again.got('welcome').toMatchObject({ inRoom: true }); await again.got('room_state').toMatchObject({ you: 0 });
  await expect.poll(() => b.last('room_state').room.players[0].online).toBe(true);
  again.ws.close(1001); // đóng tab
  await b.got('room_closed').toEqual({ type: 'room_closed', reason: 'host_left' });
});
test('máy không trả lời ping thì bị ngắt', async () => {
  const p = new Player(await open({ limits: { silentMs: 300 }, sweepMs: 20, pingMs: 50 }), {}, false);
  await expect.poll(() => p.closed, { timeout: 3000 }).toBe(1006);
});
test('/healthz trả lời ok; tắt server thì client nhận mã 1012', async () => {
  const port = await open(), p = new Player(port); await p.got('welcome').toBeTruthy();
  expect(await (await fetch(`http://127.0.0.1:${port}/healthz`)).text()).toBe('ok');
  expect((await fetch(`http://127.0.0.1:${port}/`)).status).toBe(404);
  await running!.close(); running = null;
  await expect.poll(() => p.closed).toBe(1012);
});
test('bản đóng gói chạy một mình trong thư mục trống và tắt gọn khi có SIGTERM', async () => {
  const root = join(import.meta.dirname, '..'), dir = mkdtempSync(join(tmpdir(), 'lobby-'));
  execFileSync(process.execPath, ['build.ts'], { cwd: root, stdio: 'ignore' });
  copyFileSync(join(root, 'dist/lobby.mjs'), join(dir, 'lobby.mjs'));
  // Windows không gửi được SIGTERM thật, nên tiến trình con tự phát sự kiện cùng tên
  const signal = "data:text/javascript,process.on('message',()=>process.emit('SIGTERM'))";
  const child = spawn(process.execPath, ['--import', signal, 'lobby.mjs'], { cwd: dir, env: { ...process.env, PORT: '0', HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'inherit', 'ipc'] });
  const line = await new Promise<string>((ok) => child.stdout!.once('data', (d) => ok(String(d))));
  const p = new Player(Number(/listening on (\d+)/.exec(line)![1])); await p.got('welcome').toMatchObject({ inRoom: false });
  const exit = new Promise((ok) => child.once('exit', ok));
  child.send('stop');
  expect([await exit, p.closed]).toEqual([0, 1012]);
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run apps/lobby/test/server.test.ts`. Expected: FAIL.
- [ ] **Step 3: Viết bốn file, chạy lại.** Expected: PASS. SIGTERM ở đây là giả, vì Windows không gửi được; thử thật khi lên Cloud Run.
- [ ] **Step 4: Commit** (người điều phối): `feat(lobby): websocket server and standalone bundle`

---

### Task O4: Nối với sảnh

**Files:** Create `apps/web/src/net/{lobbyClient,config}.ts`. Modify `apps/web/vite.config.ts`. Test `apps/web/test/lobbyClient.test.ts`.

**Interfaces:**

```ts
export type LobbyStatus = 'connecting' | 'online' | 'retrying' | 'idle' | 'closed';
export type LobbyNews = ServerMessage | { type: 'status'; status: LobbyStatus };
export class LobbyClient {
  constructor(o: { url: string; nickname: string; build: string; open?: (url: string) => WebSocket });
  readonly nickname: string; status: LobbyStatus; rttMs: number | null; room: RoomView | null; slot: 0 | 1 | null;
  send(m: ClientMessage): boolean; // false: đang mất mạng, tin không được gửi
  subscribe(fn: (news: LobbyNews) => void): () => void; wake(): void; close(): void;
}
export const BUILD: string; export const LOBBY_URL: string; // config.ts
```

**Luật chốt:**
- `BUILD` là `__BUILD__`, do `define` của `vite.config.ts` thay: `new Date().toISOString()` khi build, `'dev'` khi chạy dev. Không dùng `git rev-parse`, vì hai bản build từ code chưa commit sẽ trùng mã.
- `LOBBY_URL` là `import.meta.env.VITE_LOBBY_URL ?? 'ws://localhost:8787'`.
- Nối lại sau 500 ms, gấp đôi mỗi lần, tối đa 10 giây. Mã 4000 thì sang `idle`, chờ `wake()`. Không có pong trong 10 giây thì đóng bằng 4001 (1000 nghĩa là tự rời) rồi nối lại.

- [ ] **Step 1: Viết test**

```ts
// apps/web/test/lobbyClient.test.ts
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { ClientMessage, ServerMessage } from '@meme/protocol';
import { LobbyClient } from '../src/net/lobbyClient.ts';

class FakeSocket extends EventTarget {
  readonly sent: ClientMessage[] = []; closed: number | null = null;
  send(raw: string): void { this.sent.push(JSON.parse(raw) as ClientMessage); }
  close(code: number): void { this.closed = code; }
  fire(type: string, props: object = {}): void { this.dispatchEvent(Object.assign(new Event(type), props)); }
  say(...messages: ServerMessage[]): void { for (const m of messages) this.fire('message', { data: JSON.stringify(m) }); }
}
let sockets: FakeSocket[], news: string[], lobby: LobbyClient;
const last = () => sockets.at(-1)!;
const welcome = (inRoom = false): ServerMessage => ({ type: 'welcome', playerId: 'me', inRoom });
const room: ServerMessage = { type: 'room_state', you: 0, room: { code: 'ABCDE', name: 'P', isPublic: true, phase: 'waiting', players: [{ nickname: 'Tí', character: null, ready: false, online: true }, null] } };
beforeEach(() => {
  vi.useFakeTimers(); sockets = []; news = [];
  lobby = new LobbyClient({ url: 'ws://x', nickname: 'Tí', build: 'v1', open: () => { sockets.push(new FakeSocket()); return last() as unknown as WebSocket; } });
  lobby.subscribe((n) => news.push(n.type === 'status' ? n.status : n.type === 'room_closed' ? `closed:${n.reason}` : n.type));
  last().fire('open'); last().say(welcome());
});
afterEach(() => { lobby.close(); vi.useRealTimers(); });
test('chào, đo ping ngay hai lần để sảnh biết ping, sau đó 20 giây một lần', () => {
  expect(last().sent).toEqual([{ type: 'hello', nickname: 'Tí', build: 'v1' }, { type: 'ping', rttMs: null }]);
  vi.advanceTimersByTime(35); last().say({ type: 'pong' });
  expect([lobby.rttMs, last().sent.at(-1)]).toEqual([35, { type: 'ping', rttMs: 35 }]);
  last().say({ type: 'pong' }); vi.advanceTimersByTime(19_999); expect(last().sent).toHaveLength(3);
  vi.advanceTimersByTime(1); expect(last().sent).toHaveLength(4);
});
test('rớt mạng: tự nối lại, thử thưa dần, và xin lại đúng chỗ cũ', () => {
  last().say(room); last().fire('close', { code: 1006 });
  expect([lobby.status, lobby.send({ type: 'start_match' }), lobby.room?.code]).toEqual(['retrying', false, 'ABCDE']);
  const waits = [500, 1000, 2000, 4000, 8000, 10_000, 10_000].map((ms) => { vi.advanceTimersByTime(ms - 1); const early = sockets.length; vi.advanceTimersByTime(1); const n = sockets.length - early; last().fire('close', { code: 1006 }); return n; });
  expect(waits).toEqual([1, 1, 1, 1, 1, 1, 1]);
  vi.advanceTimersByTime(10_000); last().fire('open'); last().say(welcome(true));
  expect([last().sent[0], lobby.room?.code]).toEqual([{ type: 'hello', nickname: 'Tí', build: 'v1', resume: 'me' }, 'ABCDE']);
});
test('nối lại mà phòng không còn thì báo mất phòng', () => {
  last().say(room); last().fire('close', { code: 1012 }); vi.advanceTimersByTime(500); last().fire('open'); last().say(welcome(false));
  expect([lobby.room, news.at(-2), news.at(-1)]).toEqual([null, 'closed:lost', 'welcome']);
});
test('10 giây không có pong thì coi socket đã chết, đóng bằng mã khác 1000 để giữ chỗ', () => {
  vi.advanceTimersByTime(10_000);
  expect([sockets[0]!.closed, sockets.length, lobby.status]).toEqual([4001, 2, 'retrying']);
  sockets[0]!.say(room); expect(lobby.room).toBeNull(); // socket cũ không còn được nghe
});
test('bị ngắt vì không làm gì (4000) thì không tự nối lại, bấm mới nối', () => {
  last().fire('close', { code: 4000 }); vi.advanceTimersByTime(60_000);
  expect([lobby.status, sockets.length]).toEqual(['idle', 1]);
  lobby.wake(); expect(sockets).toHaveLength(2);
});
test('rời phòng lúc mất mạng: quên chỗ cũ, nối lại như người mới', () => {
  last().say(room); last().fire('close', { code: 1006 }); lobby.send({ type: 'leave_room' });
  expect(lobby.room).toBeNull();
  vi.advanceTimersByTime(500); last().fire('open'); expect(last().sent[0]).not.toHaveProperty('resume');
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run apps/web/test/lobbyClient.test.ts`. Expected: FAIL.
- [ ] **Step 3: Viết các file, chạy lại.** Expected: PASS.
- [ ] **Step 4: Commit** (người điều phối): `feat(web): lobby client with reconnect`

---

### Task O5: Nối thẳng hai máy

**Files:** Create `apps/web/src/net/{peerLink,debugNetwork}.ts`. Test `apps/web/test/debugNetwork.test.ts` (`peerLink` được thử bằng trình duyệt thật ở O8).

**Interfaces:**
- Consumes: `Transport` của netcode (`{ send(bytes: Uint8Array): void; onReceive(handler): void }`)
- Produces:

```ts
export interface SignalPort { send(data: string): void; subscribe(handler: (data: string) => void): () => void }
export interface PeerLink {
  readonly opened: Promise<void>; // cả hai kênh đã mở; reject khi hỏng hoặc bị đóng
  readonly input: Transport; send(m: PeerMessage): void; onMessage(fn: (m: PeerMessage) => void): void;
  onClose(fn: () => void): void; rttMs(): Promise<number | null>; close(): void;
}
export function warmUpWebRtc(): void;
export function openPeerLink(o: { offerer: boolean; iceServers: IceServer[]; signal: SignalPort }): PeerLink;
export interface Conditions { lag: number; jitter: number; loss: number }
export function conditionsFrom(search: string): Conditions | null;
export function conditioned(inner: Transport, c: Conditions, random?: () => number): Transport;
```

**Luật chốt:**
- Cả hai bên tự tạo hai kênh `negotiated: true`: `input` (id 0, `ordered: false`, `maxRetransmits: 0`) và `control` (id 1), `binaryType = 'arraybuffer'`. Chủ phòng là bên gửi offer.
- Tín hiệu xử lý lần lượt từng cái. ICE candidate tới trước mô tả của đối phương thì giữ lại, thêm sau. Tin `control` tới trước `onMessage` cũng giữ lại.
- Đóng khi: `pagehide`, kênh `control` đóng, hoặc `connectionState` là `failed`. Thiếu `pagehide` thì đối thủ chờ 5 đến 15 giây mới biết; có thì đo được 54 ms.
- Gói input bị bỏ khi `bufferedAmount >= 1024`: gói sau đã mang đủ input.
- `warmUpWebRtc()` gọi khi mở màn online: lần tạo `RTCPeerConnection` đầu tiên làm trang đứng khoảng 1,5 giây.
- `?lag` dùng `setTimeout`, nên sai ở tab ẩn (hẹn giờ chỉ chạy 1 lần/giây, trận tụt còn 16 khung/giây). Muốn thử tab ẩn thì chỉ đặt `?lag` ở máy đang hiện.

- [ ] **Step 1: Viết test**

```ts
// apps/web/test/debugNetwork.test.ts
import { expect, test, vi } from 'vitest';
import { conditioned, conditionsFrom } from '../src/net/debugNetwork.ts';

test('?lag, ?jitter, ?loss làm trễ và làm rơi gói gửi đi', () => {
  vi.useFakeTimers();
  expect([conditionsFrom('?debug=1'), conditionsFrom('?lag=60&jitter=20&loss=5'), conditionsFrom('?lag=-5&loss=900')]).toEqual([null, { lag: 60, jitter: 20, loss: 5 }, { lag: 0, jitter: 0, loss: 100 }]);
  const out: number[] = [], rolls = [0.9, 0, 0.9, 1, 0.049, 0.05, 0.5]; // (rơi?, lệch) của từng gói; gói thứ ba rơi
  const t = conditioned({ send: (b) => out.push(b[0]!), onReceive() {} }, { lag: 60, jitter: 20, loss: 5 }, () => rolls.shift()!);
  for (const n of [1, 2, 3, 4]) t.send(Uint8Array.of(n));
  const at = (ms: number) => { vi.advanceTimersByTime(ms); return out.splice(0); };
  expect([at(39), at(1), at(20), at(19), at(1)]).toEqual([[], [1], [4], [], [2]]);
  vi.useRealTimers();
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run apps/web/test/debugNetwork.test.ts`. Expected: FAIL.
- [ ] **Step 3: Viết hai file, chạy lại.** Expected: PASS.
- [ ] **Step 4: Commit** (người điều phối): `feat(web): WebRTC link and network conditioner`

---

### Task O6: Trận online

**Files:** Create `apps/web/src/net/onlineMatch.ts`. Modify `apps/web/src/match/match.ts`. Test `apps/web/test/onlineMatch.test.ts`.

**Interfaces:**
- Consumes: `RollbackSession`, `Transport` (netcode), `effectKey` (giai đoạn 2)
- Produces:

```ts
// match.ts, chỉ thêm
export type MatchStatus = 'running' | 'ended' | 'opponent_left' | 'desync';
// Match thêm: readonly confirmedFrame: number;  (LocalMatch trả state.frame)
// onlineMatch.ts
export interface OnlineMatchOptions { characters: readonly [CharacterId, CharacterId]; localPlayer: 0 | 1; matchId: number; inputDelay: number; source: InputSource; transport: Transport; hidden(): boolean; sendChecksum(frame: number, hash: number): void }
export class OnlineMatch implements Match {
  readonly checksums: Map<number, number>; get waiting(): boolean; // đứng hình từ 30 tick trở lên
  opponentLeft(): void; receiveChecksum(frame: number, hash: number): void;
}
```

**Luật chốt:**
- `advance` gọi đúng một lần mỗi tick 60 Hz, kể cả khi đứng hình, vì mỗi lần gọi gửi một gói. Phím chỉ được đọc trong hàm truyền cho `advance`.
- `session.confirmedFrame` là chỉ số khung và chỉ đổi bên trong `advance`; `state.frame` lớn hơn nó 1. Nên `Match.confirmedFrame = min(session.confirmedFrame + 1, state.frame)`. Sự kiện có `e.frame <= match.confirmedFrame` là chắc chắn.
- `ended` chỉ khi khung `matchEnd` đầu tiên đã được xác nhận. Sau đó vẫn gọi `advance` khoảng 120 tick (App chờ 2 giây), nếu không đối thủ có thể kẹt.
- `onStep` chạy cả cho khung tính lại, nên `drainEvents` lọc trùng theo `effectKey`.
- 300 tick không có gói thì `opponent_left`. Tab mình đang ẩn thì không đếm, hiện lại thì đếm từ 0: cả hai tab cùng ẩn, gói có thể ngừng 5 đến 15 giây. Đếm bằng tick để máy vừa thức dậy không thắng oan.
- `desync` dừng trận và `console.error('Lỗi đồng bộ', { matchId, frame, mine, theirs })`. Trận đã `ended` thì đối thủ rời không đổi kết quả.
- `maxRollback` để mặc định 8 ở cả hai máy.

- [ ] **Step 1: Viết test**

```ts
// apps/web/test/onlineMatch.test.ts
import { expect, test, vi } from 'vitest';
import type { GameState } from '@meme/sim';
import { OnlineMatch } from '../src/net/onlineMatch.ts';
import { effectKey } from '../src/render/effects.ts';

/** Hai máy nối nhau, mọi thứ tới trễ `lag` tick. `cut` chặn gói input của từng người. */
function duel(lag: number, keys: (p: 0 | 1, read: number) => number = () => 0) {
  let now = 0; const mail: { at: number; run(): void }[] = [], handlers: ((b: Uint8Array) => void)[] = [], cut = [false, false], hidden = [false, false], reads = [0, 0], sent = [0, 0];
  const later = (run: () => void) => mail.push({ at: now + lag, run });
  const side = (p: 0 | 1): OnlineMatch => new OnlineMatch({
    characters: ['doge', 'gigachad'], localPlayer: p, matchId: 1, inputDelay: 2, source: { read: () => keys(p, reads[p]!++), dispose() {} },
    transport: { send: (b) => { sent[p]!++; if (!cut[p]) later(() => handlers[1 - p]!(b)); }, onReceive: (h) => { handlers[p] = h; } },
    hidden: () => hidden[p]!,
    sendChecksum: (f, h) => { later(() => m[1 - p]!.receiveChecksum(f, h)); },
  });
  const m = [side(0), side(1)] as const;
  const run = (ticks: number, until: () => boolean = () => false) => { for (let i = 0; i < ticks && !until(); i++) { now++; while (mail[0] && mail[0].at <= now) mail.shift()!.run(); m[0].tick(); m[1].tick(); } };
  /** Cả hai không bấm gì nên không có rollback: sửa state hai bên giống nhau là an toàn. */
  const lastRound = () => { for (const x of m) Object.assign(x.state as GameState, { wins: [1, 0], timer: 5 }).fighters[1].hp = 500; };
  return { a: m[0], b: m[1], run, cut, hidden, reads, sent, lastRound };
}
const mash = (p: 0 | 1, n: number) => (Math.imul(Math.trunc(n / 7) + p * 1000 + 1, 2654435761) >>> 9) & 127; // đổi phím mỗi 7 lần đọc
test('hai người bấm loạn, mạng trễ 100 ms: hash giống nhau, không sự kiện nào phát hai lần', () => {
  const d = duel(6, mash), events = [[], []] as string[][];
  for (let i = 0; i < 1500; i++) { d.run(1); [d.a, d.b].forEach((m, p) => events[p]!.push(...m.drainEvents().map(effectKey))); }
  const both = [...d.a.checksums].filter(([f]) => d.b.checksums.has(f));
  expect(both.length).toBeGreaterThanOrEqual(23);
  for (const [frame, hash] of both) expect(d.b.checksums.get(frame), `khung ${frame}`).toBe(hash);
  for (const e of events) { expect(e.length).toBeGreaterThan(50); expect(new Set(e).size).toBe(e.length); }
  expect([d.a.status, d.b.status]).toEqual(['running', 'running']);
  expect(d.a.confirmedFrame).toBeLessThan(d.a.state.frame);
});
test('hết trận chỉ được tính khi khung đó đã xác nhận', () => {
  const d = duel(6); d.run(200); d.lastRound();
  d.run(400, () => d.a.state.phase === 'matchEnd');
  expect([d.a.state.phase, d.a.status]).toEqual(['matchEnd', 'running']);
  d.run(10);
  expect([d.a.status, d.b.status, d.a.confirmedFrame === d.a.state.frame]).toEqual(['ended', 'ended', true]);
});
test('một bên rớt gói 1 giây đúng lúc hết trận: bên kia còn chạy tiếp nên cả hai đều thấy kết quả', () => {
  const d = duel(3); d.run(200); d.lastRound();
  d.run(400, () => d.b.state.phase === 'roundEnd' && d.b.state.phaseFrame === 117);
  d.cut[0] = true; d.run(60);
  expect([d.a.status, d.b.status]).toEqual(['ended', 'running']);
  d.cut[0] = false; d.run(10);
  expect([d.b.status, d.b.state.winner]).toEqual(['ended', 0]);
});
test('mất gói: đứng hình thì không đọc phím nhưng vẫn gửi, đủ 300 tick thì đối thủ coi như đã rời', () => {
  const d = duel(3); d.run(100); d.cut[1] = true; d.run(20);
  const [reads, sent] = [d.reads[0]!, d.sent[0]!];
  expect(d.a.waiting).toBe(false);
  d.run(50); expect([d.reads[0]! - reads, d.sent[0]! - sent, d.a.waiting]).toEqual([0, 50, true]);
  d.run(231); expect(d.a.status).toBe('running');
  d.run(1); expect(d.a.status).toBe('opponent_left');
});
test('tab mình đang ẩn thì không đếm 5 giây; hiện lại thì đếm từ đầu; gói về thì đánh tiếp', () => {
  const d = duel(3); d.run(100); d.cut.fill(true); d.run(250);
  d.hidden[0] = true; d.run(1200); expect(d.a.status).toBe('running');
  d.hidden[0] = false; d.run(299); expect(d.a.status).toBe('running');
  d.run(1); expect(d.a.status).toBe('opponent_left');
  const e = duel(3); e.run(100); e.cut.fill(true); e.hidden.fill(true); e.run(900); e.cut.fill(false); e.hidden.fill(false);
  const frame = e.a.state.frame; e.run(60);
  expect([e.a.status, e.b.status, e.a.state.frame - frame > 40]).toEqual(['running', 'running', true]);
});
test('đối thủ rời sau khi trận đã xong thì kết quả giữ nguyên', () => {
  const d = duel(3); d.run(200); d.lastRound(); d.run(200); d.a.opponentLeft();
  expect(d.a.status).toBe('ended');
});
test('hash khác nhau: dừng trận và ghi lại cả hai hash', () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {}), d = duel(3);
  d.run(70); d.a.receiveChecksum(60, 1);
  expect(d.a.status).toBe('desync');
  expect(log).toHaveBeenCalledWith('Lỗi đồng bộ', { matchId: 1, frame: 60, mine: d.a.checksums.get(60), theirs: 1 });
  const frame = d.a.state.frame; d.run(5); expect(d.a.state.frame).toBe(frame);
  log.mockRestore();
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run apps/web/test/onlineMatch.test.ts`. Expected: FAIL.
- [ ] **Step 3: Viết code, chạy lại.** Expected: PASS.
- [ ] **Step 4: Commit** (người điều phối): `feat(web): online match on rollback`

---

### Task O7: Bắt đầu, đánh lại, rời trận, tab ẩn

**Files:** Create `apps/web/src/net/{onlineSession,backgroundTicker}.ts`. Test `apps/web/test/onlineSession.test.ts`.

**Interfaces:**
- Consumes: `PeerLink` (O5), `OnlineMatch` (O6), `FixedTicker`
- Produces:

```ts
export interface Page extends EventTarget { readonly hidden: boolean }
export class BackgroundTicker { constructor(page: Page, tick: () => void); pump(): void; dispose(): void }
export interface SessionOptions { link: PeerLink; transport?: Transport; slot: 0 | 1; matchId: number; characters: readonly [string, string]; page: Page; inputDelay?: number /* 2 */; source(): InputSource; onMatch(m: OnlineMatch): void; onChange(): void }
export class OnlineSession { match: OnlineMatch | null; gone: boolean; mine: boolean; theirs: boolean; constructor(o: SessionOptions); rematch(): void; leave(): void }
```

**Luật chốt:**
- Cả hai gửi `ready`; chủ phòng nhận được thì gửi `start` và vào trận. Khách gửi `start` thì bị bỏ qua. Nhân vật lạ thì rời.
- Đánh lại cần cả hai `rematch` đúng `matchId`; trận mới có `matchId` tăng 1, chia dư 256 (gói input chỉ mang một byte).
- `inputDelay` ép về số nguyên 0 đến 4 tại đây, vì `RollbackSession` không kiểm tra. Hai người được khác nhau. Giai đoạn 4 dùng 2; giai đoạn 5 truyền số trong Cài đặt.
- Tab ẩn: `BackgroundTicker` chạy tick mỗi khi có gói đến, dự phòng bằng hẹn giờ 250 ms, tối đa 90 tick một lần; tab hiện thì không làm gì.
- `leave()` gửi `leave` rồi 300 ms sau mới đóng, để tin đi hết.

- [ ] **Step 1: Viết test**

```ts
// apps/web/test/onlineSession.test.ts
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { PeerMessage } from '@meme/protocol';
import { OnlineSession } from '../src/net/onlineSession.ts';
import type { PeerLink } from '../src/net/peerLink.ts';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

/** Hai đầu dây giả, trễ 20 ms mỗi chiều. `raw` gửi thẳng một tin, kể cả tin sai luật. */
function wire(rtt = 40) {
  const got: { message?: (m: PeerMessage) => void; bytes?: (b: Uint8Array) => void; close?: () => void }[] = [{}, {}]; let open = true;
  const end = (me: 0 | 1): PeerLink => {
    const other = got[1 - me]!, soon = (fn: () => void) => { if (open) setTimeout(() => { if (open) fn(); }, 20); };
    return {
      opened: Promise.resolve(), input: { send: (b) => soon(() => other.bytes?.(b)), onReceive: (h) => { got[me]!.bytes = h; } },
      send: (m) => soon(() => other.message?.(m)), onMessage: (h) => { got[me]!.message = h; }, onClose: (h) => { got[me]!.close = h; }, rttMs: async () => rtt,
      close: () => { if (open) { open = false; for (const g of got) g.close?.(); } },
    };
  };
  return [end(0), end(1)] as const;
}
const page = (hidden = false) => Object.assign(new EventTarget(), { hidden });
function player(link: PeerLink, slot: 0 | 1, o: { hidden?: boolean; characters?: [string, string]; matchId?: number; inputDelay?: number } = {}) {
  const matches: number[] = [], s = new OnlineSession({ link, slot, matchId: o.matchId ?? 7, characters: o.characters ?? ['doge', 'gigachad'], page: page(o.hidden), ...(o.inputDelay !== undefined && { inputDelay: o.inputDelay }), source: () => ({ read: () => 0, dispose() {} }), onMatch: () => matches.push(1), onChange: () => {} });
  return { s, matches };
}
const both = async (o: { hidden?: boolean; matchId?: number } = {}) => { const [x, y] = wire(), host = player(x, 0, { ...(o.matchId !== undefined && { matchId: o.matchId }) }), guest = player(y, 1, o); await vi.advanceTimersByTimeAsync(100); return { host, guest, x, y }; };
test('cả hai sẵn sàng thì cùng vào một trận, chủ phòng bên trái', async () => {
  const [x, y] = wire(), host = player(x, 0);
  await vi.advanceTimersByTimeAsync(1000);
  expect(host.s.match).toBeNull(); // khách chưa tới thì chưa bắt đầu
  const guest = player(y, 1); await vi.advanceTimersByTimeAsync(100);
  for (const p of [host, guest]) expect([p.matches.length, p.s.match?.state.fighters.map((f) => f.char)]).toEqual([1, ['doge', 'gigachad']]);
});
test('đánh lại cần cả hai đồng ý; mã trận 255 quay về 0', async () => {
  const { host, guest, y } = await both({ matchId: 255 });
  guest.s.rematch(); guest.s.rematch(); await vi.advanceTimersByTimeAsync(100);
  expect([host.s.theirs, host.matches.length]).toEqual([true, 1]);
  host.s.rematch(); await vi.advanceTimersByTimeAsync(100);
  expect([host.matches.length, guest.matches.length, host.s.mine, guest.s.mine]).toEqual([2, 2, false, false]);
  y.send({ type: 'rematch', matchId: 255 }); await vi.advanceTimersByTimeAsync(100); // tin của trận cũ
  expect(host.s.theirs).toBe(false);
  guest.s.rematch(); host.s.rematch(); await vi.advanceTimersByTimeAsync(100);
  expect([host.matches.length, guest.matches.length]).toEqual([3, 3]);
});
test.each([['bấm Rời trận', (l: PeerLink, s: OnlineSession) => { void l; s.leave(); }], ['đóng tab', (l: PeerLink) => l.close()]])('%s: người còn lại thắng và không bấm Đánh lại được nữa', async (_name, quit) => {
  const { host, guest, y } = await both();
  quit(y, guest.s); await vi.advanceTimersByTimeAsync(400);
  host.s.rematch();
  expect([host.s.gone, host.s.match?.status, host.s.mine]).toEqual([true, 'opponent_left', false]);
});
test('tin sai: khách không tự bắt đầu được, nhân vật lạ thì bỏ trận', async () => {
  const { host, y } = await both();
  y.send({ type: 'start', matchId: 9, characters: ['doge', 'doge'] }); await vi.advanceTimersByTimeAsync(100);
  expect(host.matches.length).toBe(1);
  const [a, b] = wire(); player(a, 0, { characters: ['doge', 'toString'] }); const guest = player(b, 1); await vi.advanceTimersByTimeAsync(500);
  expect([guest.matches.length, guest.s.gone]).toEqual([0, true]);
});
test.each([99, -3, 2.9])('độ trễ phím %d bị ép về 0 đến 4 nên trận vẫn chạy', async (inputDelay) => {
  const [x, y] = wire(), host = player(x, 0, { inputDelay }), guest = player(y, 1); await vi.advanceTimersByTimeAsync(100);
  const loop = setInterval(() => { host.s.match!.tick(); guest.s.match!.tick(); }, 1000 / 60);
  await vi.advanceTimersByTimeAsync(2000); clearInterval(loop);
  expect(guest.s.match!.state.frame).toBeGreaterThan(100);
});
test('tab của khách bị ẩn: trận vẫn chạy đủ nhịp cho cả hai', async () => {
  const { host, guest } = await both({ hidden: true }), start = host.s.match!.state.frame;
  const loop = setInterval(() => host.s.match!.tick(), 1000 / 60); // tab hiện: Phaser gọi tick
  await vi.advanceTimersByTimeAsync(5000); clearInterval(loop);
  expect(host.s.match!.state.frame - start).toBeGreaterThan(290);
  expect(Math.abs(host.s.match!.state.frame - guest.s.match!.state.frame)).toBeLessThanOrEqual(8);
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run apps/web/test/onlineSession.test.ts`. Expected: FAIL.
- [ ] **Step 3: Viết hai file, chạy lại.** Expected: PASS.
- [ ] **Step 4: Commit:** `feat(web): online session with rematch and hidden tabs`

---

### Task O8: Các màn online, test hai trình duyệt, chơi thử

**Files:**
- Create: `apps/web/src/ui/{dom,onlineText}.ts`, `apps/web/src/ui/screens/{online,room}.ts`, `e2e/lobby.ts`
- Modify: `apps/web/src/ui/app.ts`, `apps/web/src/ui/screens/{title,pause}.ts`, `apps/web/src/main.ts`, `apps/web/src/ui/styles.css`, `playwright.config.ts`
- Test: `e2e/online.spec.ts`

**Interfaces:**

```ts
export function onlineScreen(app: App, o: { home(): void; code: string | null }): Screen;
export function roomScreen(app: App, o: { lobby: LobbyClient; home(): void; finished?: number; notice?: string }): Screen;
// MatchOptions thêm: online?: boolean; onEnd nhận thêm tham số thứ hai status: MatchStatus
export const ERROR_TEXT: Record<ErrorCode, string>;
```

**Luật chốt:**
- File giai đoạn 3 và 5 cũng sửa thì chỉ thêm phần nhỏ: `title.ts` một import và một nút `Chơi online`, `Mode` không đổi; `main.ts` thêm nhánh `?room=`.
- `App`: `status` khác `running` là hết trận; chỉ `ended` mới chờ 2 giây. Online thì `Esc` không dừng trận: `Rời trận?`, `Đánh tiếp`, `Rời trận`.
- Tên lưu ở `localStorage`, khoá `meme.nickname`. Chữ của người chơi chỉ ghi bằng `textContent`. Danh sách phòng hỏi lại mỗi 3 giây, ping là của chủ phòng cộng của mình (ước tính qua sảnh, thường cao hơn ping thật).
- Màn phòng: ô `Link mời`, nút `Chép link mời`, `Sẵn sàng`/`Bỏ sẵn sàng`, `Bắt đầu` (chỉ chủ phòng), `Rời phòng`; ghế trống ghi `Đang chờ người chơi…`; ghế có người ghi `An (bạn) · Doge · Sẵn sàng ✔`. Địa chỉ trang của khách giữ `?room=`, nên F5 là vào lại.
- P2P quá 15 giây chưa thông, hoặc hỏng, thì về phòng kèm câu báo. Trong trận có ô nhỏ `Ping N ms`, lúc đứng hình đổi thành `Mạng chậm, đang chờ đối thủ…`.
- Kết quả: `Doge thắng`; đối thủ rời thì `Bạn thắng!`; lệch thì `Lỗi đồng bộ`. Nút `Đánh lại` (chỉ khi `ended`), `Về phòng`, `Về màn chính`. Câu chờ: `Đang chờ đối thủ đồng ý…`, `Đối thủ muốn đánh lại!`, `Đối thủ không đánh lại nữa.` Sau 2 phút tự về phòng. Về phòng thì gửi `match_over`, và gửi lại sau mỗi `welcome`.
- `playwright.config.ts` chạy thêm `node e2e/lobby.ts` (chờ `http://127.0.0.1:8887/healthz`), build web với `VITE_LOBBY_URL=ws://localhost:8887`, `timeout` 40 giây.

| Mã | Câu hiện ra |
|---|---|
| `bad_message` | Máy chủ không hiểu tin vừa gửi. Bấm F5 để tải bản mới. |
| `not_allowed` | Lúc này không làm được việc đó. |
| `already_in_room` | Bạn đang ở trong một phòng rồi. |
| `room_not_found` | Không có phòng này. Có thể chủ phòng đã thoát, hoặc mã bị gõ nhầm. |
| `room_full` | Phòng này đã đủ hai người. |
| `build_mismatch` | Hai máy đang chạy hai phiên bản game khác nhau. Cả hai bấm F5 rồi thử lại. |
| `not_ready` | Cả hai phải chọn nhân vật và bấm Sẵn sàng thì mới bắt đầu được. |
| `server_busy` | Sảnh đang quá đông. Đợi vài phút rồi thử lại. |
| `host_left` | Chủ phòng đã rời nên phòng đóng lại. |
| `expired` | Phòng đóng vì 30 phút không ai bấm gì. |
| `lost` | Mất kết nối với sảnh quá lâu nên phòng đã đóng. |
| mã gõ sai | Mã phòng gồm 5 chữ cái hoặc số, ví dụ ABC23. |
| P2P hỏng | Không nối thẳng được hai máy. Thử lần lượt: cả hai bấm F5 rồi vào lại phòng; tắt VPN; một người đổi mạng, ví dụ phát 4G từ điện thoại. |
| `desync` | Lỗi đồng bộ: hai máy tính ra hai kết quả khác nhau nên trận này không tính. Cả hai bấm F5 rồi vào lại phòng. |

- [ ] **Step 1: Viết test**

```ts
// e2e/lobby.ts
import { startLobby } from '../apps/lobby/src/server.ts';
// Không dùng STUN, nên e2e chạy được cả khi máy không có mạng.
await startLobby({ port: 8887, host: '127.0.0.1', ice: async () => [] });
```

```ts
// e2e/online.spec.ts
import { expect, test } from '@playwright/test';
import type { Browser, Page } from '@playwright/test';

const NET = 'debug=1&lag=50&jitter=10&loss=5', m = 'window.__meme.match'; // khứ hồi thêm 100 ms
const errors: string[] = [];
test.beforeEach(() => { errors.length = 0; });
test.afterEach(() => { expect(errors).toEqual([]); });
const click = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true }).click();
async function open(browser: Browser, url: string, name: string, enter: string | RegExp, script = ''): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.addInitScript(script);
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(url);
  if (!url.includes('room=')) await click(page, 'Chơi online');
  await page.getByLabel('Tên của bạn').fill(name); await click(page, enter);
  return page;
}
/** Tạo phòng, vào bằng link, chọn nhân vật, bắt đầu. */
async function duel(browser: Browser, script?: string): Promise<[Page, Page]> {
  const a = await open(browser, `/?${NET}`, 'An', 'Vào sảnh', script);
  await click(a, 'Tạo phòng');
  const b = await open(browser, `${await a.getByLabel('Link mời').inputValue()}&${NET}`, 'Bình', /^Vào phòng [A-Z2-9]{5}$/, script);
  await click(a, 'Doge'); await click(b, 'Gigachad'); await click(a, 'Sẵn sàng'); await click(b, 'Sẵn sàng'); await click(a, 'Bắt đầu');
  return [a, b];
}
const fighting = (...pages: Page[]) => Promise.all(pages.map((p) => p.waitForFunction(`window.__meme?.match?.state.phase === 'fight' && ${m}.status === 'running'`)));
/** Không ai bấm gì thì không có rollback, nên sửa state hai bên như nhau là an toàn. Cả hai sửa quanh khung 20 sau mốc hash, xa mốc sau. */
async function lastHit(a: Page, b: Page): Promise<void> {
  const at = await a.evaluate<number>(`Math.ceil(${m}.state.frame / 60) * 60 + 80`);
  await Promise.all([a, b].map((p) => p.waitForFunction(`${m}.state.frame >= ${at} && (() => { const s = ${m}.state, [p1, p2] = s.fighters; s.wins[0] = 1; p1.x = 22000; p2.x = 26000; p2.hp = 1; return true; })()`)));
  await a.keyboard.press('KeyJ', { delay: 100 });
}

test('hai người đánh online: cùng hash, đánh lại, rồi một người đóng tab', async ({ browser }) => {
  const [a, b] = await duel(browser); await fighting(a, b);
  const mash = async (p: Page, keys: string) => { for (let i = 0; i < 4; i++) for (const k of keys.split(' ')) await p.keyboard.press(k, { delay: 120 }); };
  await Promise.all([mash(a, 'KeyD KeyJ KeyA KeyK KeyW KeyL'), mash(b, 'KeyA KeyK KeyD KeyL KeyS KeyJ')]);
  const sums = async (p: Page) => new Map(await p.evaluate<[number, number][]>(`[...${m}.checksums]`)), [x, y] = [await sums(a), await sums(b)];
  const shared = [...x.keys()].filter((f) => y.has(f));
  expect(shared.length).toBeGreaterThanOrEqual(5);
  for (const f of shared) expect(y.get(f), `khung ${f}`).toBe(x.get(f));

  await lastHit(a, b);
  for (const p of [a, b]) await expect(p.getByRole('heading', { name: 'Doge thắng' })).toBeVisible();
  await click(b, 'Đánh lại');
  await expect(a.getByText('Đối thủ muốn đánh lại!')).toBeVisible();
  await click(a, 'Đánh lại');
  await fighting(a, b);

  await b.close();
  await expect(a.getByRole('heading', { name: 'Bạn thắng!' })).toBeVisible({ timeout: 3000 });
  await click(a, 'Về phòng');
  await expect(a.getByText('Đang chờ người chơi…')).toBeVisible();
});

test('không nối thẳng được hai máy: sau 15 giây báo cách sửa và về lại phòng', async ({ browser }) => {
  const pages = await duel(browser, 'RTCPeerConnection.prototype.addIceCandidate = async () => {};');
  for (const p of pages) { await expect(p.getByText(/Không nối thẳng được hai máy/)).toBeVisible({ timeout: 18_000 }); await expect(p.getByRole('heading', { name: /^Phòng/ })).toBeVisible(); }
  await click(pages[0], 'Sẵn sàng'); // phòng vẫn dùng được
  await expect(pages[1].getByText('An · Doge · Sẵn sàng ✔')).toBeVisible();
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npm run e2e -- e2e/online.spec.ts`. Expected: FAIL, không có nút `Chơi online`.
- [ ] **Step 3: Viết các màn.** Run: `npm run check && npm run e2e`. Expected: PASS.
- [ ] **Step 4: Thử tab ẩn bằng tay.** Playwright luôn báo tab đang hiện, nên không tự động được. Chạy `npm run dev -w @meme/lobby` và `npm run dev`, mở hai cửa sổ cạnh nhau, vào trận, mở tab khác che một bên 20 giây. Expected: bên kia vẫn chạy mượt, không ai bị xử thua.
- [ ] **Step 5: Commit:** `feat(web): online screens and two-browser test`
- [ ] **Step 6: Mời chủ dự án chơi thử** bằng hai cửa sổ cạnh nhau (không phải hai tab), thêm `&lag=50&jitter=10&loss=5` ở cả hai. Hỏi: đòn có dính không, chữ nào khó hiểu.

**Chưa kiểm chứng, phải thử ở giai đoạn 5:** hai máy thật qua hai mạng khác nhau hoặc 4G; hai máy chung một Wi-Fi (Chrome giấu địa chỉ nội bộ nên có thể vẫn cần TURN); cả hai tab cùng ẩn trên Chrome thật; Firefox; SIGTERM thật.

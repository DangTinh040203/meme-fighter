# Giai đoạn 5 - Hình, tiếng, phát hành: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nhân vật được vẽ thật, có âm thanh, có màn cài đặt và tay cầm, và có một link để bạn bè chơi qua internet.

**Architecture:** Hình là các bộ phận SVG ghép như con rối; một script Node vẽ chúng thành sprite sheet, và file ảnh đó được commit. Âm thanh được tổng hợp bằng WebAudio ngay trong trình duyệt, không có file âm thanh nào. Lobby chạy trên Cloud Run, web tĩnh trên Firebase Hosting, TURN theo phương án chủ dự án chọn.

**Tech Stack:** như [giai đoạn 1](2026-12-28-phase-1-core-fight.md), thêm @resvg/resvg-js 2.6.2, firebase-tools 16.0.1, gcloud CLI.

**Spec:** [docs/superpowers/specs/2026-12-28-meme-fighter-design.md](../specs/2026-12-28-meme-fighter-design.md), mục 6.3, 10.3, 11, 13, 16.

> **Đang viết:** các task vẽ hình (A) và âm thanh (S) sẽ được thêm vào file này. Các task R bên dưới đã xong và đã chạy thử trên bản nháp.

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
| 1 | R1, R2 | chạy song song được với giai đoạn 3 và 4 |
| 2 | R3 | cần lobby của giai đoạn 4 và lựa chọn TURN của chủ dự án |
| 3 | R4 | cần chủ dự án đã cài và đăng nhập gcloud, firebase |
| 4 | R5 | chơi thật với bạn bè |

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

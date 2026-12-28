# Giai đoạn 1 - Khung game: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hai người đánh nhau được trên một bàn phím, nhân vật tạm là hình chữ nhật, luật đánh cho kết quả y hệt nhau ở mọi lần chạy.

**Architecture:** `packages/sim` là luật đánh viết bằng TypeScript thuần và số nguyên: hàm `step(state, p1, p2)` chạy 60 lần mỗi giây và sửa state tại chỗ. `apps/web` chỉ đọc state để vẽ bằng Phaser. Từ giai đoạn 2, menu làm bằng HTML thường; Phaser chỉ vẽ trận đấu.

**Tech Stack:** TypeScript 6.0.3, Phaser 4.3.0, Vite 8.4.6, Vitest 5.1.2, ESLint 10.17.0 + typescript-eslint 8.77.0, Playwright 1.66.1, npm workspaces.

**Spec:** [docs/superpowers/specs/2026-12-28-meme-fighter-design.md](../specs/2026-12-28-meme-fighter-design.md), mục 5, 6, 7.1, 10, 12, 16.

## Global Constraints

- Node >= 26 (đã thử trên 26.15.1). Ghim đúng phiên bản ở mục Tech Stack. **Không nâng TypeScript lên 7**: typescript-eslint 8.77 chỉ hỗ trợ dưới 6.1.
- `packages/sim/src` chỉ import đường dẫn bắt đầu bằng `./` hoặc `../`. Cấm DOM, `Math.random`, `Date`, `performance`, số thực. Phép `/` chỉ được nằm trực tiếp trong `Math.trunc(...)`.
- Đơn vị trong sim: 1 px = 100 subpixel. `x` là tâm chân nhân vật. `y` là độ cao so với sàn, dương là lên trên.
- `actionFrame` đếm từ 1. Đòn có hitbox ở các khung `startup + 1` đến `startup + active`, dài tổng cộng `startup + active + recovery`.
- Import nội bộ có đuôi `.ts`. Không dùng `enum`, `namespace`, parameter properties.
- Lõi không được có `if (char === 'doge')`. Khác biệt giữa các nhân vật chỉ nằm trong file dữ liệu.
- Chữ hiện cho người chơi là tiếng Việt có dấu. Tên trong code là tiếng Anh.

## Review Focus

1. Bộ gõ Unikey đang bật Telex: bấm `W` ra chữ `ư` nên game không nhận được phím. Game phải hiện cảnh báo thay vì im lặng. (Task 5)
2. Chuyển sang cửa sổ khác khi đang giữ phím: nhân vật phải đứng lại, không tự đi mãi. (Task 5)
3. Bấm và nhả phím nhanh hơn một khung hình: đòn vẫn phải ra. (Task 5)
4. Máy khựng hoặc tab bị ẩn 10 giây: trận đấu không được tua nhanh bù. (Task 5)
5. Giữ trái và phải cùng lúc: đứng yên, không ưu tiên bên nào. (Task 2, 3)

## Thứ tự và chạy song song

| Sóng | Task | Ghi chú |
|---|---|---|
| 1 | 1 | nền tảng, phải xong trước |
| 2 | 2 | chốt kiểu dữ liệu và khung `step()` |
| 3 | 3, 4, 5 | song song, mỗi task sở hữu file riêng |
| 4 | 6, 7 | song song |
| 5 | 8 | test tổng, chơi thử |

Trong một sóng song song, subagent **không tự commit**. Người điều phối chạy `npm run check`, rồi commit từng task theo đúng danh sách file của task đó.

## Cấu trúc file

```
packages/sim/src/
  constants.ts   mọi hằng số                    actions.ts   máy trạng thái của nhân vật
  types.ts       kiểu dữ liệu                   movement.ts  vật lý, tường, đẩy nhau
  state.ts       tạo / sao chép / băm state     combat.ts    đòn nào trúng, đỡ được không
  input.ts       lọc input, bộ đệm nút bấm      rounds.ts    hiệp đấu
  boxes.ts       hình chữ nhật va chạm          damage.ts    sát thương, combo, nộ
                                                step.ts      gọi các phần trên theo thứ tự
  characters/    normals.ts, doge.ts, gigachad.ts, index.ts
apps/web/src/
  loop/fixedTicker.ts    input/keyboard.ts, input/imeWarning.ts    match/match.ts
  render/coords.ts, render/FightScene.ts, render/debugBoxes.ts     main.ts
```

---

### Task 1: Monorepo, công cụ và hàng rào lint cho sim

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.base.json`, `tsconfig.tools.json`, `eslint.config.js`, `vitest.config.ts`, `.gitignore`, `.gitattributes`
- Create: `packages/sim/{package.json,tsconfig.json,src/index.ts}`, `apps/web/{package.json,tsconfig.json,vite.config.ts,index.html,src/main.ts}`
- Test: `tools/sim-purity.test.ts`

**Interfaces:**
- Produces: `npm run dev` (web), `npm run check` (typecheck + lint + test, chạy trước mỗi commit), `npm run typecheck | lint | test | build`. Task 7 thêm `npm run e2e`.
- Produces: `import { ... } from '@meme/sim'` dùng được ở `apps/web` mà không cần build package.

- [ ] **Step 1: Tạo các file cấu hình.** Nội dung dưới đây đã chạy thật với đúng các phiên bản này, chép nguyên văn. `package-lock.json` được commit.

```json
// package.json
{
  "name": "meme-fighter", "private": true, "type": "module",
  "engines": { "node": ">=26" },
  "workspaces": ["packages/*", "apps/*"],
  "scripts": {
    "dev": "npm run dev -w @meme/web",
    "typecheck": "tsc -b",
    "lint": "eslint .",
    "test": "vitest run",
    "check": "npm run typecheck && npm run lint && npm run test",
    "build": "npm run build --workspaces --if-present"
  },
  "devDependencies": {
    "@eslint/js": "10.0.1", "@types/node": "26.6.12", "eslint": "10.17.0", "typescript": "6.0.3",
    "typescript-eslint": "8.77.0", "vite": "8.4.6", "vitest": "5.1.2"
  }
}
```

```json
// packages/sim/package.json
{ "name": "@meme/sim", "version": "0.0.0", "private": true, "type": "module", "exports": "./src/index.ts" }
```

```json
// apps/web/package.json
{
  "name": "@meme/web", "version": "0.0.0", "private": true, "type": "module",
  "scripts": { "dev": "vite", "build": "vite build", "preview": "vite preview" },
  "dependencies": { "@meme/sim": "*", "phaser": "4.3.0" }
}
```

```json
// tsconfig.base.json
{
  "compilerOptions": {
    "target": "ES2023", "lib": ["ES2023"], "types": [],
    "module": "NodeNext", "moduleResolution": "NodeNext",
    "strict": true, "noEmit": true, "allowImportingTsExtensions": true,
    "erasableSyntaxOnly": true, "verbatimModuleSyntax": true,
    "noUncheckedIndexedAccess": true, "skipLibCheck": true
  }
}
```

```json
// tsconfig.json
{ "files": [], "references": [{ "path": "packages/sim" }, { "path": "apps/web" }, { "path": "tsconfig.tools.json" }] }
```

```json
// tsconfig.tools.json
{
  "extends": "./tsconfig.base.json",
  "compilerOptions": { "lib": ["ES2023", "DOM"], "types": ["node"] },
  "include": ["*.config.ts", "e2e", "tools", "apps/*/vite.config.ts"]
}
```

```json
// packages/sim/tsconfig.json
{ "extends": "../../tsconfig.base.json", "compilerOptions": { "rootDir": "." }, "include": ["src", "test"] }
```

```json
// apps/web/tsconfig.json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": { "lib": ["ES2023", "DOM", "DOM.Iterable"], "types": ["vite/client"] },
  "include": ["src", "test"]
}
```

```ts
// apps/web/vite.config.ts
import { defineConfig } from 'vite';
export default defineConfig({ build: { target: 'es2023', chunkSizeWarningLimit: 2000 } });
```

```ts
// vitest.config.ts
import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: { projects: ['packages/*', 'apps/*', { test: { name: 'tools', include: ['tools/**/*.test.ts'] } }] },
});
```

```js
// eslint.config.js
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['**/dist/', 'test-results/']),
  js.configs.recommended,
  tseslint.configs.recommended,
);
```

- `.gitignore`: `node_modules/`, `dist/`, `test-results/`, `*.tsbuildinfo` (do `tsc -b` ghi ra), `.env*`, `.claude/settings.local.json`
- `.gitattributes`: `* text=auto eol=lf` và `*.png binary`
- `packages/sim/src/index.ts`: tạm thời `export {};`. `apps/web/index.html` và `src/main.ts`: trang trống có tiêu đề `Meme Fighter` và `<link rel="icon" href="data:,">` (thiếu dòng này Chrome báo lỗi 404 favicon, e2e sẽ trượt).

- [ ] **Step 2: Cài đặt và chạy thử.** Run: `npm install && npm run typecheck && npm run lint && npm run build`. Expected: không lỗi, có `apps/web/dist/index.html`.
- [ ] **Step 3: Viết test cho hàng rào của sim**

```ts
// tools/sim-purity.test.ts
import { ESLint } from 'eslint';
import { expect, test } from 'vitest';

const cwd = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const eslint = new ESLint({ cwd });
const messages = async (code: string, file = 'packages/sim/src/x.ts') =>
  (await eslint.lintText(code, { filePath: `${cwd}${file}` }))[0]!.messages.map((m) => m.ruleId ?? m.message);

const [SYNTAX, GLOBALS, IMPORTS] = ['no-restricted-syntax', 'no-restricted-globals', 'no-restricted-imports'];
test.each([
  ['export const a = Math.random();', SYNTAX], ['export const a = Math.floor(1);', SYNTAX], ["export const a = Math['random']();", SYNTAX],
  ['const { random } = Math; export const a = random();', SYNTAX], ['const M = Math; export const a = M.trunc(1);', SYNTAX],
  ['export const a = 0.5;', SYNTAX], ['export const a = 1e-3;', SYNTAX], ['export const a = (n: number) => n / 2;', SYNTAX],
  ['export const a = (n: number) => Math.trunc(n / 2 + 1);', SYNTAX], ['export const f = (n: number) => { n /= 2; return n; };', SYNTAX],
  ['export const a = (n: number) => n ** 2;', SYNTAX], ["export const a = import('pkg');", SYNTAX],
  ['export const a = Date.now();', GLOBALS], ['export const a = globalThis.Date.now();', GLOBALS], ['export const a = performance.now();', GLOBALS],
  ["import { z } from 'zod'; export const a = z;", IMPORTS], ["import type { A } from 'pkg'; export type B = A;", IMPORTS], ["export * from 'pkg';", IMPORTS],
])('sim không được viết: %s', async (code, rule) => {
  expect(await messages(code)).toContain(rule);
});

test.each([
  'export const a = (n: number) => Math.trunc((n * 3) / 2);', 'export const a = 0x811c9dc5 + 0x1e3 + 1_000_000;', "import { x } from '../y.ts'; export const a = x;",
  'export const a = (n: number) => Math.max(0, Math.min(n, Math.abs(n))) + Math.sign(n) + Math.imul(n, 3);', "export const a = '0.5 / 2'; export const b = (n: number) => n >> 1; // 0.5 / 2",
])('sim được viết: %s', async (code) => {
  expect(await messages(code)).toEqual([]);
});

test('luật này không đụng tới phần còn lại của dự án', async () => {
  const code = "import { z } from 'zod'; export const a = [z, Math.random() / 2, Date.now(), 0.5];";
  for (const file of ['apps/web/src/x.ts', 'packages/sim/test/x.test.ts']) expect(await messages(code, file)).toEqual([]);
});
```

- [ ] **Step 4: Chạy, phải trượt.** Run: `npx vitest run tools`. Expected: 18 failed, 6 passed.
- [ ] **Step 5: Thêm khối này vào cuối `defineConfig(...)` trong `eslint.config.js`** (các selector đã thử với 58 đoạn code, chép nguyên văn)

```js
// eslint.config.js#sim
  {
    files: ['packages/sim/src/**/*.ts'],
    rules: {
      'no-restricted-globals': ['error', {
        globals: [{ name: 'Date', message: 'Sim không có đồng hồ, dùng số khung.' }, { name: 'performance', message: 'Sim không có đồng hồ, dùng số khung.' }],
        checkGlobalObject: true,
      }],
      'no-restricted-imports': ['error', { patterns: [{ regex: '^(?!\\.\\.?/)', message: 'Sim chỉ import file của chính nó (./ hoặc ../).' }] }],
      'no-restricted-syntax': ['error',
        { selector: "MemberExpression[object.name='Math'][property.name!=/^(trunc|min|max|abs|imul|sign)$/]", message: 'Chỉ được dùng Math.trunc, min, max, abs, imul, sign.' },
        { selector: "MemberExpression[object.name='Math'][computed=true]", message: 'Không truy cập Math bằng ngoặc vuông.' },
        { selector: ":not(MemberExpression) > Identifier[name='Math']", message: 'Không đặt tên khác cho Math.' },
        { selector: 'Literal[raw=/^[0-9_]*[.]|^[0-9_]+e/i]', message: 'Chỉ dùng số nguyên.' },
        { selector: ":not(CallExpression[callee.object.name='Math'][callee.property.name='trunc']) > BinaryExpression[operator='/']", message: 'Chỉ được chia trong Math.trunc(a / b).' },
        { selector: "AssignmentExpression[operator='/=']", message: 'Viết x = Math.trunc(x / y).' },
        { selector: "BinaryExpression[operator='**'], AssignmentExpression[operator='**=']", message: 'Không dùng ** trong sim.' },
        { selector: 'ImportExpression', message: 'Không import động trong sim.' },
        { selector: 'TSImportType[source.value!=/^[.]{1,2}[\\u002F]/]', message: 'Sim chỉ import file của chính nó.' },
      ],
    },
  },
```

- [ ] **Step 6: Chạy lại.** Run: `npm run check`. Expected: PASS, 24 test.
- [ ] **Step 7: Commit.** `git add -A -- . ':!CONTEXT.MD' && git commit -m "chore: npm workspaces, strict TypeScript, lint fence for the sim"`. (`CONTEXT.MD` là file của chủ dự án, không commit khi chưa được hỏi.)

---

### Task 2: Kiểu dữ liệu, state và khung step()

**Files:**
- Create: `packages/sim/src/{constants,types,state,input,boxes,step}.ts`, `packages/sim/src/characters/{normals,doge,gigachad,index}.ts`
- Create (hàm rỗng, task khác điền): `packages/sim/src/{actions,movement,combat,rounds}.ts`
- Test: `packages/sim/test/helpers.ts`, `packages/sim/test/state.test.ts`

**Interfaces:**
- Produces (`constants.ts`): `PX=100, STAGE_LEFT=2000, STAGE_RIGHT=62000, START_X=[22000,42000], ROUND_FRAMES=5940, INTRO_FRAMES=150, ROUND_END_FRAMES=120, WINS_NEEDED=2, METER_MAX=1000, BUFFER_FRAMES=4, PREJUMP_FRAMES=4, KNOCKDOWN_FRAMES=40, PUSH_FRAMES=10, FALL_VY=300, FALL_VX=250`
- Produces (`types.ts`):

```ts
export type CharacterId = 'doge' | 'gigachad';
export type PlayerIndex = 0 | 1;
export type InputFrame = number;
export const Btn = { LEFT: 1, RIGHT: 2, UP: 4, DOWN: 8, LIGHT: 16, HEAVY: 32, SPECIAL: 64 } as const;
export type MoveId = 'standL' | 'standH' | 'crouchL' | 'crouchH' | 'jumpL' | 'jumpH'; // giai đoạn 2 thêm chiêu
export interface Box { x: number; y: number; w: number; h: number } // px, tính từ tâm chân, x hướng về phía trước
export interface MoveDef {
  name: string; kind: 'light' | 'heavy' | 'special' | 'super';
  startup: number; active: number; recovery: number; damage: number;
  guard: 'mid' | 'low' | 'overhead' | 'unblockable';
  hitstun: number; blockstun: number; pushHit: number; pushBlock: number; // khung, px
  hitstop: number; knockdown: boolean;
  hitboxes: readonly { from: number; to: number; box: Box }[]; // from/to theo actionFrame
}
export interface CharacterDef {
  id: CharacterId; name: string; tagline: string; maxHp: number;
  walkF: number; walkB: number; jumpVx: number; jumpVy: number; gravity: number; // subpixel mỗi khung
  stand: Box; crouch: Box; air: Box; push: Box; moves: Record<MoveId, MoveDef>;
}
export type ActionId = 'idle' | 'walkF' | 'walkB' | 'crouch' | 'prejump' | 'jump' | 'move'
  | 'hitstun' | 'blockstun' | 'falling' | 'knockdown' | 'ko';
export interface FighterState {
  char: CharacterId; x: number; y: number; vx: number; vy: number; facing: 1 | -1; hp: number; meter: number;
  action: ActionId; actionFrame: number; move: MoveId | null; moveEnd: number;
  contact: 'none' | 'hit' | 'block'; hitDone: boolean; stun: number; crouching: boolean; airAttackUsed: boolean;
  pushVel: number; pushLeft: number; pushRebound: boolean; // rebound: sát tường thì đẩy ngược người đánh
  comboHits: number; comboMoves: number;                   // đếm ở phía người bị đánh
  input: InputFrame; bufButton: number; bufAge: number;    // input đã lọc của khung hiện tại
}
export type GameEventType = 'roundStart' | 'fight' | 'moveStart' | 'hit' | 'block' | 'land' | 'knockdown' | 'ko' | 'roundEnd' | 'matchEnd';
/** fighter = người ra đòn với moveStart/hit/block; = chính người đó với land/knockdown/ko; value của hit = số đòn trong combo */
export interface GameEvent { frame: number; type: GameEventType; fighter: PlayerIndex; move: MoveId | null; x: number; y: number; value: number }
export interface GameState {
  frame: number; phase: 'intro' | 'fight' | 'roundEnd' | 'matchEnd'; phaseFrame: number; timer: number; round: number;
  wins: [number, number]; roundWinner: 0 | 1 | 'draw' | null; winner: 0 | 1 | 'draw' | null; hitstop: number;
  fighters: [FighterState, FighterState]; events: GameEvent[];
}
```

- Produces (hàm, xuất qua `src/index.ts`): `createMatch(p1: CharacterId, p2: CharacterId): GameState`, `cloneState(s): GameState`, `hashState(s): number` (FNV-1a 32 bit, bỏ qua `events`), `step(s, p1: InputFrame, p2: InputFrame): void`, `cleanInput(raw): InputFrame`, `isActionable(f): boolean`, `characters: Record<CharacterId, CharacterDef>`, `hurtRect(f)`, `hitRect(f): Rect | null`, `pushRect(f)` với `interface Rect { left; right; bottom; top }` (subpixel)
- Produces (nội bộ sim): `createFighter(char, i, meter)`, `emit(s, type, fighter, move?, value?)`, `moveOf(f): MoveDef | null`, `defOf(f): CharacterDef`, `otherPlayer(i)`, `worldRect(box, x, y, facing): Rect`, `overlaps(a, b)`, `readInput(s, i, raw)`, `ageBuffers(s)`, `bufferedMove(s, i): MoveId | null`
- Hàm rỗng, task khác điền: `advanceFighter(s, i)`, `isActionable(f)` (`actions.ts`); `moveFighter(s, i)`, `separate(s)` (`movement.ts`); `resolveContacts(s)` (`combat.ts`); `stepIntro(s)`, `stepRoundEnd(s)`, `checkRoundOver(s)` (`rounds.ts`)

**Thứ tự bắt buộc trong `step()`:**
1. Xoá `events`. Nếu `matchEnd` thì dừng. Tăng `frame`. Đọc input hai bên (`readInput` luôn chạy, nhưng ngoài `fight` thì không ghi bộ đệm).
2. `intro` → `stepIntro`; `roundEnd` → `stepRoundEnd`; rồi dừng.
3. Trừ `timer`. Nếu `hitstop > 0`: trừ 1, gọi `checkRoundOver`, dừng. Bộ đệm nút **không** già đi trong hitstop.
4. `ageBuffers` → `advanceFighter` cho 0 rồi 1 → `moveFighter` cho 0 rồi 1 → `separate` → `resolveContacts` → `checkRoundOver`.

**Dữ liệu nhân vật** (px với box, subpixel mỗi khung với vận tốc):

| | maxHp | walkF | walkB | jumpVx | jumpVy | gravity | stand | crouch | air | push |
|---|---|---|---|---|---|---|---|---|---|---|
| Doge | 900 | 300 | 250 | 340 | 1024 | 50 | -18,0,36,72 | -20,0,40,48 | -18,0,36,56 | -14,0,28,50 |
| Gigachad | 1100 | 200 | 160 | 240 | 924 | 50 | -22,0,44,92 | -24,0,48,64 | -22,0,44,80 | -18,0,36,70 |

**Đòn thường gốc** (`normals.ts`; `makeNormals({ damagePct, startupAdd, reachPct })`: Doge `100, 0, 90`; Gigachad `120, 2, 100`; tầm đòn = `x + w` nhân `reachPct`, làm tròn xuống):

| id | startup/active/recovery | damage | guard | hitstun/blockstun | pushHit/pushBlock | hitstop | box x,y,w,h |
|---|---|---|---|---|---|---|---|
| standL | 4/2/8 | 30 | mid | 13/10 | 10/14 | 6 | 8,34,42,18 |
| standH | 8/3/16 | 70 | mid | 20/14 | 16/24 | 8 | 8,30,58,26 |
| crouchL | 5/2/9 | 25 | low | 14/10 | 10/14 | 6 | 8,2,44,14 |
| crouchH | 9/3/20, làm ngã | 60 | low | 0/12 | 0/24 | 8 | 8,0,62,16 |
| jumpL | 5/6/0 | 35 | overhead | 16/10 | 8/12 | 6 | 0,8,36,28 |
| jumpH | 8/5/0 | 65 | overhead | 20/14 | 8/12 | 8 | -4,-6,46,36 |

- [ ] **Step 1: Viết helper dùng chung cho mọi test của sim**

```ts
// packages/sim/test/helpers.ts
import { INTRO_FRAMES, createMatch, isActionable, step } from '../src/index.ts';
import type { CharacterId, GameEvent, GameState, InputFrame, PlayerIndex } from '../src/index.ts';

export interface FightOptions { gap?: number; at?: number; hp?: [number, number] }

/** Trận đã qua intro. gap = khoảng cách hai tâm (px), at = điểm giữa (px, mặc định 320). */
export function fight(p1: CharacterId, p2: CharacterId, o: FightOptions = {}): GameState {
  const s = createMatch(p1, p2);
  run(s, INTRO_FRAMES);
  if (o.gap !== undefined) {
    s.fighters[0].x = Math.trunc(((o.at ?? 320) - o.gap / 2) * 100);
    s.fighters[1].x = s.fighters[0].x + o.gap * 100;
  }
  if (o.hp) [s.fighters[0].hp, s.fighters[1].hp] = o.hp;
  return s;
}
/** Giữ nguyên input trong n khung, trả về mọi sự kiện. */
export function run(s: GameState, n: number, a: InputFrame = 0, b: InputFrame = 0): GameEvent[] {
  const events: GameEvent[] = [];
  for (let i = 0; i < n; i++) { step(s, a, b); events.push(...s.events); }
  return events;
}
export function runUntil(s: GameState, done: (s: GameState) => boolean, a: InputFrame = 0, b: InputFrame = 0): number {
  for (let i = 1; i <= 400; i++) { step(s, a, b); if (done(s)) return i; }
  throw new Error('runUntil: quá 400 khung');
}
/** Gọi ngay sau khung chạm đòn. Số dương: `attacker` cử động được trước. */
export function advantage(s: GameState, attacker: PlayerIndex, defenderInput: InputFrame = 0): number {
  const defender = attacker === 0 ? 1 : 0;
  let a = -1, d = -1;
  for (let i = 1; i < 400 && (a < 0 || d < 0); i++) {
    step(s, attacker === 0 ? 0 : defenderInput, attacker === 0 ? defenderInput : 0);
    if (a < 0 && isActionable(s.fighters[attacker])) a = i;
    if (d < 0 && isActionable(s.fighters[defender])) d = i;
  }
  return d - a;
}
/** xorshift32, để test ngẫu nhiên nhưng lặp lại được */
export function rng(seed: number): () => number {
  let x = seed >>> 0 || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x; };
}
```

- [ ] **Step 2: Viết test cho state**

```ts
// packages/sim/test/state.test.ts
import { expect, test } from 'vitest';
import { Btn, INTRO_FRAMES, cleanInput, cloneState, createMatch, hashState } from '../src/index.ts';
import { fight, run } from './helpers.ts';

test('trận mới có đúng giá trị khởi điểm', () => {
  const s = createMatch('doge', 'gigachad');
  expect(s).toMatchObject({ frame: 0, phase: 'intro', timer: 5940, round: 1, wins: [0, 0], winner: null });
  expect(s.fighters.map((f) => [f.x, f.y, f.facing, f.hp, f.meter])).toEqual([[22000, 0, 1, 900, 0], [42000, 0, -1, 1100, 0]]);
});

test('intro dài 150 khung, bỏ qua nút bấm, rồi phát sự kiện fight', () => {
  const s = createMatch('doge', 'gigachad');
  run(s, INTRO_FRAMES - 1, Btn.HEAVY);
  expect(s.phase).toBe('intro');
  expect(run(s, 1, Btn.HEAVY).map((e) => e.type)).toEqual(['fight']);
  run(s, 5, Btn.HEAVY); // giữ nút từ trước thì không tính là vừa bấm
  expect([s.phase, s.fighters[0].move, s.timer]).toEqual(['fight', null, 5935]);
});

test('bản sao giống hệt và không dùng chung object nào', () => {
  const s = fight('doge', 'gigachad');
  const c = cloneState(s);
  expect(c).toEqual(s);
  const objects = (v: unknown): object[] => (v && typeof v === 'object' ? [v, ...Object.values(v).flatMap(objects)] : []);
  const mine = new Set(objects(s));
  expect(objects(c).filter((o) => mine.has(o))).toEqual([]);
});

test('đổi bất kỳ field nào, trừ events, thì hash đổi', () => {
  const s = fight('doge', 'gigachad');
  const base = hashState(s);
  const missed: string[] = [];
  let leaves = 0;
  const visit = (o: Record<string, unknown>) => {
    for (const [k, v] of Object.entries(o)) {
      if (k === 'events') continue;
      if (v && typeof v === 'object') { visit(v as Record<string, unknown>); continue; }
      leaves++;
      o[k] = typeof v === 'number' ? v + 1 : typeof v === 'boolean' ? !v : 'zz';
      if (hashState(s) === base) missed.push(k);
      o[k] = v;
    }
  };
  visit(s as unknown as Record<string, unknown>);
  expect(missed).toEqual([]);
  expect(leaves).toBeGreaterThan(50);
});

test('trái + phải và lên + xuống triệt tiêu nhau, các nút khác giữ nguyên', () => {
  expect(cleanInput(Btn.LEFT | Btn.RIGHT | Btn.LIGHT)).toBe(Btn.LIGHT);
  expect(cleanInput(Btn.UP | Btn.DOWN | Btn.RIGHT)).toBe(Btn.RIGHT);
});
```

- [ ] **Step 3: Chạy test, phải trượt.** Run: `npx vitest run packages/sim/test/state.test.ts`. Expected: FAIL, không tìm thấy `../src/index.ts` hoặc export.
- [ ] **Step 4: Viết các file ở mục Files theo Interfaces và hai bảng dữ liệu.** `hashState` duyệt key theo thứ tự alphabet, mỗi giá trị kèm một byte đánh dấu kiểu. `readInput` cập nhật `f.input` ở mọi phase để giữ nút từ intro không bị tính là vừa bấm. Riêng `stepIntro` viết thật (tăng `phaseFrame`, đủ `INTRO_FRAMES` thì sang `fight` và phát sự kiện); `isActionable` viết thật (`idle`, `walkF`, `walkB`, `crouch`).
- [ ] **Step 5: Chạy lại.** Run: `npx vitest run packages/sim/test/state.test.ts && npm run typecheck && npm run lint`. Expected: PASS hết.
- [ ] **Step 6: Commit.** `git add packages/sim && git commit -m "feat(sim): state, clone, hash and step skeleton"`

---

### Task 3: Di chuyển

**Files:**
- Modify: `packages/sim/src/movement.ts`, `packages/sim/src/actions.ts`
- Test: `packages/sim/test/movement.test.ts`

**Interfaces:**
- Consumes: kiểu và hàm nội bộ của Task 2
- Produces: `advanceFighter(s: GameState, i: PlayerIndex): void`, `toNeutral(f: FighterState): void`, `moveFighter(s, i): void`, `separate(s): void`, `clampX(x: number): number`

**Luật chốt:**
- Vật lý mỗi khung: `y += vy` rồi `vy -= gravity`. Về `y <= 0` thì `y = 0`, trạng thái thành `idle` ngay khung đó, phát sự kiện `land`.
- `prejump` dài 4 khung. Hướng nhảy chốt theo phím đang giữ ở khung rời đất, trên không không đổi được.
- Chỉ quay mặt về phía đối thủ khi đang cử động được trên mặt đất.
- `separate`: hai hộp `push` chồng nhau thì mỗi bên lùi `trunc((độ sâu + 1) / 2)`; bên nào bị tường chặn thì bên kia nhận phần còn thiếu. Trùng `x` thì người đang quay mặt sang phải bị đẩy sang trái.

- [ ] **Step 1: Viết test**

```ts
// packages/sim/test/movement.test.ts
import { expect, test } from 'vitest';
import { Btn, STAGE_LEFT, STAGE_RIGHT, hurtRect, pushRect } from '../src/index.ts';
import { fight, run, runUntil } from './helpers.ts';
const { LEFT, RIGHT, UP, DOWN } = Btn;

test.each([['doge', 3000, -2500], ['gigachad', 2000, -1600]] as const)('%s đi tới rồi lùi 10 khung', (c, forward, back) => {
  const s = fight(c, 'doge');
  run(s, 10, RIGHT);
  expect(s.fighters[0].x).toBe(22000 + forward);
  run(s, 10, LEFT);
  expect(s.fighters[0].x).toBe(22000 + forward + back);
});

test.each([['doge', 11004, 41, 14280], ['gigachad', 9006, 37, 9120]] as const)('%s nhảy cao %i, bay %i khung, xa %i', (c, apex, frames, distance) => {
  const s = fight(c, 'doge', { gap: 500 });
  const start = s.fighters[0].x;
  let top = 0, airborne = 0;
  for (let i = 0; i < 60; i++) {
    run(s, 1, i < 5 ? UP | RIGHT : 0);
    top = Math.max(top, s.fighters[0].y);
    if (s.fighters[0].y > 0) airborne++;
  }
  expect([top, airborne, s.fighters[0].x - start]).toEqual([apex, frames, distance]);
});

test('nhún 4 khung rồi mới rời đất, và không đổi hướng giữa không', () => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 4, UP | RIGHT);
  expect([s.fighters[0].action, s.fighters[0].y]).toEqual(['prejump', 0]);
  run(s, 1, UP | RIGHT);
  expect(s.fighters[0].action).toBe('jump');
  run(s, 10, LEFT);
  expect(s.fighters[0].vx).toBe(340);
});

test('ngồi thì hurtbox thấp xuống', () => {
  const s = fight('doge', 'gigachad');
  expect(hurtRect(s.fighters[0]).top).toBe(7200);
  run(s, 1, DOWN);
  expect(hurtRect(s.fighters[0]).top).toBe(4800);
});

test('nhảy qua đầu đối thủ thì quay mặt lại sau khi chạm đất', () => {
  const s = fight('doge', 'gigachad', { gap: 60 });
  run(s, 5, UP | RIGHT);
  runUntil(s, (q) => q.fighters[0].y === 0);
  run(s, 1);
  expect(s.fighters[0].x).toBeGreaterThan(s.fighters[1].x);
  expect(s.fighters.map((f) => f.facing)).toEqual([-1, 1]);
});

test('không vượt tường, không chồng lên nhau', () => {
  const s = fight('doge', 'gigachad');
  run(s, 200, LEFT, LEFT);
  expect(s.fighters[0].x).toBe(STAGE_LEFT);
  expect(pushRect(s.fighters[0]).right).toBeLessThanOrEqual(pushRect(s.fighters[1]).left);
  run(s, 400, RIGHT, RIGHT);
  expect(s.fighters[1].x).toBe(STAGE_RIGHT);
  expect(pushRect(s.fighters[0]).right).toBeLessThanOrEqual(pushRect(s.fighters[1]).left);
});

test('giữ trái + phải thì đứng yên', () => {
  const s = fight('doge', 'gigachad');
  run(s, 10, LEFT | RIGHT);
  expect([s.fighters[0].x, s.fighters[0].action]).toEqual([22000, 'idle']);
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run packages/sim/test/movement.test.ts`. Expected: FAIL (nhân vật không nhúc nhích).
- [ ] **Step 3: Viết `actions.ts` (các trạng thái `idle, walkF, walkB, crouch, prejump, jump`) và `movement.ts` theo luật chốt.** Task 6 sẽ thêm các trạng thái còn lại vào `advanceFighter`.
- [ ] **Step 4: Chạy lại.** Expected: PASS.
- [ ] **Step 5: Commit** (người điều phối): `feat(sim): movement, jumping, walls and body push`

---

### Task 4: Hiệp đấu

**Files:**
- Modify: `packages/sim/src/rounds.ts`
- Test: `packages/sim/test/rounds.test.ts`

**Interfaces:**
- Consumes: `createFighter`, `emit`, hằng số của Task 2
- Produces: `checkRoundOver(s: GameState): void`, `stepRoundEnd(s: GameState): void`

**Luật chốt:**
- Hết máu: thua hiệp, phát `ko` cho từng người hết máu. Hết giờ: so `hp * maxHp` của đối thủ (số nguyên, tương đương so phần trăm). Hoà thì cả hai cùng được tính thắng hiệp.
- `roundEnd` dài 120 khung với input coi như 0, không tính đòn trúng nữa. Người đã KO nằm yên.
- Sau đó: hai bên bằng điểm và trên 2 → trận hoà; không bằng và có người đạt 2 → người nhiều điểm hơn thắng; còn lại đánh hiệp tiếp. Hiệp mới giữ nguyên nộ (`meter`), làm mới mọi thứ khác.

- [ ] **Step 1: Viết test**

```ts
// packages/sim/test/rounds.test.ts
import { expect, test } from 'vitest';
import type { GameState } from '../src/index.ts';
import { fight, run } from './helpers.ts';

/** Cho người chơi hết máu, chờ hết roundEnd (120) và intro hiệp sau (150). */
function finishRound(s: GameState, loser: 0 | 1 | 'both') {
  if (loser !== 1) s.fighters[0].hp = 0;
  if (loser !== 0) s.fighters[1].hp = 0;
  const events = run(s, 121);
  if (s.phase === 'intro') run(s, 150);
  return events.map((e) => e.type);
}

test('thắng 2 hiệp là thắng trận', () => {
  const s = fight('doge', 'gigachad');
  expect(finishRound(s, 1)).toEqual(expect.arrayContaining(['ko', 'roundEnd', 'roundStart']));
  expect([s.phase, s.round, s.wins]).toEqual(['fight', 2, [1, 0]]);
  expect(finishRound(s, 1)).toContain('matchEnd');
  expect([s.phase, s.winner, s.wins]).toEqual(['matchEnd', 0, [2, 0]]);
});

test('cả hai cùng KO: 2-2 thì đánh hiệp quyết định', () => {
  const s = fight('doge', 'gigachad');
  finishRound(s, 'both'); finishRound(s, 'both');
  expect([s.phase, s.round, s.wins]).toEqual(['fight', 3, [2, 2]]);
  finishRound(s, 0);
  expect([s.winner, s.wins]).toEqual([1, [2, 3]]);
});

test('hiệp quyết định cũng hoà thì trận hoà', () => {
  const s = fight('doge', 'gigachad');
  finishRound(s, 'both'); finishRound(s, 'both'); finishRound(s, 'both');
  expect([s.phase, s.winner]).toEqual(['matchEnd', 'draw']);
});

test('hết 99 giây thì so phần trăm máu', () => {
  const s = fight('doge', 'gigachad', { hp: [450, 540] }); // 50% và 49%
  run(s, 5940);
  expect([s.phase, s.roundWinner, s.wins]).toEqual(['roundEnd', 0, [1, 0]]);
  const even = fight('doge', 'gigachad', { hp: [450, 550] });
  run(even, 5940);
  expect([even.roundWinner, even.wins]).toEqual(['draw', [1, 1]]);
});

test('hiệp mới đầy máu, về chỗ cũ, giữ nguyên nộ', () => {
  const s = fight('doge', 'gigachad');
  [s.fighters[0].meter, s.fighters[1].meter] = [300, 700];
  finishRound(s, 1);
  expect(s.fighters.map((f) => [f.x, f.hp, f.meter])).toEqual([[22000, 900, 300], [42000, 1100, 700]]);
  expect(s.timer).toBe(5940);
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run packages/sim/test/rounds.test.ts`. Expected: FAIL (phase vẫn là `fight`).
- [ ] **Step 3: Viết `rounds.ts` theo luật chốt.**
- [ ] **Step 4: Chạy lại.** Expected: PASS.
- [ ] **Step 5: Commit** (người điều phối): `feat(sim): rounds, time out and match result`

---

### Task 5: Nhịp 60 Hz và bàn phím

**Files:**
- Create: `apps/web/src/loop/fixedTicker.ts`, `apps/web/src/input/keyboard.ts`, `apps/web/src/input/imeWarning.ts`
- Test: `apps/web/test/fixedTicker.test.ts`, `apps/web/test/keyboard.test.ts`

**Interfaces:**
- Consumes: `Btn`, `InputFrame`, `GameState` từ `@meme/sim`
- Produces:

```ts
export class FixedTicker { constructor(maxTicksPerPump?: number /* 5 */); pump(nowMs: number, onTick: () => void): number }
export interface InputSource { read(state: Readonly<GameState>): InputFrame; dispose(): void } // gọi đúng 1 lần cho mỗi khung sim chạy
export type Action = 'left' | 'right' | 'up' | 'down' | 'light' | 'heavy' | 'special';
export type Bindings = Readonly<Record<Action, readonly string[]>>; // KeyboardEvent.code
export const P1_KEYS: Bindings; export const P2_KEYS: Bindings;
export class KeyboardSource implements InputSource { constructor(target: EventTarget, keys: Bindings) }
export function watchVietnameseIme(target: EventTarget, onDetect: () => void): () => void; // trả về hàm gỡ
```

**Luật chốt:**
- `pump` lần đầu chỉ ghi mốc thời gian. Khoảng cách lệch 16,667 ms dưới 1 ms thì coi là đúng 16,667 (màn 60 Hz không bị nhịp 0-2-0-2). Quá `maxTicksPerPump` tick thì bỏ phần dư.
- Dùng `event.code`, không dùng `event.key`. Phím P1: `KeyA KeyD KeyW KeyS KeyJ KeyK KeyL`. Phím P2: phím mũi tên; đánh bằng `Numpad1/2/3` **hoặc** `Comma/Period/Slash` cho laptop không có cụm phím số.
- Bỏ qua phím khi đang gõ trong `INPUT`/`TEXTAREA`. `preventDefault` với phím đã gán. Mất focus (`blur`) thì nhả hết phím.
- Unikey nuốt phím gốc rồi bơm ký tự có dấu: sự kiện có `code === ''` và `key` là một ký tự ngoài ASCII.

- [ ] **Step 1: Viết test**

```ts
// apps/web/test/fixedTicker.test.ts
import { expect, test } from 'vitest';
import { FixedTicker } from '../src/loop/fixedTicker.ts';

const count = (times: number[]) => { const t = new FixedTicker(); let n = 0; const per = times.map((ms) => t.pump(ms, () => n++)); return { n, per }; };

test('màn 144 Hz vẫn đúng 60 tick mỗi giây', () => {
  const { n } = count(Array.from({ length: 1441 }, (_, i) => (i * 1000) / 144));
  expect(n).toBeGreaterThanOrEqual(599);
  expect(n).toBeLessThanOrEqual(600);
});
test('màn 60 Hz lệch nhịp 0,3 ms vẫn đúng 1 tick mỗi khung', () => {
  const { per } = count(Array.from({ length: 600 }, (_, i) => (i * 1000) / 60 + (i % 2 ? 0.3 : -0.3)));
  expect(new Set(per.slice(1))).toEqual(new Set([1]));
});
test('khựng 10 giây thì không tua nhanh bù', () => {
  expect(count([0, 16.7, 10_016.7, 10_033.4]).per).toEqual([0, 1, 5, 1]);
});
```

```ts
// apps/web/test/keyboard.test.ts
import { expect, test, vi } from 'vitest';
import { Btn, createMatch } from '@meme/sim';
import { KeyboardSource, P1_KEYS, P2_KEYS } from '../src/input/keyboard.ts';
import type { Bindings, InputSource } from '../src/input/keyboard.ts';
import { watchVietnameseIme } from '../src/input/imeWarning.ts';

const s = createMatch('doge', 'gigachad');
const open = (keys: Bindings): [EventTarget, InputSource] => { const t = new EventTarget(); return [t, new KeyboardSource(t, keys)]; };
const fire = (t: EventTarget, type: string, props: Record<string, unknown> = {}) => t.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), props));

test('giữ phím, nhả phím', () => {
  const [t, k] = open(P1_KEYS);
  fire(t, 'keydown', { code: 'KeyD' }); fire(t, 'keydown', { code: 'KeyJ' });
  expect([k.read(s), k.read(s)]).toEqual([Btn.RIGHT | Btn.LIGHT, Btn.RIGHT | Btn.LIGHT]);
  fire(t, 'keyup', { code: 'KeyD' });
  expect(k.read(s)).toBe(Btn.LIGHT);
});
test('bấm và nhả giữa hai tick vẫn được tính đúng một lần', () => {
  const [t, k] = open(P1_KEYS);
  fire(t, 'keydown', { code: 'KeyK' }); fire(t, 'keyup', { code: 'KeyK' });
  expect([k.read(s), k.read(s)]).toEqual([Btn.HEAVY, 0]);
});
test('mất focus thì nhả hết phím', () => {
  const [t, k] = open(P1_KEYS);
  fire(t, 'keydown', { code: 'KeyA' }); fire(t, 'blur');
  expect(k.read(s)).toBe(0);
});
test('P2 đánh được bằng cả cụm phím số lẫn dấu câu', () => {
  for (const code of ['Numpad3', 'Slash']) {
    const [t, k] = open(P2_KEYS);
    fire(t, 'keydown', { code });
    expect(k.read(s)).toBe(Btn.SPECIAL);
  }
});
test('phát hiện Unikey, không báo nhầm phím thường', () => {
  const t = new EventTarget(); const warn = vi.fn(); const stop = watchVietnameseIme(t, warn);
  fire(t, 'keydown', { code: 'KeyW', key: 'w' });
  expect(warn).not.toHaveBeenCalled();
  fire(t, 'keydown', { code: '', key: 'ư' });
  expect(warn).toHaveBeenCalledTimes(1);
  stop(); fire(t, 'keydown', { code: '', key: 'ư' });
  expect(warn).toHaveBeenCalledTimes(1);
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run apps/web/test`. Expected: FAIL, không tìm thấy module.
- [ ] **Step 3: Viết ba file theo Interfaces và luật chốt.**
- [ ] **Step 4: Chạy lại.** Expected: PASS.
- [ ] **Step 5: Commit** (người điều phối): `feat(web): fixed 60 Hz ticker, keyboard input and IME warning`

---

### Task 6: Đòn thường, đỡ và va chạm

**Files:**
- Create: `packages/sim/src/damage.ts`
- Modify: `packages/sim/src/combat.ts`, `packages/sim/src/actions.ts`
- Test: `packages/sim/test/normals.test.ts`

**Interfaces:**
- Consumes: `bufferedMove`, `hitRect`, `hurtRect`, `overlaps`, `advanceFighter`, `moveFighter`
- Produces: `startMove(s, i, id: MoveId): void`, `knockDown(f, dir: -1 | 0 | 1): void` (`actions.ts`); `interface Contact { attacker: PlayerIndex; moveId: MoveId; move: MoveDef; base: number; fromX: number }`, `dealDamage(s, attacker, m: MoveDef, base: number): number` trả về sát thương thật (`damage.ts`); `type Outcome = 'hit' | 'block'`, `outcomeOf(s, c: Contact): Outcome`, `resolveContacts(s): void` (`combat.ts`)
- `damage.ts` không được import `combat.ts`: các file hành vi ở giai đoạn 2 sẽ dùng `damage.ts`, còn `combat.ts` import chúng

**Luật chốt:**
- Tính kết quả (`hit`/`block`) của **cả hai** người trước, rồi mới áp dụng, để đòn trúng cùng lúc không thiên vị P1.
- Đỡ được khi: đứng trên đất, đang cử động được hoặc đang `blockstun`, và giữ phím hướng ra xa đối thủ (so theo vị trí `x`, không theo hướng mặt). Đang `blockstun` thì coi như vẫn giữ lùi, chỉ cần đúng cao/thấp: `low` cần giữ xuống, `overhead` cần không giữ xuống.
- `stun` nhận giá trị ở khung chạm; mỗi khung sau hitstop trừ 1; bằng 0 thì khung kế tiếp cử động được. Nhờ vậy: lời/thiệt = `stun - (active - 1 + recovery)` khi chạm ở khung active đầu tiên.
- Sau khi chạm (trúng hoặc bị đỡ), Nhẹ huỷ được sang Mạnh. Nút bấm lưu trong bộ đệm 4 khung.
- Sát thương từ đòn thứ `n` của combo: `max(30, 100 - 10 * max(0, n - 2))` phần trăm, làm tròn xuống. Combo tính lại từ đầu khi người bị đánh cử động được.
- Nộ: người đánh trúng `+` sát thương thật; người bị trúng `+ trunc(sát thương / 2)`; người đỡ `+ trunc(sát thương gốc / 4)`.
- Đẩy lùi: `pushVel = trunc(px * 100 / 10)` trong 10 khung. Người bị đánh sát tường thì phần dư đẩy ngược người đánh.
- `knockDown`: `vy = 300`, `vx = dir * 250`, trạng thái `falling`; chạm đất thì `knockdown` 40 khung. Bất tử suốt cả hai. Trúng đòn khi đang trên không cũng ngã.
- Trên không chỉ ra được một đòn. Đòn nhảy kết thúc khi chạm đất, không có recovery.

- [ ] **Step 1: Viết test**

```ts
// packages/sim/test/normals.test.ts
import { describe, expect, test } from 'vitest';
import { Btn, isActionable } from '../src/index.ts';
import type { GameState } from '../src/index.ts';
import { advantage, fight, run, runUntil } from './helpers.ts';
const { RIGHT, UP, DOWN, LIGHT, HEAVY } = Btn;
const touched = (type: 'hit' | 'block') => (s: GameState) => s.events.some((e) => e.type === type);
const firstTouch = (events: { type: string }[]) => events.find((e) => e.type === 'hit' || e.type === 'block')?.type;

// phím, khung chạm, tổng số khung, sát thương, lời khi trúng (null = ngã), lời khi bị đỡ
describe.each([
  ['doge', 'standL', LIGHT, 5, 14, 30, 4, 1], ['doge', 'standH', HEAVY, 9, 27, 70, 2, -4],
  ['doge', 'crouchL', DOWN | LIGHT, 6, 16, 25, 4, 0], ['doge', 'crouchH', DOWN | HEAVY, 10, 32, 60, null, -10],
  ['gigachad', 'standL', LIGHT, 7, 16, 36, 4, 1], ['gigachad', 'standH', HEAVY, 11, 29, 84, 2, -4],
  ['gigachad', 'crouchL', DOWN | LIGHT, 8, 18, 30, 4, 0], ['gigachad', 'crouchH', DOWN | HEAVY, 12, 34, 72, null, -10],
] as const)('%s %s', (who, id, key, contactFrame, total, damage, onHit, onBlock) => {
  test('tổng số khung khi đánh trượt', () => {
    const s = fight(who, 'gigachad', { gap: 400 });
    run(s, 1, key);
    expect(s.fighters[0].move).toBe(id);
    expect(runUntil(s, (q) => isActionable(q.fighters[0]))).toBe(total);
  });
  test('khung chạm, sát thương, lời khi trúng', () => {
    const s = fight(who, 'gigachad', { gap: 40 });
    run(s, 1, key);
    expect(1 + runUntil(s, touched('hit'))).toBe(contactFrame);
    expect(1100 - s.fighters[1].hp).toBe(damage);
    if (onHit === null) expect(s.fighters[1].action).toBe('falling');
    else expect(advantage(s, 0)).toBe(onHit);
  });
  test('bị đỡ: không mất máu, đúng lời/thiệt', () => {
    const s = fight(who, 'gigachad', { gap: 40 });
    run(s, 1, key);
    runUntil(s, touched('block'), 0, RIGHT | DOWN);
    expect(s.fighters[1].hp).toBe(1100);
    expect(advantage(s, 0, RIGHT | DOWN)).toBe(onBlock);
  });
});

test.each([
  ['Mạnh, đỡ đứng', HEAVY, RIGHT, 'block'], ['Mạnh, đỡ ngồi', HEAVY, RIGHT | DOWN, 'block'], ['Mạnh, không đỡ', HEAVY, 0, 'hit'],
  ['đòn thấp, đỡ đứng', DOWN | LIGHT, RIGHT, 'hit'], ['đòn thấp, đỡ ngồi', DOWN | LIGHT, RIGHT | DOWN, 'block'],
] as const)('%s', (_name, key, guard, expected) => {
  const s = fight('doge', 'gigachad', { gap: 40 });
  run(s, 1, key, guard);
  expect(firstTouch(run(s, 40, 0, guard))).toBe(expected);
});

test.each([['đỡ đứng', RIGHT, 'block'], ['đỡ ngồi', RIGHT | DOWN, 'hit']] as const)('đòn nhảy là overhead: %s', (_name, guard, expected) => {
  const s = fight('doge', 'gigachad', { gap: 120 });
  run(s, 5, UP | RIGHT);
  run(s, 20, RIGHT);
  expect(firstTouch([...run(s, 1, HEAVY, guard), ...run(s, 25, 0, guard)])).toBe(expected);
});

test('mỗi lần nhảy chỉ ra một đòn', () => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 5, UP);
  const events = Array.from({ length: 18 }, (_, i) => run(s, 1, i % 2 ? LIGHT : 0)).flat();
  expect(events.filter((e) => e.type === 'moveStart')).toHaveLength(1);
});

test('Nhẹ nối sang Mạnh thành combo 2 đòn', () => {
  const s = fight('doge', 'gigachad', { gap: 40 });
  run(s, 1, LIGHT); runUntil(s, touched('hit'));
  run(s, 1, HEAVY); runUntil(s, touched('hit'));
  expect(s.events.find((e) => e.type === 'hit')?.value).toBe(2);
  expect(1100 - s.fighters[1].hp).toBe(100);
});

test.each([[1, 70], [2, 63], [3, 56], [8, 21], [20, 21]])('combo đã có %i đòn thì đòn Mạnh kế tiếp gây %i', (already, damage) => {
  const s = fight('doge', 'gigachad', { gap: 40 });
  run(s, 1, LIGHT); runUntil(s, touched('hit'));
  s.fighters[1].comboMoves = already;
  const before = s.fighters[1].hp;
  run(s, 1, HEAVY); runUntil(s, touched('hit'));
  expect(before - s.fighters[1].hp).toBe(damage);
});

test('hitstop: Nhẹ 6 khung, Mạnh 8 khung, cả hai cùng đứng hình', () => {
  for (const [key, frames] of [[LIGHT, 6], [HEAVY, 8]] as const) {
    const s = fight('doge', 'gigachad', { gap: 40 });
    run(s, 1, key); runUntil(s, touched('hit'));
    const at = s.fighters[0].actionFrame;
    run(s, frames);
    expect(s.fighters[0].actionFrame).toBe(at);
    run(s, 1);
    expect(s.fighters[0].actionFrame).toBe(at + 1);
  }
});

test('hai đòn chạm cùng khung thì cả hai cùng trúng', () => {
  const s = fight('doge', 'doge', { gap: 40 });
  run(s, 1, LIGHT, LIGHT); run(s, 10);
  expect(s.fighters.map((f) => f.hp)).toEqual([870, 870]);
});

test('đối thủ sát tường thì người đánh bị đẩy ra 10 px', () => {
  const s = fight('doge', 'gigachad', { gap: 34, at: 603 });
  const x = s.fighters[0].x;
  run(s, 1, LIGHT); run(s, 40);
  expect([s.fighters[0].x - x, s.fighters[1].x]).toEqual([-1000, 62000]);
});

test('ngã thì nằm 40 khung và bất tử', () => {
  const s = fight('doge', 'gigachad', { gap: 40 });
  run(s, 1, DOWN | HEAVY);
  runUntil(s, (q) => q.fighters[1].action === 'knockdown');
  const hp = s.fighters[1].hp;
  for (let i = 0; i < 39; i++) run(s, 1, i % 2 ? LIGHT : 0);
  expect([s.fighters[1].action, s.fighters[1].hp]).toEqual(['knockdown', hp]);
  run(s, 1);
  expect(isActionable(s.fighters[1]) || s.fighters[1].hp < hp).toBe(true);
});

test('nộ: đánh trúng +70, bị trúng +35, đỡ +17', () => {
  const s = fight('doge', 'gigachad', { gap: 40 });
  run(s, 1, HEAVY); run(s, 20);
  expect(s.fighters.map((f) => f.meter)).toEqual([70, 35]);
  const b = fight('doge', 'gigachad', { gap: 40 });
  run(b, 1, HEAVY, RIGHT); run(b, 20, 0, RIGHT);
  expect(b.fighters.map((f) => f.meter)).toEqual([0, 17]);
});

test('bấm sớm tối đa 4 khung vẫn ra đòn, 5 khung thì không', () => {
  const pressedEarly = (frames: number) => {
    const s = fight('doge', 'gigachad', { gap: 400 });
    run(s, 1, LIGHT); run(s, 14 - frames); run(s, 1, HEAVY); run(s, frames);
    return s.fighters[0].move;
  };
  expect([1, 4, 5].map(pressedEarly)).toEqual(['standH', 'standH', null]);
});

test('đánh hết máu thì KO', () => {
  const s = fight('doge', 'gigachad', { gap: 40, hp: [900, 1] });
  run(s, 1, LIGHT);
  expect(run(s, 10).map((e) => e.type)).toContain('ko');
  expect([s.phase, s.wins]).toEqual(['roundEnd', [1, 0]]);
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run packages/sim/test/normals.test.ts`. Expected: FAIL (không đòn nào ra).
- [ ] **Step 3: Viết phần còn lại của `advanceFighter` (`move`, `hitstun`, `blockstun`, `falling`, `knockdown`, `ko`) và `combat.ts`.** Khi `stun` hoặc đòn vừa hết, nhân vật quyết định hành động mới ngay trong khung đó, không mất thêm một khung đứng yên.
- [ ] **Step 4: Chạy toàn bộ test của sim.** Run: `npx vitest run packages/sim`. Expected: PASS.
- [ ] **Step 5: Commit** (người điều phối): `feat(sim): normals, guarding, combos and knockdown`

---

### Task 7: Cảnh trận đấu bằng Phaser

**Files:**
- Create: `apps/web/src/match/match.ts`, `apps/web/src/render/{coords,FightScene,debugBoxes}.ts`, `playwright.config.ts`
- Modify: `apps/web/index.html`, `apps/web/src/main.ts`, `package.json` (script `e2e`: `playwright test`; devDependency `@playwright/test` 1.66.1)
- Test: `apps/web/test/match.test.ts`, `e2e/fight.spec.ts`

**Interfaces:**
- Consumes: `FixedTicker`, `KeyboardSource`, `P1_KEYS`, `P2_KEYS`, `watchVietnameseIme` (Task 5); `createMatch`, `step`, `hurtRect`, `hitRect`, `pushRect` (Task 2)
- Produces:

```ts
export type MatchStatus = 'running' | 'ended'; // giai đoạn 4 thêm trạng thái mạng
export interface Match { readonly state: Readonly<GameState>; readonly status: MatchStatus; tick(): void; drainEvents(): GameEvent[]; dispose(): void }
export class LocalMatch implements Match { constructor(o: { characters: readonly [CharacterId, CharacterId]; sources: readonly [InputSource, InputSource] }) }
export const VIEW = { width: 640, height: 360, floorY: 300, zoom: 2 } as const;
export function toScreen(x: number, y: number): { x: number; y: number }; // subpixel sang toạ độ 640x360
export class FightScene extends Phaser.Scene { /* init(data: { match: Match }); update(time) gọi ticker.pump(time, () => match.tick()) */ }
```

**Luật chốt:**
- Canvas thật 1280×720, camera `zoom = 2`, `Scale.FIT` căn giữa. Mọi toạ độ vẽ vẫn tính theo 640×360. Lý do: chữ tiếng Việt ở 360p không đọc được.
- Doge `0xE8A33D`, Gigachad `0x9AA0A6`; thêm tam giác nhỏ chỉ hướng mặt. Đang `hitstun` tô đỏ, `blockstun` tô xanh dương, `knockdown`/`ko` vẽ hình chữ nhật nằm ngang.
- HUD tạm: hai thanh máu, đồng hồ (giây, làm tròn lên), số hiệp thắng; chữ giữa màn hình `3 2 1` (50 khung mỗi số), `ĐÁNH!` (45 khung đầu của `fight`), `K.O.`, `HẾT GIỜ`, tên người thắng hoặc `HOÀ`, và `Enter: đánh lại`.
- `F1` bật/tắt khung va chạm: hitbox đỏ, hurtbox xanh lá, push vàng. `F1` phải `preventDefault` (trình duyệt mở trang trợ giúp).
- Phát hiện Unikey thì hiện dải chữ HTML: `Đang bật gõ tiếng Việt. Bấm Ctrl+Shift để tắt Unikey rồi chơi tiếp.`, tự ẩn sau 5 giây.
- Dùng tham số `time` của `update(time, delta)`, không dùng `delta`: Phaser ghim `delta` ở 16,7 ms khi máy chậm hoặc mất focus, game sẽ chạy chậm đi.
- `playwright.config.ts` ở gốc dự án: thư mục `e2e`, 1 worker, `channel: 'chrome'` (dùng Chrome có sẵn), cửa sổ 1280×800, tự chạy `npm run build -w @meme/web` rồi `vite preview` ở cổng 4173. Chỉ coi `console.error` là lỗi, cảnh báo WebGL thì bỏ qua.
- Địa chỉ có `?debug=1` thì gắn `window.__meme = { match }` cho test.

- [ ] **Step 1: Viết test**

```ts
// apps/web/test/match.test.ts
import { expect, test, vi } from 'vitest';
import { Btn } from '@meme/sim';
import { LocalMatch } from '../src/match/match.ts';
import { toScreen } from '../src/render/coords.ts';

const hold = (input: number) => ({ read: () => input, dispose: vi.fn<() => void>() });

test('LocalMatch đưa input của hai người vào đúng bên', () => {
  const m = new LocalMatch({ characters: ['doge', 'gigachad'], sources: [hold(Btn.RIGHT), hold(0)] });
  for (let i = 0; i < 160; i++) m.tick();
  expect(m.state.fighters.map((f) => f.x)).toEqual([25000, 42000]);
  expect(m.status).toBe('running');
});
test('drainEvents trả mỗi sự kiện đúng một lần', () => {
  const m = new LocalMatch({ characters: ['doge', 'gigachad'], sources: [hold(0), hold(0)] });
  for (let i = 0; i < 150; i++) m.tick();
  expect(m.drainEvents().map((e) => e.type)).toEqual(['fight']);
  expect(m.drainEvents()).toEqual([]);
});
test('dispose gỡ cả hai nguồn input', () => {
  const sources = [hold(0), hold(0)] as const;
  new LocalMatch({ characters: ['doge', 'gigachad'], sources }).dispose();
  expect(sources.map((x) => x.dispose.mock.calls.length)).toEqual([1, 1]);
});
test('đổi toạ độ: sàn ở y = 300, cao lên là đi lên', () => {
  expect(toScreen(32000, 0)).toEqual({ x: 320, y: 300 });
  expect(toScreen(0, 11000)).toEqual({ x: 0, y: 190 });
});
```

```ts
// e2e/fight.spec.ts
import { expect, test } from '@playwright/test';
const state = 'window.__meme.match.state';

test('mở trang, vào trận, đi được, không có lỗi console', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/?debug=1');
  await page.waitForFunction(`window.__meme?.match && ${state}.phase === 'fight'`, null, { timeout: 15_000 });
  const x = () => page.evaluate<number[]>(`${state}.fighters.map((f) => f.x)`);
  const [a, b] = await x();
  await page.keyboard.down('KeyD'); await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(500);
  await page.keyboard.up('KeyD'); await page.keyboard.up('ArrowLeft');
  const [a2, b2] = await x();
  expect(a2).toBeGreaterThan(a!); expect(b2).toBeLessThan(b!);
  await page.keyboard.press('F1');
  await page.screenshot({ path: 'test-results/fight.png' });
  expect(errors).toEqual([]);
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run apps/web/test/match.test.ts`. Expected: FAIL, không tìm thấy module.
- [ ] **Step 3: Viết `match.ts` và `coords.ts`, chạy lại Step 2 cho tới khi PASS.**
- [ ] **Step 4: Viết `FightScene`, `debugBoxes`, `main.ts`, `index.html` theo luật chốt.** Mặc định vào thẳng trận Doge gặp Gigachad, hai người một bàn phím.
- [ ] **Step 5: Chạy e2e.** Run: `npm run e2e`. Expected: 1 passed. Mở `test-results/fight.png` xem hai nhân vật, HUD và khung va chạm có hiện đúng không.
- [ ] **Step 6: Commit** (người điều phối): `feat(web): playable two-player fight scene with placeholder boxes`

---

### Task 8: Test tổng và chơi thử

**Files:**
- Test: `packages/sim/test/determinism.test.ts`
- Create: `docs/playtest.md`
- Modify: `README.md` (game là gì, cách chạy, phím bấm)

**Interfaces:**
- Consumes: mọi thứ xuất từ `@meme/sim`

- [ ] **Step 1: Viết test**

```ts
// packages/sim/test/determinism.test.ts
import { expect, test } from 'vitest';
import { cloneState, createMatch, hashState, step } from '../src/index.ts';
import type { GameState } from '../src/index.ts';
import { rng } from './helpers.ts';

/** Hai người bấm loạn, mỗi phím giữ vài khung. */
function mash(seed: number) {
  const r = rng(seed); let a = 0, b = 0;
  return () => { if (r() % 6 === 0) a = r() & 127; if (r() % 6 === 0) b = r() & 127; return [a, b] as const; };
}

test.each([['doge', 'gigachad'], ['doge', 'doge'], ['gigachad', 'gigachad']] as const)('%s gặp %s: chạy 2 lần 10.000 khung cho cùng hash', (p1, p2) => {
  const m1 = mash(7), m2 = mash(7); let one = createMatch(p1, p2), two = createMatch(p1, p2);
  for (let i = 1; i <= 10_000; i++) {
    step(one, ...m1()); step(two, ...m2());
    if (i % 500 === 0) expect(hashState(one), `khung ${i}`).toBe(hashState(two));
    if (one.phase === 'matchEnd') { one = createMatch(p1, p2); two = createMatch(p1, p2); } // hết trận thì đánh trận mới, không chạy không
  }
});

test('chạy tiếp từ bản sao giống hệt chạy thẳng', () => {
  const s = createMatch('doge', 'gigachad'), next = mash(3);
  for (let i = 0; i < 1200; i++) step(s, ...next());
  const copy = cloneState(s);
  for (let i = 0; i < 1800; i++) { const input = next(); step(s, ...input); step(copy, ...input); expect(hashState(copy)).toBe(hashState(s)); }
});

test('state chỉ chứa số nguyên, không có -0', () => {
  const s = createMatch('doge', 'gigachad'), next = mash(11), bad = new Set<string>();
  const visit = (v: unknown, path: string): void => {
    if (typeof v === 'number') { if (!Number.isSafeInteger(v) || Object.is(v, -0)) bad.add(path); }
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) visit(x, `${path}.${k}`);
  };
  for (let i = 0; i < 6000; i++) { step(s, ...next()); visit(s, 's'); }
  expect([...bad]).toEqual([]);
});

test('input đối xứng cho trận đấu đối xứng, không thiên vị P1', () => {
  const flip = (i: number) => (i & ~3) | ((i & 1) << 1) | ((i & 2) >> 1);
  const view = (s: GameState) => s.fighters.map((f, i) => [i === 0 ? f.x : 64000 - f.x, f.y, f.hp, f.action]);
  for (const c of ['doge', 'gigachad'] as const) for (let seed = 1; seed <= 6; seed++) {
    const s = createMatch(c, c), r = rng(seed * 977); let a = 0;
    for (let i = 0; i < 4000; i++) {
      if (r() % 6 === 0) a = r() & 127;
      step(s, a, flip(a));
      const [p, q] = view(s);
      expect(p, `${c}, seed ${seed}, khung ${i}`).toEqual(q);
    }
  }
});
```

- [ ] **Step 2: Chạy toàn bộ.** Run: `npm run check && npm run e2e`. Expected: tất cả PASS. Nếu test đối xứng trượt, lỗi nằm ở chỗ xử lý P1 trước P2; sửa trong sim, không nới test.
- [ ] **Step 3: Viết `README.md`:** cách chạy (`npm install`, `npm run dev`), bảng phím hai người, `F1`, lưu ý tắt Unikey.
- [ ] **Step 4: Commit:** `test(sim): determinism and symmetry; docs: how to run`
- [ ] **Step 5: Mời chủ dự án chơi thử.** Chạy `npm run dev`, gửi địa chỉ, và hỏi: đi/nhảy có nhạy không; đòn Mạnh có cảm giác "nặng" hơn Nhẹ không; đỡ có dễ hiểu không; bật Unikey rồi bấm `W` thì có thấy cảnh báo không; hai người cùng giữ nhiều phím thì bàn phím có bị mất phím không. Ghi câu trả lời vào `docs/playtest.md` để chỉnh ở giai đoạn 2.

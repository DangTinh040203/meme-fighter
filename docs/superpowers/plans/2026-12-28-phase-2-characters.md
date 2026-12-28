# Giai đoạn 2 - Doge và Gigachad đủ chiêu: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Doge và Gigachad có đủ 4 chiêu và 1 tuyệt chiêu, có thanh nộ, HUD, menu chọn nhân vật và chế độ luyện tập.

**Architecture:** Mỗi chiêu là dữ liệu cộng với các "hành vi" có sẵn trong `packages/sim/src/behaviors/`, lõi không biết tên nhân vật nào. Task 1 nối sẵn mọi hành vi bằng hàm rỗng; các task sau mỗi task điền một file. Menu và bảng luyện tập là HTML phủ lên canvas Phaser.

**Tech Stack:** như [giai đoạn 1](2026-12-28-phase-1-core-fight.md).

**Spec:** [docs/superpowers/specs/2026-12-28-meme-fighter-design.md](../specs/2026-12-28-meme-fighter-design.md), mục 6.3 đến 6.7, 7, 10.1, 10.2, 16.

## Global Constraints

- Mọi ràng buộc của giai đoạn 1 vẫn áp dụng, nhất là luật cho `packages/sim/src`.
- File trong `behaviors/` không import `combat.ts`. `combat.ts` import chúng.
- Khung trong dữ liệu chiêu (`from`, `to`, `frame`) là `actionFrame`, đếm từ 1, tính cả hai đầu.
- Thêm nhân vật thứ ba phải làm được bằng cách thêm `characters/<id>.ts` (sim) và một mục trong `skins.ts` (web).
- Chữ hiện cho người chơi là tiếng Việt có dấu, trừ câu nói đùa của Doge.

## Review Focus

1. Người mới bấm hướng **sau** nút Chiêu một chút (lệch 1 đến 2 khung): vẫn phải ra chiêu theo hướng, không ra chiêu đứng yên. (Task 1)
2. Người mới bấm `W` rồi mới bấm Chiêu: nhân vật đang nhún nhảy vẫn phải ra chiêu lên. (Task 1)
3. Hai bên cùng ra tuyệt chiêu hoặc cùng túm một khung: không treo game, không thiên vị ai. (Task 4, 9)
4. Đối thủ hết máu giữa màn cinematic: chạy hết cảnh rồi mới KO, không cắt ngang. (Task 4)
5. Bấm `Enter` hoặc click liên tục ở menu: không mở hai trận chồng nhau. (Task 7)

## Thứ tự và chạy song song

| Sóng | Task | Ghi chú |
|---|---|---|
| 1 | 1 | đổi kiểu dữ liệu và nối dây |
| 2 | 2, 3, 4, 5, 6, 7 | song song, mỗi task sở hữu file riêng |
| 3 | 8 | cần chiêu (2 đến 5) và menu (7) |
| 4 | 9 | test tổng, chơi thử |

Trong một sóng song song, subagent không tự commit; người điều phối chạy `npm run check` rồi commit theo danh sách file của từng task.

---

### Task 1: Chiêu, nộ và khoan dung khi bấm

**Files:**
- Modify: `packages/sim/src/{types,state,input,actions,damage,combat,step,constants,index}.ts`, `packages/sim/src/characters/{normals,doge,gigachad}.ts`, `packages/sim/test/helpers.ts`
- Create: `packages/sim/src/behaviors/find.ts`; và các file hàm rỗng `packages/sim/src/behaviors/{projectile,dash,defense,grab,field}.ts`
- Test: `packages/sim/test/specials.test.ts`

**Interfaces:**
- Consumes: mọi thứ của giai đoạn 1
- Produces (`types.ts`, phần thêm vào):

```ts
export type MoveId = 'standL' | 'standH' | 'crouchL' | 'crouchH' | 'jumpL' | 'jumpH'
  | 'neutralS' | 'forwardS' | 'upS' | 'downS' | 'super';
export type Behavior =
  | { type: 'projectile'; frame: number; box: Box; speed: number; range: number | null } // subpixel; null = bay hết màn hình
  | { type: 'dash'; from: number; to: number; dx: number; dy: number; stopOnContact: boolean } // tổng quãng đường, subpixel
  | { type: 'invuln'; from: number; to: number }
  | { type: 'armor'; from: number; to: number; hits: number }
  | { type: 'counter'; from: number; to: number; damage: number; recovery: number }
  | { type: 'commandGrab'; range: number; lock: number; recovery: number; grabsHitstun: boolean }
  | { type: 'cinematic'; duration: number; hits: readonly { at: number; damage: number }[] }
  | { type: 'multiHitField'; from: number; duration: number; hits: number; interval: number; damage: number };
// MoveDef thêm:       behaviors: readonly Behavior[]      (đòn thường: [])
// ActionId thêm:      'grabbed'
// FighterState thêm:  armorUsed: number; holdLeft: number; bufDir: number; sinceHeavy: number; sinceSpecial: number
export interface Projectile { id: number; owner: PlayerIndex; move: MoveId; x: number; y: number; dir: 1 | -1; traveled: number }
export interface Rules { infiniteTime: boolean; autoRefill: boolean }
// GameState thêm:     freeze: number; cinematic: { attacker: PlayerIndex; frame: number } | null; rules: Rules;
//                     projectiles: Projectile[]; nextProjectileId: number
// GameEventType thêm: 'armor' | 'counter' | 'grab' | 'projectileSpawn' | 'projectileClash' | 'superFreeze'
//                     | 'cinematicStart' | 'cinematicHit' | 'cinematicEnd'   (fighter = người có giáp / người phản đòn / người túm)
```

- Produces (hàm): `createMatch(p1, p2, rules?: Partial<Rules>)`; hằng số `LENIENCY_FRAMES = 2`, `SUPER_FREEZE_FRAMES = 30`; `findBehavior(move, type)` trả về đúng kiểu hành vi hoặc `undefined`
- `damage.ts`: `Contact` thêm `melee: boolean; countsAsMove: boolean; knockdown: boolean; juggle: boolean; projectileId: number | null`; `dealDamage(s, attacker, m, base, mode?: 'newMove' | 'sameMove' | 'raw')`; `loseHp(s, f, n)`; `gainMeter(f, n)`
- `combat.ts`: `type Outcome = 'hit' | 'block' | 'armor' | 'counter'`
- Hàm rỗng, task khác điền (chữ ký chốt ở đây):

| File | Hàm | Giá trị tạm |
|---|---|---|
| `projectile.ts` | `stepProjectiles(s): void`, `projectileContact(s, i): Contact \| null`, `projectileRect(s, p): Rect` | không làm gì, `null`, hình rỗng |
| `dash.ts` | `dashStep(f): boolean` (true = đã tự di chuyển), `stopDashOnContact(f, m): void` | `false`, không làm gì |
| `defense.ts` | `isInvulnerable(f): boolean`, `counters(f): boolean`, `absorbs(f): boolean`, `applyArmor(s, c: Contact): void`, `applyCounter(s, c: Contact): void` | `isInvulnerable` giữ luật giai đoạn 1 cộng `grabbed`; còn lại `false` |
| `grab.ts` | `resolveGrabs(s): void`, `stepHolds(s): void`, `stepCinematic(s): void` | không làm gì |
| `field.ts` | `fieldContact(s, i): Contact \| null` | `null` |

**Thứ tự mới trong `step()`** (thay bước 3 và 4 của giai đoạn 1): `freeze > 0` thì trừ 1 rồi dừng → có `cinematic` thì `stepCinematic`, `checkRoundOver`, dừng → trừ `timer` (trừ khi `infiniteTime`) → hitstop như cũ → `ageBuffers` → `stepHolds` → `advanceFighter` ×2 → nếu vừa có `freeze` thì bỏ qua phần sau, ngược lại `moveFighter` ×2 → `separate` → `stepProjectiles` → `resolveContacts` (đòn đánh, field, đạn; cuối cùng `resolveGrabs`) → `autoRefill` → `checkRoundOver`. `checkRoundOver` không làm gì khi đang có `cinematic`.

**Luật chốt:**
- Hướng của chiêu, theo thứ tự ưu tiên: lên (hoặc đang `prejump`) → xuống → tới → còn lại (kể cả lùi) là chiêu đứng yên. Chốt ngay khung bấm.
- Khoan dung 2 khung: trong 2 khung đầu của chiêu đứng yên mà có thêm hướng thì đổi sang chiêu theo hướng. Mạnh và Chiêu bấm lệch nhau tối đa 2 khung, đủ 1000 nộ, thì ra tuyệt chiêu, kể cả khi đòn đầu đã bắt đầu. Thiếu nộ thì ra chiêu thường.
- Đang `prejump` thì huỷ được sang chiêu lên hoặc tuyệt chiêu. Trên không không ra chiêu.
- Huỷ đòn: Nhẹ (chạm) → Mạnh, chiêu, tuyệt chiêu. Mạnh (chạm) → chiêu, tuyệt chiêu. Chiêu chỉ khi **trúng** → tuyệt chiêu.
- Tuyệt chiêu tiêu hết nộ và đặt `freeze = 30` ở khung đầu. Tuyệt chiêu không tạo nộ cho người đánh.
- Bị đỡ: chiêu và tuyệt chiêu gây `max(1, trunc(sát thương / 10))`, được phép hạ gục.
- `autoRefill`: máu không xuống dưới 1; ai đang cử động được thì đầy máu và đầy nộ.
- Mỗi người chỉ có một viên đạn: đạn của mình còn trên màn hình thì chiêu bắn đạn không bắt đầu được.

**Dữ liệu chiêu** (`S/A/R` = startup/active/recovery; `đỡ` = guard; box tính bằng px):

| Chiêu | S/A/R | sát thương | đỡ | hitstun/blockstun | pushHit/pushBlock | hitstop | hitbox và hành vi |
|---|---|---|---|---|---|---|---|
| Doge `neutralS` Such Wow | 12/1/25 | 60 | mid | 22/16 | 20/20 | 10 | projectile khung 13, box 8,22,44,24, speed 600, range null |
| Doge `forwardS` Much Zoom | 8/14/20 | 80 | mid | 22/10 | 20/10 | 10 | hitbox 9–22: 0,10,30,44; dash 9–22, dx 16000, dừng khi chạm |
| Doge `upS` To The Moon | 3/10/30 | 110, ngã | mid | 0/16 | 0/20 | 10 | hitbox 4–13: -10,20,44,70; invuln 1–5; dash 4–13, dx 2000, dy 9000 |
| Doge `downS` Bonk | 20/3/14 | 90 | overhead | 24/18 | 10/16 | 10 | hitbox 21–23: 6,20,54,60 |
| Doge `super` Dogecoin Rain | 5/90/20 | 300, ngã | mid | 12/12 | 0/0 | 2 | multiHitField từ 6, dài 90, 12 đòn, cách 7 khung, mỗi đòn 25 |
| Chad `neutralS` Phonk Flex | 16/1/24 | 70 | low | 24/18 | 20/20 | 10 | armor 4–15 (1 đòn); projectile khung 17, box 10,0,40,30, speed 800, range 20000 |
| Chad `forwardS` Average Enjoyer Suplex | 6/2/40 | 150, ngã | unblockable | 0/0 | 0/0 | 0 | commandGrab range 6000, lock 30, recovery 10, grabsHitstun false |
| Chad `upS` Jawline Uppercut | 5/6/35 | 120, ngã | mid | 0/16 | 0/24 | 10 | hitbox 6–11: 0,40,50,90; invuln 1–6 |
| Chad `downS` Sigma Stance | 2/23/20 | 0, ngã | mid | 0/0 | 0/0 | 10 | counter 3–25, damage 100, recovery 12 |
| Chad `super` Gigachad Mode | 5/2/50 | 400, ngã | unblockable | 0/0 | 0/0 | 0 | commandGrab range 8000, lock 0, recovery 10, grabsHitstun true; cinematic 120 khung, 100 sát thương ở khung 30, 60, 90, 120 |

- [ ] **Step 1: Mở rộng `helpers.ts`:** `FightOptions` thêm `meter?: [number, number]` và `rules?: Partial<Rules>`; `fight()` truyền `o.rules` vào `createMatch` và gán nộ giống cách gán máu.
- [ ] **Step 2: Viết test**

```ts
// packages/sim/test/specials.test.ts
import { describe, expect, test } from 'vitest';
import { Btn, characters, isActionable } from '../src/index.ts';
import type { GameState, MoveId } from '../src/index.ts';
import { fight, run, runUntil } from './helpers.ts';
const { LEFT, RIGHT, UP, DOWN, LIGHT, HEAVY, SPECIAL } = Btn;
const touched = (type: 'hit' | 'block') => (s: GameState) => s.events.some((e) => e.type === type);

test.each([
  ['đứng yên', 0, 'neutralS'], ['tới', RIGHT, 'forwardS'], ['lùi', LEFT, 'neutralS'], ['lên', UP, 'upS'], ['xuống', DOWN, 'downS'],
  ['xuống + lùi', DOWN | LEFT, 'downS'], ['lên + tới', UP | RIGHT, 'upS'],
] as const)('hướng %s + Chiêu', (_name, direction, id) => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 1, direction | SPECIAL);
  expect(s.fighters[0].move).toBe(id);
});

test('người đứng bên phải thì "tới" là phím trái', () => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 1, 0, LEFT | SPECIAL);
  expect(s.fighters[1].move).toBe('forwardS');
});

test.each([[RIGHT, 'forwardS'], [UP, 'upS'], [DOWN, 'downS']] as const)('bấm hướng trễ 2 khung vẫn ra chiêu theo hướng', (direction, id) => {
  const late = (frames: number) => {
    const s = fight('doge', 'gigachad', { gap: 400 });
    run(s, frames, SPECIAL); run(s, 1, SPECIAL | direction);
    return s.fighters[0].move;
  };
  expect([late(1), late(2), late(3)]).toEqual([id, id, 'neutralS']);
});

test('bấm W trước rồi mới bấm Chiêu vẫn ra chiêu lên; trên không thì không', () => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 3, UP); run(s, 1, SPECIAL);
  expect(s.fighters[0].move).toBe('upS');
  const air = fight('doge', 'gigachad', { gap: 400 });
  run(air, 10, UP); run(air, 1, UP | SPECIAL);
  expect([air.fighters[0].action, air.fighters[0].move]).toEqual(['jump', null]);
});

describe('tuyệt chiêu', () => {
  const ready = () => fight('doge', 'gigachad', { gap: 400, meter: [1000, 0] });
  test('Mạnh và Chiêu lệch nhau 2 khung vẫn ra, 3 khung thì không', () => {
    const order = (first: number, wait: number) => { const s = ready(); run(s, wait, first); run(s, 1, HEAVY | SPECIAL); run(s, 1); return s.fighters[0].move; };
    expect([order(HEAVY, 0), order(HEAVY, 2), order(SPECIAL, 2), order(HEAVY, 3)]).toEqual(['super', 'super', 'super', 'standH']);
  });
  test('tiêu hết nộ, dừng hình 30 khung, đồng hồ đứng yên', () => {
    const s = ready();
    const events = run(s, 1, HEAVY | SPECIAL);
    expect(events.map((e) => e.type)).toEqual(['moveStart', 'superFreeze']);
    const { timer, x } = { timer: s.timer, x: s.fighters[1].x };
    run(s, 30, 0, LEFT);
    expect([s.timer, s.fighters[1].x, s.fighters[0].actionFrame, s.fighters[0].meter]).toEqual([timer, x, 1, 0]);
    run(s, 1, 0, LEFT);
    expect([s.fighters[1].x, s.fighters[0].actionFrame]).toEqual([x - 200, 2]);
  });
  test('thiếu nộ thì ra chiêu thường', () => {
    const s = fight('doge', 'gigachad', { gap: 400, meter: [999, 0] });
    run(s, 1, HEAVY | SPECIAL);
    expect(s.fighters[0].move).toBe('neutralS');
  });
});

describe('huỷ đòn', () => {
  const after = (first: number, then: number, type: 'hit' | 'block', meter = 0) => {
    const s = fight('gigachad', 'gigachad', { gap: 40, meter: [meter, 0] });
    const guard = type === 'block' ? RIGHT : 0;
    run(s, 1, first, guard); runUntil(s, touched(type), 0, guard);
    run(s, 1, then, guard); run(s, 12, 0, guard);
    return s.fighters[0].move;
  };
  test('đòn thường trúng hoặc bị đỡ đều huỷ được sang chiêu', () => {
    expect([after(HEAVY, UP | SPECIAL, 'hit'), after(HEAVY, UP | SPECIAL, 'block'), after(LIGHT, UP | SPECIAL, 'hit')]).toEqual(['upS', 'upS', 'upS']);
  });
  test('đánh trượt thì không huỷ được', () => {
    const s = fight('gigachad', 'gigachad', { gap: 400 });
    run(s, 12, HEAVY); run(s, 1, UP | SPECIAL); run(s, 2);
    expect(s.fighters[0].move).toBe('standH');
  });
  test('chiêu trúng thì nối được tuyệt chiêu, bị đỡ thì không', () => {
    expect([after(UP | SPECIAL, HEAVY | SPECIAL, 'hit', 1000), after(UP | SPECIAL, HEAVY | SPECIAL, 'block', 1000)]).toEqual(['super', 'upS']);
  });
});

test('đỡ chiêu mất 10% sát thương và có thể bị hạ gục', () => {
  const blockBonk = (hp: number) => { const s = fight('doge', 'gigachad', { gap: 40, hp: [900, hp] }); run(s, 1, DOWN | SPECIAL, RIGHT); run(s, 40, 0, RIGHT); return s; };
  expect(blockBonk(1100).fighters[1].hp).toBe(1091);
  expect(blockBonk(9).phase).toBe('roundEnd');
});

test.each([
  ['doge', 'neutralS', 0, 38], ['doge', 'forwardS', RIGHT, 42], ['doge', 'upS', UP, 43], ['doge', 'downS', DOWN, 37],
  ['gigachad', 'neutralS', 0, 41], ['gigachad', 'forwardS', RIGHT, 48], ['gigachad', 'upS', UP, 46], ['gigachad', 'downS', DOWN, 45],
] as const)('%s %s đánh trượt dài đúng tổng số khung', (who, id, direction, total) => {
  const s = fight(who, 'doge', { gap: 500 });
  run(s, 1, direction | SPECIAL);
  expect(s.fighters[0].move).toBe(id);
  expect(runUntil(s, (q) => isActionable(q.fighters[0]))).toBe(total);
});

test('hai nhân vật đủ 11 đòn, hitbox nằm đúng trong khung active', () => {
  for (const c of Object.values(characters)) {
    expect(Object.keys(c.moves)).toHaveLength(11);
    for (const id of Object.keys(c.moves) as MoveId[]) for (const w of c.moves[id].hitboxes)
      expect([id, w.from > c.moves[id].startup, w.to <= c.moves[id].startup + c.moves[id].active]).toEqual([id, true, true]);
  }
});
```

- [ ] **Step 3: Chạy, phải trượt.** Run: `npx vitest run packages/sim/test/specials.test.ts`. Expected: FAIL.
- [ ] **Step 4: Viết phần thêm theo Interfaces, luật chốt và bảng dữ liệu.**
- [ ] **Step 5: Chạy toàn bộ sim.** Run: `npm run check`. Expected: PASS, kể cả mọi test của giai đoạn 1.
- [ ] **Step 6: Commit.** `git add packages/sim && git commit -m "feat(sim): special moves, meter, supers and lenient input"`

---

### Task 2: Đạn và cú lướt

**Files:** Modify `packages/sim/src/behaviors/{projectile,dash}.ts`. Test `packages/sim/test/projectile.test.ts`.

**Interfaces:** chữ ký ở bảng hàm rỗng của Task 1. Consumes `worldRect`, `overlaps`, `hurtRect`, `findBehavior`, `emit`.

**Luật chốt:**
- `stepProjectiles` theo thứ tự: đạn cũ bay tiếp → sinh đạn mới ở khung `frame` (tại `x` của người bắn, không bay ngay khung đó) → bỏ đạn ra khỏi màn hình (0 đến 64000) hoặc quá `range` → hai đạn khác chủ chạm nhau thì cùng biến mất, phát `projectileClash`.
- Đạn trúng: người bắn không bị khựng `contact` (không huỷ đòn theo đạn), và sát tường không đẩy ngược người bắn.
- `dashStep`: khung thứ `k` trong `n` khung đi `trunc(d * k / n) - trunc(d * (k - 1) / n)`, nên tổng luôn đúng bằng `d`. Trong lúc lướt không có trọng lực; hết lướt mà còn ở trên không thì rơi bình thường.
- `stopDashOnContact`: chỉ khi `stopOnContact`; đặt `actionFrame = startup + active`, khung sau là khung recovery đầu tiên.

- [ ] **Step 1: Viết test**

```ts
// packages/sim/test/projectile.test.ts
import { expect, test } from 'vitest';
import { Btn, projectileRect } from '../src/index.ts';
import type { GameState } from '../src/index.ts';
import { advantage, fight, run, runUntil } from './helpers.ts';
const { LEFT, RIGHT, UP, DOWN, SPECIAL } = Btn;
const types = (events: { type: string }[]) => events.map((e) => e.type);
const touched = (type: string) => (s: GameState) => s.events.some((e) => e.type === type);

test('Such Wow: ra ở khung 13, bay 6 px mỗi khung, gây 60', () => {
  const s = fight('doge', 'gigachad', { gap: 300 });
  run(s, 1, SPECIAL);
  expect(1 + runUntil(s, touched('projectileSpawn'))).toBe(13);
  const before = projectileRect(s, s.projectiles[0]!);
  run(s, 10);
  const after = projectileRect(s, s.projectiles[0]!);
  expect([after.left - before.left, before.bottom, before.top]).toEqual([6000, 2200, 4600]);
  run(s, 60);
  expect([s.fighters[1].hp, s.projectiles.length]).toEqual([1040, 0]);
});

test('còn chữ WOW trên màn hình thì không bắn thêm được', () => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 1, SPECIAL); run(s, 39); run(s, 1, SPECIAL);
  expect([s.projectiles.length, s.fighters[0].move]).toEqual([1, null]);
});

test('hai viên đạn chạm nhau thì cùng biến mất', () => {
  for (const foe of ['doge', 'gigachad'] as const) {
    const s = fight('doge', foe, { gap: 200 });
    run(s, 1, SPECIAL, SPECIAL);
    expect(types(run(s, 40))).toContain('projectileClash');
    expect([s.projectiles.length, s.fighters[0].hp]).toEqual([0, 900]);
  }
});

test('nhảy qua được đạn', () => {
  const s = fight('doge', 'gigachad', { gap: 200 });
  run(s, 1, SPECIAL); run(s, 14);
  run(s, 5, 0, UP); run(s, 60);
  expect(s.fighters[1].hp).toBe(1100);
});

test('Phonk Flex: đòn thấp, tan sau 200 px', () => {
  const guard = (held: number) => { const s = fight('gigachad', 'doge', { gap: 120 }); run(s, 1, SPECIAL, held); return types(run(s, 40, 0, held)).find((t) => t === 'hit' || t === 'block'); };
  expect([guard(RIGHT), guard(RIGHT | DOWN)]).toEqual(['hit', 'block']);
  const s = fight('gigachad', 'doge', { gap: 400 });
  run(s, 1, SPECIAL); runUntil(s, touched('projectileSpawn'));
  expect(runUntil(s, (q) => q.projectiles.length === 0)).toBe(26); // 25 khung x 8 px
  expect(s.fighters[1].hp).toBe(900);
});

test('Much Zoom: đi đúng 160 px; trúng +2, bị đỡ -10', () => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  const x = s.fighters[0].x;
  run(s, 1, RIGHT | SPECIAL); run(s, 60);
  expect(s.fighters[0].x - x).toBe(16000);
  for (const [type, held, expected] of [['hit', 0, 2], ['block', RIGHT, -10]] as const) {
    const g = fight('doge', 'gigachad', { gap: 120 });
    run(g, 1, RIGHT | SPECIAL, held); runUntil(g, touched(type), 0, held);
    expect(advantage(g, 0, held)).toBe(expected);
  }
});

test('To The Moon: bay cao 90 px, trúng thì đối thủ ngã', () => {
  const s = fight('doge', 'gigachad', { gap: 400 });
  run(s, 1, UP | SPECIAL);
  let top = 0;
  for (let i = 0; i < 42; i++) { run(s, 1); top = Math.max(top, s.fighters[0].y); }
  expect(top).toBe(9000);
  const g = fight('doge', 'gigachad', { gap: 40 });
  run(g, 1, UP | SPECIAL); run(g, 15);
  expect([g.fighters[1].hp, g.fighters[1].action]).toEqual([990, 'falling']);
});

test('To The Moon đánh bật đối thủ nhảy vào mà không mất máu', () => {
  const s = fight('doge', 'gigachad', { gap: 110 });
  run(s, 5, 0, UP | LEFT); run(s, 18, 0, LEFT);
  run(s, 1, UP | SPECIAL, Btn.HEAVY); run(s, 25);
  expect([s.fighters[0].hp, s.fighters[1].hp]).toEqual([900, 990]);
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run packages/sim/test/projectile.test.ts`. Expected: FAIL.
- [ ] **Step 3: Viết hai file.**
- [ ] **Step 4: Chạy lại.** Expected: PASS.
- [ ] **Step 5: Commit** (người điều phối): `feat(sim): projectiles and dash moves`

---

### Task 3: Bất tử, giáp và phản đòn

**Files:** Modify `packages/sim/src/behaviors/defense.ts`. Test `packages/sim/test/defense.test.ts`.

**Interfaces:** chữ ký ở bảng hàm rỗng của Task 1. Consumes `dealDamage` (chế độ `'raw'`), `knockDown`, `findBehavior`, `emit`.

**Luật chốt:**
- Giáp: mất đủ máu, không bị ngắt đòn, `armorUsed` tăng 1; hết lượt thì trúng như thường. Giáp và phản đòn không chặn được đòn túm.
- Phản đòn chỉ bắt đòn cận chiến (`melee`). Người có thế không mất máu; người đánh mất 100 máu (không giảm theo combo) và ngã ra xa. Người có thế nhảy tới khung `to + 1`, rồi cử động được sau 12 khung.

- [ ] **Step 1: Viết test**

```ts
// packages/sim/test/defense.test.ts
import { expect, test } from 'vitest';
import { Btn } from '../src/index.ts';
import { isInvulnerable } from '../src/behaviors/defense.ts';
import { fight, run } from './helpers.ts';
const { LEFT, UP, DOWN, HEAVY, SPECIAL } = Btn;
const types = (events: { type: string }[]) => events.map((e) => e.type);

test.each([['doge', 5], ['gigachad', 6]] as const)('%s: chiêu lên bất tử từ khung 1 đến khung %i', (who, last) => {
  const s = fight(who, 'doge', { gap: 400 });
  run(s, 1, UP | SPECIAL);
  const frames: number[] = [];
  for (let f = 1; f <= 12; f++) { if (isInvulnerable(s.fighters[0])) frames.push(f); run(s, 1); }
  expect(frames).toEqual(Array.from({ length: last }, (_, i) => i + 1));
});

test('Phonk Flex chịu một chữ WOW, mất 60 máu nhưng sóng vẫn ra', () => {
  const s = fight('gigachad', 'doge', { gap: 120 });
  run(s, 1, 0, SPECIAL); run(s, 14); run(s, 1, SPECIAL);
  const events = types(run(s, 60));
  expect(events).toEqual(expect.arrayContaining(['armor', 'projectileSpawn']));
  expect(s.fighters[0].hp).toBe(1040);
});

test('giáp chỉ chịu được một đòn', () => {
  const s = fight('gigachad', 'doge', { gap: 45 });
  run(s, 1, 0, HEAVY); run(s, 3); run(s, 1, SPECIAL);
  s.fighters[0].armorUsed = 1;
  expect(types(run(s, 10))).toContain('hit');
  expect(s.fighters[0].action).toBe('hitstun');
});

test('Sigma Stance bắt đòn cận chiến: không mất máu, trả 100 và làm ngã', () => {
  const s = fight('gigachad', 'doge', { gap: 45 });
  run(s, 1, 0, HEAVY); run(s, 3); run(s, 1, DOWN | SPECIAL);
  expect(types(run(s, 40))).toContain('counter');
  expect(s.fighters.map((f) => f.hp)).toEqual([1100, 800]);
});

test('Sigma Stance bắt được cả đòn nhảy', () => {
  const s = fight('gigachad', 'doge', { gap: 110 });
  run(s, 5, 0, UP | LEFT); run(s, 16, 0, LEFT);
  run(s, 1, DOWN | SPECIAL, HEAVY);
  expect(types(run(s, 40))).toContain('counter');
});

test('Sigma Stance không bắt được chữ WOW', () => {
  const s = fight('gigachad', 'doge', { gap: 150 });
  run(s, 1, 0, SPECIAL); run(s, 18); run(s, 1, DOWN | SPECIAL);
  expect(types(run(s, 40))).toContain('hit');
  expect(s.fighters.map((f) => f.hp)).toEqual([1040, 900]);
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run packages/sim/test/defense.test.ts`. Expected: FAIL.
- [ ] **Step 3: Viết `defense.ts`.**
- [ ] **Step 4: Chạy lại.** Expected: PASS.
- [ ] **Step 5: Commit** (người điều phối): `feat(sim): invulnerability, armor and counter stance`

---

### Task 4: Túm và cảnh Gigachad Mode

**Files:** Modify `packages/sim/src/behaviors/grab.ts`. Test `packages/sim/test/grab.test.ts`.

**Interfaces:** chữ ký ở bảng hàm rỗng của Task 1. Consumes `isInvulnerable` (dùng bản tạm cũng đủ), `dealDamage`, `knockDown`, `findBehavior`, `emit`.

**Luật chốt:**
- Túm được khi đối thủ ở phía trước và khoảng cách hai tâm từ 0 đến `range`, trong các khung active. Không túm được người đang ở trên không, đang nhún nhảy, đang ngã, đang bất tử, đang `blockstun`; đang `hitstun` thì chỉ chiêu có `grabsHitstun`.
- Xét sau đòn đánh, nên trúng cùng khung thì đòn đánh thắng. Hai cú túm trúng cùng khung thì cả hai cùng trượt.
- Trúng: đối thủ thành `grabbed`. Suplex giữ 30 khung (`holdLeft`), rồi gây sát thương và quật ngã. Gigachad Mode mở `cinematic`: mọi thứ khác đứng yên, sát thương theo mốc, hết 120 khung thì quật ngã.
- Máu về 0 giữa cinematic: vẫn chạy hết cảnh rồi mới KO.

- [ ] **Step 1: Viết test**

```ts
// packages/sim/test/grab.test.ts
import { expect, test } from 'vitest';
import { Btn } from '../src/index.ts';
import type { GameState } from '../src/index.ts';
import { fight, run, runUntil } from './helpers.ts';
const { LEFT, RIGHT, UP, DOWN, LIGHT, HEAVY, SPECIAL } = Btn;
const types = (events: { type: string }[]) => events.map((e) => e.type);
const SUPLEX = RIGHT | SPECIAL;

test.each([[60, 750], [61, 900]])('Suplex ở khoảng cách %i px: Doge còn %i máu', (gap, hp) => {
  const s = fight('gigachad', 'doge', { gap });
  run(s, 1, SUPLEX, DOWN | RIGHT); run(s, 60, 0, DOWN | RIGHT); // đỡ ngồi cũng không cản được túm
  expect(s.fighters[1].hp).toBe(hp);
});

test('giữ 30 khung rồi mới quật, đối thủ ngã', () => {
  const s = fight('gigachad', 'doge', { gap: 50 });
  run(s, 1, SUPLEX);
  runUntil(s, (q) => q.events.some((e) => e.type === 'grab'));
  run(s, 29);
  expect([s.fighters[1].action, s.fighters[1].hp]).toEqual(['grabbed', 900]);
  run(s, 1);
  expect([s.fighters[1].action, s.fighters[1].hp]).toEqual(['falling', 750]);
});

test('giữ phím nhảy thì không bị túm', () => {
  const s = fight('gigachad', 'doge', { gap: 50 });
  run(s, 1, SUPLEX, UP); run(s, 60, 0, UP);
  expect(s.fighters[1].hp).toBe(900);
});

test('không túm được người đang khựng vì đỡ', () => {
  const s = fight('gigachad', 'doge', { gap: 40 });
  run(s, 1, LIGHT, RIGHT); runUntil(s, (q) => q.events.some((e) => e.type === 'block'), 0, RIGHT);
  run(s, 1, SUPLEX, RIGHT);
  expect(types(run(s, 14, 0, RIGHT))).not.toContain('grab');
});

test('túm phá được Sigma Stance', () => {
  const s = fight('gigachad', 'gigachad', { gap: 50 });
  run(s, 1, SUPLEX, DOWN | SPECIAL);
  expect(types(run(s, 60))).toContain('grab');
  expect(s.fighters[1].hp).toBe(950);
});

test('cùng khung: đòn đánh thắng túm, hai cú túm thì cùng trượt', () => {
  const s = fight('gigachad', 'doge', { gap: 45 });
  run(s, 1, SUPLEX); run(s, 1, 0); run(s, 1, 0, LIGHT); run(s, 30);
  expect(s.fighters.map((f) => f.hp)).toEqual([1070, 900]);
  const both = fight('gigachad', 'gigachad', { gap: 50 });
  run(both, 1, SUPLEX, LEFT | SPECIAL);
  expect(types(run(both, 60))).not.toContain('grab');
  expect(both.fighters.map((f) => f.hp)).toEqual([1100, 1100]);
});

const mode = (hp = 900, foeInput = 0): GameState => {
  const s = fight('gigachad', 'doge', { gap: 60, meter: [1000, 0], hp: [1100, hp] });
  run(s, 1, HEAVY | SPECIAL); run(s, 35, 0, foeInput); // khung 36: vừa túm được
  return s;
};
test('Gigachad Mode: đúng 400 máu trong 120 khung, đồng hồ đứng yên', () => {
  const s = mode();
  expect(s.cinematic).not.toBeNull();
  const timer = s.timer;
  const events = run(s, 120);
  expect(events.filter((e) => e.type === 'cinematicHit')).toHaveLength(4);
  expect([s.cinematic, s.timer, s.fighters[1].hp, s.fighters[1].action]).toEqual([null, timer, 500, 'falling']);
});
test('nhảy trong lúc dừng hình thì thoát Gigachad Mode', () => {
  const s = mode(900, UP);
  run(s, 60, 0, UP);
  expect(s.fighters[1].hp).toBe(900);
});
test('hết máu giữa cảnh: chạy hết rồi mới KO', () => {
  const s = mode(150);
  run(s, 118);
  expect([s.phase, s.fighters[1].hp]).toEqual(['fight', 0]);
  expect(types(run(s, 3))).toContain('ko');
});
test('Gigachad Mode nối được từ Phonk Flex trúng', () => {
  const s = fight('gigachad', 'doge', { gap: 50, meter: [1000, 0] });
  run(s, 1, HEAVY); runUntil(s, (q) => q.events.some((e) => e.type === 'hit'));
  run(s, 1, HEAVY | SPECIAL);
  expect(types(run(s, 60))).toContain('cinematicStart');
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run packages/sim/test/grab.test.ts`. Expected: FAIL.
- [ ] **Step 3: Viết `grab.ts`.**
- [ ] **Step 4: Chạy lại.** Expected: PASS.
- [ ] **Step 5: Commit** (người điều phối): `feat(sim): command grab and Gigachad Mode cinematic`

---

### Task 5: Mưa Dogecoin

**Files:** Modify `packages/sim/src/behaviors/field.ts`. Test `packages/sim/test/field.test.ts`.

**Interfaces:** chữ ký ở bảng hàm rỗng của Task 1.

**Luật chốt:** trúng khắp màn hình, không cần hitbox. Đòn thứ `n` (từ 0) rơi ở khung `from + n * interval`. Cả 12 đòn tính là **một** đòn khi giảm sát thương combo (`countsAsMove` chỉ đúng với đòn đầu), nên đánh trần đúng 300. Đối thủ đang trên không vẫn ăn tiếp (`juggle`). Chỉ đòn cuối làm ngã. Doge bị đánh thì mưa tắt.

- [ ] **Step 1: Viết test**

```ts
// packages/sim/test/field.test.ts
import { expect, test } from 'vitest';
import { Btn } from '../src/index.ts';
import { fight, run, runUntil } from './helpers.ts';
const { RIGHT, UP, LIGHT, HEAVY, SPECIAL } = Btn;
const SUPER = HEAVY | SPECIAL;
const hits = (events: { type: string }[]) => events.filter((e) => e.type === 'hit').length;

test('đánh trần đúng 12 đòn, 300 máu, đòn cuối làm ngã', () => {
  const s = fight('doge', 'gigachad', { gap: 500, meter: [1000, 0] });
  run(s, 1, SUPER);
  const events = runUntilDown();
  function runUntilDown() { const all = []; while (s.fighters[1].action !== 'falling') all.push(...run(s, 1)); return all; }
  expect([hits(events), s.fighters[1].hp]).toEqual([12, 800]);
});

test('đỡ hết thì mất 24 máu', () => {
  const s = fight('doge', 'gigachad', { gap: 500, meter: [1000, 0] });
  run(s, 1, SUPER, RIGHT); run(s, 200, 0, RIGHT);
  expect(s.fighters[1].hp).toBe(1076);
});

test('đang nhảy vẫn ăn đủ 12 đòn', () => {
  const s = fight('doge', 'gigachad', { gap: 500, meter: [1000, 0] });
  run(s, 10, 0, UP); run(s, 1, SUPER); run(s, 200);
  expect(s.fighters[1].hp).toBe(800);
});

test('Doge bị sóng Phonk đánh trúng thì mưa tắt', () => {
  const s = fight('doge', 'gigachad', { gap: 150, meter: [1000, 0] });
  run(s, 1, 0, SPECIAL); run(s, 18); run(s, 1, SUPER);
  const hitBy = run(s, 200).filter((e) => e.type === 'hit').map((e) => e.fighter);
  expect(hitBy.at(-1)).toBe(1);            // sau khi Doge trúng đòn thì không còn đồng xu nào rơi trúng nữa
  expect(hitBy.length).toBeLessThan(12);
  expect(s.fighters[0].hp).toBe(830);
});

test('combo Nhẹ, Mạnh, Much Zoom, Dogecoin Rain: 15 đòn, 412 máu', () => {
  const s = fight('doge', 'gigachad', { gap: 40, meter: [1000, 0] });
  const hit = () => runUntil(s, (q) => q.events.some((e) => e.type === 'hit'));
  run(s, 1, LIGHT); hit(); run(s, 1, HEAVY); hit(); run(s, 1, RIGHT | SPECIAL); hit(); run(s, 1, SUPER);
  const last = run(s, 260).filter((e) => e.type === 'hit').at(-1);
  expect([last?.value, 1100 - s.fighters[1].hp]).toEqual([15, 412]);
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run packages/sim/test/field.test.ts`. Expected: FAIL. Hai test cuối cần Task 2; nếu chạy song song thì để người điều phối chạy lại sau khi Task 2 xong.
- [ ] **Step 3: Viết `field.ts`.**
- [ ] **Step 4: Chạy lại.** Expected: PASS.
- [ ] **Step 5: Commit** (người điều phối): `feat(sim): Dogecoin Rain`

---

### Task 6: HUD và hiệu ứng tạm

**Files:**
- Create: `apps/web/src/render/{hudModel,effects,hudView}.ts`, `apps/web/src/characters/skins.ts`
- Modify: `apps/web/src/render/FightScene.ts`
- Test: `apps/web/test/hud.test.ts`

**Interfaces:**
- Consumes: `Match`, `VIEW`, `toScreen`, `projectileRect`
- Produces:

```ts
export interface HudView {
  hp: readonly [number, number]; trail: readonly [number, number]; meter: readonly [number, number]; // 0 đến 1
  clock: string; pips: readonly [number, number];
  combo: { side: 0 | 1; hits: number } | null; banner: string | null;
}
export class HudModel { update(s: Readonly<GameState>): HudView } // tính theo s.frame, không theo tốc độ màn hình
export interface Skin { color: number; hitWords: readonly string[]; winQuote: string }
export const skins: Record<CharacterId, Skin>;
export interface EffectSpec { kind: 'spark' | 'shield' | 'word' | 'dust' | 'flash'; x: number; y: number; frames: number; text?: string; shake?: number }
export function effectsFor(e: GameEvent, pair: readonly [Skin, Skin]): EffectSpec[];
export function effectKey(e: GameEvent): string; // `${frame}:${type}:${fighter}:${move ?? '-'}`, giai đoạn 4 dùng để chống phát trùng
```

**Luật chốt:**
- Vệt đỏ sau thanh máu: chờ 30 khung rồi rút 1% mỗi khung tới khi bằng máu thật; máu tăng (hiệp mới) thì theo ngay.
- Combo hiện từ 2 đòn, ở phía người đánh, giữ thêm 45 khung sau khi hết. Luyện tập thì đồng hồ là `∞`. Tối đa 2 chấm hiệp thắng.
- Chữ giữa màn hình: `3 2 1`, `ĐÁNH!`, KO là `TOANG!`, thắng mà còn đầy máu là `CÒN ĐÚNG CÁI NỊT`, cả hai cùng KO là `CÙNG TOANG!`, hết giờ là `HẾT GIỜ`, cuối trận `<TÊN> THẮNG` hoặc `HOÀ`.
- Đòn Mạnh, chiêu và tuyệt chiêu trúng thì bay chữ meme của người đánh, chọn `hitWords[frame % số chữ]` để hai máy hiện giống nhau. Doge: `wow`, `such pain`, `much ouch`, `very hit`, `so toang`. Gigachad: `YES.`, `GIGA`, `SIGMA`, `CẰM`, `QUÁ ĐẲNG CẤP`. Câu thắng: `such win. very fighter. wow.` và `Tôi không thắng. Bạn tự thua.`
- Vẽ tạm: WOW là chữ `WOW` font Comic Sans đổi màu; sóng Phonk là dải xám sát đất; mưa xu là các hình tròn vàng rơi; dừng hình tuyệt chiêu làm tối nền 60%; cinematic chuyển cả cảnh sang trắng đen bằng `cameras.main.filters.internal.addColorMatrix().colorMatrix.grayscale(1)` (Phaser 4, chỉ có ở WebGL; chạy Canvas thì bỏ qua).

- [ ] **Step 1: Viết test**

```ts
// apps/web/test/hud.test.ts
import { expect, test } from 'vitest';
import { createMatch } from '@meme/sim';
import type { GameEvent, GameState } from '@meme/sim';
import { skins } from '../src/characters/skins.ts';
import { effectKey, effectsFor } from '../src/render/effects.ts';
import { HudModel } from '../src/render/hudModel.ts';

const at = (s: GameState, frame: number) => { s.frame = frame; return s; };
const pair = [skins.doge, skins.gigachad] as const;
const event = (e: Partial<GameEvent>): GameEvent => ({ frame: 7, type: 'hit', fighter: 0, move: 'standH', x: 0, y: 0, value: 1, ...e });

test('vệt máu chờ 30 khung rồi rút 1% mỗi khung', () => {
  const s = createMatch('doge', 'gigachad'), hud = new HudModel();
  hud.update(at(s, 1)); s.fighters[0].hp = 450;
  expect(hud.update(at(s, 2))).toMatchObject({ hp: [0.5, 1], trail: [1, 1] });
  expect(hud.update(at(s, 32)).trail[0]).toBeCloseTo(1);
  expect(hud.update(at(s, 52)).trail[0]).toBeCloseTo(0.8);
  expect(hud.update(at(s, 200)).trail[0]).toBeCloseTo(0.5);
  s.fighters[0].hp = 900;
  expect(hud.update(at(s, 201)).trail[0]).toBe(1);
});
test('combo hiện từ 2 đòn ở phía người đánh và còn 45 khung', () => {
  const s = createMatch('doge', 'gigachad'), hud = new HudModel();
  s.fighters[1].comboHits = 1; expect(hud.update(at(s, 1)).combo).toBeNull();
  s.fighters[1].comboHits = 3; expect(hud.update(at(s, 2)).combo).toEqual({ side: 0, hits: 3 });
  s.fighters[1].comboHits = 0; expect(hud.update(at(s, 40)).combo).toEqual({ side: 0, hits: 3 });
  expect(hud.update(at(s, 60)).combo).toBeNull();
});
test('đồng hồ và chữ giữa màn hình', () => {
  const s = createMatch('doge', 'gigachad'), show = (change: Partial<GameState>) => new HudModel().update(Object.assign(s, change));
  expect(show({ phaseFrame: 0 })).toMatchObject({ clock: '99', banner: '3' });
  expect(show({ phaseFrame: 149 }).banner).toBe('1');
  expect(show({ phase: 'fight', phaseFrame: 44, timer: 61 })).toMatchObject({ clock: '2', banner: 'ĐÁNH!' });
  expect(show({ phaseFrame: 45 }).banner).toBeNull();
  expect(show({ phase: 'roundEnd', roundWinner: 0 }).banner).toBe('HẾT GIỜ');
  s.fighters[1].hp = 0; expect(show({}).banner).toBe('CÒN ĐÚNG CÁI NỊT');
  s.fighters[0].hp = 10; expect(show({}).banner).toBe('TOANG!');
  expect(show({ phase: 'matchEnd', winner: 1 }).banner).toBe('GIGACHAD THẮNG');
  expect(show({ rules: { infiniteTime: true, autoRefill: true } }).clock).toBe('∞');
});
test('đòn mạnh bay chữ meme của người đánh, đòn nhẹ thì không', () => {
  expect(effectsFor(event({}), pair).map((x) => x.text).filter(Boolean)).toEqual([skins.doge.hitWords[7 % 5]]);
  expect(effectsFor(event({ move: 'standL' }), pair).some((x) => x.kind === 'word')).toBe(false);
  expect(effectKey(event({}))).toBe('7:hit:0:standH');
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run apps/web/test/hud.test.ts`. Expected: FAIL.
- [ ] **Step 3: Viết `hudModel.ts`, `effects.ts`, `skins.ts` tới khi PASS.**
- [ ] **Step 4: Viết `hudView.ts` (vẽ `HudView`) và nối vào `FightScene`.** Bố cục: thanh máu y=14 cao 12, mỗi bên rộng 270, rút về phía giữa; đồng hồ giữa trên; thanh nộ y=342 cao 6, rộng 160, nhấp nháy khi đầy.
- [ ] **Step 5: Chạy e2e và xem ảnh.** Run: `npm run e2e`. Expected: PASS; ảnh `test-results/fight.png` có đủ HUD.
- [ ] **Step 6: Commit** (người điều phối): `feat(web): HUD, meme hit words and placeholder effects`

---

### Task 7: Menu, chọn nhân vật và kết quả

**Files:**
- Create: `apps/web/src/ui/{app.ts,styles.css}`, `apps/web/src/ui/screens/{title,select,result,pause}.ts`, `apps/web/src/render/gameHost.ts`
- Modify: `apps/web/src/main.ts`, `apps/web/index.html`, `e2e/fight.spec.ts`
- Test: `e2e/menu.spec.ts`

**Interfaces:**
- Consumes: `LocalMatch`, `KeyboardSource`, `P1_KEYS`, `P2_KEYS`, `FightScene`, `characters`, `skins`
- Produces:

```ts
export interface GameHost { play(match: Match): void; pause(on: boolean): void; stop(): void } // bọc Phaser.Game
export interface Screen { readonly el: HTMLElement; onKey?(code: string): void; dispose?(): void }
export class App {
  constructor(root: HTMLElement, host: GameHost);
  show(screen: Screen): void;                       // gỡ màn cũ, gắn màn mới, focus nút đầu tiên
  startMatch(o: { create(): Match; panel?: HTMLElement; onEnd(state: Readonly<GameState>): void; onQuit(): void }): void;
}
export type Mode = 'versus' | 'training';           // giai đoạn 3 thêm 'cpu', giai đoạn 4 thêm 'online'
export function titleScreen(app: App): Screen;
export function selectScreen(app: App, o: { mode: Mode; onDone(p1: CharacterId, p2: CharacterId): void }): Screen;
export function resultScreen(app: App, o: { state: Readonly<GameState>; again(): void; reselect(): void; home(): void }): Screen;
```

**Bố cục:**

```
        MEME FIGHTER                      CHỌN NHÂN VẬT
   [ 2 người 1 máy ]              ┌────────────┐ ┌────────────┐
   [ Luyện tập     ]              │    DOGE    │ │  GIGACHAD  │
                                  │ Nhanh, đánh│ │ Chậm, trâu,│
                                  │ xa, rất wow│ │ cằm vũ khí │
                                  └─P1─────────┘ └─────────P2─┘
```

**Luật chốt:**
- Chỉ hiện chế độ đã làm xong. Mỗi giai đoạn sau thêm nút của mình.
- Chọn nhân vật: P1 dùng `A/D` và `J`, P2 dùng mũi tên và `Numpad1` hoặc `,`; chuột cũng chọn được. Con trỏ P1 bắt đầu ở Doge, P2 ở Gigachad; tới mép thì dừng, không vòng lại. Luyện tập thì P1 chọn lần lượt cả hai. Được chọn trùng nhân vật (P2 đổi sang màu tối hơn).
- Hết trận: chờ 2 giây rồi hiện màn kết quả với câu `winQuote`, ba nút `Đánh lại`, `Chọn lại nhân vật`, `Về màn chính`.
- `Esc` khi đánh offline: dừng trận, hiện `Chơi tiếp` và `Về màn chính`.
- `App.startMatch` bỏ qua lời gọi thứ hai khi trận trước chưa dừng.
- `?debug=1` gắn `window.__meme = { match, skip(n) }`, `skip` chạy ngay `n` tick.
- Nút là thẻ `<button>` thật, có viền khi focus, bấm được bằng `Enter`.

- [ ] **Step 1: Viết test**

```ts
// e2e/menu.spec.ts
import { expect, test } from '@playwright/test';
const meme = 'window.__meme';

test('từ màn chính tới hết trận rồi đánh lại', async ({ page }) => {
  await page.goto('/?debug=1');
  await page.getByRole('button', { name: '2 người 1 máy' }).click();
  await page.keyboard.press('KeyJ');                                   // P1 lấy Doge
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('Comma'); // P2 lấy Gigachad
  await page.waitForFunction(`${meme}?.match`);
  expect(await page.evaluate(`${meme}.match.state.fighters.map(f => f.char)`)).toEqual(['doge', 'gigachad']);
  await page.evaluate(`${meme}.skip(20000)`);                          // không ai đánh: hoà
  await expect(page.getByRole('button', { name: 'Đánh lại' })).toBeVisible({ timeout: 5000 });
  await page.getByRole('button', { name: 'Đánh lại' }).dblclick();     // bấm đúp cũng chỉ mở một trận
  await page.waitForFunction(`${meme}.match.state.phase === 'intro'`);
  expect(await page.locator('canvas').count()).toBe(1);
});
test('Esc dừng trận và về được màn chính', async ({ page }) => {
  await page.goto('/?debug=1');
  await page.getByRole('button', { name: 'Luyện tập' }).click();
  await page.keyboard.press('KeyJ'); await page.keyboard.press('KeyJ');
  await page.waitForFunction(`${meme}?.match`);
  await page.keyboard.press('Escape');
  const frame = await page.evaluate(`${meme}.match.state.frame`);
  await page.waitForTimeout(300);
  expect(await page.evaluate(`${meme}.match.state.frame`)).toBe(frame);
  await page.getByRole('button', { name: 'Về màn chính' }).click();
  await expect(page.getByRole('button', { name: '2 người 1 máy' })).toBeVisible();
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npm run e2e -- menu`. Expected: FAIL, không có nút.
- [ ] **Step 3: Viết các file theo Interfaces và luật chốt.** Trong `e2e/fight.spec.ts`, ngay sau `goto`, thêm bấm nút `2 người 1 máy`, phím `KeyJ` rồi `Comma`.
- [ ] **Step 4: Chạy lại.** Run: `npm run e2e`. Expected: PASS. Chụp màn chính và màn chọn nhân vật, xem chữ có dấu có bị cắt không.
- [ ] **Step 5: Commit** (người điều phối): `feat(web): title, character select, pause and result screens`

---

### Task 8: Luyện tập

**Files:**
- Create: `apps/web/src/training/{dummy,advantageMeter,panel}.ts`
- Modify: `apps/web/src/match/match.ts`, `apps/web/src/ui/screens/title.ts`
- Test: `apps/web/test/training.test.ts`

**Interfaces:**
- Consumes: `InputSource`, `LocalMatch`, `App.startMatch({ panel })`
- Produces:

```ts
// LocalMatch nhận thêm: rules?: Partial<Rules>; afterTick?: (s: Readonly<GameState>) => void
export type DummyMode = 'stand' | 'crouch' | 'jump' | 'guardAll' | 'guardAfterFirst';
export class DummySource implements InputSource { mode: DummyMode; constructor(me: PlayerIndex, mode?: DummyMode) }
export interface Advantage { move: MoveId; kind: 'hit' | 'block'; advantage: number }
export class AdvantageMeter { last: Advantage | null; observe(s: Readonly<GameState>): void } // gọi sau mỗi tick
```

**Luật chốt:**
- `guardAll` đỡ đúng cao/thấp: nhìn `guard` của đòn hoặc viên đạn đối thủ đang ra; `low` thì đỡ ngồi, còn lại đỡ đứng. `guardAfterFirst` đỡ sau khi đã trúng một đòn, trong 60 khung.
- Luật trận: `{ infiniteTime: true, autoRefill: true }`.
- Bảng bên phải canvas: chọn kiểu bù nhìn, tên đòn vừa chạm, `startup / active / recovery`, và `Lời +2` (xanh) hoặc `Thiệt -10` (đỏ). `F1` dùng được cả ở bản build thật.

- [ ] **Step 1: Viết test**

```ts
// apps/web/test/training.test.ts
import { expect, test } from 'vitest';
import { Btn } from '@meme/sim';
import type { CharacterId } from '@meme/sim';
import { LocalMatch } from '../src/match/match.ts';
import { AdvantageMeter } from '../src/training/advantageMeter.ts';
import { DummySource } from '../src/training/dummy.ts';
import type { DummyMode } from '../src/training/dummy.ts';
const { RIGHT, DOWN, LIGHT, HEAVY, SPECIAL } = Btn;

/** Doge tiến sát bù nhìn, bấm `key` một lần, đợi 90 khung. */
function drill(mode: DummyMode, key: number, me: CharacterId = 'doge') {
  let input = 0; const meter = new AdvantageMeter();
  const m = new LocalMatch({ characters: [me, 'gigachad'], sources: [{ read: () => input, dispose() {} }, new DummySource(1, mode)], rules: { infiniteTime: true, autoRefill: true }, afterTick: (s) => meter.observe(s) });
  const go = (n: number, i = 0) => { input = i; for (let k = 0; k < n; k++) m.tick(); };
  go(150); go(120, RIGHT); go(1, key); go(90);
  return { meter, match: m, go };
}

test.each([
  ['guardAll', RIGHT | SPECIAL, 'forwardS', 'block', -10], ['guardAll', DOWN | SPECIAL, 'downS', 'block', 2],
  ['guardAll', DOWN | LIGHT, 'crouchL', 'block', 0], ['stand', HEAVY, 'standH', 'hit', 2], ['crouch', DOWN | SPECIAL, 'downS', 'hit', 8],
] as const)('bù nhìn %s: đo đúng lời/thiệt', (mode, key, move, kind, advantage) => {
  expect(drill(mode, key).meter.last).toEqual({ move, kind, advantage });
});
test('guardAfterFirst: trúng đòn đầu rồi mới đỡ', () => {
  const d = drill('guardAfterFirst', LIGHT);
  expect(d.meter.last?.kind).toBe('hit');
  d.go(30, 0); d.go(1, LIGHT); d.go(40);
  expect(d.meter.last?.kind).toBe('hit'); // quá 60 khung thì thôi đỡ
});
test('máu và nộ tự đầy lại, đồng hồ không chạy, không bao giờ KO', () => {
  const d = drill('stand', HEAVY);
  expect(d.match.state.fighters.map((f) => [f.hp, f.meter])).toEqual([[900, 1000], [1100, 1000]]);
  for (let i = 0; i < 100; i++) { d.go(1, HEAVY); d.go(9, RIGHT); }
  expect([d.match.state.phase, d.match.state.timer]).toEqual(['fight', 5940]);
});
```

- [ ] **Step 2: Chạy, phải trượt.** Run: `npx vitest run apps/web/test/training.test.ts`. Expected: FAIL.
- [ ] **Step 3: Viết `dummy.ts`, `advantageMeter.ts`, mở rộng `LocalMatch`, tới khi PASS.**
- [ ] **Step 4: Viết `panel.ts` và nối nút `Luyện tập`.** Run: `npm run e2e`. Expected: PASS.
- [ ] **Step 5: Commit:** `git add apps/web && git commit -m "feat(web): training mode with dummy and frame advantage"`

---

### Task 9: Cân bằng, test tổng và chơi thử

**Files:**
- Test: `packages/sim/test/balance.test.ts`, `packages/sim/test/fullKit.test.ts`
- Modify: `docs/playtest.md`

- [ ] **Step 1: Viết test cân bằng**

```ts
// packages/sim/test/balance.test.ts
import { expect, test } from 'vitest';
import { Btn, STAGE_LEFT, STAGE_RIGHT, step } from '../src/index.ts';
import { advantage, fight, rng, runUntil, run } from './helpers.ts';
const { RIGHT, UP, DOWN, LIGHT, HEAVY, SPECIAL } = Btn;

// lời khi trúng, lời khi bị đỡ, chạm ở khoảng cách 40 px
test.each([
  ['doge', SPECIAL, -3, -9], ['doge', RIGHT | SPECIAL, 2, -10], ['doge', UP | SPECIAL, null, -23], ['doge', DOWN | SPECIAL, 8, 2],
  ['gigachad', SPECIAL, 0, -6], ['gigachad', UP | SPECIAL, null, -24],
] as const)('%s, phím %i: đúng lời/thiệt', (who, key, onHit, onBlock) => {
  const low = who === 'gigachad' && key === SPECIAL ? DOWN : 0;
  const s = fight(who, 'gigachad', { gap: 40 });
  run(s, 1, key); runUntil(s, (q) => q.events.some((e) => e.type === 'hit'));
  if (onHit === null) expect(s.fighters[1].action).toBe('falling'); else expect(advantage(s, 0)).toBe(onHit);
  const b = fight(who, 'gigachad', { gap: 40 });
  run(b, 1, key, RIGHT | low); runUntil(b, (q) => q.events.some((e) => e.type === 'block'), 0, RIGHT | low);
  expect(advantage(b, 0, RIGHT | low)).toBe(onBlock);
});

test('bấm loạn 14 phút vẫn không có combo quá 6 đòn', { timeout: 30_000 }, () => {
  const keys = [LIGHT, HEAVY, SPECIAL, RIGHT | SPECIAL, UP | SPECIAL, DOWN | SPECIAL, DOWN | LIGHT, DOWN | HEAVY, RIGHT, UP | RIGHT, HEAVY | SPECIAL, LIGHT, HEAVY, 0, RIGHT, RIGHT];
  let longest = 0;
  for (const who of ['doge', 'gigachad'] as const) for (const at of [320, 590]) for (let seed = 1; seed <= 2; seed++) {
    const r = rng(seed * 31 + at), s = fight(who, 'gigachad', { gap: 34, at, rules: { infiniteTime: true, autoRefill: true } });
    for (let i = 0, input = 0; i < 6300; i++) { if (r() % 3 === 0) input = keys[r() % 16]!; step(s, input, 0); longest = Math.max(longest, s.fighters[1].comboMoves); }
  }
  expect(longest).toBeLessThanOrEqual(6);
  expect(longest).toBeGreaterThanOrEqual(3);
});

test('bấm loạn không ai ra khỏi sàn, máu và nộ luôn trong khoảng', () => {
  const r = rng(99), s = fight('doge', 'gigachad', { rules: { infiniteTime: true, autoRefill: true } });
  for (let i = 0, a = 0, b = 0; i < 8000; i++) {
    if (r() % 9 === 0) a = r() & 127;
    if (r() % 9 === 0) b = r() & 127;
    step(s, a, b);
    for (const f of s.fighters) expect(f.x >= STAGE_LEFT && f.x <= STAGE_RIGHT && f.y >= 0 && f.hp >= 1 && f.meter >= 0 && f.meter <= 1000).toBe(true);
  }
});
```

- [ ] **Step 2: Viết test tua lại.** Đây đúng là việc rollback sẽ làm ở giai đoạn 4, nên phải chắc từ bây giờ.

```ts
// packages/sim/test/fullKit.test.ts
import { expect, test } from 'vitest';
import { Btn, cloneState, createMatch, hashState, step } from '../src/index.ts';
import type { CharacterId, GameEventType, GameState } from '../src/index.ts';
import { fight, rng } from './helpers.ts';
import type { FightOptions } from './helpers.ts';
const { LEFT, RIGHT, UP, DOWN, LIGHT, HEAVY, SPECIAL } = Btn;
const SUPER = HEAVY | SPECIAL;
const flip = (i: number) => (i & ~3) | ((i & 1) << 1) | ((i & 2) >> 1);

type Script = [frames: number, p1: number, p2: number][];
const scenes: [name: string, p1: CharacterId, p2: CharacterId, start: FightOptions, script: Script, must: GameEventType][] = [
  ['phản đòn', 'gigachad', 'doge', { gap: 45 }, [[1, 0, HEAVY], [3, 0, 0], [1, DOWN | SPECIAL, 0]], 'counter'],
  ['giáp', 'gigachad', 'doge', { gap: 120 }, [[1, 0, SPECIAL], [14, 0, 0], [1, SPECIAL, 0]], 'armor'],
  ['túm', 'gigachad', 'doge', { gap: 50 }, [[1, RIGHT | SPECIAL, 0]], 'grab'],
  ['hai bên cùng túm', 'gigachad', 'gigachad', { gap: 50 }, [[1, RIGHT | SPECIAL, LEFT | SPECIAL]], 'moveStart'],
  ['Gigachad Mode', 'gigachad', 'doge', { gap: 60, meter: [1000, 0] }, [[1, SUPER, 0]], 'cinematicEnd'],
  ['mưa Dogecoin', 'doge', 'gigachad', { gap: 300, meter: [1000, 0] }, [[1, SUPER, 0]], 'hit'],
  ['đạn chạm đạn', 'doge', 'gigachad', { gap: 200 }, [[1, SPECIAL, SPECIAL]], 'projectileClash'],
  ['cùng ra tuyệt chiêu', 'doge', 'gigachad', { gap: 60, meter: [1000, 1000] }, [[1, SUPER, SUPER]], 'superFreeze'],
];
test.each(scenes)('%s: tua lại 8 khung ở mọi thời điểm đều ra như cũ', (_name, p1, p2, start, script, must) => {
  const s = fight(p1, p2, start);
  const past: { copy: GameState; input: readonly [number, number] }[] = [], seen = new Set<string>();
  for (const [frames, a, b] of [...script, [220, 0, 0]] as Script) for (let i = 0; i < frames; i++) {
    past.push({ copy: cloneState(s), input: [a, b] });
    if (past.length > 8) past.shift();
    step(s, a, b);
    for (const e of s.events) seen.add(e.type);
    const again = cloneState(past[0]!.copy);
    for (const p of past) step(again, ...p.input);
    expect(hashState(again), `khung ${s.frame}`).toBe(hashState(s));
  }
  expect([...seen]).toContain(must);
});

test('hai bên bấm đối xứng thì trận đối xứng, với đủ 22 đòn', () => {
  const KEYS = [0, RIGHT, RIGHT, RIGHT, LEFT, UP | RIGHT, DOWN, LIGHT, HEAVY, DOWN | HEAVY, SPECIAL, RIGHT | SPECIAL, UP | SPECIAL, DOWN | SPECIAL, SUPER, DOWN | LIGHT];
  const started = new Set<string>();
  for (const c of ['doge', 'gigachad'] as const) for (let seed = 1; seed <= 4; seed++) {
    const s = createMatch(c, c, { infiniteTime: true, autoRefill: true }), r = rng(seed * 977);
    for (let i = 0, a = 0; i < 4000; i++) {
      if (r() % 8 === 0) a = KEYS[r() % 16]!;
      step(s, a, flip(a));
      for (const e of s.events) if (e.type === 'moveStart') started.add(`${c} ${e.move}`);
      const [p, q] = s.fighters.map((f, k) => [k === 0 ? f.x : 64000 - f.x, f.y, f.hp, f.meter, f.action]);
      expect(p, `${c}, seed ${seed}, khung ${i}`).toEqual(q);
    }
  }
  expect(started.size).toBe(22);
});
```

- [ ] **Step 3: Chạy tất cả.** Run: `npm run check && npm run e2e`. Expected: PASS. Tua lại trượt nghĩa là `cloneState` còn dùng chung object. Đối xứng trượt nghĩa là một hành vi xử lý P1 trước P2.
- [ ] **Step 4: Commit:** `test(sim): move balance, combo limit and full-kit replay`
- [ ] **Step 5: Mời chủ dự án chơi thử với bạn.** Hỏi: chiêu nào khó ra; Doge bắn WOW liên tục có bực không; Suplex có thoát được không; chữ meme nào chưa đủ buồn cười. Sửa số trong `characters/*.ts` và chữ trong `skins.ts` theo góp ý, chạy lại `npm run check`; số nào đổi thì sửa bảng trong test cùng commit.

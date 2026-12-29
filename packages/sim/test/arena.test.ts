import { describe, expect, test } from 'vitest';
import { ARENAS, Btn, arenaIds, beltAt, cloneState, hashState, hazardsAt, step } from '../src/index.ts';
import type { ArenaId, GameState } from '../src/index.ts';
import { fight, rng, run } from './helpers.ts';

const at = (arena: ArenaId | null, gap = 300) => fight('doge', 'doge', { gap, rules: { arena, infiniteTime: true } });
const flip = (a: number) => (a & Btn.RIGHT ? (a & ~Btn.RIGHT) | Btn.LEFT : a & Btn.LEFT ? (a & ~Btn.LEFT) | Btn.RIGHT : a);
/** đẩy đồng hồ của sân tới ngay trước khung `t` */
const wind = (s: GameState, t: number) => void (s.arenaClock = t);

test('mỗi sân một luật khác nhau', () => {
  expect(arenaIds).toHaveLength(6);
  expect(new Set(arenaIds.map((id) => Object.keys(ARENAS[id]).sort().join())).size).toBe(6);
});
test('sân ngập nước: chạy và lướt chậm còn 66%, nhảy như thường', () => {
  const far = (arena: ArenaId | null, key: number, n: number) => {
    const s = at(arena);
    const x = s.fighters[0].x;
    run(s, n, key);
    return s.fighters[0].x - x;
  };
  expect(far('flood', Btn.LEFT, 30) / far(null, Btn.LEFT, 30)).toBeCloseTo(0.66, 1);
  expect(far('flood', Btn.DASH, 8) / far(null, Btn.DASH, 8)).toBeCloseTo(0.66, 1);
  const top = (arena: ArenaId | null) => {
    const s = at(arena);
    run(s, 1, Btn.JUMP);
    return Math.max(...Array.from({ length: 60 }, () => (run(s, 1), s.fighters[0].y)));
  };
  expect(top('flood')).toBe(top(null));
  expect(top('launchpad')).toBeGreaterThan(top(null) * 1.35);
});
test('sàn băng: thả phím vẫn trượt, đổi chiều phải mất đà, trượt mãi cũng dừng', () => {
  const s = at('rink', 500);
  const f = s.fighters[0];
  run(s, 60, Btn.RIGHT);
  const x = f.x;
  expect(f.vx).toBeGreaterThan(300);
  run(s, 1);
  run(s, 60);
  expect([f.x - x > 3000, f.vx]).toEqual([true, 0]);
  run(s, 40, Btn.RIGHT);
  run(s, 3, Btn.LEFT);
  expect(f.vx).toBeGreaterThan(0); // bấm ngược lại rồi mà vẫn còn trôi tới
});
test('máy chạy bộ: kéo người đứng yên, nghỉ một nhịp rồi đổi chiều; người đang ra đòn thì không bị kéo', () => {
  const s = at('gym', 200);
  const { every, rest } = ARENAS.gym.belt;
  const seen = new Set<number>();
  for (let i = 0; i < 2 * (every + rest); i++) {
    const x = s.fighters[0].x;
    run(s, 1);
    const d = Math.sign(s.fighters[0].x - x);
    if (d) expect(d).toBe(beltAt(s));
    seen.add(beltAt(s));
  }
  expect([...seen].sort()).toEqual([-1, 0, 1]);
});
test('nhà cháy: mất máu dần, không bao giờ chết vì sân, không tính là đã trúng đòn', () => {
  const s = at('fine');
  s.fighters[0].x = 32000;
  const hp = s.fighters[0].hp;
  run(s, 200);
  expect(hp - s.fighters[0].hp).toBe(5);
  expect(s.fighters[0].hurt).toBe(false);
  s.fighters[0].hp = 61;
  run(s, 200);
  expect(s.fighters[0].hp).toBe(60);
});
describe.each(['alley', 'fine'] as const)('%s: đòn của sân', (id) => {
  const h = ARENAS[id].hazard;
  /** đứng chờ ở chỗ lửa phụt; xe thì đứng đâu cũng gặp */
  const wait = (key: number, hp?: number) => {
    const s = at(id, 400);
    wind(s, h.first - 1);
    const warn = run(s, 1).filter((e) => e.type === 'hazardWarn');
    expect(warn).toHaveLength(1);
    const spots = hazardsAt(s);
    if (id === 'fine') [s.fighters[0].x, s.fighters[1].x] = [Math.min(...spots.map((p) => p.x)), Math.max(...spots.map((p) => p.x))];
    if (hp) for (const f of s.fighters) f.hp = hp;
    const before = s.fighters.map((f) => f.hp);
    const ev = run(s, h.warn + h.life + 2, key, key);
    return { s, ev, lost: s.fighters.map((f, i) => before[i]! - f.hp) };
  };
  test('báo trước rồi mới trúng, mỗi người một lần, ngã ra', () => {
    const { ev, lost } = wait(0);
    expect(ev.filter((e) => e.type === 'hazardHit').map((e) => e.fighter).sort()).toEqual([0, 1]);
    for (const n of lost) expect(n).toBeGreaterThanOrEqual(h.damage);
    expect(ev.filter((e) => e.type === 'knockdown').length).toBe(2);
  });
  test('giữ S thì đỡ được', () => {
    const { ev } = wait(Btn.DOWN);
    expect([ev.filter((e) => e.type === 'hazardBlock').length, ev.filter((e) => e.type === 'hazardHit').length]).toEqual([2, 0]);
  });
  test('còn ít máu thì để lại 1 máu, không kết thúc hiệp', () => {
    const { s } = wait(0, 20);
    expect([s.phase, ...s.fighters.map((f) => f.hp)]).toEqual(['fight', 1, 1]);
  });
});
test('nhảy đúng lúc thì xe máy chạy qua dưới chân', () => {
  const s = at('alley', 400);
  const h = ARENAS.alley.hazard;
  wind(s, h.first - 1);
  let hit = 0;
  for (let i = 0; i < h.warn + h.life; i++) {
    const [p] = hazardsAt(s);
    const near = (k: 0 | 1) => (p?.live && Math.abs(p.x - s.fighters[k].x) < 16000 && s.fighters[k].y === 0 ? Btn.JUMP : 0);
    step(s, near(0), near(1));
    hit += s.events.filter((e) => e.type === 'hazardHit').length;
  }
  expect(hit).toBe(0);
});
test.each(arenaIds)('%s: hiệp mới thì đồng hồ của sân chạy lại từ đầu; tua lại 8 khung vẫn ra như cũ', (arena) => {
  const s = fight('gigachad', 'locksmith', { gap: 200, rules: { arena, autoRefill: true } }),
    r = rng(77);
  const keys = [0, Btn.LEFT, Btn.RIGHT, Btn.JUMP, Btn.DASH, Btn.ATTACK, Btn.SKILL, Btn.DOWN, Btn.UP | Btn.SKILL, Btn.JUMP | Btn.RIGHT];
  let old = cloneState(s),
    log: [number, number][] = [];
  for (let i = 0; i < 2500; i++) {
    if (i % 8 === 0) {
      old = cloneState(s);
      log = [];
    }
    const k: [number, number] = [keys[r() % keys.length]!, keys[r() % keys.length]!];
    log.push(k);
    step(s, ...k);
    if (i % 8 === 7) {
      for (const x of log) step(old, ...x);
      expect(hashState(old)).toBe(hashState(s));
    }
  }
  s.rules.autoRefill = false; // đang rảnh tay thì tự hồi máu, sẽ không chết được
  s.fighters[0].hp = 0;
  for (let i = 0; i < 900 && !(s.phase === 'fight' && s.round > 1); i++) step(s, 0, 0);
  expect([s.round > 1, s.arenaClock]).toEqual([true, 0]);
});
test.each(['gym', 'launchpad', 'rink', 'flood'] as const)('%s: hai người bấm đối xứng vẫn đối xứng (trừ sàn tự chạy)', (arena) => {
  const s = at(arena, 200),
    r = rng(5);
  if (arena === 'gym') return expect(beltAt(s)).toBe(0);
  const keys = [0, Btn.LEFT, Btn.RIGHT, Btn.JUMP, Btn.DASH, Btn.ATTACK, Btn.SKILL, Btn.DOWN];
  for (let i = 0; i < 2000; i++) {
    const a = keys[r() % keys.length]!;
    step(s, a, flip(a));
    const [p, q] = s.fighters.map((f, k) => [k ? 64000 - f.x : f.x, f.y, f.hp, f.action]);
    expect(p, `khung ${i}`).toEqual(q);
  }
});

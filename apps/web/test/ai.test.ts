// apps/web/test/ai.test.ts
import { expect, test } from 'vitest';
import { Btn, METER_BAR, METER_MAX, characterIds, forms, cloneState, createMatch, hashState, step } from '@meme/sim';
import type { CharacterId } from '@meme/sim';
import { fight } from '../../../packages/sim/test/helpers.ts';
import { createAi } from '../src/ai/ai.ts';
import { PAIRS, ai, beginner, drill, masher, play } from './bots.ts';
import type { Player } from './bots.ts';
const LEVELS = ['easy', 'normal', 'hard'] as const;
const LOCK_PAIRS = [
  ['locksmith', 'doge'],
  ['gigachad', 'locksmith'],
  ['locksmith', 'locksmith'],
] as const;

test.each(LEVELS)('%s: chỉ đọc state, cùng seed bấm y hệt, khác seed thì khác', { timeout: 30_000 }, (level) => {
  const record = (seed: number) => {
    const s = createMatch('doge', 'gigachad'),
      a = createAi({ level, seed, me: 0 }),
      b = createAi({ level, seed: seed + 1, me: 1 }),
      keys: number[] = [];
    while (s.phase !== 'matchEnd') {
      const before = hashState(s),
        x = a.read(s),
        y = b.read(s);
      expect(a.read(s)).toBe(x);
      expect(hashState(s)).toBe(before);
      keys.push(x, y);
      step(s, x, y);
    }
    return keys;
  };
  const first = record(5);
  expect(record(5)).toEqual(first);
  expect(record(6)).not.toEqual(first);
});
test.each([
  ['easy', 30],
  ['normal', 15],
  ['hard', 8],
] as const)('%s không phản ứng trước %i khung', (level, delay) => {
  let earliest = 999; // hai thế giới giống hệt, một bên đối thủ bấm nút ở khung T
  for (const [foe, me] of PAIRS)
    for (const key of [Btn.SKILL, Btn.UP | Btn.SKILL, Btn.RIGHT | Btn.SKILL, Btn.RIGHT])
      for (let seed = 1; seed <= 10; seed++) {
        const a = fight(foe, me, { gap: 380 }),
          b = cloneState(a),
          x = createAi({ level, seed, me: 1 }),
          y = createAi({ level, seed, me: 1 }),
          T = 60 + (seed % 7);
        for (let i = 0; i < T + 90; i++) {
          const p = x.read(a),
            q = y.read(b);
          if (p !== q) {
            earliest = Math.min(earliest, i - T);
            break;
          }
          step(a, 0, p);
          step(b, i === T ? key : 0, q);
          if (
            [...a.events, ...b.events].some(
              (e) => i >= T && ['hit', 'block', 'grab', 'armor', 'counter', 'projectileClash'].includes(e.type),
            )
          )
            break; // chạm vào mình hay đạn của mình thì được biết ngay
        }
      }
  expect(earliest).toBeGreaterThan(delay);
  expect(earliest).toBeLessThan(200);
});
test.each([
  ['easy', 6, 29, 0, 20],
  ['normal', 30, 60, 12, 50],
  ['hard', 58, 95, 48, 95],
] as const)('%s: đỡ %i đến %i%, chống nhảy vào %i đến %i%', { timeout: 30_000 }, (level, g0, g1, a0, a1) => {
  const { guard, antiAir } = drill(level, 4000);
  expect(guard).toBeGreaterThanOrEqual(g0);
  expect(guard).toBeLessThanOrEqual(g1);
  expect(antiAir).toBeGreaterThanOrEqual(a0);
  expect(antiAir).toBeLessThanOrEqual(a1);
});
test('không đứng đơ, không nép tường, không lặp một đòn', { timeout: 30_000 }, () => {
  const nobody: Player = () => () => 0;
  for (const level of LEVELS)
    for (const foe of [nobody, beginner, masher])
      for (const pair of [...PAIRS, ...LOCK_PAIRS]) {
        let still = 0,
          wall = 0,
          stillMax = 0,
          wallMax = 0;
        const used: Record<string, number> = {};
        play(pair, ai(level), foe, 3, (s) => {
          const [f, o] = s.fighters,
            on = s.phase === 'fight' && !s.freeze && !s.cinematic;
          still = on && (f.action === 'idle' || f.action === 'guard') ? still + 1 : 0;
          stillMax = Math.max(stillMax, still);
          wall = on && Math.min(f.x - 2000, 62000 - f.x) < 4000 && Math.abs(f.x - o.x) > 15000 ? wall + 1 : 0;
          wallMax = Math.max(wallMax, wall);
          for (const e of s.events) if (e.type === 'moveStart' && e.fighter === 0) used[e.move!] = (used[e.move!] ?? 0) + 1;
        });
        const counts = Object.values(used),
          share = Math.max(...counts) / counts.reduce((x, y) => x + y, 0);
        expect(stillMax, `${level} đứng yên`).toBeLessThanOrEqual(150);
        expect(wallMax, `${level} nép tường`).toBeLessThanOrEqual(240);
        if (foe !== nobody) expect(share, `${level} ${pair[0]} lặp đòn`).toBeLessThanOrEqual(0.75);
      }
});
test('Vừa và Khó có dùng tuyệt chiêu trên không, và phần lớn là trúng', { timeout: 60_000 }, () => {
  for (const level of ['normal', 'hard'] as const)
    for (const me of characterIds) {
      let used = 0,
        landed = 0;
      // đánh tới khi đủ 16 lần dùng: Gigachad ít khi dùng, vài trận thì tỉ lệ chỉ là may rủi
      for (let seed = 1; seed <= 72 && used < 16; seed++) {
        let open = false;
        play([me, 'gigachad'], ai(level), ai(level), seed * 7919, (s) => {
          for (const e of s.events) {
            if (e.fighter !== 0 || e.move !== 'airUlt') continue;
            if (e.type === 'moveStart') {
              used++;
              open = true;
            } else if (e.type === 'hit' && open) {
              landed++;
              open = false;
            }
          }
        });
      }
      expect(used, `${level} ${me}`).toBeGreaterThanOrEqual(3);
      expect(landed / used, `${level} ${me}`).toBeGreaterThanOrEqual(0.6);
    }
});
test('Khó dùng đủ bộ chiêu mới, và có tự cho Doge giả nổ', { timeout: 30_000 }, () => {
  for (const me of characterIds) {
    const used = new Set<string>(),
      seen = new Set<string>(),
      moves = ['forwardS', 'upS', 'downS', 'extra', 'support', ...(forms[me] ? ['transform'] : [])],
      events = me === 'doge' ? ['objectBlow'] : me === 'locksmith' ? ['trapShut'] : [];
    // biến hình tốn 3 vạch nên có trận không kịp dùng: xem tối đa 40 trận, thấy đủ thì thôi
    for (let seed = 1; seed <= 40 && !(moves.every((x) => used.has(x)) && events.every((x) => seen.has(x))); seed++)
      play([me, characterIds[seed % 3]!], ai('hard'), ai('hard'), seed * 7919, (s) => {
        for (const e of s.events) {
          if (e.fighter !== 0) continue;
          seen.add(e.type);
          if (e.type === 'moveStart') used.add(e.move!);
        }
      });
    for (const id of moves) expect(used, `${me} ${id}`).toContain(id);
    for (const id of events) expect(seen, me).toContain(id);
  }
});
test('không gian lận: người tàng hình đứng đâu thì máy cũng bấm y như nhau', () => {
  let different = 0;
  for (const me of characterIds)
    for (let seed = 1; seed <= 6; seed++) {
      const a = fight('locksmith', me, { gap: 420, meter: [METER_BAR, 0] }),
        x = createAi({ level: 'hard', seed, me: 1 }),
        y = createAi({ level: 'hard', seed, me: 1 });
      const go = (s: typeof a, input: number, brain: typeof x) => step(s, input, brain.read(s));
      const b = cloneState(a);
      for (let i = 0; i < 60 && !a.fighters[0].stealth; i++) {
        go(a, i === 0 ? Btn.UP | Btn.SUPER : 0, x);
        go(b, i === 0 ? Btn.UP | Btn.SUPER : 0, y);
      }
      if (!a.fighters[0].stealth) continue; // bị đánh trúng trước khi kịp biến mất
      for (let i = 0; i < 70; i++) {
        const p = x.read(a),
          q = y.read(b);
        if (Math.abs(a.fighters[0].x - a.fighters[1].x) < 9000 || Math.abs(b.fighters[0].x - b.fighters[1].x) < 9000) break; // chạm vào nhau thì khác là phải
        if (!a.fighters[0].stealth || !b.fighters[0].stealth) break; // dính đạn nên lộ ra
        if (p !== q) different++;
        step(a, Btn.LEFT, p);
        step(b, Btn.RIGHT, q);
      }
    }
  expect(different).toBe(0);
});
test('Khó không tự đi vào két đặt giữa đường', () => {
  let caught = 0;
  for (const me of characterIds)
    for (let seed = 1; seed <= 12; seed++) {
      const s = fight('locksmith', me, { gap: 260 }),
        brain = createAi({ level: 'hard', seed, me: 1 });
      for (let i = 0; i < 260; i++) {
        const press = brain.read(s);
        step(s, i === 0 ? Btn.DOWN | Btn.SKILL : 0, i < 40 ? 0 : press); // két nằm sẵn đó rồi máy mới được đi
        if (s.events.some((e) => e.type === 'trapShut') && s.fighters[1].action === 'hitstun') caught++; // két của máy bắt người kia thì không tính
      }
    }
  expect(caught).toBeLessThanOrEqual(2); // trên 36 lần
});
test('đủ ba vạch, đối thủ ở xa: Khó biến hình', () => {
  const formOf = (me: CharacterId, seed: number) => {
    const s = fight('doge', me, { gap: 460, meter: [0, METER_MAX] }),
      brain = createAi({ level: 'hard', seed, me: 1 });
    for (let i = 0; i < 260 && !s.fighters[1].form; i++) step(s, 0, brain.read(s));
    return s.fighters[1].form;
  };
  for (const me of characterIds.filter((id) => forms[id])) {
    let turned = 0;
    for (let seed = 1; seed <= 10; seed++) turned += formOf(me, seed);
    expect(turned, me).toBeGreaterThanOrEqual(6);
  }
});

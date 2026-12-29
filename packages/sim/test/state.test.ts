import { expect, test } from 'vitest';
import { Btn, INTRO_FRAMES, cleanInput, cloneState, createMatch, hashState } from '../src/index.ts';
import { HP, fight, run } from './helpers.ts';

test('trận mới có đúng giá trị khởi điểm', () => {
  const s = createMatch('doge', 'gigachad');
  expect(s).toMatchObject({ frame: 0, phase: 'intro', timer: 5940, round: 1, wins: [0, 0], winner: null });
  expect(s.fighters.map((f) => [f.x, f.y, f.facing, f.hp, f.meter])).toEqual([
    [22000, 0, 1, 940, 0],
    [42000, 0, -1, HP.gigachad, 0],
  ]);
});

test('intro dài 150 khung, bỏ qua nút bấm, rồi phát sự kiện fight', () => {
  const s = createMatch('doge', 'gigachad');
  run(s, INTRO_FRAMES - 1, Btn.ATTACK);
  expect(s.phase).toBe('intro');
  expect(run(s, 1, Btn.ATTACK).map((e) => e.type)).toEqual(['fight']);
  run(s, 1, Btn.ATTACK); // giữ nút từ trước cũng tính là đánh, ra đòn ngay khung đầu
  expect([s.phase, s.fighters[0].move, s.timer]).toEqual(['fight', 'j1', 5939]);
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
      if (v && typeof v === 'object') {
        visit(v as Record<string, unknown>);
        continue;
      }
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
  expect(cleanInput(Btn.LEFT | Btn.RIGHT | Btn.ATTACK)).toBe(Btn.ATTACK);
  expect(cleanInput(Btn.UP | Btn.DOWN | Btn.RIGHT)).toBe(Btn.RIGHT);
});

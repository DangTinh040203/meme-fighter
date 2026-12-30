import { describe, expect, test } from 'vitest';
import { Btn, characterIds, characters, forms } from '../src/index.ts';
import type { CharacterId, GameState, MoveId } from '../src/index.ts';
import { fight, run, runUntil } from './helpers.ts';

const everyone = characterIds.flatMap((who) =>
  (forms[who] ? [false, true] : [false]).map((form) => ({ who, form, name: form ? `${who} biến hình` : who })),
);
const start = (who: CharacterId, form: boolean, gap = 42): GameState => {
  const s = fight(who, 'gigachad', { gap });
  if (form) Object.assign(s.fighters[0], { form: 1, formLeft: 5000 });
  return s;
};
const chainOf = (who: CharacterId, form: boolean): readonly MoveId[] =>
  (form ? forms[who]! : characters[who]).chain ?? ['j1', 'j2', 'j3', 'j4'];
/** Khung mà mỗi cú J chạm lần đầu khi cứ giữ J. */
function rhythm(s: GameState, n: number): number[] {
  const at = new Map<string, number>();
  for (let f = 0; f < 260 && at.size < n; f++)
    for (const e of run(s, 1, Btn.ATTACK)) if (e.type === 'hit' && !at.has(e.move!)) at.set(e.move!, f);
  return [...at.values()];
}
describe.each(everyone)('nhịp J của $name', ({ who, form }) => {
  const chain = chainOf(who, form);
  test('giữ J: hai cú cách nhau khoảng một phần ba giây, đủ thấy rõ từng cú', () => {
    const at = rhythm(start(who, form), chain.length);
    expect(at).toHaveLength(chain.length);
    for (let k = 1; k < at.length; k++) {
      expect(at[k]! - at[k - 1]!, `cú ${k + 1}`).toBeGreaterThanOrEqual(19);
      // cú nhiều nhịp (Shooting Cat, Cross Scratch) thì tính cả các nhịp của nó
      expect(at[k]! - at[k - 1]!, `cú ${k + 1}`).toBeLessThanOrEqual(46);
    }
  });
  test('đánh hụt cũng giữ nhịp, không ra tay liên thanh', () => {
    const s = start(who, form, 400),
      at: number[] = [];
    for (let f = 0; f < 120; f++)
      for (const e of run(s, 1, Btn.ATTACK)) if (e.type === 'moveStart' && e.fighter === 0) at.push(f);
    for (let k = 1; k < Math.min(at.length, chain.length); k++)
      expect(at[k]! - at[k - 1]!, `cú ${k + 1}`).toBeGreaterThanOrEqual(15);
  });
  test('bấm J tiếp ngay lúc cú trước vừa chạm rồi thả: vẫn nhớ tới nhịp, không mất nút', () => {
    const s = start(who, form);
    run(s, 1, Btn.ATTACK);
    runUntil(s, (q) => q.events.some((e) => e.type === 'hit'));
    run(s, 2, Btn.ATTACK);
    expect(run(s, 40).some((e) => e.type === 'moveStart' && e.move === chain[1])).toBe(true);
  });
  test('nối sang W + J thì không phải chờ nhịp', () => {
    const s = start(who, form);
    run(s, 1, Btn.ATTACK);
    runUntil(s, (q) => q.events.some((e) => e.type === 'hit'));
    const wait = runUntil(s, (q) => q.fighters[0].move === 'launch', Btn.UP | Btn.ATTACK);
    expect(wait).toBeLessThanOrEqual(characters[who].moves.j1.hitstop + 3);
  });
});

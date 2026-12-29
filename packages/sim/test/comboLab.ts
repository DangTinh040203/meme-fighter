import { Btn, METER_BAR, characters, defOf, isActionable, step, stepKeys, stepReady, strikes } from '../src/index.ts';
import type { CharacterId, Combo, ComboStep, GameState, InputFrame, MoveId } from '../src/index.ts';
import { fight } from './helpers.ts';
/** Chiêu này có làm đau ai không, tính cả vật đặt trên sàn. */
const hurts = (s: GameState, id: MoveId): boolean => {
  const m = defOf(s.fighters[0]).moves[id];
  return strikes(m) || m.behaviors.some((b) => b.type === 'object');
};
const { LEFT, RIGHT, DOWN, BURST } = Btn;
export const landed = (move: string) => (s: GameState) => s.events.some((e) => e.type === 'hit' && e.move === move);
/** Người bị đánh luôn giữ thế đỡ và quay mặt vào, rảnh tay khung nào là đỡ được khung đó. */
export const guard = (s: GameState): InputFrame => DOWN | (s.fighters[0].x < s.fighters[1].x ? LEFT : RIGHT);
export function open(who: CharacterId, foe: CharacterId, c: Combo): GameState {
  const s = fight(who, foe, { gap: c.steps[0] === 'throwJ' ? 36 : 40, at: c.corner ? 600 : 300, meter: [c.bars * METER_BAR, 0] });
  if (c.form) Object.assign(s.fighters[0], { form: 1, formLeft: 720 });
  return s;
}
/** Phím của một bước, giữ thêm hướng về phía đối thủ nếu cần. */
export const keysOf = (s: GameState, x: ComboStep): InputFrame =>
  stepKeys(x).keys | (stepKeys(x).sided ? (s.fighters[1].x >= s.fighters[0].x ? RIGHT : LEFT) : 0);
export interface Result {
  hits: number;
  moves: string[];
  missed: number;
  escaped: boolean;
  percent: number;
}
/** Chạy tới khi đối thủ nằm sàn hoặc thoát. Đòn mở màn trúng người đứng yên, sau đó họ giữ đỡ suốt. */
export function perform(s: GameState, input: (n: number) => InputFrame, escape = 0): Result {
  const v = s.fighters[1],
    hp = v.hp,
    quiet = (id: string) => !hurts(s, id as MoveId),
    moves: string[] = [],
    touched = new Set<number>();
  let hits = 0,
    escaped = false;
  for (let n = 0; n < 700; n++) {
    step(s, input(n), hits === 0 ? 0 : guard(s) | (escape && hits >= escape && n % 2 ? BURST : 0));
    for (const e of s.events) {
      if (e.type === 'moveStart' && e.fighter === 0) moves.push(e.move!);
      if ((e.type === 'hit' || e.type === 'cinematicHit') && e.fighter === 0) {
        hits++;
        touched.add(moves.lastIndexOf(e.move!));
      }
      if (e.type === 'block' || (e.type === 'moveStart' && e.fighter === 1)) escaped = true;
    }
    if (hits > 0 && isActionable(v)) escaped = true;
    if (escaped || v.action === 'knockdown') break;
  }
  return { hits, moves, missed: moves.filter((m) => !quiet(m)).length - touched.size, escaped, percent: (100 * (hp - v.hp)) / characters[v.char].maxHp };
}
const doing = (s: GameState, x: ComboStep): boolean => {
  const f = s.fighters[0];
  if (x === 'jump') return f.action === 'jump';
  return x === 'rush' || x === 'dash' ? f.action === 'dash' : f.move === x || (x === 'dashJ' && f.move === 'j1');
};
/** Bấm từng bước vào khung sớm nhất nối được, trả về lịch bấm và khung mà từng bước bắt đầu ra. */
export function ideal(who: CharacterId, foe: CharacterId, c: Combo): Result & { at: number[]; began: number[] } {
  const s = open(who, foe, c),
    at = [0],
    began: number[] = [];
  const result = perform(s, (n) => {
    if (n === 0) return keysOf(s, c.steps[0]!);
    const next = c.steps[at.length];
    if (began.length < at.length && doing(s, c.steps[at.length - 1]!)) began.push(n);
    if (!next || !stepReady(s, 0, c.steps[at.length - 1]!, next)) return 0;
    at.push(n);
    return keysOf(s, next);
  });
  return { ...result, at, began };
}
/** Bấm theo lịch có sẵn. */
export const play = (s: GameState, c: Combo, at: readonly number[], escape = 0): Result =>
  perform(s, (n) => (at.includes(n) ? keysOf(s, c.steps[at.indexOf(n)]!) : 0), escape);
export const replay = (who: CharacterId, foe: CharacterId, c: Combo, at: readonly number[]): Result =>
  play(open(who, foe, c), c, at);
/** Tên đòn, coi dashJ và j1 là một: áp sát xong bấm J thì ra đòn nào tuỳ khoảng cách. */
export const same = (list: readonly string[]) => list.filter((x) => x !== 'jump' && x !== 'rush' && x !== 'dash').map((x) => (x === 'dashJ' ? 'j1' : x));

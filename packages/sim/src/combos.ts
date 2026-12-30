import { isActionable, landedAll } from './actions.ts';
import { findBehavior } from './behaviors/find.ts';
import { cockyCombos } from './combos/cocky.ts';
import { dogeCombos } from './combos/doge.ts';
import { gigachadCombos } from './combos/gigachad.ts';
import { locksmithCombos } from './combos/locksmith.ts';
import { oiiaCombos } from './combos/oiia.ts';
import { followUpMove, followsUp } from './input.ts';
import { defOf, moveOf, otherPlayer } from './state.ts';
import { Btn } from './types.ts';
import type { CharacterId, GameState, InputFrame, MoveId, PlayerIndex } from './types.ts';
/** Một bước trong combo: một đòn, `jump` = K, `rush` = S + L, `dash` = L. */
export type ComboStep = MoveId | 'jump' | 'rush' | 'dash';
export interface Combo {
  name: string;
  /** số vạch nộ cần có */
  bars: 0 | 1 | 2 | 3;
  /** chỉ nối được khi đối thủ sát tường */
  corner?: boolean;
  /** chỉ đánh được khi đang biến hình */
  form?: boolean;
  /** hiện trong bảng How to play */
  guide?: boolean;
  steps: readonly ComboStep[];
}
/** Combo mẫu của từng nhân vật. Test, máy đánh và bảng hướng dẫn trong game đều dùng chung danh sách này. */
export const COMBOS: Readonly<Record<CharacterId, readonly Combo[]>> = {
  doge: dogeCombos,
  gigachad: gigachadCombos,
  locksmith: locksmithCombos,
  oiia: oiiaCombos,
  cocky: cockyCombos,
};
const KEYS: Readonly<Record<ComboStep, InputFrame>> = {
  j1: Btn.ATTACK,
  j2: Btn.ATTACK,
  j3: Btn.ATTACK,
  j4: Btn.ATTACK,
  j5: Btn.ATTACK,
  dashJ: Btn.ATTACK,
  airJ: Btn.ATTACK,
  airJ2: Btn.ATTACK,
  launch: Btn.UP | Btn.ATTACK,
  sweep: Btn.DOWN | Btn.ATTACK,
  throwJ: Btn.ATTACK,
  extra2: Btn.SKILL,
  neutralS: Btn.SKILL,
  forwardS: Btn.SKILL,
  upS: Btn.UP | Btn.SKILL,
  downS: Btn.DOWN | Btn.SKILL,
  airS: Btn.SKILL,
  ult: Btn.SUPER,
  airUlt: Btn.SUPER,
  super: Btn.DOWN | Btn.SUPER,
  burst: Btn.BURST,
  jump: Btn.JUMP,
  rush: Btn.DOWN | Btn.DASH,
  dash: Btn.DASH,
  extra: Btn.SKILL,
  support: Btn.UP | Btn.SUPER,
  transform: Btn.ATTACK | Btn.JUMP,
};
/** Phím của một bước; `sided` = phải giữ thêm hướng về phía đối thủ. */
export const stepKeys = (step: ComboStep): { keys: InputFrame; sided: boolean } => ({
  keys: KEYS[step],
  sided: step === 'forwardS' || step === 'throwJ',
});
const isNormal = (step: ComboStep): boolean => KEYS[step] === Btn.ATTACK || step === 'launch' || step === 'sweep';
const RUSH_NEAR = 6000;
/** Bước `prev` đã xong phần của nó chưa: đã trúng và huỷ được sang `next`, đã rời đất, đã áp sát. Chỉ nhìn `prev` của chính mình. */
export function stepReady(s: Readonly<GameState>, i: PlayerIndex, prev: ComboStep, next: ComboStep): boolean {
  const f = s.fighters[i];
  const free = isActionable(f);
  if (f.bufButton && !f.bufHeld && moveOf(f) === null) return false; // nút vừa bấm còn chờ ra (khựng hình): đợi đã
  if (prev === 'jump') return f.action === 'jump';
  if (prev === 'rush') return free || (f.action === 'dash' && Math.abs(s.fighters[otherPlayer(i)].x - f.x) <= RUSH_NEAR);
  if (prev === 'dash') return free || f.action === 'dash';
  if (next === 'dash') return free;
  if (f.holdLeft > 0) return false; // còn đang ôm đối thủ
  if (next === 'extra' || next === 'extra2') return followsUp(f) && followUpMove(f) === next;
  const m = moveOf(f);
  if (m?.frees && f.move === prev && f.contact === 'hit' && (next === 'launch' || next === 'jump')) return landedAll(f, m);
  if (m?.freeInAir && f.contact === 'hit') return false; // bay theo đối thủ: hết động tác mới đánh tiếp trên không
  if (f.y > 0 && next !== 'airUlt' && next !== 'jump' && findBehavior(m, 'landing')) return false; // còn đang rơi: chạm đất rồi mới nối đòn mặt đất, bấm sớm quá thì nút bị quên
  const link = defOf(f).moves[prev].kind !== 'light' && prev !== 'dashJ' && isNormal(next); // đòn nặng không huỷ sang đòn thường: chờ hết động tác
  if (link || !m) return free || (f.y > 0 && f.action === 'jump');
  return f.move === prev && f.contact === 'hit' && landedAll(f, m);
}

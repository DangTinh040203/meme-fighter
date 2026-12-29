import { isActionable, landedAll } from './actions.ts';
import { defOf, moveOf, otherPlayer } from './state.ts';
import { Btn } from './types.ts';
import type { CharacterId, GameState, InputFrame, MoveId, PlayerIndex } from './types.ts';
/** Một bước trong combo: một đòn, `jump` = K, `rush` = S + L. */
export type ComboStep = MoveId | 'jump' | 'rush';
export interface Combo {
  name: string;
  /** số vạch nộ cần có */
  bars: 0 | 1 | 2 | 3;
  /** chỉ nối được khi đối thủ sát tường */
  corner?: boolean;
  /** hiện trong bảng How to play */
  guide?: boolean;
  steps: readonly ComboStep[];
}
/** Combo mẫu của từng nhân vật. Test, máy đánh và bảng hướng dẫn trong game đều dùng chung danh sách này. */
export const COMBOS: Readonly<Record<CharacterId, readonly Combo[]>> = {
  doge: [
    { name: 'Bad Dog', bars: 0, guide: true, steps: ['j1', 'j2', 'j3', 'j4', 'neutralS'] },
    { name: 'Air Bud', bars: 0, guide: true, steps: ['j1', 'j2', 'launch', 'jump', 'airJ', 'airJ2', 'airS'] },
    { name: 'Dig Site', bars: 0, guide: true, steps: ['sweep', 'downS', 'rush', 'dashJ', 'j2', 'upS'] },
    { name: 'Gym Membership', bars: 1, guide: true, steps: ['j1', 'j2', 'forwardS', 'rush', 'dashJ', 'j2', 'neutralS', 'ult'] },
    { name: 'Bone Appetit', bars: 1, guide: true, steps: ['j1', 'j2', 'launch', 'jump', 'airJ', 'airJ2', 'airUlt'] },
    { name: 'Moon Mission', bars: 3, guide: true, steps: ['j1', 'j2', 'j3', 'downS', 'super'] },
    { name: 'Fetch!', bars: 0, steps: ['j1', 'j2', 'forwardS', 'rush', 'dashJ', 'j2', 'upS'] },
    { name: 'Lick, Yeet, Rocket', bars: 0, steps: ['throwJ', 'j1', 'j2', 'upS'] },
    { name: 'Bounce House', bars: 0, corner: true, steps: ['j1', 'j2', 'j3', 'j4', 'j1', 'j2', 'upS'] },
  ],
  gigachad: [
    { name: 'Leg Day', bars: 0, guide: true, steps: ['j1', 'j2', 'j3', 'j4', 'upS'] },
    { name: 'Three Sets', bars: 0, guide: true, steps: ['j1', 'j2', 'forwardS'] },
    { name: 'Alley-Oop', bars: 0, guide: true, steps: ['j1', 'launch', 'jump', 'airJ', 'airJ2', 'airS'] },
    { name: 'Jawline Tax', bars: 1, guide: true, steps: ['j1', 'j2', 'neutralS', 'rush', 'dashJ', 'ult'] },
    { name: 'Sigma Landing', bars: 1, guide: true, steps: ['j1', 'launch', 'jump', 'airJ', 'airJ2', 'airUlt'] },
    { name: 'Final Form', bars: 3, guide: true, steps: ['j1', 'j2', 'j3', 'super'] },
    { name: 'Drop and Give Me One', bars: 0, steps: ['sweep', 'neutralS', 'rush', 'dashJ', 'upS'] },
    { name: 'Free Spotter', bars: 0, steps: ['throwJ', 'j1', 'j2', 'upS'] },
    { name: 'Wall Sit', bars: 0, corner: true, steps: ['j1', 'j2', 'j3', 'j4', 'j1', 'j2', 'upS'] },
  ],
  locksmith: [
    { name: 'Wrong Password', bars: 0, guide: true, steps: ['j1', 'j2', 'j3', 'j4', 'neutralS'] },
    { name: 'Upstairs Neighbor', bars: 0, guide: true, steps: ['j1', 'j2', 'launch', 'jump', 'airJ', 'airJ2', 'airS'] },
    { name: 'Lost and Found', bars: 0, guide: true, steps: ['sweep', 'downS', 'rush', 'dashJ', 'j2', 'upS'] },
    { name: 'Breaking and Entering', bars: 1, guide: true, steps: ['j1', 'j2', 'forwardS', 'rush', 'dashJ', 'j2', 'ult'] },
    { name: 'Make It Rain', bars: 1, guide: true, steps: ['j1', 'j2', 'launch', 'jump', 'airJ', 'airJ2', 'airUlt'] },
    { name: 'Jackpot', bars: 3, guide: true, steps: ['j1', 'j2', 'j3', 'downS', 'super'] },
    { name: 'Express Shipping', bars: 0, steps: ['j1', 'j2', 'forwardS', 'rush', 'dashJ', 'j2', 'upS'] },
    { name: 'No Refunds', bars: 0, steps: ['throwJ', 'j1', 'j2', 'upS'] },
    { name: 'Locked In', bars: 0, corner: true, steps: ['j1', 'j2', 'j3', 'j4', 'j1', 'j2', 'upS'] },
  ],
};
const KEYS: Readonly<Record<ComboStep, InputFrame>> = {
  j1: Btn.ATTACK,
  j2: Btn.ATTACK,
  j3: Btn.ATTACK,
  j4: Btn.ATTACK,
  dashJ: Btn.ATTACK,
  airJ: Btn.ATTACK,
  airJ2: Btn.ATTACK,
  launch: Btn.UP | Btn.ATTACK,
  sweep: Btn.DOWN | Btn.ATTACK,
  throwJ: Btn.ATTACK,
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
  if (prev === 'jump') return f.action === 'jump';
  if (prev === 'rush') return free || (f.action === 'dash' && Math.abs(s.fighters[otherPlayer(i)].x - f.x) <= RUSH_NEAR);
  if (f.holdLeft > 0) return false; // còn đang ôm đối thủ
  const m = moveOf(f);
  const link = defOf(f).moves[prev].kind !== 'light' && prev !== 'dashJ' && isNormal(next); // đòn nặng không huỷ sang đòn thường: chờ hết động tác
  if (link || !m) return free || (f.y > 0 && f.action === 'jump');
  return f.move === prev && f.contact === 'hit' && landedAll(f, m);
}

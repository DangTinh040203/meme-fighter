import { BUFFER_FRAMES, GUARD_BUFFER_FRAMES, LENIENCY_FRAMES, METER_BAR, METER_MAX } from './constants.ts';
import { findBehavior } from './behaviors/find.ts';
import { defOf, otherPlayer } from './state.ts';
import { Btn } from './types.ts';
import type { FighterState, GameState, InputFrame, MoveId, PlayerIndex } from './types.ts';
const specialByDir: readonly MoveId[] = ['neutralS', 'forwardS', 'upS', 'downS'];
/** Nút nào được ưu tiên khi bấm cùng một khung. */
const PRIORITY = [Btn.BURST, Btn.SUPER, Btn.SKILL, Btn.DASH, Btn.JUMP, Btn.ATTACK] as const;
export function cleanInput(raw: InputFrame): InputFrame {
  let i = raw & 1023;
  if ((i & 3) === 3) i &= ~3;
  if ((i & 12) === 12) i &= ~12;
  return i;
}
/** 0 = không giữ hướng, 1 = trái/phải, 2 = lên, 3 = xuống */
export function directionOf(input: InputFrame): 0 | 1 | 2 | 3 {
  if (input & Btn.UP) return 2;
  if (input & Btn.DOWN) return 3;
  return input & (Btn.LEFT | Btn.RIGHT) ? 1 : 0;
}
/** Phía đang giữ: 1 = phải, -1 = trái, 0 = không */
export const sideOf = (f: FighterState): 1 | -1 | 0 => (f.input & Btn.RIGHT ? 1 : f.input & Btn.LEFT ? -1 : 0);
export function readInput(s: GameState, i: PlayerIndex, raw: InputFrame): void {
  const f = s.fighters[i];
  const inp = cleanInput(raw);
  const pressed = inp & ~f.input;
  f.input = inp;
  if (s.phase !== 'fight') {
    f.bufButton = 0;
    return;
  }
  const b = PRIORITY.find((x) => pressed & x);
  if (b === undefined) return;
  // K rồi I, hay K và I cùng lúc: nút I đó thuộc về cú nhảy, không bao giờ thành tuyệt chiêu mặt đất
  f.bufJump = b === Btn.SUPER && ((pressed & Btn.JUMP) !== 0 || f.bufButton === Btn.JUMP);
  f.bufButton = b;
  f.bufDir = directionOf(inp);
  f.bufAge = 0;
}
export function ageBuffers(s: GameState): void {
  for (const f of s.fighters)
    if (f.bufButton) {
      f.bufAge++;
      if (f.bufAge > (f.action === 'blockstun' ? GUARD_BUFFER_FRAMES : BUFFER_FRAMES)) f.bufButton = 0;
    }
}
export function canStart(s: GameState, i: PlayerIndex, id: MoveId): boolean {
  if (id === 'super') return s.fighters[i].meter >= METER_MAX;
  if (id === 'ult' || id === 'airUlt') return s.fighters[i].meter >= METER_BAR;
  return !(
    defOf(s.fighters[i]).moves[id].behaviors.some((b) => b.type === 'projectile') && s.projectiles.some((p) => p.owner === i)
  );
}
const chains: Partial<Record<MoveId, MoveId>> = { j1: 'j2', j2: 'j3', j3: 'j4', dashJ: 'j2', airJ: 'airJ2' };
/** Đòn kế tiếp nếu vừa bấm lại J mà không kèm lên/xuống, và còn kịp. */
export function chainedMove(f: FighterState): MoveId | null {
  const next = f.chainFrom ? chains[f.chainFrom] : undefined;
  if (!next || f.chainLeft <= 0 || f.bufButton !== Btn.ATTACK) return null;
  if (f.y > 0) return next === 'airJ2' ? next : null;
  return next !== 'airJ2' && f.bufDir < 2 ? next : null;
}
/** Đối thủ đứng sát trước mặt và đang vật được. */
export function canThrow(s: GameState, i: PlayerIndex): boolean {
  const f = s.fighters[i];
  const o = s.fighters[otherPlayer(i)];
  const dist = (o.x - f.x) * (sideOf(f) || f.facing);
  return o.throwable && dist >= 0 && dist <= (findBehavior(defOf(f).moves.throwJ, 'commandGrab')?.range ?? 0);
}
export const isGrabbable = (o: FighterState, inHitstun: boolean): boolean =>
  o.y === 0 &&
  !['prejump', 'blockstun', 'falling', 'knockdown', 'grabbed', 'ko', ...(inHitstun ? [] : ['hitstun'])].includes(o.action);
/** Đang muốn nhảy: K, hoặc I đi kèm K. */
export const wantsJump = (f: FighterState): boolean => f.bufButton === Btn.JUMP || (f.bufButton === Btn.SUPER && f.bufJump);
/** Đòn mặt đất ứng với nút đang chờ. */
export function bufferedMove(s: GameState, i: PlayerIndex): MoveId | null {
  const f = s.fighters[i];
  let id: MoveId | null = chainedMove(f);
  if (id) return id;
  if (f.bufButton === Btn.SUPER) {
    if (f.bufJump) return null; // đang chờ nhảy
    id = f.bufDir === 3 && f.meter >= METER_MAX ? 'super' : 'ult';
  } else if (f.bufButton === Btn.SKILL) id = specialByDir[f.bufDir] ?? null;
  else if (f.bufButton === Btn.ATTACK)
    id =
      f.bufDir === 2
        ? 'launch'
        : f.bufDir === 3
          ? 'sweep'
          : f.action === 'dash'
            ? 'dashJ'
            : f.bufDir === 1 && canThrow(s, i)
              ? 'throwJ'
              : 'j1';
  return id && canStart(s, i, id) ? id : null;
}
/** Bấm U trước rồi mới tới hướng, chậm không quá LENIENCY_FRAMES khung, vẫn ra chiêu có hướng. */
export function lateDirection(s: GameState, i: PlayerIndex): MoveId | null {
  const f = s.fighters[i];
  if (f.move !== 'neutralS' || f.actionFrame > LENIENCY_FRAMES) return null;
  const d = directionOf(f.input);
  const id = specialByDir[d];
  return d !== 0 && id && canStart(s, i, id) ? id : null;
}

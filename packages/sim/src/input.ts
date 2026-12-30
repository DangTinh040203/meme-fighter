import {
  BUFFER_FRAMES,
  CHORD_FRAMES,
  DASH_COST,
  GUARD_BUFFER_FRAMES,
  HOLD_BUFFER_FRAMES,
  HOLD_FRAMES,
  LENIENCY_FRAMES,
  METER_BAR,
  SUPER_COST,
} from './constants.ts';
import { findBehavior } from './behaviors/find.ts';
import { defaultChain } from './characters/chain.ts';
import { forms } from './characters/index.ts';
import { defFor, defOf, moveOf, otherPlayer } from './state.ts';
import { Btn } from './types.ts';
import type { FighterState, GameState, InputFrame, MoveId, PlayerIndex } from './types.ts';
const specialByDir: readonly MoveId[] = ['neutralS', 'forwardS', 'upS', 'downS'];
/** mọi chiêu của nút U */
const SKILLS: readonly MoveId[] = [...specialByDir, 'airS', 'extra', 'extra2'];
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
  f.ageJ = pressed & Btn.ATTACK ? 0 : Math.min(99, f.ageJ + 1);
  f.ageK = pressed & Btn.JUMP ? 0 : Math.min(99, f.ageK + 1);
  f.heldJ = inp & Btn.ATTACK ? Math.min(99, f.heldJ + 1) : 0;
  f.heldU = inp & Btn.SKILL ? Math.min(99, f.heldU + 1) : 0;
  if (s.phase !== 'fight') {
    f.bufButton = 0;
    return;
  }
  const b = PRIORITY.find((x) => pressed & x);
  if (b === undefined) {
    keepHeld(s, i);
    return;
  }
  f.bufHeld = false;
  // K rồi I, hay K và I cùng lúc: nút I đó thuộc về cú nhảy, không bao giờ thành tuyệt chiêu mặt đất
  f.bufJump = b === Btn.SUPER && ((pressed & Btn.JUMP) !== 0 || f.bufButton === Btn.JUMP);
  f.bufButton = b;
  f.bufDir = directionOf(inp);
  f.bufAge = 0;
}
/** Giữ J hay U = bấm liên tục, theo hướng đang giữ. Giữ cả hai thì nút bấm sau được trước, trừ khi chiêu đó chưa ra được. */
function keepHeld(s: GameState, i: PlayerIndex): void {
  const f = s.fighters[i];
  const dir = directionOf(f.input);
  if (f.bufButton && !f.bufHeld) {
    if (f.bufAge > BUFFER_FRAMES) f.bufDir = dir; // giữ sẵn lâu rồi thì tính hướng lúc này
    return;
  }
  const j = f.heldJ >= HOLD_FRAMES;
  let u = f.heldU >= HOLD_FRAMES;
  if (u && j) {
    const id = wantsFollowUp(f, dir) ? followUpMove(f) : f.y > 0 ? 'airS' : skillOf(f, dir);
    u = f.heldU <= f.heldJ && id !== null && canStart(s, i, id);
  }
  f.bufButton = u ? Btn.SKILL : j ? Btn.ATTACK : 0;
  f.bufHeld = f.bufButton !== 0;
  if (!f.bufHeld) return;
  f.bufDir = dir;
  f.bufAge = 0;
  f.bufJump = false;
}
/** Đang ra đòn mà bấm K, L hay I rồi giữ luôn: nhớ tới lúc nối được. */
function keeps(f: FighterState): boolean {
  if (f.action === 'move' && chainedMove(f)) return true; // J kế tiếp trong chuỗi: bấm lúc nào cũng được, tới nhịp thì ra
  if (f.action !== 'move' || !(f.input & f.bufButton)) return false;
  if (f.bufButton === Btn.JUMP) return true;
  return f.bufButton === Btn.DASH ? f.stamina >= DASH_COST : f.bufButton === Btn.SUPER && f.meter >= METER_BAR;
}
export function ageBuffers(s: GameState): void {
  for (const f of s.fighters)
    if (f.bufButton) {
      f.bufAge++;
      if (f.bufAge > (f.action === 'blockstun' ? GUARD_BUFFER_FRAMES : keeps(f) ? HOLD_BUFFER_FRAMES : BUFFER_FRAMES)) f.bufButton = 0;
    }
}
/** Đòn thường, thoát combo và biến hình thì không phải chờ. */
const NO_REST: readonly MoveId[] = ['j1', 'j2', 'j3', 'j4', 'j5', 'dashJ', 'airJ', 'airJ2', 'burst', 'transform'];
const restKey = (f: FighterState, id: MoveId): MoveId => defOf(f).sameAs?.[id] ?? id;
/** Còn bao nhiêu khung nữa mới ra lại được chiêu này; 0 = ra được. */
export const restOf = (s: Readonly<Pick<GameState, 'arenaClock'>>, f: Readonly<FighterState>, id: MoveId): number =>
  Math.max(0, (f.readyAt[restKey(f, id)] ?? 0) - s.arenaClock);
/** Chiêu này phải nghỉ tới khung `until`; 0 = coi như chưa ra. */
export function restUntil(f: FighterState, id: MoveId, until: number): void {
  if (!NO_REST.includes(id)) f.readyAt = { ...f.readyAt, [restKey(f, id)]: until };
}
/** Nộ phải trả cho một chiêu. Đang biến hình thì S + I chỉ tốn một vạch, nhưng đánh xong là hết biến hình. */
export const costOf = (id: MoveId, form = 0): number =>
  (id === 'super' && !form) || id === 'transform' ? SUPER_COST : id === 'super' || id === 'ult' || id === 'airUlt' || id === 'support' ? METER_BAR : 0;
export function canStart(s: GameState, i: PlayerIndex, id: MoveId): boolean {
  const f = s.fighters[i];
  const m = defOf(f).moves[id];
  if (id === 'transform' && (f.form || !forms[f.char])) return false;
  if (f.meter < costOf(id, f.form) || f.stamina < (m.stamina ?? 0)) return false;
  if (f.sealed && SKILLS.includes(id)) return false;
  if (restOf(s, f, id)) return false;
  if (!findBehavior(m, 'projectile')) return true;
  // đạn còn bay thì chưa ném tiếp được; `blocksSkill: false` chỉ cấm ném lại chính chiêu đó
  return !s.projectiles.some((p) => p.owner === i && (p.move === id || findBehavior(defFor(f.char, p.form).moves[p.move], 'projectile')?.blocksSkill !== false));
}
/** Chiêu đang ra có đòn thứ hai: U không kèm hướng, hoặc vẫn còn giữ hướng của chiêu đó. Hướng khác thì ra chiêu của hướng đó. */
export function wantsFollowUp(f: FighterState, dir: number): boolean {
  const b = findBehavior(moveOf(f), 'followUp');
  return !!b && (!b.onHit || f.contact === 'hit') && (dir === 0 || specialByDir[dir] === f.move || f.move === 'extra');
}
export const followUpMove = (f: FighterState): 'extra' | 'extra2' => findBehavior(moveOf(f), 'followUp')?.into ?? 'extra';
/** Đã tới lúc ra đòn thứ hai chưa. */
export const followsUp = (f: FighterState, dir = 0): boolean =>
  wantsFollowUp(f, dir) && f.actionFrame >= (findBehavior(moveOf(f), 'followUp')?.from ?? 0);
/** U kèm hướng ra chiêu nào, tính cả đòn thứ hai. */
function skillOf(f: FighterState, dir: number): MoveId | null {
  if (followsUp(f, dir)) return followUpMove(f);
  const id = specialByDir[dir];
  const buff = id && defOf(f).moves[id].whenBuffed;
  return buff && f[buff] ? 'extra' : (id ?? null);
}
/** J và K vừa bấm gần như cùng lúc. */
export const pressedChord = (f: FighterState): boolean =>
  f.ageJ <= CHORD_FRAMES && f.ageK <= CHORD_FRAMES && (f.input & Btn.ATTACK) !== 0 && (f.input & Btn.JUMP) !== 0;
/** Đòn kế tiếp nếu vừa bấm lại J mà không kèm lên/xuống, và còn kịp. */
export function chainedMove(f: FighterState): MoveId | null {
  if (!f.chainFrom || f.chainLeft <= 0 || f.bufButton !== Btn.ATTACK) return null;
  if (f.y > 0) return f.chainFrom === 'airJ' ? 'airJ2' : null;
  if (f.bufDir >= 2) return null;
  return nextJ(f, f.chainFrom);
}
/** Cú J đứng sau `from` trong chuỗi của người này; null = hết chuỗi. J lúc lướt tính như cú đầu. */
export function nextJ(f: FighterState, from: MoveId): MoveId | null {
  const chain = defOf(f).chain ?? defaultChain,
    idx = from === 'dashJ' ? 0 : chain.indexOf(from);
  return idx < 0 ? null : (chain[idx + 1] ?? null);
}
/** Đối thủ đứng sát trước mặt và đang vật được. */
export function canThrow(s: GameState, i: PlayerIndex): boolean {
  const f = s.fighters[i];
  const o = s.fighters[otherPlayer(i)];
  const dist = (o.x - f.x) * (sideOf(f) || f.facing);
  return o.throwable && dist >= 0 && dist <= (findBehavior(defOf(f).moves.throwJ, 'commandGrab')?.range ?? 0);
}
/** `air`: chỉ bắt người đang ở trên không, kể cả đang bị tung. */
export const isGrabbable = (o: FighterState, inHitstun: boolean, air = false): boolean =>
  o.y > 0 === air &&
  !['prejump', 'blockstun', 'falling', 'knockdown', 'grabbed', 'ko', ...(inHitstun || air ? [] : ['hitstun'])].includes(o.action);
/** Đang muốn nhảy: K, hoặc I đi kèm K. */
export const wantsJump = (f: FighterState): boolean => f.bufButton === Btn.JUMP || (f.bufButton === Btn.SUPER && f.bufJump);
/** Đòn mặt đất ứng với nút đang chờ. */
export function bufferedMove(s: GameState, i: PlayerIndex): MoveId | null {
  const f = s.fighters[i];
  let id: MoveId | null = chainedMove(f);
  if (id) return id;
  if (f.bufButton === Btn.SUPER) {
    if (f.bufJump) return null; // đang chờ nhảy
    id = f.bufDir === 3 && f.meter >= costOf('super', f.form) ? 'super' : f.bufDir === 2 ? 'support' : 'ult';
  } else if (f.bufButton === Btn.SKILL) id = skillOf(f, f.bufDir);
  else if (f.bufButton === Btn.ATTACK)
    id =
      f.bufDir === 2
        ? 'launch'
        : f.bufDir === 3
          ? 'sweep'
          : f.action === 'dash'
            ? 'dashJ'
            : f.bufDir === 1 && canThrow(s, i) && !restOf(s, f, 'throwJ')
              ? 'throwJ'
              : 'j1';
  return id && canStart(s, i, id) ? id : null;
}
/** Bấm U trước rồi mới tới hướng, chậm không quá LENIENCY_FRAMES khung, vẫn ra chiêu có hướng. */
export function lateDirection(s: GameState, i: PlayerIndex): MoveId | null {
  const f = s.fighters[i];
  if (f.move !== 'neutralS' || f.actionFrame > LENIENCY_FRAMES || f.bufButton) return null; // đã bấm nút khác thì hướng đó là của nút ấy
  const d = directionOf(f.input);
  const id = skillOf(f, d);
  return d !== 0 && id && canStart(s, i, id) ? id : null;
}

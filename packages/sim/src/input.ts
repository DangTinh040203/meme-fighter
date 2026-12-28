import { BUFFER_FRAMES, DOUBLE_TAP_FRAMES, LENIENCY_FRAMES, METER_MAX } from './constants.ts';
import { defOf } from './state.ts';
import { Btn } from './types.ts';
import type { FighterState, GameState, InputFrame, MoveId, PlayerIndex } from './types.ts';
export const SUPER_BUTTON = 128;
const specialByDir: readonly MoveId[] = ['neutralS', 'forwardS', 'upS', 'downS'];
export function cleanInput(raw: InputFrame): InputFrame {
  let i = raw & 127;
  if ((i & 3) === 3) i &= ~3;
  if ((i & 12) === 12) i &= ~12;
  return i;
}
export function directionOf(f: FighterState): 0 | 1 | 2 | 3 {
  if (f.input & Btn.UP || f.action === 'prejump') return 2;
  if (f.input & Btn.DOWN) return 3;
  return f.input & (f.facing === 1 ? Btn.RIGHT : Btn.LEFT) ? 1 : 0;
}
export function readInput(s: GameState, i: PlayerIndex, raw: InputFrame): void {
  const f = s.fighters[i];
  const inp = cleanInput(raw);
  const pressed = inp & ~f.input;
  f.input = inp;
  f.sinceHeavy = pressed & Btn.HEAVY ? 0 : Math.min(99, f.sinceHeavy + 1);
  f.sinceSpecial = pressed & Btn.SPECIAL ? 0 : Math.min(99, f.sinceSpecial + 1);
  const side = pressed & (Btn.LEFT | Btn.RIGHT);
  if (side) {
    f.run = side === f.tapDir && f.tapAge < DOUBLE_TAP_FRAMES ? side : 0;
    f.tapDir = side;
    f.tapAge = 0;
  } else f.tapAge = Math.min(99, f.tapAge + 1);
  if (!(inp & f.run)) f.run = 0;
  if (s.phase !== 'fight') {
    f.bufButton = 0;
    f.tapDir = 0;
    f.run = 0;
    return;
  }
  const set = (b: number) => {
    f.bufButton = b;
    f.bufDir = directionOf(f);
    f.bufAge = 0;
  };
  if (
    pressed & (Btn.HEAVY | Btn.SPECIAL) &&
    f.sinceHeavy <= LENIENCY_FRAMES &&
    f.sinceSpecial <= LENIENCY_FRAMES &&
    f.meter >= METER_MAX
  )
    set(SUPER_BUTTON);
  else if (pressed & Btn.SPECIAL) set(Btn.SPECIAL);
  else if (pressed & Btn.HEAVY) set(Btn.HEAVY);
  else if (pressed & Btn.LIGHT) set(Btn.LIGHT);
}
export function ageBuffers(s: GameState): void {
  for (const f of s.fighters)
    if (f.bufButton) {
      f.bufAge++;
      if (f.bufAge > BUFFER_FRAMES) f.bufButton = 0;
    }
}
export function canStart(s: GameState, i: PlayerIndex, id: MoveId): boolean {
  if (id === 'super') return s.fighters[i].meter >= METER_MAX;
  return !(
    defOf(s.fighters[i]).moves[id].behaviors.some((b) => b.type === 'projectile') && s.projectiles.some((p) => p.owner === i)
  );
}
const chains: Partial<Record<MoveId, { button: number; next: MoveId }>> = {
  standL: { button: Btn.LIGHT, next: 'standL2' },
  standL2: { button: Btn.LIGHT, next: 'standL3' },
  standH: { button: Btn.HEAVY, next: 'standH2' },
};
/** Đòn kế tiếp nếu vừa bấm lại đúng nút của chuỗi, đang đứng và còn kịp. */
export function chainedMove(f: FighterState): MoveId | null {
  const c = f.chainFrom ? chains[f.chainFrom] : undefined;
  return c && f.chainLeft > 0 && f.bufButton === c.button && !(f.input & Btn.DOWN) ? c.next : null;
}
export function bufferedMove(s: GameState, i: PlayerIndex): MoveId | null {
  const f = s.fighters[i];
  let id: MoveId | null = chainedMove(f);
  if (id) return id;
  const down = (f.input & Btn.DOWN) !== 0;
  if (f.bufButton === SUPER_BUTTON) id = 'super';
  else if (f.bufButton === Btn.SPECIAL) id = specialByDir[f.bufDir] ?? null;
  else if (f.bufButton === Btn.HEAVY) id = down ? 'crouchH' : 'standH';
  else if (f.bufButton === Btn.LIGHT) id = down ? 'crouchL' : 'standL';
  return id && canStart(s, i, id) ? id : null;
}
/** within LENIENCY_FRAMES of a neutral special, a late direction turns it into the directional one */
export function lateDirection(s: GameState, i: PlayerIndex): MoveId | null {
  const f = s.fighters[i];
  if (f.move !== 'neutralS' || f.actionFrame > LENIENCY_FRAMES) return null;
  const d = directionOf(f);
  const id = specialByDir[d];
  return d !== 0 && id && canStart(s, i, id) ? id : null;
}

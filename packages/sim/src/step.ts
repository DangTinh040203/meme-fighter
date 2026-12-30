import { advanceFighter, isActionable, jumpInstead } from './actions.ts';
import { stepArena } from './arena.ts';
import { freeHeld, stepCinematic, stepHolds } from './behaviors/grab.ts';
import { stepProjectiles } from './behaviors/projectile.ts';
import { resolveContacts } from './combat.ts';
import { METER_MAX, STAMINA_MAX } from './constants.ts';
import { stepObjects } from './behaviors/objects.ts';
import { stepSupport, tickStatus } from './status.ts';
import { ageBuffers, isGrabbable, readInput } from './input.ts';
import { moveFighter, separate } from './movement.ts';
import { checkRoundOver, stepIntro, stepRoundEnd } from './rounds.ts';
import { defOf } from './state.ts';
import type { GameState, InputFrame } from './types.ts';
export function step(s: GameState, p1: InputFrame, p2: InputFrame): void {
  s.events = [];
  if (s.phase === 'matchEnd') return;
  s.frame++;
  readInput(s, 0, p1);
  readInput(s, 1, p2);
  if (s.phase === 'intro') {
    stepIntro(s);
    return;
  }
  if (s.phase === 'roundEnd') {
    stepRoundEnd(s);
    return;
  }
  s.phaseFrame++;
  jumpInstead(s, 0);
  jumpInstead(s, 1);
  if (s.freeze > 0) {
    s.freeze--;
    return;
  }
  if (s.cinematic) {
    stepCinematic(s);
    checkRoundOver(s);
    return;
  }
  if (!s.rules.infiniteTime) s.timer--;
  if (s.hitstop > 0) {
    s.hitstop--;
    checkRoundOver(s);
    return;
  }
  ageBuffers(s);
  tickStatus(s);
  stepHolds(s);
  for (const f of s.fighters) {
    f.throwable = isGrabbable(f, false);
    f.hidden = f.stealth > 0;
  }
  advanceFighter(s, 0);
  advanceFighter(s, 1);
  stepSupport(s);
  if (s.freeze === 0) {
    const [ax, bx] = [s.fighters[0].x, s.fighters[1].x];
    moveFighter(s, 0, bx);
    moveFighter(s, 1, ax);
    separate(s);
    stepProjectiles(s);
    stepObjects(s);
    stepArena(s);
    resolveContacts(s);
    freeHeld(s);
  }
  if (s.rules.autoRefill)
    for (const f of s.fighters)
      if (isActionable(f)) {
        f.hp = defOf(f).maxHp;
        f.meter = METER_MAX;
        f.stamina = STAMINA_MAX;
      }
  checkRoundOver(s);
}

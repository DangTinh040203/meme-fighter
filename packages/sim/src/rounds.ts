import { advanceFighter, isActionable, knockDown } from './actions.ts';
import { freeHeld } from './behaviors/grab.ts';
import { INTRO_FRAMES, ROUND_END_FRAMES, ROUND_FRAMES, WINS_NEEDED } from './constants.ts';
import { moveFighter, separate } from './movement.ts';
import { createFighter, defOf, emit, otherPlayer } from './state.ts';
import type { GameState, Winner } from './types.ts';
export function stepIntro(s: GameState): void {
  s.phaseFrame++;
  if (s.phaseFrame >= INTRO_FRAMES) {
    s.phase = 'fight';
    s.phaseFrame = 0;
    emit(s, 'fight', 0);
  }
}
function endRound(s: GameState, w: Winner): void {
  s.roundWinner = w;
  if (w === 0 || w === 'draw') s.wins[0]++;
  if (w === 1 || w === 'draw') s.wins[1]++;
  s.phase = 'roundEnd';
  s.phaseFrame = 0;
  s.projectiles = [];
  s.objects = [];
  s.hitstop = 0;
  s.freeze = 0;
  // hết giờ lúc còn đang ôm người: thả ra, không thì họ bị treo giữa trời (hay nằm luôn trong túi) tới hết trận
  for (const f of s.fighters) f.holdLeft = 0;
  freeHeld(s);
  emit(s, 'roundEnd', w === 1 ? 1 : 0);
}
export function checkRoundOver(s: GameState): void {
  if (s.cinematic) return;
  const [a, b] = s.fighters;
  if (a.hp <= 0 || b.hp <= 0) {
    for (const i of [0, 1] as const) {
      const f = s.fighters[i];
      if (f.hp > 0) continue;
      emit(s, 'ko', i);
      if (f.action !== 'falling') knockDown(f, f.facing === 1 ? -1 : 1);
    }
    endRound(s, a.hp <= 0 && b.hp <= 0 ? 'draw' : a.hp <= 0 ? 1 : 0);
    return;
  }
  if (!s.rules.infiniteTime && s.timer <= 0) {
    const x = a.hp * defOf(b).maxHp;
    const y = b.hp * defOf(a).maxHp;
    endRound(s, x === y ? 'draw' : x > y ? 0 : 1);
  }
}
export function stepRoundEnd(s: GameState): void {
  s.phaseFrame++;
  for (const i of [0, 1] as const) {
    const f = s.fighters[i];
    const keep = f.input;
    f.input = 0;
    f.vx = isActionable(f) ? 0 : f.vx;
    if (!isActionable(f)) advanceFighter(s, i);
    f.input = keep;
    moveFighter(s, i, s.fighters[otherPlayer(i)].x);
  }
  separate(s);
  if (s.phaseFrame < ROUND_END_FRAMES) return;
  const [a, b] = s.wins;
  if (a === b ? a > WINS_NEEDED : Math.max(a, b) >= WINS_NEEDED) {
    s.winner = a === b ? 'draw' : a > b ? 0 : 1;
    s.phase = 'matchEnd';
    s.phaseFrame = 0;
    emit(s, 'matchEnd', s.winner === 1 ? 1 : 0);
    return;
  }
  const [f, g] = s.fighters;
  const n0 = createFighter(f.char, 0, f.meter);
  const n1 = createFighter(g.char, 1, g.meter);
  n0.input = f.input;
  n1.input = g.input;
  s.fighters = [n0, n1];
  s.round++;
  s.arenaClock = 0;
  s.arenaStruck = [0, 0];
  s.phase = 'intro';
  s.phaseFrame = 0;
  s.timer = ROUND_FRAMES;
  s.roundWinner = null;
  emit(s, 'roundStart', 0);
}

import { isActionable } from '@meme/sim';
import type { GameState, MoveId, PlayerIndex } from '@meme/sim';
export interface Advantage {
  move: MoveId;
  kind: 'hit' | 'block';
  advantage: number;
}
export class AdvantageMeter {
  last: Advantage | null = null;
  #m: { who: PlayerIndex; move: MoveId; kind: 'hit' | 'block'; n: number; a: number; d: number } | null = null;
  observe(s: Readonly<GameState>): void {
    const m = this.#m;
    if (m) {
      m.n++;
      if (m.a < 0 && isActionable(s.fighters[m.who])) m.a = m.n;
      if (m.d < 0 && isActionable(s.fighters[m.who === 0 ? 1 : 0])) m.d = m.n;
      if (m.a >= 0 && m.d >= 0) {
        this.last = { move: m.move, kind: m.kind, advantage: m.d - m.a };
        this.#m = null;
      }
    }
    const e = s.events.find((x) => x.type === 'hit' || x.type === 'block');
    if (e?.move) this.#m = { who: e.fighter, move: e.move, kind: e.type as 'hit' | 'block', n: 0, a: -1, d: -1 };
  }
}

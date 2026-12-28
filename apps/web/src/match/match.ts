import { createMatch, step } from '@meme/sim';
import type { CharacterId, GameEvent, GameState, Rules } from '@meme/sim';
import type { InputSource } from '../input/keyboard.ts';
export type MatchStatus = 'running' | 'ended';
export interface Match {
  readonly state: Readonly<GameState>;
  readonly status: MatchStatus;
  tick(): void;
  drainEvents(): GameEvent[];
  dispose(): void;
}
export class LocalMatch implements Match {
  #s: GameState;
  #in: readonly [InputSource, InputSource];
  #ev: GameEvent[] = [];
  #after: ((s: Readonly<GameState>) => void) | undefined;
  constructor(o: {
    characters: readonly [CharacterId, CharacterId];
    sources: readonly [InputSource, InputSource];
    rules?: Partial<Rules>;
    afterTick?: (s: Readonly<GameState>) => void;
  }) {
    this.#s = createMatch(...o.characters, o.rules);
    this.#in = o.sources;
    this.#after = o.afterTick;
  }
  get state(): Readonly<GameState> {
    return this.#s;
  }
  get status(): MatchStatus {
    return this.#s.phase === 'matchEnd' ? 'ended' : 'running';
  }
  tick(): void {
    const [a, b] = this.#in;
    step(this.#s, a.read(this.#s), b.read(this.#s));
    this.#ev.push(...this.#s.events);
    this.#after?.(this.#s);
  }
  drainEvents(): GameEvent[] {
    const e = this.#ev;
    this.#ev = [];
    return e;
  }
  dispose(): void {
    for (const i of this.#in) i.dispose();
  }
}

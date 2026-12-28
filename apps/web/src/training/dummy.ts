import { Btn } from '@meme/sim';
import type { GameState, InputFrame, PlayerIndex } from '@meme/sim';
import type { InputSource } from '../input/keyboard.ts';
export type DummyMode = 'stand' | 'jump' | 'guardAll' | 'guardAfterFirst';
export class DummySource implements InputSource {
  mode: DummyMode;
  #me: PlayerIndex;
  #guardLeft = 0;
  constructor(me: PlayerIndex, mode: DummyMode = 'stand') {
    this.#me = me;
    this.mode = mode;
  }
  read(s: Readonly<GameState>): InputFrame {
    const me = s.fighters[this.#me];
    const foe = s.fighters[this.#me === 0 ? 1 : 0];
    if (me.comboHits > 0 || me.action === 'blockstun') this.#guardLeft = 60;
    else if (this.#guardLeft > 0) this.#guardLeft--;
    if (this.mode === 'stand') return 0;
    if (this.mode === 'jump') return s.frame % 2 ? Btn.JUMP : 0;
    if (this.mode === 'guardAfterFirst' && this.#guardLeft === 0) return 0;
    return Btn.DOWN | (foe.x > me.x ? Btn.RIGHT : Btn.LEFT);
  }
  dispose(): void {}
}

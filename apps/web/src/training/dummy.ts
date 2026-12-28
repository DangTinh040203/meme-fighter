import { Btn, characters, moveOf } from '@meme/sim';
import type { GameState, InputFrame, PlayerIndex } from '@meme/sim';
import type { InputSource } from '../input/keyboard.ts';
export type DummyMode = 'stand' | 'crouch' | 'jump' | 'guardAll' | 'guardAfterFirst';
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
    if (this.mode === 'crouch') return Btn.DOWN;
    if (this.mode === 'jump') return Btn.UP;
    if (this.mode === 'guardAfterFirst' && this.#guardLeft === 0) return 0;
    const shot = s.projectiles.find((p) => p.owner !== this.#me);
    const guard =
      moveOf(foe)?.guard === 'overhead' ? 'overhead' : shot ? characters[foe.char].moves[shot.move].guard : moveOf(foe)?.guard;
    return (foe.x > me.x ? Btn.LEFT : Btn.RIGHT) | (guard === 'low' ? Btn.DOWN : 0);
  }
  dispose(): void {}
}

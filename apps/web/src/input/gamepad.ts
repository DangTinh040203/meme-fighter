import { Btn } from '@meme/sim';
import type { GameState, InputFrame } from '@meme/sim';
import type { InputSource } from './keyboard.ts';
export type PadLike = Pick<Gamepad, 'connected' | 'axes'> & { readonly buttons: readonly { readonly pressed: boolean }[] };
export type ReadPads = () => readonly (PadLike | null)[];
const browserPads: ReadPads = () => navigator.getGamepads();
const DEAD = 0.5;
const MAP = [
  [14, Btn.LEFT],
  [15, Btn.RIGHT],
  [12, Btn.UP],
  [13, Btn.DOWN],
  [2, Btn.ATTACK],
  [0, Btn.JUMP],
  [1, Btn.DASH],
  [3, Btn.SKILL],
  [4, Btn.BURST],
  [5, Btn.SUPER],
  [7, Btn.SUPER],
] as const;
export class GamepadSource implements InputSource {
  #nth: number;
  #pads: ReadPads;
  constructor(nth: number, pads: ReadPads = browserPads) {
    this.#nth = nth;
    this.#pads = pads;
  }
  read(): InputFrame {
    const p = this.#pads().filter((x) => x?.connected)[this.#nth];
    if (!p) return 0;
    let v = 0;
    for (const [i, b] of MAP) if (p.buttons[i]?.pressed) v |= b;
    const [x = 0, y = 0] = p.axes;
    if (x < -DEAD) v |= Btn.LEFT;
    if (x > DEAD) v |= Btn.RIGHT;
    if (y < -DEAD) v |= Btn.UP;
    if (y > DEAD) v |= Btn.DOWN;
    return v;
  }
  dispose(): void {}
}
export class AnySource implements InputSource {
  #all: readonly InputSource[];
  constructor(...all: InputSource[]) {
    this.#all = all;
  }
  read(s: Readonly<GameState>): InputFrame {
    return this.#all.reduce((v, x) => v | x.read(s), 0);
  }
  dispose(): void {
    for (const x of this.#all) x.dispose();
  }
}
/** Tay cầm nào của ai khi 2 người 1 máy: một tay cầm thì của P2, hai thì mỗi người một. */
export const padsForVersus = (pads: ReadPads = browserPads): [number | null, number | null] => {
  const n = pads().filter((p) => p?.connected).length;
  return n === 0 ? [null, null] : n === 1 ? [null, 0] : [0, 1];
};

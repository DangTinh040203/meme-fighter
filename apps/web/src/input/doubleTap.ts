import { Btn } from '@meme/sim';
import type { GameState, InputFrame } from '@meme/sim';
import type { InputSource } from './keyboard.ts';
/** hai lần nhấp cách nhau không quá chừng này tick (0,23 giây) */
export const TAP_TICKS = 14;
const SIDES = Btn.LEFT | Btn.RIGHT;
/** A A hoặc D D = lướt về phía đó, y như bấm L. Có bấm nút khác xen vào thì không tính, kẻo A + U rồi A + J lại thành lướt. */
export class DoubleTapDash implements InputSource {
  #inner: InputSource;
  #was = 0;
  #side = 0;
  #age = 0;
  constructor(inner: InputSource) {
    this.#inner = inner;
  }
  read(s: Readonly<GameState>): InputFrame {
    const v = this.#inner.read(s);
    const pressed = v & SIDES & ~this.#was;
    this.#age++;
    this.#was = v;
    if (v & ~SIDES) {
      this.#side = 0;
      return v;
    }
    if (!pressed) return v;
    const again = pressed === this.#side && this.#age <= TAP_TICKS;
    this.#side = again ? 0 : pressed;
    this.#age = 0;
    return again ? v | Btn.DASH : v;
  }
  dispose(): void {
    this.#inner.dispose();
  }
}

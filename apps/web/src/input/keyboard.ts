import { Btn } from '@meme/sim';
import type { GameState, InputFrame } from '@meme/sim';
export interface InputSource {
  read(state: Readonly<GameState>): InputFrame;
  dispose(): void;
}
export type Action = 'left' | 'right' | 'up' | 'down' | 'light' | 'heavy' | 'special';
export type Bindings = Readonly<Record<Action, readonly string[]>>;
export const P1_KEYS: Bindings = {
  left: ['KeyA'],
  right: ['KeyD'],
  up: ['KeyW'],
  down: ['KeyS'],
  light: ['KeyJ'],
  heavy: ['KeyK'],
  special: ['KeyL'],
};
export const P2_KEYS: Bindings = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  up: ['ArrowUp'],
  down: ['ArrowDown'],
  light: ['Numpad1', 'Comma'],
  heavy: ['Numpad2', 'Period'],
  special: ['Numpad3', 'Slash'],
};
const bit: Record<Action, number> = {
  left: Btn.LEFT,
  right: Btn.RIGHT,
  up: Btn.UP,
  down: Btn.DOWN,
  light: Btn.LIGHT,
  heavy: Btn.HEAVY,
  special: Btn.SPECIAL,
};
export class KeyboardSource implements InputSource {
  #held = new Set<string>();
  #tapped = new Set<string>();
  #target: EventTarget;
  #map = new Map<string, number>();
  #off: (() => void)[] = [];
  constructor(target: EventTarget, keys: Bindings) {
    this.#target = target;
    for (const [a, codes] of Object.entries(keys) as [Action, readonly string[]][])
      for (const c of codes) this.#map.set(c, bit[a]);
    const on = (t: string, fn: (e: Event) => void) => {
      this.#target.addEventListener(t, fn);
      this.#off.push(() => this.#target.removeEventListener(t, fn));
    };
    on('keydown', (e) => {
      const k = e as KeyboardEvent;
      if (typing(k) || !this.#map.has(k.code)) return;
      k.preventDefault();
      if (k.repeat) return;
      this.#held.add(k.code);
      this.#tapped.add(k.code);
    });
    on('keyup', (e) => {
      this.#held.delete((e as KeyboardEvent).code);
    });
    on('blur', () => {
      this.#held.clear();
      this.#tapped.clear();
    });
  }
  read(): InputFrame {
    let v = 0;
    for (const c of [...this.#held, ...this.#tapped]) v |= this.#map.get(c) ?? 0;
    this.#tapped.clear();
    return v;
  }
  dispose(): void {
    for (const f of this.#off) f();
    this.#held.clear();
    this.#tapped.clear();
  }
}
const typing = (e: Event) => {
  const t = (e.target as { tagName?: string } | null)?.tagName;
  return t === 'INPUT' || t === 'TEXTAREA';
};

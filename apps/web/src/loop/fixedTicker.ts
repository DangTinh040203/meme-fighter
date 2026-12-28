const TICK = 1000 / 60;
export class FixedTicker {
  #last: number | null = null;
  #acc = 0;
  readonly #max: number;
  constructor(maxTicksPerPump = 5) {
    this.#max = maxTicksPerPump;
  }
  pump(nowMs: number, onTick: () => void): number {
    if (this.#last === null) {
      this.#last = nowMs;
      return 0;
    }
    let d = nowMs - this.#last;
    if (d <= 0) return 0;
    this.#last = nowMs;
    if (Math.abs(d - TICK) < 1) d = TICK;
    this.#acc += d;
    let n = 0;
    while (this.#acc >= TICK - 1e-6 && n < this.#max) {
      this.#acc -= TICK;
      n++;
      onTick();
    }
    if (n === this.#max) this.#acc = 0;
    return n;
  }
}

const TICK = 1000 / 60;
export class FixedTicker {
  #last: number | null = null;
  #acc = 0;
  readonly #max: number;
  constructor(maxTicksPerPump = 5) {
    this.#max = maxTicksPerPump;
  }
  /** Đã đi được bao nhiêu phần của nhịp kế tiếp (0..1), để vẽ trượt giữa hai nhịp trên màn hình nhanh hơn 60 Hz. */
  get alpha(): number {
    return Math.max(0, Math.min(1, this.#acc / TICK));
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

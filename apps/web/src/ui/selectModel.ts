import type { AiLevel } from '../ai/params.ts';
import type { NavPress } from './nav.ts';
export type Mode = 'versus' | 'training' | 'cpu';
export const LEVELS: readonly AiLevel[] = ['easy', 'normal', 'hard'];
export const COLUMNS = 4;
export interface SelectStart {
  cursor: readonly [number, number];
  stage: number;
  level: AiLevel;
}
type Side = 0 | 1;
/** Logic của màn chọn, không dính tới trang web: ai đang trỏ vào ô nào, ai đã chốt, sân nào, mức nào. */
export class SelectModel {
  readonly mode: Mode;
  /** số ô chọn được (nhân vật + ngẫu nhiên) và số sân */
  readonly #cells: number;
  readonly #stages: number;
  cursor: [number, number];
  locked: [boolean, boolean] = [false, false];
  /** bên đang được chọn khi bấm chuột, hoặc khi chỉ có một người chơi */
  active: Side = 0;
  stage: number;
  level: AiLevel;
  constructor(o: { mode: Mode; cells: number; stages: number; start: SelectStart }) {
    this.mode = o.mode;
    this.#cells = o.cells;
    this.#stages = o.stages;
    this.cursor = [...o.start.cursor];
    this.stage = o.start.stage;
    this.level = o.start.level;
  }
  get ready(): boolean {
    return this.locked[0] && this.locked[1];
  }
  /** Bấm chuột vào một ô: chốt cho bên đang chọn. */
  choose(cell: number): void {
    this.cursor[this.active] = cell;
    this.#lock(this.active);
  }
  /** Bấm vào bảng của một bên để chọn lại. */
  edit(side: Side): void {
    this.locked[side] = false;
    this.active = side;
  }
  act({ p, a }: NavPress): 'fight' | 'leave' | null {
    if (this.ready) {
      if (a === 'ok') return 'fight';
      if (a === 'back') this.edit(this.mode === 'versus' ? p : 1);
      else if (a === 'left' || a === 'right') this.stage = (this.stage + (a === 'left' ? -1 : 1) + this.#stages) % this.#stages;
      else if (this.mode === 'cpu') {
        const i = LEVELS.indexOf(this.level) + (a === 'up' ? 1 : -1);
        this.level = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, i))]!;
      }
      return null;
    }
    const side = this.mode === 'versus' ? p : this.active;
    if (a === 'back') {
      if (this.mode === 'versus' ? this.locked[side] : this.locked[0]) this.edit(this.mode === 'versus' ? side : 0);
      else if (!this.locked[0] && !this.locked[1]) return 'leave';
      return null;
    }
    if (this.locked[side]) return null;
    if (a === 'ok') {
      this.active = side;
      this.#lock(side);
      return null;
    }
    const d = { left: -1, right: 1, up: -COLUMNS, down: COLUMNS }[a],
      to = this.cursor[side] + d;
    if (to >= 0 && to < this.#cells) this.cursor[side] = to;
    return null;
  }
  #lock(side: Side): void {
    this.locked[side] = true;
    const other = side === 0 ? 1 : 0;
    if (!this.locked[other]) this.active = other;
  }
}

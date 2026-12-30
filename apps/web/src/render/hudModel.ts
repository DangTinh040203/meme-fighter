import { METER_BAR, METER_MAX, STAMINA_MAX, WINS_NEEDED, characters, costOf } from '@meme/sim';
import type { FighterState, GameState } from '@meme/sim';
export interface HudView {
  hp: readonly [number, number];
  trail: readonly [number, number];
  meter: readonly [number, number];
  stamina: readonly [number, number];
  clock: string;
  pips: readonly [number, number];
  /** số vạch nộ đã đầy (0..3) */
  bars: readonly [number, number];
  /** đủ nộ cho S + I chưa */
  mega: readonly [boolean, boolean];
  combo: { side: 0 | 1; hits: number; damage: number } | null;
  banner: string | null;
  /** dòng chữ nhỏ phía trên chữ to */
  over: string | null;
  /** số khung từ lúc combo tăng, từ lúc chữ giữa màn hình hiện ra, và từ lúc mỗi người mất máu */
  comboAge: number;
  bannerAge: number;
  hurtAge: readonly [number, number];
}
export class HudModel {
  #trail: [number, number] = [1, 1];
  #hp: [number, number] = [1, 1];
  #wait: [number, number] = [0, 0];
  #combo: { side: 0 | 1; hits: number; damage: number; left: number } | null = null;
  /** máu ngay trước đòn đầu của combo đang ăn, để biết cả combo mất bao nhiêu */
  #before: [number, number] | null = null;
  #hits: [number, number] = [0, 0];
  #frame = 0;
  #comboAt = -99;
  #hurtAt: [number, number] = [-99, -99];
  update(s: Readonly<GameState>): HudView {
    const dt = Math.max(0, s.frame - this.#frame);
    this.#frame = s.frame;
    this.#before ??= [s.fighters[0].hp, s.fighters[1].hp];
    for (const i of [0, 1] as const) {
      const f = s.fighters[i];
      const max = characters[f.char].maxHp,
        hp = f.hp / max;
      if (f.comboHits < this.#hits[i]) this.#before[i] = Math.round(this.#hp[i] * max); // combo mới nối ngay sau combo cũ
      if (f.comboHits === 0) this.#before[i] = f.hp;
      this.#hits[i] = f.comboHits;
      if (hp < this.#hp[i]) {
        this.#wait[i] = 30 + dt;
        this.#hurtAt[i] = s.frame;
      }
      if (hp > this.#hp[i]) this.#trail[i] = hp;
      this.#hp[i] = hp;
      const over = Math.max(0, dt - this.#wait[i]);
      this.#wait[i] = Math.max(0, this.#wait[i] - dt);
      this.#trail[i] = Math.max(hp, this.#trail[i] - 0.01 * over);
      const n = f.comboHits;
      if (n >= 2 && this.#combo?.hits !== n) this.#comboAt = s.frame;
      if (n >= 2) this.#combo = { side: i === 0 ? 1 : 0, hits: n, damage: Math.max(0, this.#before[i] - f.hp), left: 45 };
    }
    if (this.#combo && s.fighters[this.#combo.side === 0 ? 1 : 0].comboHits < 2) {
      this.#combo.left -= dt;
      if (this.#combo.left <= 0) this.#combo = null;
    }
    return {
      hp: [...this.#hp],
      trail: [...this.#trail],
      meter: [s.fighters[0].meter / METER_MAX, s.fighters[1].meter / METER_MAX],
      bars: [Math.trunc(s.fighters[0].meter / METER_BAR), Math.trunc(s.fighters[1].meter / METER_BAR)],
      mega: [mega(s.fighters[0]), mega(s.fighters[1])],
      stamina: [s.fighters[0].stamina / STAMINA_MAX, s.fighters[1].stamina / STAMINA_MAX],
      clock: s.rules.infiniteTime ? '∞' : String(Math.ceil(s.timer / 60)),
      pips: [Math.min(2, s.wins[0]), Math.min(2, s.wins[1])],
      combo:
        this.#combo && s.phase !== 'matchEnd'
          ? { side: this.#combo.side, hits: this.#combo.hits, damage: this.#combo.damage }
          : null,
      banner: bannerFor(s),
      over: overFor(s),
      comboAge: s.frame - this.#comboAt,
      bannerAge: bannerAge(s),
      hurtAge: [s.frame - this.#hurtAt[0], s.frame - this.#hurtAt[1]],
    };
  }
}
/** chữ K.O. đập xuống trước, rồi mới tới lời cà khịa */
const mega = (f: Readonly<FighterState>): boolean => f.meter >= costOf('super', f.form);
export const KO_FRAMES = 45;
/** Chữ hiện ra được mấy khung. Hết trận thì sim đứng yên, nên chữ người thắng phải nằm sẵn đúng cỡ. */
export function bannerAge(s: Readonly<GameState>): number {
  if (s.phase === 'intro') return s.phaseFrame % 50;
  if (s.phase === 'fight') return s.phaseFrame;
  if (s.phase === 'matchEnd') return 99;
  const ko = s.fighters.some((f) => f.hp <= 0);
  return ko && s.phaseFrame >= KO_FRAMES ? s.phaseFrame - KO_FRAMES : s.phaseFrame;
}
export function overFor(s: Readonly<GameState>): string | null {
  if (s.phase !== 'intro' || s.phaseFrame >= 150 || s.rules.infiniteTime) return null;
  return s.wins[0] === WINS_NEEDED - 1 && s.wins[1] === WINS_NEEDED - 1 ? 'FINAL ROUND' : `ROUND ${s.round}`;
}
export function bannerFor(s: Readonly<GameState>): string | null {
  if (s.phase === 'intro') return s.phaseFrame < 150 ? String(3 - Math.trunc(s.phaseFrame / 50)) : null;
  if (s.phase === 'fight') return s.phaseFrame < 45 ? 'FIGHT!' : null;
  if (s.phase === 'roundEnd') {
    if (s.fighters.every((f) => f.hp > 0)) return 'TIME UP';
    if (s.phaseFrame < KO_FRAMES) return 'K.O.';
    const w = s.roundWinner;
    return w === 0 || w === 1
      ? s.fighters[w].hp === characters[s.fighters[w].char].maxHp
        ? 'FLAWLESS. WOW.'
        : 'REKT!'
      : 'DOUBLE REKT!';
  }
  return s.winner === 'draw'
    ? 'DRAW'
    : s.winner === null
      ? null
      : `${characters[s.fighters[s.winner].char].name.toUpperCase()} WINS`;
}

import { METER_MAX, STAMINA_MAX, characters } from '@meme/sim';
import type { GameState } from '@meme/sim';
export interface HudView {
  hp: readonly [number, number];
  trail: readonly [number, number];
  meter: readonly [number, number];
  stamina: readonly [number, number];
  clock: string;
  pips: readonly [number, number];
  combo: { side: 0 | 1; hits: number } | null;
  banner: string | null;
  /** số khung từ lúc combo tăng, từ lúc chữ giữa màn hình đổi, và từ lúc mỗi người mất máu */
  comboAge: number;
  bannerAge: number;
  hurtAge: readonly [number, number];
}
export class HudModel {
  #trail: [number, number] = [1, 1];
  #hp: [number, number] = [1, 1];
  #wait: [number, number] = [0, 0];
  #combo: { side: 0 | 1; hits: number; left: number } | null = null;
  #frame = 0;
  #comboAt = -99;
  #banner: string | null = null;
  #bannerAt = -99;
  #hurtAt: [number, number] = [-99, -99];
  update(s: Readonly<GameState>): HudView {
    const dt = Math.max(0, s.frame - this.#frame);
    this.#frame = s.frame;
    for (const i of [0, 1] as const) {
      const f = s.fighters[i];
      const hp = f.hp / characters[f.char].maxHp;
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
      if (n >= 2) this.#combo = { side: i === 0 ? 1 : 0, hits: n, left: 45 };
    }
    if (this.#combo && s.fighters[this.#combo.side === 0 ? 1 : 0].comboHits < 2) {
      this.#combo.left -= dt;
      if (this.#combo.left <= 0) this.#combo = null;
    }
    const banner = bannerFor(s);
    if (banner !== this.#banner) {
      this.#banner = banner;
      this.#bannerAt = s.frame;
    }
    return {
      hp: [...this.#hp],
      trail: [...this.#trail],
      meter: [s.fighters[0].meter / METER_MAX, s.fighters[1].meter / METER_MAX],
      stamina: [s.fighters[0].stamina / STAMINA_MAX, s.fighters[1].stamina / STAMINA_MAX],
      clock: s.rules.infiniteTime ? '∞' : String(Math.ceil(s.timer / 60)),
      pips: [Math.min(2, s.wins[0]), Math.min(2, s.wins[1])],
      combo: this.#combo ? { side: this.#combo.side, hits: this.#combo.hits } : null,
      banner,
      comboAge: s.frame - this.#comboAt,
      bannerAge: s.frame - this.#bannerAt,
      hurtAge: [s.frame - this.#hurtAt[0], s.frame - this.#hurtAt[1]],
    };
  }
}
export function bannerFor(s: Readonly<GameState>): string | null {
  if (s.phase === 'intro') return s.phaseFrame < 150 ? String(3 - Math.trunc(s.phaseFrame / 50)) : null;
  if (s.phase === 'fight') return s.phaseFrame < 45 ? 'ĐÁNH!' : null;
  if (s.phase === 'roundEnd') {
    if (s.fighters.every((f) => f.hp > 0)) return 'HẾT GIỜ';
    const w = s.roundWinner;
    return w === 0 || w === 1
      ? s.fighters[w].hp === characters[s.fighters[w].char].maxHp
        ? 'CÒN ĐÚNG CÁI NỊT'
        : 'TOANG!'
      : 'CÙNG TOANG!';
  }
  return s.winner === 'draw'
    ? 'HOÀ'
    : s.winner === null
      ? null
      : `${characters[s.fighters[s.winner].char].name.toUpperCase()} THẮNG`;
}

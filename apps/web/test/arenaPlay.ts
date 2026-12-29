import { characterIds, createMatch, step } from '@meme/sim';
import type { ArenaId, CharacterId, GameState } from '@meme/sim';
import type { AiLevel } from '../src/ai/ai.ts';
import { ai } from './bots.ts';

/** Đánh hết một trận trên một sân. Đồng hồ hiệp luôn chạy nên 40.000 khung là thừa cho ba hiệp. */
export function playIn(
  arena: ArenaId | null,
  chars: readonly [CharacterId, CharacterId],
  level: AiLevel,
  seed: number,
  watch?: (s: GameState) => void,
): GameState {
  const s = createMatch(...chars, { arena }),
    p1 = ai(level)(seed, 0),
    p2 = ai(level)(seed + 55, 1);
  for (let i = 0; i < 40_000 && s.phase !== 'matchEnd'; i++) {
    step(s, p1(s), p2(s));
    watch?.(s);
  }
  return s;
}
export const MATCHUPS: readonly (readonly [CharacterId, CharacterId])[] = characterIds.flatMap((a) =>
  characterIds.filter((b) => b !== a).map((b) => [a, b] as const),
);
export interface Tally {
  /** % thắng của từng nhân vật khi đấu ba người kia */
  win: Record<string, number>;
  /** % số lần người của sân gây đòn trúng, trên mỗi người */
  hit: number;
  /** số lần quay đầu khi đang đi, trên 1000 khung đánh */
  turns: number;
  unfinished: number;
}
export function tally(arena: ArenaId | null, level: AiLevel, seeds: number): Tally {
  const won: Record<string, number> = {},
    played: Record<string, number> = {};
  let spawned = 0,
    hits = 0,
    turns = 0,
    frames = 0,
    unfinished = 0;
  for (const chars of MATCHUPS)
    for (let k = 0; k < seeds; k++) {
      const dir: [number, number] = [0, 0],
        since: [number, number] = [0, 0];
      const end = playIn(arena, chars, level, 1 + k * 7919, (s) => {
        for (const e of s.events) {
          if (e.type === 'hazardWarn') spawned++;
          if (e.type === 'hazardHit') hits++;
        }
        if (s.phase !== 'fight') return;
        frames++;
        s.fighters.forEach((f, i) => {
          const d = f.action === 'run' ? Math.sign(f.vx) : 0;
          if (!d) return;
          // đổi chiều trong vòng nửa giây mới tính là đi tới đi lui
          if (dir[i] && d !== dir[i] && s.frame - since[i]! < 30) turns++;
          dir[i] = d;
          since[i] = s.frame;
        });
      });
      if (end.phase !== 'matchEnd') unfinished++;
      chars.forEach((c, i) => {
        played[c] = (played[c] ?? 0) + 1;
        won[c] = (won[c] ?? 0) + (end.winner === i ? 1 : end.winner === 'draw' ? 0.5 : 0);
      });
    }
  return {
    win: Object.fromEntries(Object.entries(won).map(([c, n]) => [c, Math.round((100 * n) / played[c]!)])),
    hit: spawned ? (100 * hits) / (2 * spawned) : 0,
    turns: (1000 * turns) / Math.max(1, frames),
    unfinished,
  };
}

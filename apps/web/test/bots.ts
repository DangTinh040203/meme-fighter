// apps/web/test/bots.ts
import { Btn, characters, createMatch, isActionable, step } from '@meme/sim';
import type { CharacterId, GameState, InputFrame, MoveId, PlayerIndex } from '@meme/sim';
import { rng } from '../../../packages/sim/test/helpers.ts';
import { createAi } from '../src/ai/ai.ts';
import type { AiLevel } from '../src/ai/ai.ts';

export type Player = (seed: number, me: PlayerIndex) => (s: Readonly<GameState>) => InputFrame;
export const PAIRS = [
  ['doge', 'gigachad'],
  ['gigachad', 'doge'],
  ['doge', 'doge'],
  ['gigachad', 'gigachad'],
] as const;
const { LEFT, RIGHT, UP, DOWN, LIGHT, HEAVY, SPECIAL } = Btn;
const dice = (seed: number, me: PlayerIndex) => {
  const r = rng(Math.imul(seed + 1, 2654435761) ^ (me * 40503));
  r();
  r();
  return (n: number) => r() % n;
};
const view = (s: Readonly<GameState>, me: PlayerIndex) => {
  const self = s.fighters[me],
    foe = s.fighters[me === 0 ? 1 : 0],
    toward = foe.x >= self.x ? RIGHT : LEFT;
  return { self, foe, toward, back: toward ^ 3, gap: Math.abs(foe.x - self.x) / 100 };
};

export const ai =
  (level: AiLevel): Player =>
  (seed, me) => {
    const a = createAi({ level, seed, me });
    return (s) => a.read(s);
  };
/** Bấm loạn: đổi phím mỗi 6 đến 20 khung, một nửa thời gian là đi tới. */
export const masher: Player = (seed, me) => {
  const r = dice(seed, me);
  let left = 0,
    way = 0,
    button = 0;
  return (s) => {
    if (left-- <= 0) {
      left = 6 + r(15);
      way = r(100);
      const k = r(100);
      button = k < 28 ? LIGHT : k < 56 ? HEAVY : k < 82 ? SPECIAL : k < 86 ? HEAVY | SPECIAL : 0;
    }
    const { toward, back } = view(s, me);
    return (
      button |
      (way < 50
        ? toward
        : way < 60
          ? 0
          : way < 72
            ? back
            : way < 82
              ? toward | UP
              : way < 86
                ? UP
                : way < 95
                  ? DOWN
                  : back | DOWN)
    );
  };
};
/** Người mới: đi thẳng tới, tới gần thì Mạnh hoặc tới + Chiêu, đỡ 30% số đòn và trễ 20 khung. */
export const beginner: Player = (seed, me) => {
  const r = dice(seed, me),
    past: boolean[] = [];
  let was = false,
    guard = 0,
    wait = 0,
    release = 0;
  return (s) => {
    const { foe, toward, back, gap } = view(s, me);
    past.push(foe.action === 'move');
    const seen = past.length > 20 && past.shift()!;
    if (seen && !was && r(100) < 30) guard = 24;
    was = seen;
    if (guard > 0) {
      guard--;
      return back;
    }
    if (release > 0) {
      release--;
      return 0;
    }
    if (gap > 80) return toward;
    if (wait-- > 0) return 0;
    wait = 12 + r(25);
    release = 2;
    return r(100) < 60 ? HEAVY : SPECIAL | toward;
  };
};
const KEYS: Partial<Record<MoveId, InputFrame>> = {
  standL: LIGHT,
  standH: HEAVY,
  crouchL: DOWN | LIGHT,
  crouchH: DOWN | HEAVY,
  neutralS: SPECIAL,
  upS: UP | SPECIAL,
  downS: DOWN | SPECIAL,
};
/** Tới cách `range` px rồi lặp mãi một đòn, nghỉ ngẫu nhiên 0 đến `pause` khung. `jumpH`: nhảy vào từ `range - 40` đến `range` px, đá 16 khung trước khi chạm đất. */
export const spam =
  (id: MoveId, range: number, pause: number): Player =>
  (seed, me) => {
    const r = dice(seed, me);
    let wait = 0,
      release = false;
    return (s) => {
      const { self, toward, back, gap } = view(s, me);
      let fall = 0;
      if (release) {
        release = false;
        return 0;
      }
      if (id === 'jumpH' && self.action === 'jump') {
        for (let y = self.y, vy = self.vy; y > 0 && fall < 90; fall++) {
          y += vy;
          vy -= characters[self.char].gravity;
        }
        release = !self.airAttackUsed && fall <= 16;
        return release ? HEAVY : 0;
      }
      if (self.action === 'prejump') return toward | UP; // hướng nhảy chốt ở khung rời đất
      if (!isActionable(self)) return 0;
      if (gap > range) return toward;
      if (id === 'jumpH' && gap < range - 40) return back;
      if (wait-- > 0) return 0;
      wait = r(pause + 1);
      if (id === 'jumpH') return toward | UP;
      release = true;
      return KEYS[id] ?? SPECIAL | toward;
    };
  };
/** Đánh hết một trận; `watch` được gọi sau mỗi khung. */
export function play(
  chars: readonly [CharacterId, CharacterId],
  a: Player,
  b: Player,
  seed: number,
  watch?: (s: GameState) => void,
): GameState {
  const s = createMatch(...chars),
    p1 = a(seed, 0),
    p2 = b(seed + 55, 1);
  while (s.phase !== 'matchEnd') {
    step(s, p1(s), p2(s));
    watch?.(s);
  }
  return s;
}
/** % số trận `a` thắng: 4 cặp nhân vật, đổi bên, mỗi kiểu `n` trận. */
export function winRate(a: Player, b: Player, n: number, seed = 1): number {
  let won = 0;
  for (const chars of PAIRS)
    for (const side of [0, 1] as const)
      for (let i = 0; i < n; i++)
        if (play(chars, side ? b : a, side ? a : b, seed + i * 7919 + side * 104729).winner === side) won++;
  return (100 * won) / (8 * n);
}
const ATTACKS = [
  ['doge', 'standL', 60],
  ['doge', 'standH', 74],
  ['doge', 'crouchL', 62],
  ['doge', 'crouchH', 78],
  ['doge', 'forwardS', 170],
  ['doge', 'downS', 76],
  ['doge', 'neutralS', 300],
  ['doge', 'jumpH', 170],
  ['gigachad', 'standL', 62],
  ['gigachad', 'standH', 78],
  ['gigachad', 'crouchL', 64],
  ['gigachad', 'crouchH', 82],
  ['gigachad', 'neutralS', 220],
  ['gigachad', 'jumpH', 120],
] as const;
const JUMP = { doge: 14280, gigachad: 9120 };
/** Kẻ lặp đòn đánh vào AI, máu luôn đầy, không có nộ. guard: % đòn mặt đất đỡ được lúc rảnh tay; antiAir: % cú nhảy vào bị chiêu lên đánh rớt. */
export function drill(level: AiLevel, frames: number, seed = 1): { guard: number; antiAir: number } {
  let free = 0,
    guarded = 0,
    jumps = 0,
    shotDown = 0;
  for (const [foe, id, range] of ATTACKS)
    for (const me of ['doge', 'gigachad'] as const) {
      const s = createMatch(foe, me, { infiniteTime: true }),
        p1 = spam(id, range, 50)(seed, 0),
        p2 = ai(level)(seed, 1);
      let inAir = false;
      while (s.frame < frames * (id === 'jumpH' ? 6 : 1)) {
        // cú nhảy hiếm hơn nên chạy lâu hơn
        const could = isActionable(s.fighters[1]),
          was = s.fighters[0].action;
        step(s, p1(s), p2(s));
        const [f, target] = s.fighters;
        if (was === 'prejump' && f.action === 'jump') {
          inAir = could && Math.abs(f.x + f.facing * JUMP[foe] - target.x) < 6000;
          if (inAir) jumps++;
        }
        for (const e of s.events) {
          const touch = e.type === 'hit' || e.type === 'block';
          if (inAir) {
            if (touch || (e.type === 'land' && e.fighter === 0)) {
              inAir = false;
              if (e.fighter === 1 && e.type === 'hit' && e.move === 'upS') shotDown++;
            }
          } else if (touch && could && e.fighter === 0 && id !== 'jumpH') {
            free++;
            if (e.type === 'block') guarded++;
          }
        }
        for (const q of s.fighters) {
          q.hp = characters[q.char].maxHp;
          q.meter = 0;
        }
      }
    }
  return { guard: (100 * guarded) / free, antiAir: (100 * shotDown) / jumps };
}

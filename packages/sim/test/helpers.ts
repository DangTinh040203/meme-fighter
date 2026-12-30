import { INTRO_FRAMES, characters, createMatch, isActionable, step } from '../src/index.ts';
import type { CharacterId, GameEvent, GameState, InputFrame, PlayerIndex, Rules } from '../src/index.ts';

/** Máu đầy của từng nhân vật: test trừ từ đây, để chỉnh cân bằng khỏi phải sửa test. */
export const HP = {
  doge: characters.doge.maxHp,
  gigachad: characters.gigachad.maxHp,
  locksmith: characters.locksmith.maxHp,
  oiia: characters.oiia.maxHp,
  cocky: characters.cocky.maxHp,
} as const;

export interface FightOptions {
  gap?: number;
  at?: number;
  hp?: [number, number];
  meter?: [number, number];
  rules?: Partial<Rules>;
}

/** Trận đã qua intro. gap = khoảng cách hai tâm (px), at = điểm giữa (px, mặc định 320). */
export function fight(p1: CharacterId, p2: CharacterId, o: FightOptions = {}): GameState {
  const s = createMatch(p1, p2, o.rules);
  run(s, INTRO_FRAMES);
  if (o.gap !== undefined) {
    s.fighters[0].x = Math.trunc(((o.at ?? 320) - o.gap / 2) * 100);
    s.fighters[1].x = s.fighters[0].x + o.gap * 100;
  }
  if (o.meter) [s.fighters[0].meter, s.fighters[1].meter] = o.meter;
  if (o.hp) [s.fighters[0].hp, s.fighters[1].hp] = o.hp;
  return s;
}
/** Giữ nguyên input trong n khung, trả về mọi sự kiện. */
export function run(s: GameState, n: number, a: InputFrame = 0, b: InputFrame = 0): GameEvent[] {
  const events: GameEvent[] = [];
  for (let i = 0; i < n; i++) {
    step(s, a, b);
    events.push(...s.events);
  }
  return events;
}
export function runUntil(s: GameState, done: (s: GameState) => boolean, a: InputFrame = 0, b: InputFrame = 0): number {
  for (let i = 1; i <= 400; i++) {
    step(s, a, b);
    if (done(s)) return i;
  }
  throw new Error('runUntil: quá 400 khung');
}
/** Gọi ngay sau khung chạm đòn. Số dương: `attacker` cử động được trước. */
export function advantage(s: GameState, attacker: PlayerIndex, defenderInput: InputFrame = 0): number {
  const defender = attacker === 0 ? 1 : 0;
  let a = -1,
    d = -1;
  for (let i = 1; i < 400 && (a < 0 || d < 0); i++) {
    step(s, attacker === 0 ? 0 : defenderInput, attacker === 0 ? defenderInput : 0);
    if (a < 0 && isActionable(s.fighters[attacker])) a = i;
    if (d < 0 && isActionable(s.fighters[defender])) d = i;
  }
  return d - a;
}
/** xorshift32, để test ngẫu nhiên nhưng lặp lại được */
export function rng(seed: number): () => number {
  let x = seed >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    return x;
  };
}

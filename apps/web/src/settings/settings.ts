import { P1_KEYS, P2_KEYS } from '../input/keyboard.ts';
import type { Action, Bindings } from '../input/keyboard.ts';
export type KeyPair = readonly [Bindings, Bindings];
export interface Settings {
  volume: { master: number; music: number; sfx: number };
  muted: boolean;
  inputDelay: number;
  keys: KeyPair;
}
export const DEFAULTS: Settings = {
  volume: { master: 80, music: 50, sfx: 90 },
  muted: false,
  inputDelay: 2,
  keys: [P1_KEYS, P2_KEYS],
};
const KEY = 'meme.settings';
const int = (v: unknown, lo: number, hi: number, d: number): number =>
  typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi ? v : d;
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});
const ACTIONS = Object.keys(P1_KEYS) as Action[];
export const isReserved = (code: string): boolean => code === '' || /^(Escape|Enter|Tab|F\d+|Meta.*|ContextMenu)$/.test(code);
function readKeys(v: unknown): KeyPair {
  const seen = new Set<string>();
  const one = (x: unknown): Bindings | null => {
    const o = rec(x);
    const out = {} as Record<Action, string[]>;
    for (const a of ACTIONS) {
      const c = o[a];
      if (!Array.isArray(c) || c.length === 0) return null;
      for (const k of c) {
        if (typeof k !== 'string' || isReserved(k) || seen.has(k)) return null;
        seen.add(k);
      }
      out[a] = c as string[];
    }
    return out;
  };
  const list = Array.isArray(v) ? v : [];
  const a = one(list[0]);
  const b = one(list[1]);
  return a && b ? [a, b] : DEFAULTS.keys;
}
export function parseSettings(text: string | null): Settings {
  let o: Record<string, unknown> = {};
  try {
    o = rec(JSON.parse(text ?? '{}'));
  } catch {
    /* hỏng thì dùng mặc định */
  }
  const v = rec(o.volume);
  const d = DEFAULTS;
  return {
    volume: {
      master: int(v.master, 0, 100, d.volume.master),
      music: int(v.music, 0, 100, d.volume.music),
      sfx: int(v.sfx, 0, 100, d.volume.sfx),
    },
    muted: typeof o.muted === 'boolean' ? o.muted : d.muted,
    inputDelay: int(o.inputDelay, 0, 4, d.inputDelay),
    keys: readKeys(o.keys),
  };
}
export class SettingsStore {
  #value: Settings;
  #storage: Pick<Storage, 'getItem' | 'setItem'>;
  #subs = new Set<(s: Settings) => void>();
  constructor(storage: Pick<Storage, 'getItem' | 'setItem'>) {
    this.#storage = storage;
    let t: string | null = null;
    try {
      t = storage.getItem(KEY);
    } catch {
      /* chế độ riêng tư */
    }
    this.#value = parseSettings(t);
  }
  get value(): Settings {
    return this.#value;
  }
  update(change: Partial<Settings>): void {
    this.#value = { ...this.#value, ...change };
    try {
      this.#storage.setItem(KEY, JSON.stringify(this.#value));
    } catch {
      /* vẫn dùng được trong phiên này */
    }
    for (const f of this.#subs) f(this.#value);
  }
  onChange(fn: (s: Settings) => void): () => void {
    this.#subs.add(fn);
    return () => {
      this.#subs.delete(fn);
    };
  }
}
export function rebind(keys: KeyPair, player: 0 | 1, action: Action, code: string): KeyPair {
  if (isReserved(code)) return keys;
  const old = keys[player][action];
  const next = keys.map((b) => ({ ...b })) as [Record<Action, readonly string[]>, Record<Action, readonly string[]>];
  for (const p of [0, 1] as const)
    for (const a of ACTIONS)
      if (next[p][a].includes(code) && !(p === player && a === action))
        next[p][a] = next[p][a].length > 1 ? next[p][a].filter((c) => c !== code) : old;
  next[player][action] = [code];
  return next;
}

import { characters, forms } from './characters/index.ts';
import { HASTE_DASH, HASTE_RUN, POWER_RUN, ROUND_FRAMES, STAMINA_MAX, START_X } from './constants.ts';
import type {
  CharacterDef,
  CharacterId,
  FighterState,
  GameEventType,
  GameState,
  MoveDef,
  MoveId,
  PlayerIndex,
  Rules,
} from './types.ts';
export const otherPlayer = (i: PlayerIndex): PlayerIndex => (i === 0 ? 1 : 0);
/** Số liệu của nhân vật ở dạng đang dùng. */
export const defFor = (char: CharacterId, form: 0 | 1): CharacterDef => (form ? forms[char] : undefined) ?? characters[char];
export const defOf = (f: FighterState): CharacterDef => {
  const d = defFor(f.char, f.form);
  return (f.power && d.powered) || d;
};
const percent = (v: number, p: number): number => Math.trunc((v * p) / 100);
export const runOf = (f: FighterState): number =>
  percent(percent(defOf(f).run, f.haste ? HASTE_RUN : 100), f.power ? POWER_RUN : 100);
export const dashOf = (f: FighterState): number => percent(defOf(f).dash, f.haste ? HASTE_DASH : 100);
export const moveOf = (f: FighterState): MoveDef | null => (f.action === 'move' && f.move ? defOf(f).moves[f.move] : null);
const ONCE: readonly MoveId[] = ['j4', 'j5', 'launch', 'sweep', 'dashJ', 'airJ2', 'neutralS', 'forwardS', 'upS', 'downS', 'airS', 'throwJ', 'extra', 'extra2'];
/** Bit của đòn trong `comboUsed`; 0 = đòn nhẹ và tuyệt chiêu, dùng lại thoải mái. */
export const onceBit = (id: MoveId): number => (ONCE.includes(id) ? 1 << ONCE.indexOf(id) : 0);
/** Đánh dấu đòn này đã dùng trong combo. Trả về true nếu đã quá số lần được phép. */
export function spend(d: FighterState, a: FighterState, id: MoveId): boolean {
  const bit = onceBit(id);
  const again = bit << ONCE.length;
  if (!(d.comboUsed & bit)) {
    d.comboUsed |= bit;
    return false;
  }
  const over = !defOf(a).twice?.includes(id) || (d.comboUsed & again) !== 0;
  d.comboUsed |= again;
  return over;
}
/** Bắt đầu đếm combo lại từ đầu. */
export function clearCombo(f: FighterState): void {
  f.comboHits = 0;
  f.comboMoves = 0;
  f.comboUsed = 0;
}
export function createFighter(char: CharacterId, i: PlayerIndex, meter: number): FighterState {
  return {
    char,
    x: START_X[i],
    y: 0,
    vx: 0,
    vy: 0,
    facing: i === 0 ? 1 : -1,
    hp: characters[char].maxHp,
    meter,
    action: 'idle',
    actionFrame: 0,
    move: null,
    moveEnd: 0,
    contact: 'none',
    hitDone: false,
    armorUsed: 0,
    holdLeft: 0,
    stun: 0,
    airAttackUsed: false,
    airJumpUsed: false,
    airDashUsed: false,
    airUltUsed: false,
    dashLeft: 0,
    approach: false,
    planted: false,
    stamina: STAMINA_MAX,
    pushVel: 0,
    pushLeft: 0,
    pushRebound: false,
    comboHits: 0,
    comboMoves: 0,
    comboUsed: 0,
    input: 0,
    bufButton: 0,
    bufDir: 0,
    bufAge: 0,
    bufJump: false,
    bufHeld: false,
    repeated: false,
    heldJ: 0,
    heldU: 0,
    readyAt: {},
    jumpGrace: false,
    chainFrom: null,
    chainLeft: 0,
    haste: 0,
    power: 0,
    stealth: 0,
    hidden: false,
    steal: 0,
    form: 0,
    formLeft: 0,
    ambush: false,
    ageJ: 99,
    ageK: 99,
    hurt: false,
    throwable: true,
    sealed: 0,
    charge: 0,
    gains: 0,
  };
}
export function createMatch(p1: CharacterId, p2: CharacterId, rules: Partial<Rules> = {}): GameState {
  return {
    frame: 0,
    phase: 'intro',
    phaseFrame: 0,
    timer: ROUND_FRAMES,
    round: 1,
    wins: [0, 0],
    roundWinner: null,
    winner: null,
    hitstop: 0,
    freeze: 0,
    cinematic: null,
    rules: { infiniteTime: false, autoRefill: false, arena: null, ...rules },
    fighters: [createFighter(p1, 0, 0), createFighter(p2, 1, 0)],
    arenaClock: 0,
    arenaStruck: [0, 0],
    projectiles: [],
    objects: [],
    nextProjectileId: 1,
    events: [],
  };
}
const copy = (f: FighterState): FighterState => ({ ...f, readyAt: { ...f.readyAt } });
export function cloneState(s: GameState): GameState {
  return {
    ...s,
    wins: [s.wins[0], s.wins[1]],
    cinematic: s.cinematic ? { ...s.cinematic } : null,
    rules: { ...s.rules },
    arenaStruck: [s.arenaStruck[0], s.arenaStruck[1]],
    fighters: [copy(s.fighters[0]), copy(s.fighters[1])],
    projectiles: s.projectiles.map((p) => ({ ...p })),
    objects: s.objects.map((o) => ({ ...o })),
    events: s.events.map((e) => ({ ...e })),
  };
}
export function hashState(s: GameState): number {
  let h = 0x811c9dc5;
  const byte = (b: number) => {
    h = Math.imul(h ^ (b & 255), 0x01000193);
  };
  const visit = (v: unknown): void => {
    if (typeof v === 'number') {
      byte(1);
      byte(v);
      byte(v >> 8);
      byte(v >> 16);
      byte(v >> 24);
    } else if (typeof v === 'boolean') byte(v ? 3 : 2);
    else if (v === null) byte(4);
    else if (typeof v === 'string') {
      byte(5);
      for (let i = 0; i < v.length; i++) byte(v.charCodeAt(i));
    } else if (Array.isArray(v)) {
      byte(6);
      byte(v.length);
      for (const x of v) visit(x);
    } else {
      byte(7);
      const o = v as Record<string, unknown>;
      for (const k of Object.keys(o).sort()) if (k !== 'events') visit(o[k]);
    }
  };
  visit(s);
  return h >>> 0;
}
export function emit(s: GameState, type: GameEventType, fighter: PlayerIndex, move: MoveId | null = null, value = 0): void {
  const f = s.fighters[fighter];
  s.events.push({ frame: s.frame, type, fighter, move, x: f.x, y: f.y, value });
}

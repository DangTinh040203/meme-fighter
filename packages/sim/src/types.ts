export type CharacterId = 'doge' | 'gigachad';
export type PlayerIndex = 0 | 1;
export type InputFrame = number;
export const Btn = { LEFT: 1, RIGHT: 2, UP: 4, DOWN: 8, LIGHT: 16, HEAVY: 32, SPECIAL: 64 } as const;
export type NormalId = 'standL' | 'standL2' | 'standL3' | 'standH' | 'standH2' | 'crouchL' | 'crouchH' | 'jumpL' | 'jumpH';
export type SpecialId = 'neutralS' | 'forwardS' | 'upS' | 'downS';
export type MoveId = NormalId | SpecialId | 'super';
export type Guard = 'mid' | 'low' | 'overhead' | 'unblockable';
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface HitWindow {
  from: number;
  to: number;
  box: Box;
}
export type Behavior =
  | { type: 'projectile'; frame: number; box: Box; speed: number; range: number | null }
  | { type: 'dash'; from: number; to: number; dx: number; dy: number; stopOnContact: boolean }
  | { type: 'invuln'; from: number; to: number }
  | { type: 'armor'; from: number; to: number; hits: number }
  | { type: 'counter'; from: number; to: number; damage: number; recovery: number }
  | { type: 'commandGrab'; range: number; lock: number; recovery: number; grabsHitstun: boolean }
  | { type: 'cinematic'; duration: number; hits: readonly { at: number; damage: number }[] }
  | { type: 'multiHitField'; from: number; duration: number; hits: number; interval: number; damage: number };
export interface MoveDef {
  name: string;
  kind: 'light' | 'heavy' | 'special' | 'super';
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  guard: Guard;
  hitstun: number;
  blockstun: number;
  pushHit: number;
  pushBlock: number;
  hitstop: number;
  knockdown: boolean;
  hitboxes: readonly HitWindow[];
  behaviors: readonly Behavior[];
}
export interface CharacterDef {
  id: CharacterId;
  name: string;
  tagline: string;
  maxHp: number;
  walkF: number;
  walkB: number;
  runF: number;
  runB: number;
  jumpVy: number;
  jumpVx: number;
  gravity: number;
  stand: Box;
  crouch: Box;
  air: Box;
  push: Box;
  moves: Record<MoveId, MoveDef>;
}
export type ActionId =
  | 'idle'
  | 'walkF'
  | 'walkB'
  | 'runF'
  | 'runB'
  | 'crouch'
  | 'prejump'
  | 'jump'
  | 'move'
  | 'hitstun'
  | 'blockstun'
  | 'falling'
  | 'knockdown'
  | 'grabbed'
  | 'ko';
export interface FighterState {
  char: CharacterId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  meter: number;
  action: ActionId;
  actionFrame: number;
  move: MoveId | null;
  moveEnd: number;
  contact: 'none' | 'hit' | 'block';
  hitDone: boolean;
  armorUsed: number;
  holdLeft: number;
  stun: number;
  crouching: boolean;
  airAttackUsed: boolean;
  pushVel: number;
  pushLeft: number;
  pushRebound: boolean;
  comboHits: number;
  comboMoves: number;
  input: InputFrame;
  bufButton: number;
  bufDir: number;
  bufAge: number;
  sinceHeavy: number;
  sinceSpecial: number;
  /** hướng vừa bấm gần nhất (Btn.LEFT/RIGHT) và đã bao nhiêu khung, để nhận ra bấm đúp */
  tapDir: number;
  tapAge: number;
  /** hướng đang chạy nhanh, 0 = không */
  run: number;
  /** đòn vừa ra trong chuỗi J J J hoặc K K, còn bao nhiêu khung để bấm tiếp */
  chainFrom: MoveId | null;
  chainLeft: number;
}
export interface Projectile {
  id: number;
  owner: PlayerIndex;
  move: MoveId;
  x: number;
  y: number;
  dir: 1 | -1;
  traveled: number;
}
export type GameEventType =
  | 'roundStart'
  | 'fight'
  | 'moveStart'
  | 'hit'
  | 'block'
  | 'armor'
  | 'counter'
  | 'grab'
  | 'projectileSpawn'
  | 'projectileClash'
  | 'superFreeze'
  | 'cinematicStart'
  | 'cinematicHit'
  | 'cinematicEnd'
  | 'land'
  | 'knockdown'
  | 'ko'
  | 'roundEnd'
  | 'matchEnd';
export interface GameEvent {
  frame: number;
  type: GameEventType;
  fighter: PlayerIndex;
  move: MoveId | null;
  x: number;
  y: number;
  value: number;
}
export type Winner = 0 | 1 | 'draw' | null;
export interface Rules {
  infiniteTime: boolean;
  autoRefill: boolean;
}
export interface GameState {
  frame: number;
  phase: 'intro' | 'fight' | 'roundEnd' | 'matchEnd';
  phaseFrame: number;
  timer: number;
  round: number;
  wins: [number, number];
  roundWinner: Winner;
  winner: Winner;
  hitstop: number;
  freeze: number;
  cinematic: { attacker: PlayerIndex; frame: number } | null;
  rules: Rules;
  fighters: [FighterState, FighterState];
  projectiles: Projectile[];
  nextProjectileId: number;
  events: GameEvent[];
}

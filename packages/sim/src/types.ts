export type CharacterId = 'doge' | 'gigachad' | 'locksmith';
export type PlayerIndex = 0 | 1;
export type InputFrame = number;
export const Btn = {
  LEFT: 1,
  RIGHT: 2,
  UP: 4,
  DOWN: 8,
  ATTACK: 16,
  JUMP: 32,
  SKILL: 64,
  DASH: 128,
  SUPER: 256,
  BURST: 512,
} as const;
export type NormalId = 'j1' | 'j2' | 'j3' | 'j4' | 'launch' | 'sweep' | 'dashJ' | 'airJ' | 'airJ2';
export type SpecialId = 'neutralS' | 'forwardS' | 'upS' | 'downS' | 'airS';
export type MoveId = NormalId | SpecialId | 'throwJ' | 'burst' | 'ult' | 'airUlt' | 'super';
export type Guard = 'mid' | 'unblockable';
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
  /** đòn nhiều nhịp: mỗi cửa sổ đánh trúng một lần, chỉ cửa sổ cuối mới làm ngã hoặc hất tung; bỏ trống = dùng `damage` của đòn */
  damage?: number;
}
export type Behavior =
  | { type: 'projectile'; frame: number; box: Box; speed: number; range: number | null }
  | { type: 'dash'; from: number; to: number; dx: number; dy: number; stopOnContact: boolean }
  /** lơ lửng tại chỗ, không rơi; đang thấp hơn `minY` thì bay dần lên tới đó, nên vừa rời đất đã bấm vẫn ra đủ đòn */
  | { type: 'hover'; from: number; to: number; minY: number }
  /**
   * Đòn trên không phải chạm đất mới xong: còn bay thì dừng ở khung `frame - 1`, chạm đất lúc nào cũng nhảy thẳng tới khung `frame`.
   * Các khung từ `frame` tới hết là phần hở (hoặc sóng chấn động) dưới đất. Đi cùng `dash` thì lao tiếp tới khi chạm đất; đặt `frame` = `dash.to` + 1.
   */
  | { type: 'landing'; frame: number }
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
  /** đòn nhiều nhịp: nhịp cuối trúng thì khựng lâu chừng này, cho kịp nhìn cú kết */
  finishStop?: number;
  knockdown: boolean;
  /** ngã từ từ: còn đang bay thì vẫn ăn đòn tiếp được, chạm đất mới tính là ngã */
  juggle?: boolean;
  /** hất đối thủ lên trời với vận tốc này; 0 = không */
  launch: number;
  /** đẩy đi ngang khi bị hất; bỏ trống = bay thẳng lên */
  launchVx?: number;
  /** trúng người đang bay mà chưa ngã thì họ nảy lên chừng này; bỏ trống = JUGGLE_VY */
  bounce?: number;
  /** trúng người đang bay thì đóng thẳng xuống sàn với vận tốc này */
  spike?: number;
  hitboxes: readonly HitWindow[];
  behaviors: readonly Behavior[];
}
export interface CharacterDef {
  id: CharacterId;
  name: string;
  tagline: string;
  maxHp: number;
  run: number;
  dash: number;
  jumpVy: number;
  jumpVx: number;
  gravity: number;
  stand: Box;
  air: Box;
  push: Box;
  moves: Record<MoveId, MoveDef>;
}
export type ActionId =
  | 'idle'
  | 'run'
  | 'guard'
  | 'dash'
  | 'prejump'
  | 'jump'
  | 'move'
  | 'hitstun'
  | 'blockstun'
  | 'dizzy'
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
  airAttackUsed: boolean;
  airJumpUsed: boolean;
  airDashUsed: boolean;
  /** mỗi lần nhảy chỉ một tuyệt chiêu trên không, nhảy tầng hai cũng không được thêm */
  airUltUsed: boolean;
  dashLeft: number;
  /** đang lướt áp sát (S + L) */
  approach: boolean;
  stamina: number;
  pushVel: number;
  pushLeft: number;
  pushRebound: boolean;
  comboHits: number;
  comboMoves: number;
  /** những đòn nặng và chiêu đã trúng mình trong combo này, mỗi đòn một bit */
  comboUsed: number;
  input: InputFrame;
  bufButton: number;
  bufDir: number;
  bufAge: number;
  /** nút I đang chờ là của cú nhảy (K bấm trước hoặc cùng lúc): phải rời đất rồi mới ra */
  bufJump: boolean;
  /** tuyệt chiêu mặt đất vừa ra từ thế rảnh tay: K tới trễ một hai khung vẫn đổi sang nhảy được */
  jumpGrace: boolean;
  /** đòn vừa ra trong chuỗi J J J, còn bao nhiêu khung để bấm tiếp */
  chainFrom: MoveId | null;
  chainLeft: number;
  /** đầu khung này có vật được không; chốt trước khi hai bên cử động để không thiên vị P1 */
  throwable: boolean;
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
  | 'dash'
  | 'airJump'
  | 'guardBreak'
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

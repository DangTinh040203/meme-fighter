import type { ArenaId } from './arena.ts';
export type CharacterId = 'doge' | 'gigachad' | 'locksmith' | 'oiia' | 'cocky';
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
export type NormalId = 'j1' | 'j2' | 'j3' | 'j4' | 'j5' | 'launch' | 'sweep' | 'dashJ' | 'airJ' | 'airJ2';
/** `extra`: đòn thứ hai của một chiêu, xem `followUp` và `whenBuffed` */
export type SpecialId = 'neutralS' | 'forwardS' | 'upS' | 'downS' | 'airS' | 'extra' | 'extra2';
/** W + I và J + K */
export type SupportId = 'support' | 'transform';
export type MoveId = NormalId | SpecialId | SupportId | 'throwJ' | 'burst' | 'ult' | 'airUlt' | 'super';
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
export type BuffId = 'haste' | 'power' | 'stealth';
export type ObjectKind = 'decoy' | 'trap';
export type Behavior =
  /** `shots` viên, cách nhau `every` khung; bỏ trống = một viên */
  | { type: 'projectile'; frame: number; box: Box; speed: number; range: number | null; shots?: number; every?: number; x?: number; y?: number; vy?: number; life?: number; hits?: number; interval?: number; returns?: boolean; blocksSkill?: boolean; /** trúng đủ nhịp rồi vẫn đứng lại tới hết `life`, không đánh ai nữa: phân thân */ lingers?: boolean; /** chạm người rồi vẫn rơi tiếp tới sàn, không khựng lại giữa trời */ drops?: boolean }
  /** tác dụng kéo dài `duration` khung sau khi động tác tới khung `frame` */
  | { type: 'buff'; frame: number; buff: BuffId; duration: number }
  /** hồi dần `total` máu; bị đánh giữa chừng thì mất phần còn lại */
  | { type: 'heal'; from: number; to: number; total: number }
  | { type: 'transform'; frame: number; duration: number }
  /** gáy: tới khung `from` được một nấc `gains`, cứ gồng thêm `every` khung thì thêm một nấc (đi cùng `charge` có `at` = `from`). Đang gáy mà mất máu hay bị túm thì mất sạch */
  | { type: 'crow'; from: number; every: number }
  /** hiện ra sau lưng đối thủ, cách tâm họ `gap` px */
  | { type: 'teleport'; frame: number; gap: number; rise?: number; reach?: number; /** `far`: phía bên kia của họ so với mình */ to?: 'foe' | 'far' | 'shot' }
  /** đặt một vật xuống sàn, cách chân `x` px, tồn tại `life` khung, sau `arm` khung mới có tác dụng với người đang dính đòn, `wary` khung với người còn tỉnh. `touch`: vùng chạm; `blast`: vùng nổ (chỉ Doge giả) */
  | { type: 'object'; frame: number; kind: ObjectKind; x: number; life: number; arm: number; wary: number; touch: Box; blast: Box }
  /** bấm U trong khoảng này thì ra `extra` (hoặc `extra2`); `onHit`: phải trúng rồi mới được */
  | { type: 'followUp'; from: number; onHit: boolean; into?: 'extra' | 'extra2' }
  /** `laps`: chia quãng đường làm ngần này lượt, hết mỗi lượt thì quay đầu chạy ngược lại, xuyên qua người. Bị đỡ hay trúng nhịp cuối thì đứng lại ngay */
  | { type: 'dash'; from: number; to: number; dx: number; dy: number; stopOnContact: boolean; laps?: number; /** đi xuyên qua đối thủ rồi dừng ở phía bên kia, cách họ chừng này px; xa quá thì đi hết `dx`. Đi cùng `laps: 1` */ past?: number }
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
  | { type: 'commandGrab'; range: number; lock: number; recovery: number; grabsHitstun: boolean; air?: boolean; /** vừa giữ vừa chạy tới, px */ carry?: number; /** chạy tới tường thì đập luôn, sát thương thành ngần này phần trăm */ wallPct?: number; /** đòn bắt trên không mà nhấc được cả người đang đứng khựng */ hoists?: true; /** túm được thì kéo sát vào còn cách chừng này px, thả ra là vừa tầm đánh tiếp */ hug?: number; /** giật qua đầu: thả ra thì đối thủ ở phía bên kia, cách `hug` px */ over?: true; /** túm được cả người đang bị tung trên không */ catches?: true }
  | { type: 'cinematic'; duration: number; hits: readonly { at: number; damage: number }[] }
  /** `reach`: chỉ trúng người cách mình không quá chừng này px; bỏ trống = cả sân */
  | { type: 'multiHitField'; from: number; duration: number; hits: number; interval: number; damage: number; reach?: number }
  /** giữ nút của chính đòn đó thì đứng ở khung `at` thêm tối đa `max` khung; gồng đầy thì sát thương thành `pct` phần trăm và hất lên `fullLaunch`. Đừng đặt hành vi nào khác đúng khung `at` */
  | { type: 'charge'; at: number; max: number; pct: number; fullLaunch?: number; /** đối thủ đang khựng thì đánh luôn, không gồng: giữ phím vẫn nối được combo */ quick?: true };
export interface MoveDef {
  name: string;
  kind: 'light' | 'heavy' | 'special' | 'super' | 'support';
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
  /** kéo đối thủ lại, còn cách chừng này px; bị đỡ thì chỉ kéo nửa đường */
  pullTo?: number;
  /** két nhả người: hết giờ khoá thì hất lên với vận tốc này */
  spitUp?: number;
  /** thể lực phải trả để ra chiêu */
  stamina?: number;
  /** đang có tác dụng này mà bấm lại thì ra `extra` thay vì chiêu này */
  whenBuffed?: BuffId;
  /** S + J của người này dùng được cả trên không */
  air?: true;
  /** trúng thì huỷ được sang W + J hoặc nhảy theo, như đòn hất tung */
  frees?: true;
  /** trúng người đang bay thì dí họ xuống với vận tốc này; chạm đất họ vẫn đứng, khựng tiếp */
  plant?: number;
  /** đòn nhiều nhịp: mỗi nhịp trúng thì mang đối thủ theo, giữ họ cách mình chừng này px tới nhịp sau */
  carries?: { x: number; y: number };
  /** đòn mặt đất mà hết lúc còn trên không: được cử động như đang nhảy, không phải chờ chạm đất */
  freeInAir?: true;
  /** đòn trên không: trúng thì người đánh nảy lên với vận tốc này và được đánh tiếp trên không */
  bounceUp?: number;
  seal?: number;
  guardBreak?: true;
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
  /** % sát thương phải nhận; bỏ trống = 100 */
  takes?: number;
  noAirJump?: true;
  /** chuỗi J dưới đất, bỏ trống = j1 j2 j3 j4 */
  chain?: readonly MoveId[];
  /** số khung đứng lại sau mỗi cú J rồi mới ra cú kế trong chuỗi, xem characters/paced.ts */
  beat?: number;
  /** hai nút cùng ra một chiêu thì chờ chung: đòn này tính là đòn kia */
  sameAs?: Partial<Record<MoveId, MoveId>>;
  /** các đòn được dùng hai lần trong một combo, thay vì một */
  twice?: readonly MoveId[];
  /** một combo dài tối đa mấy đòn; bỏ trống = COMBO_MOVES_MAX */
  comboMoves?: number;
  /** mỗi lần vật trúng (hoặc gáy) thì đau thêm `pct` phần trăm tới hết hiệp, tối đa `max` lần */
  gains?: { max: number; pct: number; /** chỉ tăng nhờ `crow`, vật trúng thì không */ crow?: true };
  /** số liệu dùng thay lúc đang có tác dụng `power`: chỉ khác vùng đánh, tầm túm và giáp, số khung phải giữ y nguyên */
  powered?: CharacterDef;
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
  /** đang bị dí xuống sàn, xem `plant` */
  planted: boolean;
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
  /** nút đang chờ là do giữ phím chứ không phải vừa bấm */
  bufHeld: boolean;
  /** đòn đang ra là do giữ phím: J không tự gồng */
  repeated: boolean;
  /** J và U đã giữ được bao nhiêu khung */
  heldJ: number;
  heldU: number;
  /** lúc sớm nhất (theo `arenaClock`, không tính khung đứng hình) mà từng chiêu ra lại được; đổi thì thay cả bảng, đừng sửa tại chỗ */
  readyAt: Readonly<Partial<Record<MoveId, number>>>;
  /** tuyệt chiêu mặt đất vừa ra từ thế rảnh tay: K tới trễ một hai khung vẫn đổi sang nhảy được */
  jumpGrace: boolean;
  /** đòn vừa ra trong chuỗi J J J, còn bao nhiêu khung để bấm tiếp */
  chainFrom: MoveId | null;
  chainLeft: number;
  /** số khung còn lại của từng tác dụng, 0 = không có */
  haste: number;
  power: number;
  stealth: number;
  /** đầu khung này có đang tàng hình không; xét một lần cho cả hai bên trước khi ai kịp ra đòn */
  hidden: boolean;
  /** máu hút được, cộng vào đầu khung sau: hai bên trúng nhau cùng lúc thì không ai được cộng trước */
  steal: number;
  /** 1 = đang biến hình; hết giờ mà còn dở đòn thì đánh nốt đòn đó rồi mới về dạng thường */
  form: 0 | 1;
  formLeft: number;
  /** đòn đang ra được tung từ trong bóng tối: đau hơn */
  ambush: boolean;
  /** số khung từ lần bấm J và K gần nhất, để nhận ra J + K */
  ageJ: number;
  ageK: number;
  /** Đã mất máu trong hiệp này; hồi đầy lại cũng không còn là PERFECT. */
  hurt: boolean;
  /** đầu khung này có vật được không; chốt trước khi hai bên cử động để không thiên vị P1 */
  throwable: boolean;
  /** Thời gian khóa U (seal) */
  /** số lần vật trúng trong hiệp, xem `CharacterDef.gains` */
  gains: number;
  sealed: number;
  /** Thời gian đang gồng chiêu (charge) */
  charge: number;
}
export interface Projectile {
  id: number;
  owner: PlayerIndex;
  move: MoveId;
  x: number;
  y: number;
  dir: 1 | -1;
  traveled: number;
  /** số khung đã tồn tại */
  age: number;
  /** số nhịp đã trúng, và còn bao nhiêu khung tới nhịp sau */
  struck: number;
  wait: number;
  /** xương ném đang bay về */
  back: boolean;
  /** dạng của người bắn lúc bắn */
  form: 0 | 1;
  /** loạt đạn: viên trúng đầu tiên mới tính là một đòn mới trong combo */
  lead: boolean;
}
/** Vật đặt trên sàn. Mỗi người tối đa một. */
export interface StageObject {
  owner: PlayerIndex;
  kind: ObjectKind;
  move: MoveId;
  form: 0 | 1;
  x: number;
  facing: 1 | -1;
  /** số khung còn lại */
  left: number;
  age: number;
  /** Doge giả: số khung tới lúc nổ, 0 = chưa châm. Két: số khung còn đóng cửa nhốt người, 0 = đang há miệng chờ */
  fuse: number;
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
  | 'buff'
  | 'heal'
  | 'teleport'
  | 'objectSpawn'
  | 'objectBlow'
  | 'objectGone'
  | 'trapShut'
  | 'transform'
  | 'formEnd'
  | 'reveal'
  | 'knockdown'
  | 'ko'
  | 'sealed'
  | 'gains'
  /** sân: sắp gây đòn (`value` = chiều), trúng `fighter`, bị `fighter` đỡ */
  | 'hazardWarn'
  | 'hazardHit'
  | 'hazardBlock'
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
  /** sân có luật riêng; `null` = sân thường */
  arena: ArenaId | null;
}
export interface GameState {
  /** số khung trận đã chạy trong hiệp, và lần gây đòn gần nhất của sân đã trúng từng người */
  arenaClock: number;
  arenaStruck: [number, number];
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
  objects: StageObject[];
  nextProjectileId: number;
  events: GameEvent[];
}

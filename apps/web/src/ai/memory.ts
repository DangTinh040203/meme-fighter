import { DASH_FRAMES, HOVER_RISE, STAGE_LEFT, STAGE_RIGHT, defFor, findBehavior, isSpent } from '@meme/sim';
import type { ActionId, CharacterDef, FighterState, GameState, MoveId, ObjectKind, PlayerIndex } from '@meme/sim';

export interface SeenShot {
  id: number;
  move: MoveId;
  /** dạng lúc ném: hết giờ biến hình rồi viên đạn vẫn là đạn của dạng đó */
  form: 0 | 1;
  x: number;
  dir: 1 | -1;
  left: number;
} // left: còn bay được bao xa
export interface SeenObject {
  kind: ObjectKind;
  x: number;
  /** két đã sập, hoặc Doge giả sắp nổ */
  busy: boolean;
}
export interface Seen {
  clock: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  action: ActionId;
  actionFrame: number;
  move: MoveId | null;
  moveEnd: number;
  stun: number;
  form: 0 | 1;
  haste: boolean;
  /** đang tàng hình: mọi thứ khác là hình ảnh cuối cùng còn thấy được */
  hidden: boolean;
  shots: readonly SeenShot[];
  objects: readonly SeenObject[];
}
type Look = Omit<Seen, 'clock' | 'hidden' | 'shots' | 'objects'>;
const lookAt = (f: Readonly<FighterState>): Look => ({
  x: f.x,
  y: f.y,
  vx: f.vx,
  vy: f.vy,
  facing: f.facing,
  action: f.action,
  actionFrame: f.actionFrame,
  move: f.move,
  moveEnd: f.moveEnd,
  stun: f.stun,
  form: f.form,
  haste: f.haste > 0,
});
/** Trí nhớ về đối thủ: mỗi khung ghi một bản rút gọn, chỉ đưa ra bản cũ `delay` khung. */
export class Memory {
  #foe: PlayerIndex;
  #delay: number;
  #past: Seen[] = [];
  #clock = 0;
  #moving = false;
  /** chỗ đứng cuối cùng trước khi họ tàng hình */
  #lastSeen: Look | null = null;
  constructor(me: PlayerIndex, delay: number) {
    this.#foe = me === 0 ? 1 : 0;
    this.#delay = delay;
  }
  /** Gọi đúng một lần mỗi khung. `dt` = số khung trận đã chạy từ bản ghi đó tới bây giờ. */
  look(s: Readonly<GameState>): { seen: Seen; dt: number } {
    if (this.#moving) this.#clock++; // không đếm lúc hai bên đứng hình
    this.#moving = s.phase === 'fight' && s.hitstop === 0 && s.freeze === 0 && s.cinematic === null;
    const f = s.fighters[this.#foe],
      hidden = f.stealth > 0;
    // không gian lận: người tàng hình thì chỉ còn nhớ chỗ thấy họ lần cuối, coi như đang đứng yên ở đó
    if (!hidden) this.#lastSeen = lookAt(f);
    else if (this.#lastSeen?.action !== 'idle')
      this.#lastSeen = {
        ...(this.#lastSeen ?? lookAt(f)),
        y: 0,
        vx: 0,
        vy: 0,
        action: 'idle',
        actionFrame: 0,
        move: null,
        moveEnd: 0,
        stun: 0,
      };
    this.#past.push({
      clock: this.#clock,
      ...this.#lastSeen!,
      hidden,
      shots: s.projectiles
        .filter((q) => q.owner === this.#foe && !isSpent(s, q))
        .map((q) => ({
          id: q.id,
          move: q.move,
          form: q.form,
          x: q.x,
          dir: q.dir,
          left: (findBehavior(defFor(f.char, q.form).moves[q.move], 'projectile')?.range ?? Infinity) - q.traveled,
        })),
      objects: s.objects.filter((o) => o.owner === this.#foe).map((o) => ({ kind: o.kind, x: o.x, busy: o.fuse > 0 })),
    });
    if (this.#past.length > this.#delay + 1) this.#past.shift();
    const seen = this.#past[0]!;
    return { seen, dt: this.#clock - seen.clock };
  }
}
/** Đối thủ sẽ ở đâu sau 0, 1, 2... khung nếu không bấm gì mới: đi tiếp, rơi theo quỹ đạo, lướt theo dữ liệu chiêu. */
export function predict(o: Seen, c: CharacterDef, steps: number): { x: number; y: number }[] {
  const m = o.action === 'move' && o.move ? c.moves[o.move] : undefined,
    dash = findBehavior(m, 'dash'),
    hover = findBehavior(m, 'hover'),
    landing = findBehavior(m, 'landing'),
    n = dash ? dash.to - dash.from + 1 : 1;
  const glide = o.action === 'dash' ? Math.max(0, DASH_FRAMES - o.actionFrame) : 0; // đang lướt thì chưa rơi
  let { x, y, vx, vy } = o;
  const path = [{ x, y }];
  for (let k = 1; k <= steps; k++) {
    const f = o.actionFrame + k;
    if (hover && f >= hover.from && f <= hover.to) {
      y = Math.max(y, Math.min(hover.minY, y + HOVER_RISE));
      vx = 0;
      vy = 0;
    } else if (landing && dash && f >= dash.from) {
      // lao tới khi chạm đất rồi đứng yên tại đó
      if (y > 0) {
        x += (dash.dx / n) * o.facing;
        y = Math.max(0, y + dash.dy / n);
      }
      vx = 0;
      vy = 0;
    } else if (dash && f >= dash.from && f <= dash.to) {
      x += (dash.dx / n) * o.facing;
      y += dash.dy / n;
      vx = 0;
      vy = 0;
    } else {
      if (o.action === 'dash' && k > glide && y === 0) vx = 0;
      x += vx;
      if (y > 0 || vy > 0) {
        y += vy;
        if (k > glide) vy -= c.gravity;
        if (y <= 0) {
          y = 0;
          vx = 0;
          vy = 0;
        }
      }
    }
    x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, x));
    path.push({ x, y });
  }
  return path;
}

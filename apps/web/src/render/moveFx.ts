import { findBehavior, moveOf } from '@meme/sim';
import type { FighterState, MoveId } from '@meme/sim';
import type { Voice } from '../audio/cues.ts';
import type { Sfx } from '../audio/synth.ts';
/** Một hình hiệu ứng (tên pose trong tools/art/fx.ts) gắn với một chiêu. Toạ độ px logic so với chân người ra đòn, x về phía trước mặt, y hướng lên. */
export interface MoveFx {
  /** bắt đầu từ actionFrame này và hiện trong `frames` khung */
  at: number;
  frames: number;
  /** các hình lần lượt, chia đều cho cả đoạn; có `each` thì lặp vòng */
  sprites: readonly string[];
  each?: number;
  x: number;
  y: number;
  /** px mỗi khung */
  vx?: number;
  vy?: number;
  scale?: number;
  /** phóng to dần tới cỡ này ở cuối đoạn */
  scaleTo?: number;
  angle?: number;
  spin?: number;
  /** dính theo nhân vật, hay nằm lại chỗ lúc sinh ra */
  follow?: boolean;
  behind?: boolean;
  /** phân thân: `sprites` là tên dáng của chính người ra đòn, vẽ bằng bộ hình họ đang mặc */
  self?: true;
  /** quay mặt ngược với người ra đòn */
  back?: true;
  /** hình là chữ: quay mặt bên nào cũng không lật ngược */
  text?: true;
  /** `y` tính từ mặt sàn chứ không từ bàn chân: người ra đòn đang bay mà hiệu ứng nổ dưới đất */
  ground?: boolean;
  /** toạ độ tính từ bàn chân đối thủ; họ không ở phía trước trong tầm chừng này px thì tính từ điểm cách mình chừng đó, sát sàn */
  foe?: number;
  fade?: boolean;
  /** cộng ánh sáng vào nền thay vì che nền: quầng sáng, chớp */
  glow?: boolean;
  /** độ đậm, 1 nếu bỏ trống */
  alpha?: number;
  /** rung màn hình lúc bắt đầu, cùng thang với effects.ts */
  shake?: number;
  /** kêu lúc bắt đầu, kể cả khi đánh hụt */
  sfx?: Sfx;
  voice?: Voice;
  /** `at` đếm từ lúc bắt đầu ôm người (`hold`) hay bắt đầu gồng (`charge`): hai lúc đó actionFrame đứng yên */
  clock?: 'hold' | 'charge';
}
/** Các khung liên tiếp của một hiệu ứng vẽ tay: tên1, tên2... */
export const frames = (name: string, n = 6): string[] => Array.from({ length: n }, (_, i) => `${name}${i + 1}`);
/** Hình đang vẽ hiệu ứng nào, tới khung thứ mấy; null = đang ẩn. */
export type Showing = { fx: MoveFx; t: number } | null;
/** Lần đầu hình này vẽ hiệu ứng `fx`? Đừng đòi t = 0: máy khựng thì khung đầu có thể không bao giờ được vẽ. */
export const starts = (last: Showing, fx: MoveFx, t: number): boolean => !last || last.fx !== fx || t < last.t;
/** Hiệu ứng `x` đang ở khung thứ mấy của nó; số âm = chưa tới, hoặc lúc này không ôm, không gồng. */
export function fxTime(f: Readonly<FighterState>, x: Pick<MoveFx, 'at' | 'clock'>): number {
  if (!x.clock) return f.actionFrame - x.at;
  const m = moveOf(f as FighterState);
  if (x.clock === 'hold') return f.holdLeft > 0 ? (findBehavior(m, 'commandGrab')?.lock ?? 0) - f.holdLeft - x.at : -1;
  return f.charge > 0 && f.actionFrame === findBehavior(m, 'charge')?.at ? f.charge - x.at : -1;
}
/** Đòn thường: huỷ sang đòn khác rồi thì hiệu ứng vẫn nằm lại chỗ cũ diễn cho hết, không tắt ngang. */
const LINGER: readonly MoveId[] = ['j1', 'j2', 'j3', 'j4', 'j5', 'dashJ', 'launch', 'sweep'];
/** Hiệu ứng còn dở của đòn thường vừa bị huỷ, tính tiếp từ khung `frame`; null = đã diễn hết. */
export function tailTime(tail: { fx: Pick<MoveFx, 'frames'>; t: number; frame: number }, now: number): number | null {
  const t = tail.t + now - tail.frame;
  return now >= tail.frame && t < tail.fx.frames ? t : null;
}
export const lingers = (from: MoveId | null, to: MoveId | null): boolean => from !== null && from !== to && LINGER.includes(from);
export type MoveFxTable = Partial<Record<MoveId, readonly MoveFx[]>>;
interface Place {
  x: number;
  y: number;
}
/** Gốc toạ độ của hiệu ứng, px logic: chân người ra đòn, hoặc chân đối thủ nếu hiệu ứng có `foe`. */
export function anchorOf(fx: MoveFx, me: Place, facing: number, foe: Place): Place {
  if (fx.foe === undefined) return me;
  const far = (foe.x - me.x) * facing;
  return far > -60 && far <= fx.foe ? foe : { x: me.x + facing * fx.foe, y: 0 };
}

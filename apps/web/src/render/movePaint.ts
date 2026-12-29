/** Phần của một chiêu vẽ bằng nét (thứ không có trong tấm ảnh hiệu ứng). Mọi thứ tính thẳng từ khung của chiêu, không nhớ gì, nên tua lại vẫn y hệt. */
import type { MoveId } from '@meme/sim';
import type { Pen } from './cinematics/engine.ts';
export interface PaintAt {
  /** khung của chiêu, có phần lẻ khi màn hình nhanh hơn 60 Hz */
  f: number;
  /** bàn chân người ra đòn trên màn hình, px logic, y hướng xuống */
  x: number;
  y: number;
  floor: number;
  facing: 1 | -1;
  /** bàn chân đối thủ, cho đòn hiện ngay trên người họ */
  foe?: { x: number; y: number };
  /** người chơi muốn ít chuyển động */
  calm: boolean;
  /** số khung đã gồng của đòn gồng được */
  charge?: number;
}
/** `back` nằm sau hai nhân vật, `front` nằm trước */
export type MovePaint = (back: Pen, front: Pen, at: PaintAt) => void;
export type MovePaintTable = Partial<Record<MoveId, MovePaint>>;

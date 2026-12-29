import type { MoveId } from '@meme/sim';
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
  /** hình có chữ: không lật gương khi quay mặt sang trái */
  upright?: boolean;
  behind?: boolean;
  fade?: boolean;
  /** rung màn hình lúc bắt đầu, cùng thang với effects.ts */
  shake?: number;
}
/** Các khung liên tiếp của một hiệu ứng vẽ tay: tên1, tên2... */
export const frames = (name: string, n = 6): string[] => Array.from({ length: n }, (_, i) => `${name}${i + 1}`);
export type MoveFxTable = Partial<Record<MoveId, readonly MoveFx[]>>;

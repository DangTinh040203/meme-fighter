import type Phaser from 'phaser';
import type { GameState, PlayerIndex } from '@meme/sim';
/** Cảnh riêng của đại chiêu (`s.cinematic` khác null), phủ kín màn hình. Tạo ở khung đầu, gọi `update` mỗi lần vẽ, `destroy` khi hết cảnh. */
export interface CinematicView {
  /** true = lúc này cả màn hình là đen trắng */
  readonly grey: boolean;
  /** `f` từ 0 tới duration, có phần lẻ khi màn hình nhanh hơn 60 Hz. Vẽ đúng dù bị gọi nhảy khung hay gọi hai lần một khung. */
  update(f: number): void;
  destroy(): void;
}
/** `stage`: tên texture của sàn đang đấu. */
export type MakeCinematic = (scene: Phaser.Scene, s: Readonly<GameState>, attacker: PlayerIndex, stage: string) => CinematicView;

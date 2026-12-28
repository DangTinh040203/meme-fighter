import type Phaser from 'phaser';
import type { GameState, PlayerIndex } from '@meme/sim';
/** Cảnh riêng của đại chiêu (`s.cinematic` khác null). Tạo ở khung đầu, gọi `update` mỗi lần vẽ, `destroy` khi hết cảnh. */
export interface CinematicView {
  /** true = cảnh tự vẽ cả hai nhân vật, sàn đấu và nhân vật thật được che đi */
  readonly fullScreen: boolean;
  /** true = cả màn hình thành đen trắng */
  readonly grey: boolean;
  /** `frame` là s.cinematic.frame, từ 0 tới duration. Phải vẽ đúng dù bị gọi nhảy khung hay gọi hai lần một khung. */
  update(s: Readonly<GameState>, frame: number): void;
  destroy(): void;
}
export type MakeCinematic = (scene: Phaser.Scene, s: Readonly<GameState>, attacker: PlayerIndex) => CinematicView;

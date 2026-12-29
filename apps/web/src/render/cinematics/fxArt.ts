/** Mọi hình hiệu ứng mà các cảnh mượn từ sheet fx, gom về một chỗ cho dễ thay. Nhiều hình thì chiếu lần lượt, chia đều trong khoảng `from`..`to` của lớp. */
export const FX_ART = {
  glint: ['gigachadStar1'],
  coin: ['coin1'],
  blast: ['smash1', 'smash2', 'smash3', 'smash4'],
} as const satisfies Record<string, readonly string[]>;
export type FxName = keyof typeof FX_ART;

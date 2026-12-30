import type { Sheet } from '../effects.ts';
/** Hiệu ứng riêng của mèo vàng (mèo thường dùng tấm `more`), chỉ tải khi người này vào trận. Sửa xong chạy: node tools/art/pictures/importFx.ts oiia */
export const sheets: readonly Sheet[] = [
  ['goldClaw', 'fx-goldclaw', 130, 'center'],
  ['goldRing', 'fx-goldring', 170, 'center'],
  // luồng nắng dài hết màn hình: vẽ to gấp đôi trong trận
  ['sunbeam', 'fx-sunbeam', 320, 'center', { rows: 3, cols: 2 }],
];

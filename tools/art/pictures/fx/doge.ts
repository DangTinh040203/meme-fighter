import type { Sheet } from '../effects.ts';
/**
 * Hiệu ứng riêng của Doge (kem, cam, xanh tên lửa) và Swole Doge (lửa đỏ cam), chỉ tải khi người này vào trận.
 * Sửa xong chạy: node tools/art/pictures/fx/doge.recut.ts (cắt lại mấy tấm lệch lưới) rồi node tools/art/pictures/importFx.ts doge
 */
export const sheets: readonly Sheet[] = [
  ['d3bone', 'fx-d3-bone', 86, 'center'],
  ['d3bonehit', 'fx-d3-bonehit', 100, 'center'],
  ['d3zoom', 'fx-d3b-zoom', 130, 'center'],
  ['d3jet', 'fx-d3-jet', 150, 'top'],
  ['d3liftoff', 'fx-d3b-liftoff', 170, 'bottom', { fade: true }],
  ['d3boom', 'fx-d3-boom', 160, 'center'],
  ['d3fists', 'fx-d3b-fists', 140, 'center'],
  ['d3slam', 'fx-d3b-slam', 175, 'bottom', { fade: true }],
  // Swole Doge
  ['d3wave', 'fx-d3b-wave', 200, 'bottom'],
  ['d3erupt', 'fx-d3-erupt', 120, 'bottom'],
  ['d3twister', 'fx-d3-twister', 165, 'bottom'],
  ['d3meteor', 'fx-d3-meteor', 105, 'center'],
  ['d3burn', 'fx-d3-burn', 120, 'center'],
];

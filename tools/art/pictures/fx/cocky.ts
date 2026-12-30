import type { Sheet } from '../effects.ts';
/** bộ này nhiều hình to nên nén mạnh hơn */
export const quality = 0.42;
/**
 * Hiệu ứng riêng của Cocky (bụi đất, lông gà đỏ, nắng sớm) và lão gà miền Tây (nước sông, thóc vàng), chỉ tải khi người này vào trận.
 * Sửa xong chạy: node tools/art/pictures/importFx.ts cocky
 */
export const sheets: readonly Sheet[] = [
  ['ckHit', 'fx-ck-hit', 110, 'center'],
  ['ckArc', 'fx-ck-arc', 130, 'center', { flip: true }],
  ['ckFlurry', 'fx-ck-flurry', 130, 'center', { rows: 3, take: 3 }],
  ['ckDust', 'fx-ck-dust', 150, 'bottom', { fade: true }],
  ['ckHeel', 'fx-ck-heel', 160, 'bottom', { rows: 3, cells: [0, 1, 2, 3, 4, 6], fade: true }],
  ['ckEgg', 'fx-ck-egg', 120, 'center', { rows: 3, cells: [0, 1, 2, 3, 7, 8], round: true }],
  ['ckCrow', 'fx-ck-crow', 160, 'center', { dim: 46, edge: 0.012 }],
  ['ckAura', 'fx-ck-aura', 120, 'bottom', { take: 4 }],
  ['ckPlume', 'fx-ck-feathers', 130, 'center'],
  ['ckBag', 'fx-ck-bag', 96, 'center', { rows: 3, cells: [0, 1, 2, 3, 4, 5], solid: true }],
  ['ckSack', 'fx-ck-stuffed', 130, 'center', { rows: 3, cells: [0, 1, 3, 4, 7, 8], solid: true }],
  // dạng miền Tây
  ['cfArc', 'fx-ck-jade', 140, 'center', { cells: [2, 3, 4, 5], take: 4 }],
  ['cfThrust', 'fx-ck-thrust', 180, 'center', { rows: 3, cells: [2, 3, 3, 4, 7, 8] }],
  ['cfLate', 'fx-ck-late', 130, 'center'],
  ['cfSplash', 'fx-ck-splash', 150, 'bottom', { fade: true }],
  ['cfHat', 'fx-ck-hat', 82, 'center', { rows: 3, take: 3, solid: true }],
  ['cfChick', 'fx-ck-chicks', 104, 'bottom', { rows: 3, cells: [0, 1, 2, 3, 6, 2], solid: true }],
  ['cfRice', 'fx-ck-rice', 130, 'center'],
  ['cfGiant', 'fx-ck-giant', 170, 'bottom', { solid: true }],
  ['cfTea', 'fx-ck-tea', 110, 'bottom', { trim: 6, take: 3 }],
  ['cfMist', 'fx-ck-mist', 124, 'bottom'],
];

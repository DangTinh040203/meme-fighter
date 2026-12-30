import type { Sheet } from '../effects.ts';
/** Hiệu ứng riêng của Safecracker và Day Job, chỉ tải khi người này vào trận. Sửa xong chạy: node tools/art/pictures/importFx.ts locksmith */
/** Mười bảy tấm trong một ảnh: nén mạnh hơn một chút cho vừa 3,5 MB. Hình to đóng đúng cỡ tấm gốc, `ZOOM` trong locksmithFx.ts phóng lại lúc vẽ. */
export const quality = 0.52;
export const sheets: readonly Sheet[] = [
  // Safecracker: vàng đồng và xanh ngọc
  ['chainLock', 'fx-l3-chain', 130, 'center', { crisp: 120 }],
  ['bigLock', 'fx-l3-lock', 140, 'center', { trim: 8 }],
  ['backDoor', 'fx-l3-door', 140, 'bottom'],
  ['goldDial', 'fx-l3-dial', 140, 'center'],
  ['keyHook', 'fx-l3-hook', 150, 'center', { trim: 6 }],
  ['keyNail', 'fx-l3-keys', 120, 'bottom', { trim: 8 }],
  ['coinRain', 'fx-l3-coins', 140, 'center', { trim: 8, take: 1 }],
  ['jackpot', 'fx-l3-jackpot', 140, 'bottom'],
  ['vaultPart', 'fx-l3-parts', 140, 'center'],
  // Day Job: xanh bản vẽ và trắng
  ['ruler', 'fx-l3-rule', 140, 'center', { rows: 3 }],
  ['planFly', 'fx-l3-paper', 100, 'center'],
  ['inkStamp', 'fx-l3-stamp', 140, 'bottom', { trim: 8 }],
  ['scaffold', 'fx-l3-scaffold', 140, 'bottom'],
  ['wrecker', 'fx-l3-ball', 140, 'center', { trim: 8, take: 2 }],
  ['fileWave', 'fx-l3-files', 140, 'bottom', { trim: 16, dim: 78 }],
  ['tower', 'fx-l3-tower', 176, 'bottom', { cols: 2, rows: 3, trim: 6 }],
  ['inkHit', 'fx-l3-inkhit', 120, 'center'],
];

import type { Sheet } from '../effects.ts';
/** Hiệu ứng riêng của Safecracker và Day Job, chỉ tải khi người này vào trận. Sửa xong chạy: node tools/art/pictures/importFx.ts locksmith */
/** Mười bảy tấm trong một ảnh: nén mạnh hơn một chút cho vừa 3,5 MB. */
export const quality = 0.74;
export const sheets: readonly Sheet[] = [
  // Safecracker: vàng đồng và xanh ngọc
  ['chainLock', 'fx-l3-chain', 130, 'center', { crisp: 120 }],
  ['bigLock', 'fx-l3-lock', 170, 'center'],
  ['backDoor', 'fx-l3-door', 140, 'bottom'],
  ['goldDial', 'fx-l3-dial', 140, 'center'],
  ['keyHook', 'fx-l3-hook', 150, 'center', { trim: 6 }],
  ['keyNail', 'fx-l3-keys', 120, 'bottom', { trim: 8 }],
  ['coinRain', 'fx-l3-coins', 190, 'center', { trim: 8, take: 1 }],
  ['jackpot', 'fx-l3-jackpot', 220, 'bottom'],
  ['vaultPart', 'fx-l3-parts', 200, 'center'],
  // Day Job: xanh bản vẽ và trắng
  ['ruler', 'fx-l3-rule', 170, 'center'],
  ['planFly', 'fx-l3-paper', 100, 'center'],
  ['inkStamp', 'fx-l3-stamp', 180, 'bottom'],
  ['scaffold', 'fx-l3-scaffold', 170, 'bottom'],
  ['wrecker', 'fx-l3-ball', 190, 'center'],
  ['fileWave', 'fx-l3-files', 200, 'bottom'],
  ['tower', 'fx-l3-tower', 260, 'bottom'],
  ['inkHit', 'fx-l3-inkhit', 120, 'center'],
];

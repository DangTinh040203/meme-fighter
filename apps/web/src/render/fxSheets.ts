/** Hai tấm ảnh chứa mọi hiệu ứng: `fx` cho trận đấu, `fx-super` cho các hiệu ứng khổng lồ. Không đụng tới Phaser. */
import fxSheet from '../art/fx/sheet.json' with { type: 'json' };
import superSheet from '../art/fx/super.json' with { type: 'json' };
import type { SheetInfo } from './animation.ts';

export interface FxLook {
  texture: 'fx' | 'fx-super';
  frame: number;
  /** px logic cho 1 px ảnh */
  px: number;
  /** gốc của hình, theo tỉ lệ khổ ô */
  ox: number;
  oy: number;
}
const SHEETS: readonly (readonly [FxLook['texture'], SheetInfo & { scale: number }])[] = [
  ['fx', fxSheet],
  ['fx-super', superSheet],
];
const looks = new Map<string, FxLook>();
for (const [texture, { poses, scale, cell }] of SHEETS)
  poses.forEach((name, frame) => looks.set(name, { texture, frame, px: 1 / scale, ox: cell.x / cell.w, oy: cell.y / cell.h }));
export function fxAt(name: string): FxLook {
  const look = looks.get(name);
  if (!look) throw new Error(`fx không có "${name}"`);
  return look;
}
/** Hình này đã được vẽ chưa: thứ mới thêm vào có thể chưa có tranh, lúc đó vẽ tạm bằng nét. */
export const hasFx = (name: string): boolean => looks.has(name);

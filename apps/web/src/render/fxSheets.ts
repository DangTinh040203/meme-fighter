/** Các tấm ảnh chứa mọi hiệu ứng; mỗi nhân vật còn có tấm riêng `fx-<tên>`, chỉ tải khi vào trận: `fx` cho trận đấu, `fx-super` cho các hiệu ứng khổng lồ, `fx-more` cho Spin Cat, `fx-arena` cho các sân. Không đụng tới Phaser. */
import arenaSheet from '../art/fx/arena.json' with { type: 'json' };
import dogeSheet from '../art/fx/doge.json' with { type: 'json' };
import chadSheet from '../art/fx/gigachad.json' with { type: 'json' };
import lockSheet from '../art/fx/locksmith.json' with { type: 'json' };
import cockySheet from '../art/fx/cocky.json' with { type: 'json' };
import catSheet from '../art/fx/oiia.json' with { type: 'json' };
import fxSheet from '../art/fx/sheet.json' with { type: 'json' };
import moreSheet from '../art/fx/more.json' with { type: 'json' };
import superSheet from '../art/fx/super.json' with { type: 'json' };
import type { SheetInfo } from './animation.ts';

export interface FxLook {
  /** tấm ảnh hiệu ứng, hoặc bộ hình của một nhân vật khi vẽ phân thân */
  texture: string;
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
  ['fx-more', moreSheet],
  ['fx-arena', arenaSheet],
  ['fx-doge', dogeSheet],
  ['fx-gigachad', chadSheet],
  ['fx-locksmith', lockSheet],
  ['fx-oiia', catSheet],
  ['fx-cocky', cockySheet],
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

/** Dáng nào lấy từ mảnh nào của ảnh gốc trong art-input. Mỗi bộ hình một file `<bộ>.look.ts`, bộ có đuôi `-form` là dạng biến hình. */
export interface Take {
  flip?: true;
  /** chỗ hai bàn chân, tính theo bề ngang mảnh; không có thì tự tìm */
  x?: number;
  /** giữ nguyên độ cao so với mặt đất của hàng ảnh đó (dáng đang bay); không có thì kéo xuống chạm đất */
  air?: true;
}
/** [ảnh, mảnh thứ mấy (đọc như đọc chữ), px ảnh gốc cho 1 px logic, tuỳ chọn] */
export type Row = readonly [sheet: string, piece: number, px: number, take?: Take];
/** Đổi màu một điểm ảnh (0-255). Hàm chạy trong Chrome nên không được gọi gì ở ngoài nó. */
export type Tint = (r: number, g: number, b: number) => readonly [number, number, number];
export interface Look {
  poses: Readonly<Record<string, Row>>;
  /** ảnh chân dung: mảnh 0 của tấm này, hoặc mảnh `piece` nếu là tấm lưới; `size` = phần chiều cao được lấy, (x, y) = tâm ngang và mép trên. Dạng biến hình thì bỏ trống được. */
  portrait?: { sheet: string; piece?: number; size: number; x: number; y: number };
  /** chỉnh màu của bản thường; không có thì giữ nguyên ảnh gốc */
  p1?: Tint;
  /** màu của người 2 khi đấu gương */
  p2: Tint;
  /** một trang cao nhất bao nhiêu px (mặc định 4096): bản màu người 2 nén ra nặng quá thì hạ xuống */
  tall?: number;
  /** mép hình: `fur` lông nâu, `plain` da và vải, `grey` ảnh đen trắng */
  edge?: 'fur' | 'plain' | 'grey';
}
/** Tấm tên `real/...` hoặc `swole-...` trong art-input là lưới 4 x 2: mảnh 0-3 hàng trên, 4-7 hàng dưới, đồ rời tính vào người gần nhất. */
export const GRID = { name: /^(real\/|swole-|dk-)/, cols: 4, rows: 2 } as const;
/** Như `seq` nhưng đánh số lại từ 0. `x` dùng chung cho cả chuỗi. */
export const six = (name: string, sheet: string, px: number, pieces: readonly number[], x?: number): Record<string, Row> => Object.fromEntries(pieces.map((p, i) => [`${name}_${i}`, x === undefined ? [sheet, p, px] : [sheet, p, px, { x }]]));
/** Chuỗi khung liên tiếp cắt từ một tấm: tên_số mảnh. */
export const seq = (name: string, sheet: string, px: number, pieces: readonly number[], take: Readonly<Record<number, Take>> = {}): Record<string, Row> => Object.fromEntries(pieces.map((i) => [`${name}_${i}`, [sheet, i, px, take[i] ?? {}] as const]));
/** Tên ảnh nào phải nằm ở trang đầu: màn chọn nhân vật chỉ đọc trang đó. */
export const FIRST = /^(idle|win|stance)/;

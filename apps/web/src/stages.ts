import alley from './art/stage.png';
/** Một sân đấu. `image` phủ kín khung 16:9 (mặt đất ở 5/6 chiều cao), `thumb` là ảnh nhỏ ở màn chọn. */
export interface Stage {
  id: string;
  name: string;
  image: string;
  thumb: string;
}
/** Thêm sân thì thêm một dòng ở đây: màn chọn, thẻ VS và trận đấu tự nhận. */
export const stages: readonly [Stage, ...Stage[]] = [{ id: 'alley', name: 'Iced Tea Alley', image: alley, thumb: alley }];

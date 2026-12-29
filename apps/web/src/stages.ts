import alley from './art/stages/alley.webp';
import alleyThumb from './art/stages/alley-thumb.webp';
import gym from './art/stages/gym.webp';
import gymThumb from './art/stages/gym-thumb.webp';
import launchpad from './art/stages/launchpad.webp';
import launchpadThumb from './art/stages/launchpad-thumb.webp';
/** Một sân đấu. `image` phủ kín khung 16:9 (mặt đất ở 5/6 chiều cao), `thumb` là ảnh nhỏ ở màn chọn. */
export interface Stage {
  id: string;
  name: string;
  image: string;
  thumb: string;
}
/** Thêm sân thì thêm một dòng ở đây: màn chọn, thẻ VS và trận đấu tự nhận. */
export const stages: readonly [Stage, ...Stage[]] = [
  { id: 'alley', name: 'Iced Tea Alley', image: alley, thumb: alleyThumb },
  { id: 'gym', name: 'Okayest Gym', image: gym, thumb: gymThumb },
  { id: 'launchpad', name: 'To The Moon', image: launchpad, thumb: launchpadThumb },
];

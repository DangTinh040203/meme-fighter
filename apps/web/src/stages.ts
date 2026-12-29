import type { ArenaId, Rules } from '@meme/sim';
import type { Track } from './audio/cues.ts';
import alley from './art/stages/alley.webp';
import alleyThumb from './art/stages/alley-thumb.webp';
import fine from './art/stages/fine.webp';
import fineThumb from './art/stages/fine-thumb.webp';
import flood from './art/stages/flood.webp';
import floodThumb from './art/stages/flood-thumb.webp';
import gym from './art/stages/gym.webp';
import gymThumb from './art/stages/gym-thumb.webp';
import launchpad from './art/stages/launchpad.webp';
import launchpadThumb from './art/stages/launchpad-thumb.webp';
import rink from './art/stages/rink.webp';
import rinkThumb from './art/stages/rink-thumb.webp';

/** Một sân đấu. `image` phủ kín khung 16:9 (mặt đất ở 5/6 chiều cao), `thumb` là ảnh nhỏ ở màn chọn. */
export interface Stage {
  /** cũng là tên luật riêng của sân trong sim */
  id: ArenaId;
  name: string;
  /** một câu giải thích luật riêng */
  rule: string;
  /** nhạc nền; không ghi thì là bài trùng tên sân */
  music?: Track;
  image: string;
  thumb: string;
}
/** Thêm sân thì thêm một dòng ở đây: màn chọn, thẻ VS và trận đấu tự nhận. */
export const stages: readonly [Stage, ...Stage[]] = [
  {
    id: 'alley',
    name: 'Iced Tea Alley',
    rule: 'Delivery bike coming through. Jump it or block!',
    image: alley,
    thumb: alleyThumb,
  },
  { id: 'gym', name: 'Okayest Gym', rule: 'The floor moves. Leg day is every day.', image: gym, thumb: gymThumb },
  { id: 'launchpad', name: 'To The Moon', rule: 'Low gravity. Much float. Very moon.', image: launchpad, thumb: launchpadThumb },
  {
    id: 'rink',
    name: 'Brain Freeze Mart',
    rule: 'Icy floor. Stopping is optional.',
    music: 'launchpad',
    image: rink,
    thumb: rinkThumb,
  },
  {
    id: 'flood',
    name: 'Soggy Street',
    rule: 'Ankle-deep water. Everyone is slow.',
    music: 'heist',
    image: flood,
    thumb: floodThumb,
  },
  {
    id: 'fine',
    name: 'Totally Fine',
    rule: 'Room on fire. Health drains. This is fine.',
    music: 'mode',
    image: fine,
    thumb: fineThumb,
  },
];
/** Luật của một trận mới. Tập luyện thì sân phẳng, không có gì phá đám. */
export const rulesFor = (mode: 'versus' | 'training' | 'cpu', stage: Stage): Partial<Rules> =>
  mode === 'training' ? { infiniteTime: true, autoRefill: true } : { arena: stage.id };

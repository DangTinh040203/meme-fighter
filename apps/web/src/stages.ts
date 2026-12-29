import type { ArenaId, Rules } from '@meme/sim';
import type { Track } from './audio/cues.ts';
import alley from './art/stages/alley.webp';
import alleyThumb from './art/stages/alley-thumb.webp';
import banyan from './art/stages/banyan.webp';
import banyanThumb from './art/stages/banyan-thumb.webp';
import fine from './art/stages/fine.webp';
import fineThumb from './art/stages/fine-thumb.webp';
import flood from './art/stages/flood.webp';
import floodThumb from './art/stages/flood-thumb.webp';
import gym from './art/stages/gym.webp';
import gymThumb from './art/stages/gym-thumb.webp';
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
    name: 'Honk Honk Alley',
    rule: 'A goose delivers today. Jump it or block!',
    image: alley,
    thumb: alleyThumb,
  },
  { id: 'gym', name: 'Sack Race Mill', rule: 'The floor is a conveyor. You are the rice.', image: gym, thumb: gymThumb },
  { id: 'launchpad', name: 'Banyan Moon', rule: 'Low gravity. Even the buffalo floats.', image: banyan, thumb: banyanThumb },
  {
    id: 'rink',
    name: 'Frozen Paddy',
    rule: 'Frozen rice field. Stopping is optional.',
    music: 'launchpad',
    image: rink,
    thumb: rinkThumb,
  },
  {
    id: 'flood',
    name: 'Soggy Old Town',
    rule: 'Ankle-deep water. Slow, but very romantic.',
    music: 'heist',
    image: flood,
    thumb: floodThumb,
  },
  {
    id: 'fine',
    name: 'Totally Fine Grill',
    rule: 'Health drains. Pork burns. This is fine.',
    music: 'mode',
    image: fine,
    thumb: fineThumb,
  },
];
/** Luật của một trận mới. Tập luyện thì sân phẳng, không có gì phá đám. */
export const rulesFor = (mode: 'versus' | 'training' | 'cpu', stage: Stage): Partial<Rules> =>
  mode === 'training' ? { infiniteTime: true, autoRefill: true } : { arena: stage.id };

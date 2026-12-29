import { frames } from '../moveFx.ts';
/** Mọi hình hiệu ứng mà các cảnh dùng, gom về một chỗ cho dễ thay. Nhiều hình thì chiếu lần lượt, hình trước hoà vào hình sau. */
export const FX_ART = {
  glint: ['gigachadStar1'],
  coin: ['coin1'],
  hit: frames('hit'),
  ring: frames('ring'),
  ground: frames('ground'),
  crack: frames('crack'),
  smoke: frames('dust'),
  slash: frames('slash'),
  scream: frames('bark'),
  aura: frames('aura'),
  bass: frames('bass'),
  speed: frames('speed'),
  // ba hiệu ứng lớn: sau này có tranh riêng thì chỉ đổi tên ở đây
  explosion: frames('smash'),
  exhaust: frames('flame'),
  meteor: frames('flame'),
} as const satisfies Record<string, readonly string[]>;
export type FxName = keyof typeof FX_ART;
/** Tranh nền của từng cảnh: tên một ảnh `stage-<tên>`, hay null khi chưa có tranh thì vẽ bằng nét. Có tranh mới thì ghi tên vào đây và vào `scenery` trong skins.ts. */
export const BACKDROPS: Readonly<Record<'sky' | 'space' | 'moon' | 'gym' | 'temple', string | null>> = {
  sky: null,
  space: null,
  moon: null,
  gym: 'gym',
  temple: null,
};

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
  explosion: frames('smash'),
  exhaust: frames('flame'),
  // gió xoáy của Spin Cat
  orb: frames('orb'),
  gather: frames('gather'),
  gust: frames('windHit'),
  /** ba hình khí xoáy đều nhau, lặp mãi được */
  swirl: ['gather2', 'gather3', 'gather4'],
  // Gigachad: hào quang cẩm thạch, đĩa trọng lực, một vòng mảnh, cú búng tay
  star: ['g3Hit1'],
  marbleAura: frames('g3Aura'),
  gravity: frames('g3Pull'),
  hoop: ['ring3'],
  flick: frames('g3Flick'),
  // hiệu ứng khổng lồ
  nuke: frames('nuke'),
  launch: frames('launch'),
  bolt: frames('bolt'),
  rays: frames('rays'),
  /** hai hình sáng đều nhất, lặp mãi được */
  glow: ['rays3', 'rays4'],
  meteor: ['meteor2', 'meteor3', 'meteor4', 'meteor3'],
  /** kính đã nứt, còn nguyên trên khung */
  pane: ['shatter2'],
  shards: ['shatter3', 'shatter4', 'shatter5', 'shatter6'],
} as const satisfies Record<string, readonly string[]>;
export type FxName = keyof typeof FX_ART;

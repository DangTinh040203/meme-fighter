import { lookOf } from '../animation.ts';
import type { MakeCinematic } from './types.ts';
const ZOOM = [0.4, 0.5, 0.62, 0.78];
/** Cảnh đơn giản: chân dung người ra đòn to dần theo từng cú đánh. */
export const portraitCinematic: MakeCinematic = (scene, s, attacker) => {
  const img = scene.add
    .image(320, 362, `${lookOf(s, attacker)}-portrait`)
    .setOrigin(0.5, 1)
    .setDepth(8);
  return {
    fullScreen: false,
    grey: true,
    update(_s, frame) {
      const z = ZOOM[Math.min(3, Math.trunc(frame / 30))]!;
      img.setY(362 + (frame % 30 < 4 ? 4 : 0)).setScale(attacker === 0 ? z : -z, z);
    },
    destroy: () => img.destroy(),
  };
};

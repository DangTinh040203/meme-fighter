import { frames } from '../render/moveFx.ts';
import type { MoveFx, MoveFxTable } from '../render/moveFx.ts';
import type { EffectSpec, Spark } from '../render/effects.ts';
import type { MoveId } from '@meme/sim';

/** Mốc khung của tuyệt chiêu trên không, khớp với `airUlt` trong packages/sim/src/characters/gigachad.ts: bắt đầu lao, và chạm đất (chạm lúc nào thì sim cũng nhảy tới khung này). */
export const DIVE = 21;
export const CRASH = 47;

type More = Partial<Omit<MoveFx, 'at' | 'sprites' | 'x' | 'y'>>;
/** Một lượt sáu hình vẽ tay của tấm riêng (tools/art/pictures/fx/gigachad.ts), nở từ `scale` ra 1,15 lần rồi tan. */
const once = (name: string, at: number, long: number, x: number, y: number, scale: number, more: More = {}): MoveFx => ({
  at,
  frames: long,
  sprites: frames(name),
  x,
  y,
  scale,
  scaleTo: scale * 1.15,
  ...more,
});
/** Bỏ các hình đầu còn nhỏ: chạm là đứng hình vài khung, lúc đó phải thấy hình to nhất. */
const struck = (fx: MoveFx, skip = 1): MoveFx => ({ ...fx, sprites: fx.sprites.slice(skip) });
/** Hình lặp vòng, dính theo người. */
const loop = (name: string, at: number, long: number, x: number, y: number, scale: number, more: More = {}): MoveFx => ({
  at,
  frames: long,
  sprites: frames(name),
  each: 4,
  x,
  y,
  scale,
  follow: true,
  ...more,
});
/** nón khí của một cú đấm, đầu nhọn ở nắm tay */
const cone = (at: number, x: number, y: number, scale: number, more: More = {}): MoveFx =>
  struck(once('g3Punch', at, 15, x + 80 * scale, y, scale, { behind: true, ...more }));
const puff = (at: number, x: number, scale = 1.2, more: More = {}): MoveFx => ({
  at,
  frames: 16,
  sprites: frames('dust'),
  x,
  y: 0,
  scale,
  fade: true,
  ...more,
});
/** vệt gió sau lưng lúc lao đi: phần đuôi của nón khí, quay ngược lại */
const rush = (at: number, x: number, y: number, scale: number, more: More = {}): MoveFx => ({
  at,
  frames: 12,
  sprites: ['g3Punch6'],
  x,
  y,
  scale: scale * 0.8,
  back: true,
  follow: true,
  behind: true,
  fade: true,
  ...more,
});

/** Hiệu ứng riêng của từng chiêu của Gigachad: đen, trắng cẩm thạch và vàng. Hình nổ khi trúng đòn nằm ở `gigachadBursts`. */
export const gigachadFx: MoveFxTable = {
  j1: [cone(7, 40, 70, 0.45)],
  j2: [cone(11, 36, 66, 0.6)],
  j3: [cone(13, 26, 54, 0.75), puff(13, -14)],
  launch: [struck(once('g3Rise', 9, 20, 34, 0, 1.03, { behind: true })), puff(10, 4)],
  sweep: [struck(once('g3Quake', 10, 24, 0, 0, 1.45, { sfx: 'boom' }))],
  dashJ: [rush(3, -62, 46, 1), cone(9, 24, 54, 0.45), puff(8, -16)],
  airJ: [cone(7, 14, 26, 0.32, { angle: 24 })],
  airJ2: [once('g3Rise', 9, 16, 30, 96, 0.67, { angle: 150, behind: true, follow: true })],
  // gồng: trọng lực tụ quanh nắm đấm, càng lâu càng to; đầy thì loé trắng
  neutralS: [
    loop('g3Pull', 1, 46, -24, 58, 0.25, { clock: 'charge', scaleTo: 0.95, spin: 5, behind: true }),
    once('g3Hit', 40, 12, -24, 58, 0.6, { clock: 'charge', follow: true }),
    struck(once('g3Punch', 15, 22, 142, 72, 1.06, { sfx: 'whoosh', behind: true })),
    puff(15, -20, 1.4),
  ],
  // bế chạy: gió rít sau lưng, bụi dưới chân
  forwardS: [
    rush(3, -62, 50, 1),
    ...[1, 9, 17].map((at) => rush(at, -72, 52, 1.25, { clock: 'hold' })),
    ...[2, 10, 18].map((at) => puff(at, -10, 1.2, { clock: 'hold' })),
    loop('g3Aura', 1, 28, -6, 0, 0.96, { clock: 'hold', behind: true, alpha: 0.6 }),
  ],
  // bật lên bắt: vầng sáng hất lên; ôm rồi thì lao thẳng xuống trong một luồng gió
  upS: [
    once('g3Rise', 1, 20, 10, 0, 1, { clock: 'hold', behind: true, sfx: 'whoosh' }),
    puff(5, -14),
    puff(5, 22),
  ],
  // trọng lực của quai hàm: đĩa bụi đá xoáy quanh cằm, một đĩa nữa kéo từ xa về
  extra: [
    loop('g3Pull', 2, 26, 16, 76, 0.4, { scaleTo: 1.1, spin: -4, behind: true }),
    once('g3Pull', 8, 20, 190, 56, 1.25, { scaleTo: 0.35, vx: -7.5, spin: -9, sfx: 'whoosh', behind: true }),
    ...[232, 176, 120].map((x, i) => puff(10 + i * 2, x, 1.2, { vx: -6 })),
  ],
  support: [
    once('g3Stance', 4, 26, 0, 0, 1.23, { behind: true }),
    once('g3Quake', 5, 24, 0, 0, 1.01, { behind: true }),
    loop('g3Aura', 2, 30, 0, -4, 1.44, { behind: true, fade: true }),
  ],
  downS: [struck(once('g3Stance', 6, 22, 6, 0, 1.04, { sfx: 'boom', behind: true })), puff(7, -36, 1.4, { vx: -2 }), puff(7, 40, 1.4, { vx: 2 })],
  burst: [struck(once('g3Stance', 2, 24, 0, 0, 1.1, { behind: true }))],
  // rơi thẳng kèm vệt gió, chạm đất thì sóng gạch chạy ra hai bên tới đúng 150 px
  airS: [
    rush(9, 0, 110, 1.2, { frames: 24, angle: 90 }),
    struck(once('g3Quake', 33, 26, 0, -4, 1.8, { ground: true, behind: true, sfx: 'boom' }), 2),
    struck(once('g3Slam', 33, 26, 0, 0, 0.78, { ground: true, behind: true })),
  ],
  // đi bộ tới trong hào quang, đặt một ngón tay lên trán, im lặng, rồi búng
  ult: [
    loop('g3Aura', 1, 76, 0, -4, 1.38, { each: 5, behind: true, fade: true }),
    ...[8, 22, 36].map((at, i) => puff(at, i % 2 ? 12 : -12, 1)), // bước đi không rung màn hình
    once('g3Hit', 49, 20, 58, 76, 0.36, { scaleTo: 0.54 }),
    loop('g3Pull', 52, 22, 58, 74, 1, { scaleTo: 0.12, spin: -5, sfx: 'whoosh' }),
    struck(once('g3Flick', 73, 36, 84, 72, 1.29, { scaleTo: 2.16, behind: true, shake: 4, sfx: 'boom' }), 2),
    struck(once('g3Punch', 73, 18, 142, 74, 1.01, { behind: true })),
    once('g3Quake', 75, 30, 40, 0, 1.6, { behind: true }),
  ],
  // sao băng cẩm thạch: người nằm trong đầu sao băng, đuôi lửa kéo về phía sau
  airUlt: [
    loop('g3Aura', 1, 22, 0, -6, 1.56, { behind: true }),
    loop('g3Pull', 1, 20, 0, 50, 1.5, { scaleTo: 0.5, spin: -5, behind: true }),
    loop('g3Meteor', DIVE, 27, -46, 92, 1.45, { each: 3, angle: 10, behind: true, sfx: 'whoosh' }),
    once('g3Crater', CRASH, 40, 0, 0, 1.65, { ground: true, behind: true, shake: 4, sfx: 'boom' }),
    once('g3Quake', CRASH, 30, 0, 0, 1.88, { ground: true }),
  ],
  super: [loop('g3Pull', 1, 14, 0, 58, 1.5, { scaleTo: 0.3, spin: -6, behind: true }), loop('g3Aura', 1, 20, 0, -4, 1.1, { behind: true })],
};

/** Đang Sigma Grindset thì đòn nào cũng kéo theo một luồng khí nữa, vươn tới đúng tầm mới. */
export const gigachadPower: MoveFxTable = {
  j1: [cone(8, 56, 70, 0.7)],
  j2: [cone(12, 54, 66, 0.85)],
  j3: [cone(14, 46, 54, 1)],
  dashJ: [cone(10, 46, 54, 0.9)],
  launch: [once('g3Rise', 11, 22, 56, 0, 1.29, { behind: true })],
  neutralS: [cone(17, 70, 56, 1.1, { frames: 22 })],
  sweep: [once('g3Quake', 12, 26, 0, 0, 1.96, { behind: true })],
  airJ: [cone(8, 26, 26, 0.5, { angle: 24 })],
  airJ2: [once('g3Rise', 11, 18, 44, 100, 0.9, { angle: 150, behind: true, follow: true })],
  downS: [once('g3Stance', 8, 24, 6, 0, 1.49, { behind: true })],
};

/** Đòn nào của Gigachad trúng cũng bắn mảnh cẩm thạch thay cho tia lửa cam. */
export const gigachadSparks: Partial<Record<MoveId, Spark>> = Object.fromEntries(
  ['j1', 'j2', 'j3', 'dashJ', 'launch', 'sweep', 'airJ', 'airJ2', 'neutralS', 'extra', 'downS', 'airS', 'burst', 'ult', 'airUlt', 'throwJ', 'forwardS', 'upS'].map((m) => [m, 'marble']),
);
/** Hình to ở đúng chỗ người ăn đòn, nằm lại dù Gigachad đã huỷ sang chiêu khác: sàn vỡ, cột sáng. Luôn ở sau lưng hai người. */
export const gigachadBursts: Partial<Record<MoveId, readonly Omit<EffectSpec, 'x' | 'y'>[]>> = {
  forwardS: [{ kind: 'slam', frames: 32, scale: 1.2, grow: 1.3, floor: true, behind: true }],
  throwJ: [{ kind: 'slam', frames: 24, scale: 0.7, grow: 0.75, floor: true, behind: true }],
  upS: [
    { kind: 'drive', frames: 28, scale: 1.3, grow: 1.35, floor: true, behind: true },
    { kind: 'slam', frames: 30, scale: 0.8, grow: 0.85, floor: true, behind: true },
  ],
};

import { characters } from '../src/index.ts';
import type { MoveDef } from '../src/index.ts';

/** Một đợt sóng chạy sát đất, cho các test chỉ cần "đối thủ có đạn": Gigachad thật không còn đạn nào. */
const wave: MoveDef = {
  name: 'Test Wave',
  kind: 'special',
  startup: 16,
  active: 20,
  recovery: 20,
  damage: 40,
  guard: 'mid',
  hitstun: 24,
  blockstun: 18,
  pushHit: 10,
  pushBlock: 16,
  hitstop: 7,
  knockdown: false,
  launch: 0,
  hitboxes: [],
  behaviors: [{ type: 'projectile', frame: 17, box: { x: 10, y: 0, w: 40, h: 30 }, speed: 800, range: 20000 }],
};

/** Cho Gigachad mượn đợt sóng ở nút U trong lúc chạy `body`, xong trả lại. */
export function withWave(body: () => void): void {
  const moves = characters.gigachad.moves as { neutralS: MoveDef };
  const own = moves.neutralS;
  moves.neutralS = wave;
  try {
    body();
  } finally {
    moves.neutralS = own;
  }
}

/** Doge giả và cái két trên sàn: lúc nào vẽ hình nào. Không đụng tới Phaser. */
import { defFor, findBehavior } from '@meme/sim';
import type { GameState, StageObject } from '@meme/sim';

export type PropPose = 'decoy' | 'decoyLit' | 'trapOpen' | 'trapShut';
export interface PropLook {
  pose: PropPose;
  /** 0..1: đang ở đâu trong dãy hình của tư thế đó */
  at: number;
  /** px logic, y lên trên */
  x: number;
  y: number;
  sx: number;
  sy: number;
  angle: number;
  /** nháy trắng, sắp nổ */
  flash: boolean;
  alpha: number;
  /** két ngậm người thì nằm trước mặt nhân vật */
  front: boolean;
  /** đụng vào là dính: răng và mắt sáng lên */
  armed: boolean;
}
const DROP = 8,
  WARN = 40;
const outBack = (t: number): number => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
/** Số khung từ lúc đặt tới lúc vật đó nguy hiểm với người đang rảnh tay. */
export const waryOf = (s: Readonly<GameState>, o: Readonly<StageObject>): number =>
  findBehavior(defFor(s.fighters[o.owner].char, o.form).moves[o.move], 'object')?.wary ?? 1;

export function propLook(s: Readonly<GameState>, o: Readonly<StageObject>, calm: boolean): PropLook {
  const born = outBack(Math.min(1, (o.age + 1) / DROP)),
    fading = o.left < WARN && !o.fuse && Math.trunc(o.left / 5) % 2 ? 0.45 : 1, // sắp hết giờ thì chập chờn
    base = { x: o.x / 100, y: 0, sx: 1, sy: 1, angle: 0, flash: false, alpha: fading, front: false, armed: false };
  if (o.kind === 'decoy') {
    const lit = o.fuse > 0,
      sway = calm ? 0 : Math.sin(s.frame / 7);
    return {
      ...base,
      pose: lit ? 'decoyLit' : 'decoy',
      at: lit ? (o.fuse % 4 < 2 ? 0 : 0.99) : (s.frame / 32) % 1,
      sx: born * (lit ? 1.12 : 1 + 0.02 * sway),
      sy: born * (lit ? 1.12 : 1 - 0.03 * sway),
      angle: lit ? (o.fuse % 2 ? 4 : -4) : 3 * sway,
      flash: lit && o.fuse % 4 < 2,
    };
  }
  if (o.fuse) {
    // ngậm chặt người bên trong: lắc mạnh dần tới lúc phun ra
    const wild = calm ? 0 : o.fuse < 14 ? 3 : 1.5;
    return {
      ...base,
      pose: 'trapShut',
      at: (o.fuse % 8) / 8,
      x: base.x + (o.fuse % 4 < 2 ? wild : -wild),
      angle: o.fuse % 6 < 3 ? wild : -wild,
      sx: 1.15,
      sy: 1.15 + 0.05 * Math.sin(o.fuse / 2),
      front: true,
    };
  }
  // nắp chỉ mở hết cỡ đúng lúc két bắt đầu ngậm được người, rồi nhai nhai chờ mồi
  const ready = o.age >= waryOf(s, o),
    chew = !ready || calm ? 0 : Math.max(0, Math.sin((o.age - waryOf(s, o)) / 9)) * 0.1;
  return {
    ...base,
    pose: 'trapOpen',
    at: ready ? 0.99 - chew : (0.85 * o.age) / waryOf(s, o),
    armed: ready,
    y: 26 * Math.max(0, 1 - o.age / 5), // rơi cái phịch xuống sàn
    sy: o.age < 5 ? 1 : 1 + 0.12 * Math.cos((o.age - 5) / 1.8) * Math.exp(-(o.age - 5) / 5),
  };
}
/** Người đang bị két ngậm rung theo cái két, px. */
export function trapped(s: Readonly<GameState>, i: 0 | 1): number {
  const o = s.objects.find((x) => x.owner !== i && x.kind === 'trap' && x.fuse > 0);
  return o ? (o.fuse % 4 < 2 ? 2 : -2) : 0;
}
/** Tên các hình vẽ sẵn của mỗi tư thế; thiếu thì vẽ tạm bằng nét. */
export const PROP_SPRITES: Readonly<Record<PropPose, readonly string[]>> = {
  decoy: ['decoy1', 'decoy2', 'decoy3', 'decoy4'],
  decoyLit: ['decoyLit1', 'decoyLit2'],
  trapOpen: ['trapOpen1', 'trapOpen2', 'trapOpen3', 'trapOpen4'],
  trapShut: ['trapShut1', 'trapShut2'],
};
/** Một viên đạn vẽ bằng gì ở khung này. `y`: px trên mặt sàn; `self`: phân thân, vẽ bằng dáng của chính người bắn. */
export interface ShotLook {
  sprite: string;
  self?: true;
  /** lệch về phía trước so với chỗ của viên đạn, px */
  dx?: number;
  y: number;
  scale: number;
  angle: number;
}
export function shotLook(s: Readonly<GameState>, p: Readonly<GameState['projectiles'][number]>): ShotLook {
  const y = p.y / 100,
    still = { y, scale: 1, angle: 0 };
  if (s.fighters[p.owner].char === 'oiia') {
    const spin = p.age * 23,
      one = (names: readonly string[], each: number): string => names[Math.min(names.length - 1, Math.trunc(p.age / each))]!;
    // phân thân móc lên thay mình: nhún, móc, rồi bay theo cú đấm
    if (p.move === 'launch' && p.age > 12) return { ...still, sprite: `smoke${p.age - 9}`, y: 30, scale: 0.6 }; // hết việc thì tan thành khói
    if (p.move === 'launch')
      return {
        ...still,
        sprite: one(['upper1', 'upper2', 'upper3', 'upper4', 'upper5'], 2.6),
        self: true,
        y: Math.max(0, p.age - 5) * 4,
      };
    if (p.move === 'extra')
      return {
        ...still,
        sprite: one(['shout1', 'shout2', 'shout3', 'shout4', 'shout3', 'shout4', 'shout5'], 4),
        y: 40,
      };
    if (p.move === 'airUlt')
      return {
        sprite: p.form ? 'goldSpinner1' : 'spinner1',
        y: y + 19,
        scale: 1.3,
        angle: spin,
      };
    if (p.move === 'downS')
      return {
        ...still,
        sprite: ['fly0', 'fly1', 'fly2'][Math.trunc(p.age / 3) % 3]!,
        self: true,
      };
    if (p.move === 'neutralS' && p.struck)
      return {
        ...still,
        sprite: `goldDome${3 + (Math.trunc(p.age / 3) % 3)}`,
        scale: 0.6,
      };
    if (p.move === 'neutralS') return { sprite: 'goldSpinner1', y: 40, scale: 0.8, angle: spin };
    return { sprite: 'spinner1', y: y + 12, scale: 0.62, angle: spin };
  }
  if (s.fighters[p.owner].char === 'cocky') return cockyShot(p, y);
  if (s.fighters[p.owner].char === 'doge' && p.move !== 'ult') {
    // Swole: sóng lửa bò sát sàn, dâng dần, đợt thứ hai to hơn. Doge thường: khúc xương xoay tít trong vệt sáng
    if (p.form) return { ...still, sprite: `d3wave${Math.min(4, 1 + Math.trunc(p.age / 5))}`, y: -4, scale: p.move === 'extra' ? 1.5 : 1.05 };
    if (p.move === 'neutralS') return { sprite: `d3bone${1 + (Math.trunc(p.age / 2) % 6)}`, y: y + 36, dx: 28, scale: 1, angle: 0 };
  }
  const sprite = shotSprites(s, p)[Math.trunc((p.traveled + (s.fighters[p.owner].char === 'locksmith' ? p.age * 300 : 0)) / 1800) % 3]!;
  // Day Job: ba bản vẽ bay ở ba độ cao cho dễ đếm; quả tạ vung thấp rồi lên dần
  if (s.fighters[p.owner].char === 'locksmith') {
    if (p.move === 'downS') return { ...still, sprite: `wrecker${p.traveled < 9000 ? 1 : 2}`, y: 52, scale: 1.22 };
    if (!p.form) return { ...still, sprite, y: p.move === 'airS' ? y - 22 : y + 38 };
    return p.move === 'airS' ? { ...still, sprite, scale: 1.1 } : { ...still, sprite, scale: 0.8, y: y + 40 + ((p.id % 3) - 1) * 12 };
  }
  return p.move === 'ult' ? { sprite, y: -30, scale: 1.8, angle: 0 } : { ...still, sprite }; // đạn tuyệt chiêu to gấp 1,8
}
/** Cocky ném túi, đẻ trứng; lão gà ném nón, thả gà con, úp cái túi khổng lồ. */
function cockyShot(p: Readonly<GameState['projectiles'][number]>, y: number): ShotLook {
  const still = { y, scale: 1, angle: 0 },
    loop = (name: string, each: number, n = 6): string => `${name}${1 + (Math.trunc(p.age / each) % n)}`,
    /** số khung từ lúc chạm sàn: rơi xong thì đứng yên nên `traveled` không tăng nữa */
    down = (speed: number): number => p.age - p.traveled / speed;
  if (p.move === 'airS') {
    if (p.y > 0) return { ...still, sprite: 'ckEgg1', y: y + 14, scale: 0.62, angle: p.age * 9 };
    const t = down(180);
    return t < 4 ? { ...still, sprite: 'ckEgg2', y: 16, scale: 0.7 } : { ...still, sprite: `ckEgg${Math.min(6, 3 + Math.trunc((t - 4) / 7))}`, y: 26, scale: 0.95 };
  }
  if (p.move === 'airUlt') {
    if (p.y > 0) return { ...still, sprite: 'cfGiant1' };
    const t = down(200); // rơi phịch một cái, rồi phồng bên này, phồng bên kia
    return { ...still, sprite: t < 6 ? 'cfGiant2' : `cfGiant${3 + (Math.trunc((t - 6) / 4) % 4)}`, y: 0 };
  }
  if (p.move === 'downS') return { ...still, sprite: loop('cfChick', 3), y: 0 };
  if (p.form) return { ...still, sprite: loop('cfHat', 2, 3), y: y + 42 };
  return { ...still, sprite: loop('ckBag', 4, 3), y: y + 52 };
}
/** Hình của viên đạn: theo người bắn và dạng của họ lúc bắn. */
export function shotSprites(s: Readonly<GameState>, p: Readonly<GameState['projectiles'][number]>): readonly string[] {
  const { char } = s.fighters[p.owner],
    three = (n: string) => [1, 2, 3].map((k) => `${n}${k}`);
  if (char === 'doge' && p.move === 'neutralS' && !p.form) return ['dogeBone', 'dogeBone', 'dogeBone'];
  if (char === 'locksmith') {
    if (!p.form) return three(p.move === 'airS' ? 'keyNail' : 'chainLock');
    return p.move === 'airS' ? ['planFly4', 'planFly5', 'planFly6'] : three('planFly');
  }
  const data = findBehavior(defFor(char, p.form).moves[p.move], 'projectile');
  return three(data?.range === null ? 'wow' : 'wave');
}

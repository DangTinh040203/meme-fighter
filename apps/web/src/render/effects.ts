import { BUFFS, defOf } from '@meme/sim';
import type { GameEvent, GameState, MoveId } from '@meme/sim';
import { STATUS_COLOR } from './status.ts';
const css = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
/** Phần của `Skin` mà hiệu ứng cần: chữ bay khi trúng đòn. */
interface Words {
  hitWords: readonly string[];
  moveWords?: Partial<Record<MoveId, string>>;
  /** chiêu nào trúng thì nổ gió xoáy thay cho tia lửa cam */
  sparks?: Partial<Record<MoveId, Spark>>;
  /** hình nổ riêng của chiêu khi trúng: nằm lại dù người đánh đã huỷ sang chiêu khác */
  bursts?: Partial<Record<MoveId, readonly Omit<EffectSpec, 'x' | 'y'>[]>>;
}
export type Spark = 'wind' | 'goldWind' | 'marble' | DogeSpark | CockySpark | CleanSpark;
/** Cocky: chớp nắng bắn lông gà; lão gà miền Tây: nước sông toé ra */
type CockySpark = 'feather' | 'river';
/** Doge: sao kem cam bắn mảnh xương; Swole Doge: nắm lửa đỏ */
type DogeSpark = 'bone' | 'burn';
/** Tia của Safecracker và Day Job: một hình vẽ riêng nằm gọn trên người, không kèm tia lửa. */
type CleanSpark = 'lockWrap' | 'goldHit' | 'inkHit';
const CLEAN: Readonly<Record<CleanSpark, { scale: number; grow: number; frames: number }>> = {
  lockWrap: { scale: 1.3, grow: 0.95, frames: 34 },
  goldHit: { scale: 0.5, grow: 0.8, frames: 16 },
  inkHit: { scale: 0.55, grow: 0.95, frames: 18 },
};
const isClean = (s: Spark): s is CleanSpark => s in CLEAN;
const SPARK_TINT: Readonly<Record<Exclude<Spark, CleanSpark>, number>> = { wind: 0x7fdcff, goldWind: 0xffd860, bone: 0xffc06a, burn: 0xff7a35, marble: 0xffe9b0, feather: 0xffd27a, river: 0x9ff0dc };
/** tranh của Doge nở kín cả ô nên vẽ nhỏ lại, đừng che mất người đang ăn đòn */
const SPARK_SIZE: Readonly<Record<Exclude<Spark, CleanSpark>, number>> = { wind: 1, goldWind: 1, bone: 0.68, burn: 0.68, marble: 0.7, feather: 0.72, river: 0.72 };
const seq = (name: string, n: number) => Array.from({ length: n }, (_, i) => `${name}${i + 1}`);
/** Các hình lần lượt của mỗi loại hiệu ứng, chia đều cho cả đoạn. */
export const SPRITES = {
  jab: seq('hit', 5),
  blow: seq('hit', 5),
  smash: seq('smash', 6),
  streak: seq('speed', 5),
  chip: seq('chip', 3),
  ring: seq('ring', 5),
  shield: seq('shield', 6),
  dust: seq('dust', 6),
  kick: seq('dust', 6),
  /** khói lúc biến mất và hiện ra, gốc ở bàn chân */
  smoke: seq('smoke', 6),
  /** Doge giả nổ, gốc ở giữa hình */
  boom: seq('boom', 6),
  kaboom: ['dogeKaboom'],
  spit: seq('trapSpit', 3),
  /** quả cầu gió nổ trên người, gốc ở giữa hình */
  wind: seq('windHit', 6),
  goldWind: seq('goldWindHit', 6),
  /** nhịp giữa: chỉ sợi gió và tia văng ra, không thêm quả cầu nào nữa */
  windChip: seq('windHit', 6).slice(3),
  goldWindChip: seq('goldWindHit', 6).slice(3),
  bone: seq('d3bonehit', 6),
  boneChip: seq('d3bonehit', 6).slice(0, 5),
  burn: seq('d3burn', 6),
  burnChip: seq('d3burn', 6).slice(0, 5),
  /** Doge giả nổ: tranh riêng của Doge */
  decoy: seq('d3boom', 6),
  // Gigachad: mảnh cẩm thạch, sàn vỡ tung, cột sáng của cú cắm đầu, sóng sàn, búng tay
  marble: seq('g3Hit', 6),
  marbleChip: seq('g3Hit', 6).slice(2),
  slam: seq('g3Slam', 6),
  drive: seq('g3Drive', 6),
  aura: seq('aura', 6),
  // Cocky và lão gà miền Tây
  feather: seq('ckHit', 6),
  featherChip: seq('ckHit', 6).slice(2),
  river: seq('cfLate', 6).slice(2),
  riverChip: seq('cfLate', 6).slice(3),
  /** cái túi chụp trên đầu */
  bagHead: ['ckBag4', 'ckBag5', 'ckBag4', 'ckBag6'],
  yolk: seq('ckEgg', 6).slice(2),
  sackPop: seq('ckPlume', 6),
  /** xích quấn quanh người, ổ khoá ở giữa */
  lockWrap: seq('chainLock', 6).slice(3),
  goldHit: seq('goldDial', 6).slice(3),
  inkHit: seq('inkHit', 6),
  ground: seq('ground', 6),
} as const;
export interface EffectSpec {
  kind: keyof typeof SPRITES | 'word' | 'flash';
  x: number;
  y: number;
  frames: number;
  text?: string;
  shake?: number;
  /** px so với chân, y lên trên */
  up?: number;
  side?: number;
  /** hình vẽ hướng +x; -1 thì lật lại */
  dir?: 1 | -1;
  /** độ, dương = chúc xuống, tính theo hướng `dir` */
  angle?: number;
  scale?: number;
  /** to dần tới cỡ này; bề dọc nhân thêm `flat` */
  grow?: number;
  flat?: number;
  /** máy quay chồm tới, xem shotAt */
  punch?: number;
  /** chữ to cỡ này thay vì cỡ thường, và màu của nó */
  size?: number;
  color?: string;
  /** nhuộm hình bằng màu này */
  tint?: number;
  /** vẽ sau lưng nhân vật */
  behind?: boolean;
  /** nổ dưới sàn, dù người ăn đòn đang bay */
  floor?: boolean;
  /** bám theo người ăn đòn, hết choáng là rơi mất */
  worn?: true;
}
/** Cú đánh vừa trúng nặng cỡ nào (1 nhẹ, 2 vừa, 3 nặng), từ phía nào, cao bao nhiêu. */
export interface Impact {
  strength: 1 | 2 | 3;
  dir: 1 | -1;
  up: number;
  angle: number;
  /** nhịp giữa của đòn nhiều nhịp: chưa hiện chữ, để dành cho nhịp chốt */
  midway?: boolean;
  /** do vật trên sàn gây ra: vật đó tự có chữ riêng */
  prop?: boolean;
}
export function impactOf(s: Readonly<GameState>, e: GameEvent): Impact {
  const a = s.fighters[e.fighter],
    d = s.fighters[e.fighter === 0 ? 1 : 0],
    m = e.move ? defOf(a).moves[e.move] : null,
    w = m && (m.hitboxes.find((h) => a.actionFrame >= h.from && a.actionFrame <= h.to) ?? m.hitboxes[0]),
    field = m?.behaviors.find((b) => b.type === 'multiHitField'),
    last = !!m && m.hitboxes.length > 1 && w === m.hitboxes.at(-1), // nhịp chốt của đòn nhiều nhịp thì nổ to như cả đòn
    damage = last ? m.damage : (field?.damage ?? w?.damage ?? m?.damage ?? 50),
    dir = d.x === a.x ? a.facing : d.x > a.x ? 1 : -1;
  const strength =
    damage >= 75 || (m?.knockdown && damage >= 50) ? 3 : (m?.kind === 'light' && damage < 45) || damage < 20 ? 1 : 2;
  const middle = w ? w.box.y + w.box.h / 2 + (a.y - d.y) / 100 : 42; // tia lửa ở độ cao của đòn, không ra ngoài người ăn đòn
  return {
    strength,
    dir,
    up: Math.max(12, Math.min(defOf(d).stand.h - 14, middle)),
    midway: !!m && m.hitboxes.length > 1 && !last,
    prop: !!m?.behaviors.some((b) => b.type === 'object'),
    angle: m?.launch ? -60 : e.move === 'airJ2' || e.move === 'airS' || e.move === 'airUlt' ? 40 : 0,
  };
}
/** các đòn tốn nộ: chỉ chúng mới được hiện chữ và rung máy */
const BIG: readonly (MoveId | null)[] = ['ult', 'airUlt', 'super'];
const PLAIN: Impact = { strength: 3, dir: 1, up: 45, angle: 0 };
/** nâng chữ lên trên các chữ vẽ sẵn của chính chiêu đó (POOF, so fake...) */
const WORD_UP = 40;
export const effectKey = (e: GameEvent): string => `${e.frame}:${e.type}:${e.fighter}:${e.move ?? '-'}`;
/** Mọi hiệu ứng của một sự kiện. Chữ rỗng nghĩa là chiêu này không có chữ bay. */
export const effectsFor = (e: GameEvent, pair: readonly [Words, Words], hit: Impact = PLAIN): EffectSpec[] =>
  allEffects(e, pair, hit).filter((x) => x.kind !== 'word' || x.text !== '');
function allEffects(e: GameEvent, pair: readonly [Words, Words], hit: Impact): EffectSpec[] {
  const at = { x: e.x, y: e.y },
    blow = { ...at, up: hit.up, side: -hit.dir * 8, dir: hit.dir, angle: hit.angle };
  const own = e.move ? pair[e.fighter].moveWords?.[e.move] : undefined;
  const both = (x: Omit<EffectSpec, 'x' | 'y'>): EffectSpec[] =>
    ([1, -1] as const).map((dir) => ({ ...at, ...x, dir, side: -dir * 8 }));
  switch (e.type) {
    case 'hit': {
      const w = pair[e.fighter].hitWords;
      const n = hit.strength,
        spark = e.move ? pair[e.fighter].sparks?.[e.move] : undefined;
      const word: EffectSpec[] =
        BIG.includes(e.move) && !hit.midway && !hit.prop ? [{ kind: 'word', ...at, frames: 40, text: own ?? w[e.frame % w.length]! }] : [];
      if (spark && isClean(spark))
        return [{ kind: spark, ...blow, ...CLEAN[spark], angle: 0, side: 0, ...(spark === 'lockWrap' ? { up: 44 } : {}) }, ...word];
      const burst = hit.midway || !e.move ? [] : (pair[e.fighter].bursts?.[e.move] ?? []).map((x) => ({ ...at, dir: hit.dir, ...x }));
      if (spark) {
        const last = n === 3 && !hit.midway;
        return [
          {
            kind: last ? spark : `${spark}Chip`,
            ...blow,
            angle: (e.frame * 47) % 360,
            frames: last ? (spark === 'marble' ? 20 : 26) : 12,
            shake: last && spark !== 'marble' ? (spark === 'bone' || spark === 'burn' ? 4 : 5) : 0,
            side: hit.dir * 10,
            scale: (last ? 0.8 : 0.45) * SPARK_SIZE[spark],
            grow: (last ? 1.5 : 0.95) * SPARK_SIZE[spark],
            punch: last ? 0.7 : 0,
          },
          // tia lửa cẩm thạch đã đủ mảnh vụn, thêm vệt gió xanh thì lạc màu
          ...(spark === 'marble' ? [] : [{ kind: 'streak', ...blow, frames: 8 + n * 2, scale: 0.3 + 0.15 * n, grow: 0.5 + 0.2 * n, tint: SPARK_TINT[spark] } as const]),
          ...burst,
          ...word,
        ];
      }
      return [
        // mỗi cú một góc khác nhau cho đỡ lặp, nhưng luôn tính từ số khung nên tua lại vẫn y hệt
        {
          kind: n === 3 ? 'smash' : n === 2 ? 'blow' : 'jab',
          ...blow,
          angle: (e.frame * 47) % 360,
          frames: 12 + n * 4,
          shake: BIG.includes(e.move) && !hit.midway ? 4 : 0,
          scale: [0.6, 0.85, 1][n - 1]!,
          punch: n === 3 && !hit.midway ? 0.5 : 0,
        },
        { kind: 'streak', ...blow, frames: 8 + n * 2, scale: 0.3 + 0.15 * n, grow: 0.5 + 0.2 * n },
        ...(n > 1 ? [{ kind: 'chip' as const, ...blow, frames: 10 + n * 2, scale: 0.8 + 0.2 * n }] : []),
        ...(n > 2 ? [{ kind: 'ring' as const, ...blow, angle: 0, frames: 12, scale: 0.35, grow: 1.15 }] : []),
        // chữ chỉ dành cho cú chốt của tuyệt chiêu, đòn thường và chiêu thì để hình nói
        ...word,
      ];
    }
    case 'block':
      return [
        { kind: 'shield', ...blow, frames: 10, dir: hit.dir === 1 ? -1 : 1, angle: 0, scale: 1.1, grow: 0.9 },
        { kind: 'chip', ...blow, frames: 9, dir: hit.dir === 1 ? -1 : 1, scale: 0.7 },
      ];
    case 'armor':
      return [
        { kind: 'shield', ...at, frames: 14, shake: 2, up: 45, scale: 1.3 },
        { kind: 'ring', ...at, frames: 10, up: 45, scale: 0.4, grow: 0.9 },
      ];
    case 'counter':
      return [
        { kind: 'flash', ...at, frames: 6, shake: 5, punch: 1 },
        { kind: 'word', ...at, frames: 50, text: 'SIGMA' },
      ];
    case 'moveStart':
      return e.move === 'burst'
        ? [
            { kind: 'flash', ...at, frames: 6 },
            { kind: 'ring', ...at, frames: 14, up: 45, scale: 0.4, grow: 2.2 },
            { kind: 'word', ...at, frames: 40, text: 'NOPE!' },
          ]
        : [];
    case 'guardBreak':
      return [
        { kind: 'flash', ...at, frames: 6, shake: 6, punch: 1 },
        { kind: 'word', ...at, frames: 50, text: 'GUARD BREAK!' },
      ];
    case 'dash':
      return [{ kind: 'kick', ...at, frames: 14, scale: 1.4, dir: hit.dir }];
    case 'airJump':
      return [{ kind: 'ring', ...at, frames: 10, scale: 0.25, grow: 0.7, flat: 0.35 }];
    case 'land':
      return both({ kind: 'kick', frames: 12, scale: 0.9 });
    case 'knockdown':
      return [
        ...both({ kind: 'kick', frames: 16, scale: 1.5 }),
        { kind: 'ring', ...at, frames: 12, scale: 0.4, grow: 1.3, flat: 0.25 },
      ];
    case 'superFreeze':
      return [
        { kind: 'flash', ...at, frames: 8 },
        { kind: 'ring', ...at, frames: 14, up: 42, scale: 0.4, grow: 3.4 },
      ];
    case 'cinematicHit':
      return [{ kind: 'smash', ...at, frames: 14, shake: 8, up: 45, scale: 1.1 }];
    case 'objectSpawn':
      return [
        ...both({ kind: 'kick', frames: 14, scale: 1.1 }),
        { kind: 'ring', ...at, frames: 12, scale: 0.25, grow: 0.8, flat: 0.3 },
      ];
    case 'objectBlow':
      return [
        { kind: 'flash', ...at, frames: 4, shake: 7, punch: 1.2 },
        { kind: pair[e.fighter].sparks?.downS === 'bone' ? 'decoy' : 'boom', ...at, frames: 30, up: 42, scale: 1, grow: 1.35 },
        { kind: 'ring', ...at, frames: 16, up: 40, scale: 0.4, grow: 2.4 },
        { kind: 'ground', ...at, frames: 22, scale: 1.1 },
        ...both({ kind: 'chip', frames: 20, up: 36, scale: 1.4 }),
        ...both({ kind: 'kick', frames: 22, scale: 1.9 }),
        { kind: 'kaboom', ...at, frames: 44, up: 96, scale: 0.5, grow: 1.15 },
      ];
    case 'objectGone':
      return [
        ...both({ kind: 'kick', frames: 14, scale: 1.2 }),
        { kind: 'chip', ...at, frames: 14, up: 26, scale: 1 },
        ...(e.value === 1
          ? [
              { kind: 'spit' as const, ...at, frames: 18, scale: 1.1 },
              { kind: 'ring' as const, ...at, frames: 12, up: 20, scale: 0.3, grow: 1.1 },
            ]
          : []),
      ];
    case 'trapShut':
      return [
        // két của Safecracker sập bằng ánh vàng, không cháy
        pair[e.fighter].sparks?.downS === 'goldHit'
          ? { kind: 'goldHit', ...at, frames: 20, up: 30, scale: 0.6, grow: 0.8, shake: 3 }
          : { kind: 'smash', ...at, frames: 16, up: 24, scale: 0.9, shake: 6, punch: 1 },
        { kind: 'ring', ...at, frames: 14, scale: 0.4, grow: 1.8, flat: 0.3 },
        ...both({ kind: 'chip', frames: 16, up: 20, scale: 1.2 }),
        { kind: 'word', ...at, frames: 48, text: own ?? 'GOTCHA!', size: 24 },
      ];
    case 'teleport': {
      if (e.move === 'forwardS' && pair[e.fighter].sparks?.forwardS === 'goldHit') return []; // Safecracker đi qua cửa, không cần khói
      // người có gió riêng thì chớp trong một vòng gió nhỏ, không phun khói che mất hai người
      const wind = e.move ? pair[e.fighter].sparks?.[e.move] : undefined;
      if (wind && !isClean(wind)) return [{ kind: `${wind}Chip`, ...at, frames: 12, up: 36, scale: 0.45, grow: 0.8 }];
      return [
        { kind: 'smoke', ...at, frames: 20, scale: 0.65, grow: 0.85 },
        ...both({ kind: 'kick', frames: 16, scale: 0.9, tint: 0x6a5a86 }),
        { kind: 'ring', ...at, frames: 10, up: 36, scale: e.value ? 1.2 : 0.5, grow: e.value ? 0.3 : 1.2 },
      ];
    }
    case 'buff': {
      const id = BUFFS[e.value] ?? 'haste',
        color = STATUS_COLOR[id];
      // Zoomies: đang lao đi mới được tăng tốc, vệt gió đã nói đủ rồi
      if (id === 'haste' && pair[e.fighter].sparks?.forwardS === 'bone')
        return [{ kind: 'ring', ...at, frames: 12, up: 34, scale: 0.3, grow: 1, tint: color }];
      if (id === 'stealth')
        return [
          { kind: 'smoke', ...at, frames: 30, scale: 1.1, grow: 1.5 },
          ...both({ kind: 'kick', frames: 22, scale: 1.6, tint: 0x6a5a86 }),
          { kind: 'word', ...at, frames: 44, up: WORD_UP, text: own ?? 'GONE!', color: css(color) },
        ];
      return [
        // Sigma Grindset đã có hào quang cẩm thạch vẽ riêng (gigachadFx.ts)
        ...(id === 'power'
          ? []
          : ([
              { kind: 'ring', ...at, frames: 16, up: 40, scale: 0.4, grow: 1.9, tint: color },
              { kind: 'aura', ...at, frames: 24, scale: 1, grow: 1.25, behind: true },
            ] as const)),
        ...both({ kind: 'kick', frames: 16, scale: 1.3 }),
        { kind: 'word', ...at, frames: 44, up: WORD_UP, text: own ?? 'POWER UP!', color: css(color) },
      ];
    }
    case 'reveal':
      return [
        { kind: 'smoke', ...at, frames: 16, scale: 0.9, grow: 1.1 },
        { kind: 'ring', ...at, frames: 10, up: 40, scale: 1.3, grow: 0.3 },
      ];
    case 'transform':
      return [
        { kind: 'flash', ...at, frames: 10, punch: 1.8 },
        { kind: 'aura', ...at, frames: 34, scale: 1.3, grow: 1.9, shake: 9, behind: true },
        { kind: 'ring', ...at, frames: 20, up: 44, scale: 0.4, grow: 3.6 },
        { kind: 'ring', ...at, frames: 26, scale: 0.4, grow: 3, flat: 0.22 },
        { kind: 'ground', ...at, frames: 28, scale: 1.4 },
        ...both({ kind: 'chip', frames: 26, up: 30, scale: 1.7 }),
        ...both({ kind: 'kick', frames: 26, scale: 2.4, behind: true }),
        { kind: 'word', ...at, frames: 70, up: 64, text: own ?? 'POWER UP!', size: 38, color: '#ffb930' },
      ];
    case 'formEnd':
      return [
        { kind: 'smoke', ...at, frames: 24, scale: 1, grow: 1.3 },
        ...both({ kind: 'kick', frames: 16, scale: 1.4 }),
      ];
    case 'ko':
      return [{ kind: 'flash', ...at, frames: 10, shake: 8, punch: 2 }];
    default:
      return [];
  }
}

import type { Behavior, Box, CharacterDef, MoveDef, MoveId, NormalId } from '../types.ts';
import { doge } from './doge.ts';
import { gigachad } from './gigachad.ts';
import { locksmith } from './locksmith.ts';
const NORMALS: readonly NormalId[] = ['j1', 'j2', 'j3', 'j4', 'launch', 'sweep', 'dashJ', 'airJ', 'airJ2'];
const isNormal = (id: MoveId): boolean => (NORMALS as readonly MoveId[]).includes(id);
const pct = (v: number, p: number): number => Math.trunc((v * p) / 100);
const change = (def: CharacterDef, edit: (m: MoveDef, id: MoveId) => MoveDef): Record<MoveId, MoveDef> => {
  const out = { ...def.moves };
  for (const id of Object.keys(out) as MoveId[]) out[id] = edit(out[id], id);
  return out;
};
/** Vươn xa thêm về phía trước, lưng giữ nguyên. */
const reach = (b: Box, p: number): Box => ({ ...b, w: pct(b.x + b.w, p) - b.x });
const grow = (b: Box, p: number): Box => ({ x: pct(b.x, p), y: pct(b.y, p), w: pct(b.w, p), h: pct(b.h, p) });
const boxes = (m: MoveDef, f: (b: Box) => Box): MoveDef => ({ ...m, hitboxes: m.hitboxes.map((h) => ({ ...h, box: f(h.box) })) });
const harder = (m: MoveDef, p: number): MoveDef => ({
  ...m,
  damage: pct(m.damage, p),
  hitboxes: m.hitboxes.map((h) => (h.damage === undefined ? h : { ...h, damage: pct(h.damage, p) })),
});
/** Mọi đòn gây sát thương chịu được một cú đánh lúc đang ra tay. */
const armored = (m: MoveDef): MoveDef =>
  m.damage === 0 || m.behaviors.some((b) => b.type === 'armor')
    ? m
    : { ...m, behaviors: [...m.behaviors, { type: 'armor', from: 1, to: m.startup + m.active, hits: 1 }] };
const behaviors = (m: MoveDef, f: (b: Behavior) => Behavior): MoveDef => ({ ...m, behaviors: m.behaviors.map(f) });

const bonk: MoveDef = {
  ...doge.moves.airS,
  name: 'BONK',
  startup: 13,
  active: 3,
  recovery: 14,
  damage: 100,
  hitstun: 24,
  blockstun: 14,
  pushHit: 10,
  pushBlock: 16,
  knockdown: false,
  hitboxes: [{ from: 14, to: 16, box: { x: 6, y: 10, w: 66, h: 80 } }],
  behaviors: [],
};
delete bonk.spike;
/** Swole Doge: đau và với xa hơn, chạy chậm hơn chút, chiêu nào cũng lì đòn; S + U là một gậy BONK. */
export const swoleDoge: CharacterDef = {
  ...doge,
  run: pct(doge.run, 90),
  moves: change({ ...doge, moves: { ...doge.moves, downS: bonk } }, (m, id) =>
    isNormal(id) ? harder(boxes(m, (b) => reach(b, 120)), 120) : m.kind === 'special' && id !== 'burst' ? armored(m) : m,
  ),
};
const BIG = 125;
/** Ascended: to gấp 1,25, lì mọi đòn, không nhảy hai lần được. */
export const ascended: CharacterDef = {
  ...gigachad,
  stand: grow(gigachad.stand, BIG),
  air: grow(gigachad.air, BIG),
  push: grow(gigachad.push, BIG),
  takes: 85,
  noAirJump: true,
  moves: change(gigachad, (m, id) => {
    if (id === 'burst' || m.kind === 'support') return m;
    const big = behaviors(
      boxes(m, (b) => grow(b, BIG)),
      (b) => (b.type === 'commandGrab' ? { ...b, range: pct(b.range, BIG) } : b),
    );
    return m.kind === 'super' ? big : armored(big);
  }),
};
/** Day Job: tháo mặt nạ đi làm kỹ sư. Thước dây với xa, quăng ba bản vẽ, két bập liền tay. */
export const dayJob: CharacterDef = {
  ...locksmith,
  run: pct(locksmith.run, 110),
  moves: change(locksmith, (m, id) => {
    if (isNormal(id)) return boxes(m, (b) => reach(b, 125));
    if (id === 'neutralS')
      return behaviors({ ...m, name: 'Three Revisions', damage: 30 }, (b) => (b.type === 'projectile' ? { ...b, shots: 3, every: 7 } : b));
    if (id === 'downS')
      return behaviors({ ...m, name: 'Express Install' }, (b) => (b.type === 'object' ? { ...b, arm: 1, wary: 16, x: 60 } : b));
    return m;
  }),
};

import type { Behavior, Box, CharacterDef, MoveDef, MoveId, NormalId } from '../types.ts';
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
const boxes = (m: MoveDef, f: (b: Box) => Box): MoveDef => ({ ...m, hitboxes: m.hitboxes.map((h) => ({ ...h, box: f(h.box) })) });
const behaviors = (m: MoveDef, f: (b: Behavior) => Behavior): MoveDef => ({ ...m, behaviors: m.behaviors.map(f) });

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

import { expect, test } from 'vitest';
import { Btn, COMBO_MOVES_MAX, METER_BAR, STAGE_RIGHT, characterIds, characters, cloneState, defOf, step, stepKeys, stepReady, strikes } from '../src/index.ts';
import type { CharacterId, ComboStep, GameState } from '../src/index.ts';
import { guard } from './comboLab.ts';
import { fight } from './helpers.ts';
const { LEFT, RIGHT } = Btn;
const STEPS: readonly ComboStep[] = [
  ...(['j1', 'j2', 'j3', 'j4', 'dashJ', 'launch', 'sweep', 'throwJ', 'airJ', 'airJ2'] as const),
  ...(['neutralS', 'forwardS', 'upS', 'downS', 'extra', 'airS', 'support', 'ult', 'airUlt', 'jump', 'rush', 'extra2', 'dash'] as const),
];
const caught = (s: GameState) => ['hitstun', 'grabbed'].includes(s.fighters[1].action);
/** Nối thêm `next` sau `prev`; null = không nối được mà không cho đối thủ thoát. */
function extend(from: GameState, prev: ComboStep | undefined, next: ComboStep): GameState | null {
  const s = cloneState(from),
    [a, v] = s.fighters;
  if (prev)
    for (let n = 0; !stepReady(s, 0, prev, next); n++) {
      step(s, 0, guard(s));
      if (n > 60 || !caught(s)) return null;
    }
  const { keys, sided } = stepKeys(next),
    before = v.comboMoves;
  const flying = a.action === 'jump';
  if ((next === 'rush' || next === 'dash') && a.action === 'dash') return null; // đang lướt rồi, bấm nữa không thêm được gì
  let started = false;
  for (let i = 0; i < 110; i++) {
    step(s, i ? 0 : keys | (sided ? (v.x > a.x ? RIGHT : LEFT) : 0), prev ? guard(s) : 0);
    if (next === 'jump' && (flying ? s.events.some((e) => e.type === 'airJump') : a.action === 'jump')) return s;
    if (next === 'jump' && flying) return null;
    if ((next === 'rush' || next === 'dash') && a.action === 'dash') return s;
    started ||= a.move === next;
    if (i > 11 && !started && next !== 'jump') return null;
    if (started && prev) {
      // chiêu không đánh ai (Zoomies, Back Door, W + I): nối tiếp khi ra được đòn thứ hai hoặc đã rảnh tay
      const m = defOf(a).moves[next as 'j1'];
      if (!strikes(m) && !m.behaviors.some((b) => b.type === 'object') && (a.move !== next || stepReady(s, 0, next, 'extra') || stepReady(s, 0, next, 'extra2')))
        return caught(s) ? s : null;
    }
    if (started && v.comboMoves > before) {
      const last = defOf(a).moves[next as 'j1'].hitboxes.at(-1)?.to ?? 0;
      while (a.move === next && a.actionFrame < last && caught(s)) step(s, 0, guard(s));
      return s;
    }
    if (prev && !caught(s)) return null;
  }
  return null;
}
/** Máy tìm mọi cách nối, giữ lại các nhánh đau nhất. `boosted`: đang biến hình, hoặc mọi tác dụng đang bật. */
/** `foes`: chia ra nhiều tệp cho chạy song song. */
export function endless(who: CharacterId, foes: readonly CharacterId[] = characterIds): void {
  const cases = foes.flatMap((foe) =>
    [false, true].flatMap((wall) => (['thường', 'biến hình', 'có tác dụng'] as const).filter((m) => who !== 'oiia' || m !== 'có tác dụng').map((mode) => ({ foe, wall, mode }))),
  );
  test.each(cases)(`${who} đánh $foe, sát tường: $wall, $mode: combo nào cũng tự đứt và không quá đau`, { timeout: 60_000 }, ({ foe, wall, mode }) => {
    const s = fight(who, foe, { gap: 36, meter: [3 * METER_BAR - 1, 0] });
    if (wall) [s.fighters[0].x, s.fighters[1].x] = [STAGE_RIGHT - 3600, STAGE_RIGHT];
    s.fighters[1].hp = 100_000;
    if (mode === 'biến hình') Object.assign(s.fighters[0], { form: 1, formLeft: 720 });
    if (mode === 'có tác dụng') Object.assign(s.fighters[0], who === 'doge' ? { haste: 300 } : who === 'gigachad' ? { power: 360 } : who === 'locksmith' ? { stealth: 240 } : who === 'cocky' ? { gains: characters.cocky.gains!.max } : {});
    let beam: { s: GameState; path: ComboStep[] }[] = [{ s, path: [] }],
      most = 0,
      moves = 0,
      path = '',
      depth = 0;
    for (; beam.length && depth < 40; depth++) {
      const found = new Map<string, (typeof beam)[number]>();
      for (const b of beam)
        for (const next of STEPS) {
          const t = extend(b.s, b.path.at(-1), next);
          if (!t) continue;
          const [a, v] = t.fighters,
            lost = 100_000 - v.hp;
          moves = Math.max(moves, v.comboMoves);
          if (lost > most) [most, path] = [lost, [...b.path, next].join(' ')];
          if (caught(t)) found.set([next, v.hp, v.comboMoves, a.stamina >> 6, v.y >> 9].join(), { s: t, path: [...b.path, next] });
        }
      const kept: Partial<Record<ComboStep, number>> = {};
      beam = [...found.values()]
        .sort((p, q) => p.s.fighters[1].hp - q.s.fighters[1].hp)
        .filter((x) => (kept[x.path.at(-1)!] = (kept[x.path.at(-1)!] ?? 0) + 1) <= 5);
    }
    const percent = (100 * most) / characters[foe].maxHp;
    expect(depth, path).toBeLessThan(40);
    expect(moves).toBeLessThanOrEqual((characters[who].comboMoves ?? COMBO_MOVES_MAX) + 1);
    // có tác dụng (kể cả bật W + I giữa combo) hoặc đang biến hình thì được đau hơn tối đa một phần tư
    expect(percent, path).toBeLessThanOrEqual(mode === 'thường' && !path.includes('support') ? 54 : 67);
    expect(percent).toBeGreaterThan(25);
  });
}

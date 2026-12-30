import { expect, test } from 'vitest';
import { SUPER_FREEZE_FRAMES, ULT_FREEZE_FRAMES, characters, createMatch } from '@meme/sim';
import type { FighterState, GameEvent, GameState } from '@meme/sim';
import { skins } from '../src/characters/skins.ts';
import { effectsFor, impactOf } from '../src/render/effects.ts';
import { HudModel } from '../src/render/hudModel.ts';
import { REST, activation, breathAt, ghostsAt, glide, join, pushFor, runDust, shotAt, speedLines, warpAt } from '../src/render/motion.ts';

const scene = (one: Partial<FighterState>, two: Partial<FighterState> = {}, more: Partial<GameState> = {}) => {
  const s = Object.assign(createMatch('doge', 'gigachad'), { phase: 'fight' }, more);
  Object.assign(s.fighters[0], one);
  Object.assign(s.fighters[1], two);
  return s;
};
const hit = (move: GameEvent['move'], frame = 7): GameEvent => ({ frame, type: 'hit', fighter: 0, move, x: 0, y: 0, value: 1 });

test('chạm đất thì bẹp rồi nảy lại, đứng yên thì đúng cỡ thật; nhảy thì dài người', () => {
  const idle = scene({});
  expect(warpAt(idle, 0, 0).sy).toBeLessThan(0.9);
  expect(warpAt(idle, 0, 0).sx).toBeGreaterThan(1.05);
  expect(warpAt(idle, 0, 5).sy).toBeGreaterThan(1);
  expect(warpAt(idle, 0, 99)).toEqual({ dx: 0, sx: 1, sy: 1, lean: 0 });
  expect(warpAt(scene({ action: 'jump', vy: 1000, y: 100 }), 0, 99).sy).toBeCloseTo(1.1);
});
test('khựng hình: chỉ người ăn đòn rung, rung đổi bên, hết khựng thì thôi, không quá 3 px', () => {
  const at = (hitstop: number) => warpAt(scene({}, { action: 'hitstun', actionFrame: 0 }, { hitstop }), 1, 99).dx;
  const all = [12, 11, 10, 9, 8, 7].map(at);
  expect(all.some((x) => x > 0) && all.some((x) => x < 0)).toBe(true);
  expect(Math.max(...all.map(Math.abs))).toBeLessThanOrEqual(3);
  expect(at(0)).toBe(0);
  expect(warpAt(scene({ action: 'move', move: 'j1', actionFrame: 5 }, {}, { hitstop: 8 }), 0, 99).dx).toBe(0);
});
test('bóng mờ nằm phía sau hướng lướt, không dài hơn quãng đã đi, không ra ngoài sàn', () => {
  const dash = (actionFrame: number, x = 30000) => ghostsAt(scene({ action: 'dash', actionFrame, vx: 720, x }), 0);
  expect(dash(1)).toEqual([]);
  expect(dash(8)).toHaveLength(4);
  for (const g of dash(8)) expect(g.x).toBeLessThan(0);
  expect(dash(8, 2000)).toEqual([]);
  expect(ghostsAt(scene({}), 0)).toEqual([]);
  expect(ghostsAt(scene({ action: 'move', move: 'ult', actionFrame: 1 }), 0).length).toBeGreaterThan(0);
});
test('bụi chạy nằm yên tại chỗ bàn chân vừa đạp', () => {
  const at = (k: number) => runDust(scene({ action: 'run', actionFrame: 1 + k, vx: 430, x: 30000 + 430 * k }), 0)!;
  expect(at(9).x).toBeCloseTo(at(0).x);
  expect([at(0).sprite, at(11).sprite]).toEqual(['dust1', 'dust6']);
  expect(runDust(scene({}), 0)).toBeNull();
});
test('máy quay chồm nhẹ tới chỗ trúng đòn, không lộ mép sàn, xong thì về đúng chỗ', () => {
  const rest = { zoom: 1, x: 320, y: 180 },
    blow = { at: 100, x: 20, y: 290, power: 2 };
  expect([shotAt(100, null), shotAt(99, blow), shotAt(130, blow)]).toEqual([rest, rest, rest]);
  for (let f = 100; f < 122; f++) {
    const v = shotAt(f, blow);
    expect(v.zoom).toBeLessThanOrEqual(1.09);
    expect(v.x - 320 / v.zoom).toBeGreaterThanOrEqual(-1e-9);
    expect(v.y + 180 / v.zoom).toBeLessThanOrEqual(360 + 1e-9);
  }
});
test('tuyệt chiêu: bóng của cú trước lưu lại sau lưng, máy quay trôi lại gần rồi trôi về, không lộ mép sàn', () => {
  const at = (actionFrame: number) => scene({ action: 'move', move: 'ult', actionFrame, x: 30000 }, { x: 36000 });
  const ghosts = ghostsAt(at(30), 0);
  expect(ghosts.map((g) => g.back)).toEqual([3, 6, 9]);
  for (const g of ghosts) expect(g.x).toBeLessThan(0);
  const punch = characters.doge.moves.ult.hitboxes[1]!.from; // vừa vào cú đấm thì chồm tới nhiều nhất
  expect(warpAt(at(punch), 0, 99).dx).toBeGreaterThan(warpAt(at(punch + 3), 0, 99).dx);
  expect(pushFor(scene({}))).toBeNull();
  let v = REST;
  for (let i = 0; i < 60; i++) {
    const next = glide(v, pushFor(at(30)), 1000 / 60);
    expect(Math.abs(next.zoom - v.zoom)).toBeLessThan(0.03);
    v = next;
  }
  expect(v.zoom).toBeGreaterThan(1.1);
  const both = join(v, shotAt(104, { at: 100, x: 640, y: 290, power: 2 }));
  expect(both.x + 320 / both.zoom).toBeLessThanOrEqual(640 + 1e-9);
  for (let i = 0; i < 200; i++) v = glide(v, null, 1000 / 60);
  expect(v).toEqual(REST);
});
test('đứng hình tung chiêu: đúng người, đúng độ dài của từng loại; vạch tốc độ luôn giống nhau ở cùng một khung', () => {
  const at = (move: 'ult' | 'super', freeze: number) =>
    activation(scene({}, { action: 'move', move, actionFrame: 1 }, { freeze }));
  expect(at('super', SUPER_FREEZE_FRAMES)).toMatchObject({ who: 1, t: 0 });
  expect(at('ult', ULT_FREEZE_FRAMES)).toMatchObject({ who: 1, t: 0, n: ULT_FREEZE_FRAMES });
  expect(at('ult', 1)).toMatchObject({ t: ULT_FREEZE_FRAMES - 1 });
  expect(at('ult', 0)).toBeNull();
  expect(speedLines(100, 200, 5)).toEqual(speedLines(100, 200, 5));
});
test('đòn nặng nổ to hơn đòn nhẹ, tia lửa bay theo hướng đòn, bị đánh từ bên phải thì lật lại', () => {
  const pair = [skins.doge, skins.gigachad] as const,
    s = scene({ x: 30000, action: 'move', move: 'j1', actionFrame: characters.doge.moves.j1.startup + 1 }, { x: 34000 });
  const light = impactOf(s, hit('j1'));
  s.fighters[0].actionFrame = characters.doge.moves.ult.hitboxes.at(-1)!.from; // nhịp chốt của đòn nhiều nhịp
  const heavy = impactOf(s, hit('ult'));
  expect([light.strength, heavy.strength, light.dir]).toEqual([1, 3, 1]);
  expect(impactOf(s, hit('launch')).angle).toBeLessThan(0);
  s.fighters[1].x = 20000;
  expect(impactOf(s, hit('j1')).dir).toBe(-1);
  const kinds = (i: typeof light) => effectsFor(hit('j1'), pair, i).map((x) => x.kind);
  expect(kinds(light)).toContain('jab');
  expect(kinds(heavy)).toEqual(expect.arrayContaining(['smash', 'streak', 'chip', 'ring']));
  // chủ dự án từng chê rung quá mạnh: không cú nào được vượt mức cũ
  for (const m of Object.keys(characters.doge.moves) as (keyof typeof characters.doge.moves)[])
    expect(Math.max(...effectsFor(hit(m), pair, heavy).map((x) => x.shake ?? 0))).toBeLessThanOrEqual(4);
});
test('bảng điểm nhớ lúc combo tăng, lúc mất máu', () => {
  const s = scene({}, {}, { frame: 10, phaseFrame: 99 }),
    hud = new HudModel();
  hud.update(s);
  Object.assign(s, { frame: 20 });
  s.fighters[1].comboHits = 2;
  s.fighters[1].hp -= 50;
  expect(hud.update(s)).toMatchObject({ comboAge: 0, hurtAge: [119, 0] });
  Object.assign(s, { frame: 26 });
  expect(hud.update(s)).toMatchObject({ comboAge: 6, hurtAge: [125, 6] });
});
test('đứng yên thì thở đều: mỗi khung chỉ nhích một chút, không bao giờ nhảy hình', () => {
  const at = (frame: number) => breathAt(scene({ action: 'idle', actionFrame: frame }, {}, { frame }), 0);
  const seen = Array.from({ length: 400 }, (_, k) => at(k + 1));
  for (let k = 1; k < seen.length; k++) {
    expect(Math.abs(seen[k]!.sy - seen[k - 1]!.sy)).toBeLessThan(0.0018); // 92 px cao: dưới 0,17 px mỗi khung
    expect(Math.abs(seen[k]!.lean - seen[k - 1]!.lean)).toBeLessThan(0.06);
  }
  expect(Math.max(...seen.map((x) => x.sy)) - Math.min(...seen.map((x) => x.sy))).toBeGreaterThan(0.03);
  expect(breathAt(scene({ action: 'move' }, {}, { frame: 21 }), 0)).toEqual({ sx: 1, sy: 1, lean: 0 });
  for (const id of ['doge', 'gigachad', 'locksmith'] as const) expect(new Set(skins[id].art.actions.idle.poses).size, id).toBe(1);
});

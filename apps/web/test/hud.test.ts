import { expect, test } from 'vitest';
import { createMatch } from '@meme/sim';
import type { GameEvent, GameState, MoveId } from '@meme/sim';
import { skins } from '../src/characters/skins.ts';
import { effectKey, effectsFor } from '../src/render/effects.ts';
import { HudModel } from '../src/render/hudModel.ts';

const at = (s: GameState, frame: number) => {
  s.frame = frame;
  return s;
};
const pair = [skins.doge, skins.gigachad] as const;
const event = (e: Partial<GameEvent>): GameEvent => ({
  frame: 7,
  type: 'hit',
  fighter: 0,
  move: 'launch',
  x: 0,
  y: 0,
  value: 1,
  ...e,
});

test('vệt máu chờ 30 khung rồi rút 1% mỗi khung', () => {
  const s = createMatch('doge', 'gigachad'),
    hud = new HudModel();
  hud.update(at(s, 1));
  s.fighters[0].hp = 470;
  expect(hud.update(at(s, 2))).toMatchObject({ hp: [0.5, 1], trail: [1, 1] });
  expect(hud.update(at(s, 32)).trail[0]).toBeCloseTo(1);
  expect(hud.update(at(s, 52)).trail[0]).toBeCloseTo(0.8);
  expect(hud.update(at(s, 200)).trail[0]).toBeCloseTo(0.5);
  s.fighters[0].hp = 940;
  expect(hud.update(at(s, 201)).trail[0]).toBe(1);
});
test('combo hiện từ 2 đòn ở phía người đánh và còn 45 khung', () => {
  const s = createMatch('doge', 'gigachad'),
    hud = new HudModel();
  s.fighters[1].comboHits = 1;
  expect(hud.update(at(s, 1)).combo).toBeNull();
  s.fighters[1].comboHits = 3;
  expect(hud.update(at(s, 2)).combo).toEqual({ side: 0, hits: 3, damage: 0 });
  s.fighters[1].comboHits = 0;
  expect(hud.update(at(s, 40)).combo).toEqual({ side: 0, hits: 3, damage: 0 });
  expect(hud.update(at(s, 60)).combo).toBeNull();
});
test('sát thương combo tính từ đòn đầu, kể cả khi nhảy cóc khung, và combo sau tính lại từ đầu', () => {
  const s = createMatch('doge', 'gigachad'),
    hud = new HudModel(),
    foe = s.fighters[1],
    full = foe.hp;
  hud.update(at(s, 1));
  Object.assign(foe, { comboHits: 4, hp: full - 130 });
  expect(hud.update(at(s, 30)).combo).toEqual({ side: 0, hits: 4, damage: 130 });
  foe.comboHits = 0;
  hud.update(at(s, 31));
  Object.assign(foe, { comboHits: 2, hp: full - 180 });
  expect(hud.update(at(s, 40)).combo).toMatchObject({ hits: 2, damage: 50 });
  Object.assign(foe, { comboHits: 0, hp: full - 180 });
  Object.assign(foe, { comboHits: 1, hp: full - 200 }); // combo mới tới trước khi kịp vẽ lần nào
  hud.update(at(s, 60));
  Object.assign(foe, { comboHits: 2, hp: full - 210 });
  expect(hud.update(at(s, 61)).combo).toMatchObject({ hits: 2, damage: 30 });
});
test('vạch nộ, tên hiệp và tuổi của chữ đều suy ra từ trạng thái trận', () => {
  const s = createMatch('doge', 'gigachad'),
    show = (change: Partial<GameState>) => new HudModel().update(Object.assign(s, change));
  s.fighters[0].meter = 799;
  s.fighters[1].meter = 1200;
  expect(show({ phaseFrame: 60 })).toMatchObject({ bars: [1, 3], over: 'ROUND 1', bannerAge: 10 });
  expect(show({ wins: [1, 1], round: 3 }).over).toBe('FINAL ROUND');
  s.fighters[1].hp = 0;
  expect(show({ phase: 'roundEnd', roundWinner: 0, phaseFrame: 20 })).toMatchObject({
    banner: 'K.O.',
    bannerAge: 20,
    over: null,
  });
  expect(show({ phaseFrame: 50 })).toMatchObject({ banner: 'FLAWLESS. WOW.', bannerAge: 5 });
  expect(show({ phase: 'matchEnd', winner: 0, phaseFrame: 0 }).bannerAge).toBeGreaterThan(30); // sim đã dừng, chữ không được kẹt giữa chừng
});
test('đồng hồ và chữ giữa màn hình', () => {
  const s = createMatch('doge', 'gigachad'),
    show = (change: Partial<GameState>) => new HudModel().update(Object.assign(s, change));
  expect(show({ phaseFrame: 0 })).toMatchObject({ clock: '99', banner: '3' });
  expect(show({ phaseFrame: 149 }).banner).toBe('1');
  expect(show({ phase: 'fight', phaseFrame: 44, timer: 61 })).toMatchObject({ clock: '2', banner: 'FIGHT!' });
  expect(show({ phaseFrame: 45 }).banner).toBeNull();
  expect(show({ phase: 'roundEnd', roundWinner: 0 }).banner).toBe('TIME UP');
  s.fighters[1].hp = 0;
  expect(show({}).banner).toBe('FLAWLESS. WOW.');
  s.fighters[0].hp = 10;
  expect(show({}).banner).toBe('REKT!');
  expect(show({ phase: 'matchEnd', winner: 1 }).banner).toBe('GIGACHAD WINS');
  expect(show({ rules: { infiniteTime: true, autoRefill: true, arena: null } }).clock).toBe('∞');
});
test('chỉ cú chốt của tuyệt chiêu mới bay chữ meme, đòn thường và chiêu thì không', () => {
  const words = (move: MoveId) => effectsFor(event({ move }), pair).flatMap((x) => (x.kind === 'word' ? [x.text] : []));
  expect(words('launch')).toEqual([]);
  expect(words('ult')).toHaveLength(1);
  expect(effectsFor(event({ move: 'j1' }), pair).some((x) => x.kind === 'word')).toBe(false);
  expect(effectKey(event({}))).toBe('7:hit:0:launch');
});

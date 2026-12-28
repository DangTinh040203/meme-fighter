import { expect, test } from 'vitest';
import { createMatch } from '@meme/sim';
import type { GameEvent, GameState } from '@meme/sim';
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
  move: 'standH',
  x: 0,
  y: 0,
  value: 1,
  ...e,
});

test('vệt máu chờ 30 khung rồi rút 1% mỗi khung', () => {
  const s = createMatch('doge', 'gigachad'),
    hud = new HudModel();
  hud.update(at(s, 1));
  s.fighters[0].hp = 450;
  expect(hud.update(at(s, 2))).toMatchObject({ hp: [0.5, 1], trail: [1, 1] });
  expect(hud.update(at(s, 32)).trail[0]).toBeCloseTo(1);
  expect(hud.update(at(s, 52)).trail[0]).toBeCloseTo(0.8);
  expect(hud.update(at(s, 200)).trail[0]).toBeCloseTo(0.5);
  s.fighters[0].hp = 900;
  expect(hud.update(at(s, 201)).trail[0]).toBe(1);
});
test('combo hiện từ 2 đòn ở phía người đánh và còn 45 khung', () => {
  const s = createMatch('doge', 'gigachad'),
    hud = new HudModel();
  s.fighters[1].comboHits = 1;
  expect(hud.update(at(s, 1)).combo).toBeNull();
  s.fighters[1].comboHits = 3;
  expect(hud.update(at(s, 2)).combo).toEqual({ side: 0, hits: 3 });
  s.fighters[1].comboHits = 0;
  expect(hud.update(at(s, 40)).combo).toEqual({ side: 0, hits: 3 });
  expect(hud.update(at(s, 60)).combo).toBeNull();
});
test('đồng hồ và chữ giữa màn hình', () => {
  const s = createMatch('doge', 'gigachad'),
    show = (change: Partial<GameState>) => new HudModel().update(Object.assign(s, change));
  expect(show({ phaseFrame: 0 })).toMatchObject({ clock: '99', banner: '3' });
  expect(show({ phaseFrame: 149 }).banner).toBe('1');
  expect(show({ phase: 'fight', phaseFrame: 44, timer: 61 })).toMatchObject({ clock: '2', banner: 'ĐÁNH!' });
  expect(show({ phaseFrame: 45 }).banner).toBeNull();
  expect(show({ phase: 'roundEnd', roundWinner: 0 }).banner).toBe('HẾT GIỜ');
  s.fighters[1].hp = 0;
  expect(show({}).banner).toBe('CÒN ĐÚNG CÁI NỊT');
  s.fighters[0].hp = 10;
  expect(show({}).banner).toBe('TOANG!');
  expect(show({ phase: 'matchEnd', winner: 1 }).banner).toBe('GIGACHAD THẮNG');
  expect(show({ rules: { infiniteTime: true, autoRefill: true } }).clock).toBe('∞');
});
test('đòn mạnh bay chữ meme của người đánh, đòn nhẹ thì không', () => {
  expect(
    effectsFor(event({}), pair)
      .map((x) => x.text)
      .filter(Boolean),
  ).toEqual([skins.doge.hitWords[7 % 5]]);
  expect(effectsFor(event({ move: 'standL' }), pair).some((x) => x.kind === 'word')).toBe(false);
  expect(effectKey(event({}))).toBe('7:hit:0:standH');
});

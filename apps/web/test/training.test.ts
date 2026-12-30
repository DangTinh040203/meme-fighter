import { expect, test } from 'vitest';
import { Btn, METER_MAX, characters } from '@meme/sim';
import type { CharacterId } from '@meme/sim';
import { LocalMatch } from '../src/match/match.ts';
import { AdvantageMeter } from '../src/training/advantageMeter.ts';
import { DummySource } from '../src/training/dummy.ts';
import type { DummyMode } from '../src/training/dummy.ts';
const { RIGHT, DOWN, ATTACK, SKILL } = Btn;

/** Doge tiến sát bù nhìn, bấm `key` một lần, đợi 90 khung. */
function drill(mode: DummyMode, key: number, me: CharacterId = 'doge') {
  let input = 0;
  const meter = new AdvantageMeter();
  const m = new LocalMatch({
    characters: [me, 'gigachad'],
    sources: [{ read: () => input, dispose() {} }, new DummySource(1, mode)],
    rules: { infiniteTime: true, autoRefill: true },
    afterTick: (s) => meter.observe(s),
  });
  const go = (n: number, i = 0) => {
    input = i;
    for (let k = 0; k < n; k++) m.tick();
  };
  go(150);
  go(120, RIGHT);
  go(1, key);
  go(90);
  return { meter, match: m, go };
}

test.each([
  ['guardAll', SKILL, 'neutralS', 'hit', 25], // đỡ lượt đi, xương bay về đập sau lưng
  ['guardAll', DOWN | SKILL, 'downS', 'block', 3], // Doge giả nổ lúc Doge đã nhảy lùi
  ['guardAll', ATTACK, 'j1', 'block', -3],
  ['stand', ATTACK, 'j1', 'hit', 9],
  ['stand', DOWN | SKILL, 'downS', 'hit', 56], // nổ hất tung nên còn dư nhiều thời gian đánh tiếp
] as const)('bù nhìn %s: đo đúng lời/thiệt', (mode, key, move, kind, advantage) => {
  expect(drill(mode, key).meter.last).toEqual({ move, kind, advantage });
});
test('guardAfterFirst: trúng đòn đầu rồi mới đỡ', () => {
  const d = drill('guardAfterFirst', ATTACK);
  expect(d.meter.last?.kind).toBe('hit');
  d.go(30, 0);
  d.go(1, ATTACK);
  d.go(40);
  expect(d.meter.last?.kind).toBe('hit'); // quá 60 khung thì thôi đỡ
});
test('máu và nộ tự đầy lại, đồng hồ không chạy, không bao giờ KO', () => {
  const d = drill('stand', ATTACK);
  expect(d.match.state.fighters.map((f) => [f.hp, f.meter])).toEqual([
    [940, METER_MAX],
    [characters.gigachad.maxHp, METER_MAX],
  ]);
  for (let i = 0; i < 100; i++) {
    d.go(1, ATTACK);
    d.go(9, RIGHT);
  }
  expect([d.match.state.phase, d.match.state.timer]).toEqual(['fight', 5940]);
});

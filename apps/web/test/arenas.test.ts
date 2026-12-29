import { readFileSync } from 'node:fs';
import { arenaIds, createMatch } from '@meme/sim';
import { expect, test } from 'vitest';
import { cuesFor } from '../src/audio/cues.ts';
import { pillarAt } from '../src/render/pillar.ts';
import { fxAt } from '../src/render/fxSheets.ts';
import { rulesFor, stages } from '../src/stages.ts';

test('mỗi luật sân có đúng một sân, tên riêng và một câu giải thích ngắn', () => {
  expect(stages.map((s) => s.id).sort()).toEqual([...arenaIds].sort());
  expect(new Set(stages.map((s) => s.name)).size).toBe(stages.length);
  for (const s of stages) {
    expect(s.rule.length, s.id).toBeGreaterThan(10);
    expect(s.rule.length, s.id).toBeLessThanOrEqual(48);
  }
});
test('đánh với máy và 2 người thì theo luật của sân đã chọn, tập luyện thì sân phẳng', () => {
  for (const stage of stages) {
    for (const mode of ['cpu', 'versus'] as const)
      expect(createMatch('doge', 'gigachad', rulesFor(mode, stage)).rules.arena).toBe(stage.id);
    expect(createMatch('doge', 'gigachad', rulesFor('training', stage)).rules).toMatchObject({
      arena: null,
      infiniteTime: true,
      autoRefill: true,
    });
  }
});
test('flow đưa luật sân vào mọi trận, kể cả đánh lại', () => {
  const flow = readFileSync(new URL('../src/ui/flow.ts', import.meta.url), 'utf8');
  expect(flow).toContain('rules: rulesFor(mode, stage)');
});
test('hình cột lửa và xe có trong ảnh riêng của sân', () => {
  for (let t = 0; t < 40; t++) expect(fxAt(pillarAt(t, 40)).texture).toBe('fx-arena');
  for (const name of ['bike1', 'bike2']) expect(fxAt(name).texture).toBe('fx-arena');
});
test('sân có tiếng riêng: còi xe, lửa phụt, té nước', () => {
  const heard = (type: 'hazardWarn' | 'land', arena: 'alley' | 'fine' | 'flood' | null) =>
    cuesFor({ frame: 1, type, fighter: 0, move: null, x: 0, y: 0, value: 1 }, 1, arena)[0]!.sfx;
  expect([heard('hazardWarn', 'alley'), heard('hazardWarn', 'fine'), heard('land', 'flood'), heard('land', null)]).toEqual([
    'horn',
    'flare',
    'splash',
    'land',
  ]);
});

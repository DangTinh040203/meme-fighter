import { readdirSync } from 'node:fs';
import { characterIds, createMatch } from '@meme/sim';
import type { GameEvent } from '@meme/sim';
import { expect, test } from 'vitest';
import { TRACKS, VOICES, cuesFor, levels, linesFor, shoutFor, trackFor } from '../src/audio/cues.ts';
import { SFX, synth } from '../src/audio/synth.ts';
import { stages } from '../src/stages.ts';

const event = (type: GameEvent['type'], move: GameEvent['move'] = null): GameEvent => ({
  frame: 9,
  type,
  fighter: 0,
  move,
  x: 0,
  y: 0,
  value: 0,
});
const fresh = () => createMatch('doge', 'gigachad');
test('có đủ file cho mọi bài nhạc và mọi câu hô, không thừa file nào', () => {
  const have = readdirSync(new URL('../src/sounds/', import.meta.url)).sort();
  expect(have).toEqual([...TRACKS.map((t) => `music-${t}.mp3`), ...VOICES.map((v) => `voice-${v}.mp3`)].sort());
  for (const s of stages) expect(TRACKS as readonly string[]).toContain(s.id);
});
test('tiếng tổng hợp: kêu được, không vỡ tiếng, tắt hẳn ở cuối, lần nào cũng giống nhau', () => {
  for (const name of SFX) {
    const w = synth(name),
      top = w.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    expect(top, name).toBeGreaterThan(0.1);
    expect(top, name).toBeLessThanOrEqual(1);
    expect(Math.abs(w.at(-1)!), name).toBeLessThan(0.05);
    expect(synth(name), name).toEqual(w);
  }
});
test('đánh càng nặng tiếng càng khác; đỡ và ngã có tiếng riêng', () => {
  expect(([1, 2, 3] as const).map((n) => cuesFor(event('hit'), n)[0]!.sfx)).toEqual(['light', 'medium', 'heavy']);
  expect(cuesFor(event('block'), 1)[0]!.sfx).toBe('block');
  expect(cuesFor(event('knockdown'), 1)[0]!.sfx).toBe('thud');
  expect(cuesFor(event('roundStart'), 1)).toEqual([]);
});
test('mỗi nhân vật hô câu riêng khi ra tuyệt chiêu', () => {
  const voiced = characterIds.filter((c) => (VOICES as readonly string[]).includes(c));
  const said = voiced.flatMap((c) => (['ult', 'super'] as const).map((m) => shoutFor(event('superFreeze', m), c)));
  expect(new Set(said).size).toBe(said.length);
  expect(said).not.toContain(null);
  expect(shoutFor(event('hit', 'downS'), 'doge')).toBe('bonk');
  expect(shoutFor(event('hit', 'j1'), 'doge')).toBeNull();
});
test('bình luận viên đọc đúng chữ đang hiện', () => {
  const s = fresh();
  Object.assign(s, { phase: 'intro', phaseFrame: 5 });
  expect(linesFor(s)).toEqual(['round1']);
  Object.assign(s, { phase: 'fight', phaseFrame: 5 });
  expect(linesFor(s)).toEqual(['fight']);
  Object.assign(s, { phaseFrame: 200 });
  expect(linesFor(s)).toEqual([]);
  s.fighters[1].hp = 0;
  Object.assign(s, { phase: 'roundEnd', phaseFrame: 5, roundWinner: 0 });
  expect(linesFor(s)).toEqual(['ko']);
  Object.assign(s, { phaseFrame: 80 });
  expect(linesFor(s)).toEqual(['perfect']);
  Object.assign(s, { phase: 'matchEnd', winner: 1 });
  expect(linesFor(s)).toEqual(['gigachad', 'wins']);
});
test('trong cảnh tuyệt chiêu thì phát nhạc của người ra chiêu; tắt tiếng là im hẳn', () => {
  const s = fresh();
  expect(trackFor(s, 'gym')).toBe('gym');
  s.cinematic = { attacker: 1, frame: 3 };
  expect(trackFor(s, 'gym')).toBe('mode');
  expect(levels({ volume: { master: 100, music: 50, sfx: 0 }, muted: false })).toEqual({ master: 1, music: 0.25, sfx: 0 });
  expect(levels({ volume: { master: 100, music: 50, sfx: 0 }, muted: true }).master).toBe(0);
});

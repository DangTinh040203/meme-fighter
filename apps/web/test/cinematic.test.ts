import { describe, expect, test, vi } from 'vitest';
import { characterIds, characters, findBehavior, forms } from '@meme/sim';
import type { CharacterId } from '@meme/sim';
import { HITS as COCK_HITS, cockyScene } from '../src/render/cinematics/cocky.ts';
import { OLD_HITS, cockyFormScene } from '../src/render/cinematics/cockyForm.ts';
import { HITS, dogeScene } from '../src/render/cinematics/doge.ts';
import { HITS as CHAD_HITS, gigachadScene } from '../src/render/cinematics/gigachad.ts';
import { HITS as CAT_HITS, oiiaScene } from '../src/render/cinematics/oiia.ts';
import { SWOLE_HITS, swoleScene } from '../src/render/cinematics/swole.ts';
import { HITS as LOCK_HITS, locksmithScene } from '../src/render/cinematics/locksmith.ts';
import { skins } from '../src/characters/skins.ts';
import { isOn, onScreen, pictureAt, read, spotOf } from '../src/render/cinematics/engine.ts';
import type { Key, Pen, Scene, Spot } from '../src/render/cinematics/engine.ts';
import { fxAt } from '../src/render/fxSheets.ts';
import { FX_ART } from '../src/render/cinematics/fxArt.ts';
import { FORM_PICTURES, PICTURES } from '../src/render/cinematics/player.ts';
vi.mock('phaser', () => ({ default: {} }));

const scenes = { doge: dogeScene, gigachad: gigachadScene, locksmith: locksmithScene, oiia: oiiaScene, cocky: cockyScene };
const beats = { doge: Object.values(HITS), gigachad: Object.values(CHAD_HITS), locksmith: Object.values(LOCK_HITS), oiia: Object.values(CAT_HITS), cocky: Object.values(COCK_HITS) };

test('đường đi qua các mốc: đúng giá trị ở mốc, không lố, qua mốc giữa thì không khựng', () => {
  const track: Key[] = [
    [0, 0],
    [10, 40],
    [30, 100],
    [40, 60],
  ];
  for (const [at, v] of track) expect(read(track, at)).toBeCloseTo(v);
  expect([read(track, -5), read(track, 99)]).toEqual([0, 60]);
  for (let f = 0; f < 30; f += 0.25) expect(read(track, f + 0.25)).toBeGreaterThan(read(track, f));
  expect(read(track, 10.01) - read(track, 9.99)).toBeGreaterThan(0.03);
  expect(
    read(
      [
        [0, 0],
        [10, 8, 'cut'],
      ],
      9.9,
    ),
  ).toBe(0);
});

const stars = characterIds;
test('ai có đại chiêu dạng cảnh phim thì có cảnh, ai không thì thôi', () => {
  expect(characterIds.filter((id) => findBehavior(characters[id].moves.super, 'cinematic'))).toEqual(stars);
  expect(characterIds.filter((id) => skins[id].cinematic)).toEqual(stars);
});
/** Phim nào làm xong bản êm thì ghi tên vào đây. */
const CALM_FILMS: readonly CharacterId[] = [
  'oiia',
  'doge',
  'gigachad',
  'locksmith',
  'cocky',
];
/** Phim của dạng biến hình: ai có thì ghi ở đây, không có thì dạng đó dùng chung phim thường. */
const formFilms = { doge: { write: swoleScene, beats: Object.values(SWOLE_HITS) }, cocky: { write: cockyFormScene, beats: Object.values(OLD_HITS) } };
test.each([
  ...CALM_FILMS.map((me) => [me, me, scenes[me]] as const),
  ...Object.entries(formFilms).map(([me, film]) => [`dạng biến hình của ${me}`, me as CharacterId, film.write] as const),
])('phim của %s xem không chóng mặt: đoạn nào cũng đủ dài, máy quay lướt êm, nền là tranh vẽ', (_, me, write) => {
  const { shots } = write({ me, foe: 'doge', calm: false });
  const pictures = new Set(shots.flatMap((s) => s.layers.flatMap((l) => (l.kind === 'plate' ? [l.image] : []))));
  expect([...pictures].filter((n) => n.startsWith('scene-')).length).toBeGreaterThanOrEqual(4);
  for (const { from, to, cam } of shots) {
    expect(to - from, `đoạn từ ${from}`).toBeGreaterThanOrEqual(30);
    for (let f = from; f < to - 1; f++) {
      const pan = Math.hypot(read(cam.x, f + 1) - read(cam.x, f), read(cam.y, f + 1) - read(cam.y, f));
      expect(pan, `máy quay lia ở khung ${f}`).toBeLessThan(20); // mức của phim Spin Cat
      expect(Math.abs(read(cam.zoom, f + 1) - read(cam.zoom, f)), `máy quay phóng ở khung ${f}`).toBeLessThan(0.1);
    }
  }
});
const films = [
  ...stars.map((me) => ({ name: me as string, me, write: scenes[me], moves: characters[me].moves, beats: beats[me], names: PICTURES[me] })),
  ...Object.entries(formFilms).map(([id, film]) => {
    const me = id as keyof typeof formFilms;
    return { name: `${me} biến hình`, me: me as CharacterId, write: film.write, moves: forms[me]!.moves, beats: film.beats, names: FORM_PICTURES[me]! };
  }),
];
describe.each(films.flatMap((film) => characterIds.map((foe) => [film.name, foe, film] as const)))('%s tung đại chiêu vào %s', (_name, foe, film) => {
  const { me } = film,
    scene: Scene = film.write({ me, foe, calm: false }),
    sim = findBehavior(film.moves.super, 'cinematic')!;
  /** mọi (cảnh nhỏ, lớp, khung) mà lớp đó đang hiện, cách nhau `step` khung */
  const walk = function* (step: number) {
    for (const shot of scene.shots)
      for (const l of shot.layers) for (let f = shot.from; f < shot.to - 0.01; f += step) if (isOn(l, f)) yield { shot, l, f };
  };

  test('cú nào mất máu thì đúng khung đó có va chạm trong cảnh; các đoạn nối kín nhau', () => {
    expect(sim.hits.map((h) => h.at)).toEqual(film.beats);
    expect(sim.duration).toBe(scene.length);
    expect(scene.quakes.map(([at]) => at)).toEqual(expect.arrayContaining(film.beats));
    expect(scene.shots.map((s) => s.from)).toEqual([0, ...scene.shots.slice(0, -1).map((s) => s.to)]);
    expect(scene.shots.at(-1)!.to).toBe(scene.length);
  });
  test('tấm ảnh nào cũng có thật, hiệu ứng nào cũng có trong sheet', () => {
    for (const { layers } of scene.shots) {
      expect(new Set(layers.map((l) => l.id)).size).toBe(layers.length); // `on` và trail tìm lớp theo tên
      for (const l of layers) {
        if (l.kind === 'actor')
          for (const [, name] of l.pictures) expect(l.who === 'me' ? film.names : PICTURES[foe], l.id).toContain(name);
        if (l.kind === 'fx') for (const name of FX_ART[l.art]) expect(fxAt(name).texture).toBe(fxAt(FX_ART[l.art][0]).texture);
        if (l.kind === 'plate' && !['stage', 'me', 'foe'].includes(l.image))
          expect(Object.keys(skins[me].scenery)).toContain(l.image);
      }
    }
  });
  test('trong một đoạn không lớp nào nhảy cóc: dịch 1/100 khung thì xê dịch rất ít', () => {
    const jumps: string[] = [];
    for (const { shot, l, f } of walk(0.5)) {
      // sát mốc phía trước: chỗ dễ bị đứt nhất vì các mốc đều là số nguyên
      const [a, b] = [f - 0.005, f + 0.005].map((t) => onScreen(scene, shot, l, Math.max(shot.from, t)) as Spot) as [Spot, Spot];
      const far =
        Math.hypot(a.x - b.x, a.y - b.y) +
        Math.abs(a.angle - b.angle) / 4 +
        Math.abs(a.sx - b.sx) * 40 +
        Math.abs(a.sy - b.sy) * 40;
      if (far > 1.2) jumps.push(`${l.id} khung ${f}: ${far.toFixed(2)}`);
    }
    expect(jumps).toEqual([]);
  });
  test('nhân vật không bao giờ đứng cứng quá 6 khung (trừ lúc khựng vì trúng chém)', () => {
    const stuck: string[] = [];
    for (const shot of scene.shots)
      for (const l of shot.layers) {
        if (l.kind !== 'actor') continue;
        let since = shot.from;
        for (let f = shot.from + 1; f < shot.to; f++) {
          const [a, b] = [onScreen(scene, shot, l, f - 1), onScreen(scene, shot, l, f)];
          if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.angle - b.angle) + Math.abs(a.sy - b.sy) * 90 > 0.02)
            since = f;
          if (f - since > 6) stuck.push(`${l.id} khung ${f}`);
        }
      }
    expect(stuck).toEqual([]);
  });
  test('ảnh nhân vật không bị bóp méo quá 25%, không trong suốt giữa chừng lúc đổi tấm', () => {
    for (const { shot, l, f } of walk(0.5)) {
      if (l.kind !== 'actor') continue;
      const { sx, sy } = spotOf(shot, l, f),
        p = pictureAt(l, f);
      expect(Math.abs(sx / sy - 1), `${l.id} khung ${f}`).toBeLessThan(0.25);
      expect(Math.max(p.alpha, p.old ? p.oldAlpha : 0), `${l.id} khung ${f}`).toBeGreaterThan(0.75);
    }
  });
  test('mọi nét vẽ đều là số thật ở khung lẻ, kể cả khi người chơi muốn ít chuyển động', () => {
    let bad = 0;
    const pen: Pen = new Proxy({} as Pen, {
      get:
        () =>
        (...args: unknown[]) => {
          for (const a of args.flat()) {
            const list = typeof a === 'object' && a ? Object.values(a) : [a];
            if (list.some((v) => typeof v === 'number' && !Number.isFinite(v))) bad++;
          }
          return pen;
        },
    });
    for (const calm of [false, true]) {
      const s = film.write({ me, foe, calm });
      for (const shot of [...s.shots, { ...s.shots[0]!, from: 0, to: s.length, layers: s.over }])
        for (const l of shot.layers)
          if (l.kind === 'paint')
            for (let f = shot.from; f < shot.to; f += 1.7)
              if (isOn(l, f))
                l.draw(pen, f, (id) =>
                  spotOf(
                    shot,
                    shot.layers.find((o) => o.id === id)!,
                    f,
                  ),
                );
    }
    expect(bad).toBe(0);
  });
});

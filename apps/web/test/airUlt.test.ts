import { expect, test } from 'vitest';
import { characterIds, characters, createMatch } from '@meme/sim';
import type { GameEvent } from '@meme/sim';
import { shoutFor } from '../src/audio/cues.ts';
import { skins } from '../src/characters/skins.ts';
import { HEROES, SLAM, SLAM_X, SMALL, flight } from '../src/render/airUlts/boneRain.ts';
import { CRASH, DIVE } from '../src/render/airUlts/sigmaMeteor.ts';
import type { Pen } from '../src/render/cinematics/engine.ts';
import { fxAt } from '../src/render/fxSheets.ts';
import { activation, pushFor } from '../src/render/motion.ts';

/** Bút giả: ghi lại mọi nét, số nào hỏng (NaN, vô cực) hay độ mờ ngoài 0..1 thì báo ngay. */
function recorder() {
  const log: string[] = [],
    tints: number[] = [];
  let style = [0, 1];
  const pen: unknown = new Proxy(
    {},
    {
      get:
        (_, name: string) =>
        (...args: unknown[]) => {
          const flat = args.flatMap((a) =>
            Array.isArray(a) ? a.flatMap((p: { x: number; y: number }) => [p.x, p.y]) : typeof a === 'number' ? [a] : [],
          );
          if (flat.some((v) => !Number.isFinite(v))) throw new Error(`${name}: ${flat.join()}`);
          if (name === 'fillStyle') style = flat;
          const alpha = name === 'fillStyle' ? flat[1] : name === 'lineStyle' ? flat[2] : 1;
          if (alpha! < 0 || alpha! > 1) throw new Error(`${name} alpha ${alpha}`);
          if (name === 'fillRect') tints.push(style[1]!);
          log.push(`${name}:${flat.map((v) => v.toFixed(3)).join()}`);
          return pen;
        },
    },
  );
  return { pen: pen as Pen, log, tints };
}
test.each(characterIds)('%s: tuyệt chiêu trên không có hình, có tiếng, có chữ, đứng hình như tuyệt chiêu mặt đất', (c) => {
  const freeze: GameEvent = { frame: 1, type: 'superFreeze', fighter: 0, move: 'airUlt', x: 0, y: 0, value: 0 };
  expect(shoutFor(freeze, c)).not.toBeNull();
  expect(skins[c].moveWords?.airUlt).toBeTruthy();
  const list = skins[c].fx.airUlt!;
  expect(list.some((x) => x.sfx)).toBe(true);
  const s = createMatch(c, 'doge');
  Object.assign(s, { phase: 'fight', freeze: 9 });
  Object.assign(s.fighters[0], { action: 'move', move: 'airUlt', actionFrame: 1, y: 12000 });
  expect(activation(s)?.who).toBe(0);
  s.freeze = 0;
  expect(pushFor(s)!.zoom).toBeLessThan(1.1); // đang ở trên cao thì phải thấy đủ cả trời
});
test('hiệu ứng của mọi chiêu đều trỏ tới hình có thật và không quá dài so với chiêu', () => {
  for (const c of characterIds)
    for (const [m, list] of Object.entries(skins[c].fx))
      for (const x of list)
        for (const n of x.sprites)
          if (x.self) expect([...skins[c].art.poses, ...(skins[c].form?.art?.poses ?? [])], `${c} ${m}`).toContain(n);
          else expect(() => fxAt(n), `${c} ${m}`).not.toThrow();
});
test('nét vẽ chỉ phụ thuộc thời điểm, không số nào hỏng, không phủ màu cả màn hình quá lâu', { timeout: 30_000 }, () => {
  for (const c of characterIds) {
    const paint = skins[c].paint?.airUlt,
      d = characters[c].moves.airUlt;
    if (!paint) continue;
    for (const calm of [false, true])
      for (const facing of [1, -1] as const) {
        let lit = 0;
        for (let f = 1; f <= d.startup + d.active + d.recovery; f += 0.5) {
          const draw = () => {
            const back = recorder(),
              front = recorder();
            paint(back.pen, front.pen, { f, x: 300, y: 180, floor: 300, facing, calm });
            return { log: [...back.log, ...front.log], front: Math.max(0, ...front.tints) };
          };
          const one = draw();
          expect(draw().log).toEqual(one.log);
          expect(one.front).toBeLessThanOrEqual(calm ? 0.1 : 0.3);
          if (one.front > 0.1) lit += 0.5;
        }
        expect(lit).toBeLessThanOrEqual(4);
      }
  }
});
test('mưa xương: khúc to nào cũng rơi đúng lúc và đúng vùng trúng đòn, khúc khổng lồ là nhịp chốt', () => {
  const boxes = characters.doge.moves.airUlt.hitboxes;
  expect(HEROES).toHaveLength(boxes.length - 1);
  HEROES.forEach((b, i) => {
    const w = boxes[i]!;
    expect(b.land).toBeGreaterThanOrEqual(w.from);
    expect(b.land).toBeLessThanOrEqual(w.to);
    expect(b.x).toBeGreaterThanOrEqual(w.box.x);
    expect(b.x).toBeLessThanOrEqual(w.box.x + w.box.w);
    expect(flight(b, b.land)).toMatchObject({ x: b.x, up: 0 });
  });
  const last = boxes.at(-1)!;
  expect(SLAM).toBe(last.from);
  expect(Math.abs(SLAM_X - (last.box.x + last.box.w / 2))).toBeLessThanOrEqual(10);
  expect(Math.max(...SMALL.map((b) => b.land))).toBeLessThan(SLAM);
});
test('sao băng: lao và chạm đất đúng mốc của sim', () => {
  const d = characters.gigachad.moves.airUlt,
    dash = d.behaviors.find((b) => b.type === 'dash')!,
    land = d.behaviors.find((b) => b.type === 'landing')!;
  expect([DIVE, CRASH]).toEqual([dash.from, land.frame]);
});

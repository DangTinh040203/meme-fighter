import { describe, expect, test } from 'vitest';
import { BUFFS, characterIds, characters, createMatch, findBehavior, forms, step } from '@meme/sim';
import type { CharacterId, FighterState, GameEvent, GameState, MoveId, StageObject } from '@meme/sim';
import { skins } from '../src/characters/skins.ts';
import { effectsFor, impactOf } from '../src/render/effects.ts';
import { cutInOf, formLength, fxOf, growth, nameOf, outfitOf, wordsOf } from '../src/render/forms.ts';
import { hasFx } from '../src/render/fxSheets.ts';
import { activation, warpAt } from '../src/render/motion.ts';
import { starts } from '../src/render/moveFx.ts';
import type { MoveFx } from '../src/render/moveFx.ts';
import { PROP_SPRITES, propLook, shotSprites, trapped } from '../src/render/objects.ts';
import {
  HealMeter,
  buffLength,
  flameAt,
  halos,
  hasteGhosts,
  healing,
  heat,
  rising,
  statusIcons,
  vanished,
  visibility,
} from '../src/render/status.ts';
import { GLYPHS, iconPulse } from '../src/render/statusIcons.ts';

const fight = (a: CharacterId, one: Partial<FighterState> = {}, more: Partial<GameState> = {}): GameState => {
  const s = Object.assign(createMatch(a, 'gigachad'), { phase: 'fight', frame: 600 }, more);
  Object.assign(s.fighters[0], one);
  return s;
};
const thing = (o: Partial<StageObject> = {}): StageObject => ({
  owner: 0,
  kind: 'trap',
  move: 'downS',
  form: 0,
  x: 30000,
  facing: 1,
  left: 200,
  age: 60,
  fuse: 0,
  ...o,
});

describe('biểu tượng đếm giờ', () => {
  test('thời gian lấy từ chính chiêu tạo ra tác dụng, vừa ra thì vòng đầy', () => {
    expect([buffLength('doge', 'haste'), buffLength('gigachad', 'power'), buffLength('locksmith', 'stealth')]).toEqual([300, 360, 240]);
    for (const id of characterIds) expect(formLength(id)).toBe(720);
    expect(statusIcons(fight('doge', { haste: 300 }).fighters[0])).toEqual([{ id: 'haste', left: 1, age: 0, frames: 300 }]);
    expect(statusIcons(fight('doge', { haste: 75 }).fighters[0])[0]!.left).toBeCloseTo(0.25);
    expect(statusIcons(fight('doge').fighters[0])).toEqual([]);
  });
  test('vật trúng thì hiện quả tạ kèm con số; bị khoá U thì hiện ổ khoá', () => {
    expect(statusIcons(fight('gigachad', { gains: 3 }).fighters[0])).toMatchObject([{ id: 'gains', count: 3, left: 0.6 }]);
    expect(statusIcons(fight('gigachad', { sealed: 30 }).fighters[0]).map((x) => x.id)).toEqual(['sealed']);
  });
  test('đang biến hình thì ngôi sao đứng đầu; hết giờ mà còn dở đòn thì không còn biểu tượng', () => {
    const f = fight('gigachad', { form: 1, formLeft: 360, power: 100 }).fighters[0];
    expect(statusIcons(f).map((x) => x.id)).toEqual(['form', 'power']);
    expect(statusIcons({ ...f, formLeft: 0, power: 0 })).toEqual([]);
  });
  test('hai giây cuối nhấp nháy, và mỗi biểu tượng có hình riêng', () => {
    const icon = (frames: number) => ({ id: 'haste' as const, left: frames / 300, age: 300 - frames, frames });
    const blinks = (frames: number) => new Set(Array.from({ length: 16 }, (_, k) => iconPulse(icon(frames), k).bright)).size === 2;
    expect([blinks(200), blinks(100)]).toEqual([false, true]);
    expect(iconPulse(icon(300), 0).scale).toBeGreaterThan(1.5);
    expect(iconPulse(icon(200), 0).scale).toBe(1);
    expect(Object.keys(GLYPHS).sort()).toEqual([...BUFFS, 'form', 'gains', 'sealed'].sort());
  });
});

describe('nhìn người đang có tác dụng', () => {
  test('tàng hình: tan dần, rồi chỉ còn bóng rất mờ và không có hào quang; sắp hết giờ thì chập chờn', () => {
    const at = (stealth: number) => fight('locksmith', { stealth }).fighters[0];
    expect([visibility(at(0)), visibility(at(240)), visibility(at(200))]).toEqual([1, 1, 0.1]);
    expect(visibility(at(233))).toBeLessThan(0.7);
    expect([vanished(at(239)), vanished(at(200)), vanished(at(0))]).toEqual([false, true, false]);
    expect(new Set([39, 34, 29, 24].map((n) => visibility(at(n)))).size).toBe(2);
    const s = fight('locksmith', { stealth: 100, form: 1, formLeft: 200, power: 50 });
    expect(halos(s, s.fighters[0], 0xffffff, false)).toEqual([]);
  });
  test('Zoomies để lại bóng phía sau hướng chạy; đứng yên hay đang ăn đòn thì không', () => {
    const run = (more: Partial<FighterState>) => hasteGhosts(fight('doge', { haste: 100, x: 30000, vx: 600, action: 'run', ...more }), 0);
    expect(run({})).toHaveLength(4);
    for (const g of run({})) expect(g.x).toBeLessThan(0);
    for (const g of run({ vx: -600 })) expect(g.x).toBeGreaterThan(0);
    expect([run({ vx: 0 }), run({ haste: 0 }), run({ action: 'hitstun' })]).toEqual([[], [], []]);
  });
  test('Sigma Grindset: người ánh vàng lên, có vầng vàng và hào quang cẩm thạch; ít chuyển động thì sáng đều', () => {
    const s = fight('gigachad', { power: 100 }),
      f = s.fighters[0];
    expect(heat(s, f, false)).not.toBe(0xffffff);
    expect(heat(s, fight('gigachad').fighters[0], false)).toBe(0xffffff);
    expect(halos(s, f, null, false).length).toBeGreaterThan(1);
    expect(halos({ ...s, frame: 601 }, f, null, true)).toEqual(halos(s, f, null, true));
    expect(flameAt(s, f, null, false)!.sprite).toMatch(/^g3Aura/);
    expect(hasFx(flameAt(s, f, null, false)!.sprite)).toBe(true);
    expect(flameAt(s, fight('gigachad').fighters[0], null, false)).toBeNull();
    for (const action of ['knockdown', 'grabbed'] as const) expect(flameAt(s, { ...f, action }, null, false)).toBeNull();
  });
  test('hạt sáng nằm quanh người, tua lại vẫn y hệt', () => {
    const list = rising(777, 9, 40, 30, 78);
    expect(rising(777, 9, 40, 30, 78)).toEqual(list);
    for (const m of list) {
      expect(Math.abs(m.x)).toBeLessThanOrEqual(33);
      expect(m.y).toBeGreaterThanOrEqual(0);
      expect(m.alpha).toBeLessThanOrEqual(1);
    }
  });
});

describe('hồi máu', () => {
  test('gom từng chút thành số, cộng lại đúng bằng máu đã hồi', () => {
    const s = createMatch('doge', 'gigachad');
    s.phase = 'fight';
    s.fighters[0].hp = 400;
    s.fighters[0].meter = 400;
    const meter = new HealMeter();
    let shown = 0,
      popups = 0,
      busy = 0;
    for (let k = 0; k < 200; k++) {
      step(s, k ? 0 : 4 | 256, 0); // W + I
      if (healing(s.fighters[0])) busy++;
      for (const p of meter.update(s)) {
        expect(p.who).toBe(0);
        shown += p.amount;
        popups++;
      }
    }
    expect([s.fighters[0].hp, shown]).toEqual([550, 150]);
    expect(popups).toBeGreaterThan(3);
    expect(popups).toBeLessThan(9);
    expect(busy).toBeGreaterThan(70);
  });
  test('sang hiệp mới hay tập luyện tự hồi thì không hiện số', () => {
    const s = fight('doge'),
      meter = new HealMeter();
    s.fighters[0].hp = 10;
    meter.update(s);
    Object.assign(s, { phase: 'intro', frame: 700 });
    s.fighters[0].hp = 940;
    expect(meter.update(s)).toEqual([]);
    Object.assign(s, { phase: 'fight', frame: 800 });
    expect(meter.update(s)).toEqual([]);
    s.rules.autoRefill = true;
    s.fighters[0].hp = 1;
    meter.update(s);
    s.fighters[0].hp = 900;
    s.frame = 900;
    expect(meter.update(s)).toEqual([]);
  });
});

describe('dạng biến hình', () => {
  test('hình riêng chỉ dùng khi đã tải; Swole Doge lớn dần tới đúng cỡ', () => {
    const { aura, scale } = skins.doge.form!;
    const s = fight('doge', { form: 1, formLeft: 720 });
    expect(outfitOf(s, 0, () => false)).toMatchObject({ key: 'doge', scale: 1, aura });
    s.fighters[0].formLeft = 600;
    expect(outfitOf(s, 0, () => false).scale).toBeCloseTo(scale!);
    expect(outfitOf(s, 0, () => true).key).toBe('doge-form');
    s.fighters[0].form = 0;
    expect(outfitOf(s, 0, () => true)).toMatchObject({ key: 'doge', scale: 1, aura: null });
    expect(growth(0)).toBeCloseTo(0);
    expect(Math.max(...Array.from({ length: 16 }, (_, k) => growth(k)))).toBeGreaterThan(1.05);
  });
  test('chân dung trượt vào: đang biến hình thì là mặt của dạng đó, chưa tải được hoặc hết biến hình thì là mặt thường', () => {
    const s = fight('locksmith', { form: 1, formLeft: 300 });
    expect(skins.locksmith.form!.portraits).toHaveLength(2);
    expect(cutInOf(s, 0, () => true)).toBe('locksmith-form-portrait');
    expect(cutInOf(s, 0, () => false)).toBe('locksmith-portrait');
    s.fighters[0].form = 0;
    expect(cutInOf(s, 0, () => true)).toBe('locksmith-portrait');
  });
  test('ai cũng có hào quang, có tên dạng, và mọi chiêu của dạng đều tra được hiệu ứng', () => {
    for (const id of characterIds) {
      expect(!!skins[id].form, id).toBe(!!forms[id]); // không biến hình được thì cũng không có bộ hình thừa
      if (!forms[id]) continue;
      const f = fight(id, { form: 1, formLeft: 100 }).fighters[0];
      expect(nameOf(f)).toBe(forms[id]!.moves.transform.name);
      expect(nameOf({ ...f, form: 0 })).toBe(characters[id].name);
      for (const move of Object.keys(characters[id].moves) as (keyof (typeof characters)[typeof id]['moves'])[])
        expect(Array.isArray(fxOf(f, move))).toBe(true);
    }
  });
  test('hiệu ứng riêng của dạng biến hình được dùng trước, và hình nào cũng có thật', () => {
    for (const id of characterIds)
      for (const [move, list] of Object.entries(skins[id].form?.fx ?? {})) {
        const f = fight(id, { form: 1, formLeft: 100 }).fighters[0];
        const loud = ['ult', 'airUlt', 'super', 'transform'].includes(move);
        expect(fxOf(f, move as MoveId)).toEqual(loud ? list : list.filter((x) => !x.text));
        for (const x of list)
          for (const n of x.sprites)
            expect(x.self ? skins[id].form!.art!.poses.includes(n) : hasFx(n), `${id} ${move}: ${n}`).toBe(true);
      }
  });
  test('gồng trước khi biến hình; lúc đứng hình có chân dung, chiêu trợ lực thì chỉ có tên', () => {
    const at = (move: 'transform' | 'support') => fight('doge', { action: 'move', move, actionFrame: 1 }, { freeze: 10 });
    expect(activation(at('transform'))).toMatchObject({ who: 0, t: 6, n: 16, portrait: true });
    expect(activation(at('support'))).toMatchObject({ portrait: false });
    expect(warpAt(fight('doge', { action: 'move', move: 'transform', actionFrame: 9 }), 0, 99).dx).not.toBe(0);
    expect(warpAt(fight('doge', { action: 'move', move: 'transform', actionFrame: 20 }), 0, 99).dx).toBe(0);
  });
});

describe('vật trên sàn', () => {
  test('két rơi xuống, há dần, ngậm người thì nằm phía trước và rung cả người bên trong', () => {
    const s = fight('locksmith', {}, { objects: [thing({ age: 0 })] }),
      look = (o: Partial<StageObject>) => propLook(s, thing(o), false);
    expect(look({ age: 0 }).y).toBeGreaterThan(10);
    expect(look({ age: 60 })).toMatchObject({ pose: 'trapOpen', y: 0, front: false });
    expect(look({ age: 1 }).at).toBeLessThan(look({ age: 8 }).at);
    const { wary } = findBehavior(characters.locksmith.moves.downS, 'object')!;
    expect([look({ age: wary - 1 }).armed, look({ age: wary }).armed]).toEqual([false, true]); // nhìn là biết lúc nào két cắn được
    expect(look({ age: wary - 1 }).at).toBeLessThan(0.86);
    expect(look({ fuse: 20 })).toMatchObject({ pose: 'trapShut', front: true });
    expect(trapped(s, 1)).toBe(0);
    s.objects = [thing({ fuse: 20 })];
    expect(Math.abs(trapped(s, 1))).toBe(2);
    expect(trapped(s, 0)).toBe(0);
  });
  test('Doge giả đung đưa, châm ngòi thì nháy; sắp hết giờ thì chập chờn', () => {
    const s = fight('doge'),
      look = (o: Partial<StageObject>, calm = false) => propLook(s, thing({ kind: 'decoy', ...o }), calm);
    expect(look({}).pose).toBe('decoy');
    expect(look({ fuse: 5 }).pose).toBe('decoyLit');
    expect(new Set([7, 6, 5, 4, 3, 2].map((fuse) => look({ fuse }).flash)).size).toBe(2);
    expect(new Set([39, 34, 29].map((left) => look({ left }).alpha)).size).toBe(2);
    expect(look({}, true).angle).toBe(0);
  });
  test('đạn vẽ theo người bắn và dạng của họ lúc bắn', () => {
    const shot = (char: 'doge' | 'gigachad' | 'locksmith', form: 0 | 1) =>
      shotSprites(fight(char), { id: 1, owner: 0, move: 'neutralS', x: 0, y: 0, dir: 1, traveled: 0, age: 0, struck: 0, wait: 0, back: false, form, lead: true })[0];
    expect([shot('doge', 0), shot('gigachad', 0), shot('locksmith', 0), shot('locksmith', 1)]).toEqual([
      'dogeBone',
      'wave1',
      'locksmithLock1',
      'blueprint1',
    ]);
    for (const n of ['wow1', 'wave1', 'locksmithLock1']) expect(hasFx(n)).toBe(true);
  });
  test('mỗi tư thế hoặc có đủ hình, hoặc chưa có hình nào', () => {
    for (const names of Object.values(PROP_SPRITES)) expect([0, names.length]).toContain(names.filter(hasFx).length);
  });
});

describe('hiệu ứng gắn với chiêu', () => {
  const a: MoveFx = { at: 1, frames: 9, sprites: ['hit1'], x: 0, y: 0 },
    b: MoveFx = { ...a, at: 2 };
  test('bắt đầu đúng một lần, kể cả khi khung đầu không được vẽ', () => {
    expect([starts(null, a, 0), starts(null, a, 3)]).toEqual([true, true]);
    expect([starts({ fx: a, t: 0 }, a, 0), starts({ fx: a, t: 3 }, a, 4)]).toEqual([false, false]); // khựng hình rồi chạy tiếp
    expect(starts({ fx: a, t: 6 }, a, 1)).toBe(true); // ra lại đúng chiêu đó
    expect(starts({ fx: a, t: 1 }, b, 2)).toBe(true); // hình được dùng lại cho hiệu ứng khác
  });
});
describe('hiệu ứng của các sự kiện mới', () => {
  const pair = [skins.locksmith, skins.doge] as const,
    event = (e: Partial<GameEvent>): GameEvent => ({ frame: 7, type: 'hit', fighter: 0, move: 'downS', x: 0, y: 0, value: 0, ...e });
  test('sự kiện nào cũng có hiệu ứng, hồi máu thì đã có số riêng', () => {
    for (const type of ['objectSpawn', 'objectBlow', 'objectGone', 'trapShut', 'teleport', 'buff', 'reveal', 'transform', 'formEnd'] as const)
      expect(effectsFor(event({ type }), pair).length, type).toBeGreaterThan(0);
    expect(effectsFor(event({ type: 'heal' }), pair)).toEqual([]);
    // nổ thì chữ KABOOM là hình vẽ sẵn, không bay thêm chữ thường
    const blow = effectsFor(event({ type: 'objectBlow' }), pair).map((x) => x.kind);
    expect(blow).toEqual(expect.arrayContaining(['boom', 'kaboom']));
    expect(blow).not.toContain('word');
  });
  test('chỉ chiêu tốn nộ mới bay chữ: đòn thường và chiêu U không chữ, không rung', () => {
    const words = (char: 'doge' | 'locksmith', form: FighterState['form'], move: MoveId) => {
      const own = wordsOf({ char, form });
      return effectsFor(event({ move }), [own, own]).flatMap((x) => (x.kind === 'word' ? [x.text] : []));
    };
    for (const who of ['doge', 'locksmith'] as const)
      for (const form of [0, 1] as const)
        for (const move of Object.keys(characters[who].moves) as MoveId[]) {
          const big = move === 'ult' || move === 'airUlt' || move === 'super';
          if (!big) expect(words(who, form, move), `${who} ${move}`).toEqual([]);
          const shake = Math.max(0, ...effectsFor(event({ move }), pair).map((x) => x.shake ?? 0));
          expect(shake, `${who} ${move}`).toBeLessThanOrEqual(big ? 4 : 0);
          if (!big && move !== 'transform') expect(fxOf({ ...fight(who).fighters[0], form }, move).some((x) => x.text)).toBe(false);
        }
    expect(words('doge', 0, 'airUlt')).toEqual(['BONE RAIN!']);
  });
  test('lửa lúc tăng sức nằm sau lưng, không che động tác', () => {
    BUFFS.forEach((id, value) => {
      const flame = effectsFor(event({ type: 'buff', move: 'support', value }), pair).find((x) => x.kind === 'aura');
      // Sigma Grindset có hào quang cẩm thạch vẽ riêng, xem flameAt
      if (id === 'haste') expect(flame?.behind, id).toBe(true);
      else expect(flame, id).toBeUndefined();
    });
    // lúc biến hình thì cả lửa lẫn bụi
    const big = effectsFor(event({ type: 'transform', move: 'transform' }), pair).filter((x) => x.kind === 'aura' || x.kind === 'kick');
    expect(big.map((x) => x.behind)).toEqual([true, true, true]);
  });
  test('dịch chuyển chỉ có khói, không chữ', () => {
    const words = (value: number) => effectsFor(event({ type: 'teleport', move: 'forwardS', value }), pair).filter((x) => x.kind === 'word');
    expect([words(0).length, words(1).length]).toEqual([0, 0]);
  });
  test('biến hình có chữ to nhất trận; đòn của két và Doge giả không chồng hai chữ', () => {
    const big = effectsFor(event({ type: 'transform', move: 'transform' }), pair).find((x) => x.kind === 'word')!;
    expect(big).toMatchObject({ text: 'CLOCKING IN!!!', size: 38 });
    const s = fight('locksmith');
    const hit = impactOf(s, event({}));
    expect(hit.prop).toBe(true);
    expect(effectsFor(event({}), pair, hit).some((x) => x.kind === 'word')).toBe(false);
  });
});

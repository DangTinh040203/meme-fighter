import { describe, expect, test } from 'vitest';
import { Btn, METER_BAR, METER_MAX, characters, defOf, forms, isActionable } from '../src/index.ts';
import type { GameEvent, MoveId } from '../src/index.ts';
import { fight, run, runUntil } from './helpers.ts';
const { LEFT, RIGHT, UP, DOWN, ATTACK, JUMP, SKILL, SUPER } = Btn;
const flip = (k: number) => (k & ~3) | ((k & 1) << 1) | ((k & 2) >> 1);
/** Cocky đứng bên trái (`side` 0) hoặc bên phải, phím tính theo hướng về phía đối thủ (RIGHT = tới). */
function yard(side: 0 | 1, gap: number, old = false, at?: number) {
  const o = at === undefined ? { gap } : { gap, at };
  const s = side ? fight('gigachad', 'cocky', o) : fight('cocky', 'gigachad', o);
  const me = s.fighters[side], foe = s.fighters[side ? 0 : 1];
  Object.assign(me, { meter: METER_MAX, ...(old ? { form: 1, formLeft: 720 } : {}) });
  const go = (n: number, key = 0, other = 0): GameEvent[] => (side ? run(s, n, flip(other), flip(key)) : run(s, n, key, other));
  /** bấm một phím rồi thả, chạy tới khi mình rảnh tay */
  const act = (key: number, other = 0): GameEvent[] => {
    const list = go(1, key, other);
    for (let i = 0; i < 260 && (me.action === 'move' || s.freeze > 0 || s.hitstop > 0 || i < 2); i++) list.push(...go(1, 0, other));
    return list;
  };
  const hits = (list: GameEvent[], move: MoveId) => list.filter((e) => e.type === 'hit' && e.move === move).length;
  return { s, me, foe, go, act, hits, ahead: () => (foe.x - me.x) * (side ? -1 : 1) };
}

describe.each([0, 1] as const)('Cocky đứng bên %i', (side) => {
  test('giữ J ra bốn cú đá khác nhau, cú cuối không làm ngã', () => {
    const r = yard(side, 44);
    const list = r.go(1, ATTACK);
    for (let i = 0; i < 160 && !r.hits(list, 'j4'); i++) list.push(...r.go(1, ATTACK));
    expect((['j1', 'j2', 'j3', 'j4'] as const).map((m) => r.hits(list, m))).toEqual([1, 1, 1, 1]);
    expect([r.foe.action, r.foe.y]).toEqual(['hitstun', 0]);
  });
  test('U chụp túi từ xa, U nữa bay tới đá; hụt thì U nữa không ra', () => {
    const r = yard(side, 260);
    const list = r.go(1, SKILL);
    for (let i = 0; i < 90 && !r.hits(list, 'neutralS'); i++) list.push(...r.go(1));
    expect(r.ahead()).toBeGreaterThan(20000);
    list.push(...r.act(SKILL));
    expect(r.hits(list, 'extra')).toBe(1);
    expect([r.ahead() > 0, r.ahead() < 8000, r.foe.action]).toEqual([true, true, 'hitstun']);
    const miss = yard(side, 260);
    miss.foe.y = 30000;
    miss.foe.vy = 0;
    const seen = miss.go(20, SKILL).concat(miss.go(1), miss.go(4, SKILL));
    expect(seen.some((e) => e.type === 'moveStart' && e.move === 'extra')).toBe(false);
  });
  test('D + U dồn đối thủ đi năm nhịp', () => {
    const r = yard(side, 50);
    const x = r.foe.x;
    expect(r.hits(r.act(RIGHT | SKILL), 'forwardS')).toBe(5);
    expect(Math.abs(r.foe.x - x)).toBeGreaterThan(8000);
  });
  test('W + U đá bay lên, W + U nữa bổ gót: đối thủ về sàn mà vẫn đứng', () => {
    const r = yard(side, 40);
    const list = r.go(1, UP | SKILL);
    for (let i = 0; i < 120 && !r.hits(list, 'extra2'); i++) list.push(...r.go(1, i % 10 < 3 ? UP | SKILL : 0));
    expect([r.hits(list, 'upS'), r.hits(list, 'extra2')]).toEqual([4, 1]);
    runUntil(r.s, () => r.foe.y === 0);
    expect(r.foe.action).toBe('hitstun');
  });
  test('S + U hất bụi ba nhịp, đối thủ khựng lâu, W + J nối được', () => {
    const r = yard(side, 100);
    const list = r.go(1, DOWN | SKILL);
    for (let i = 0; i < 80 && r.hits(list, 'downS') < 3; i++) list.push(...r.go(1));
    expect(r.foe.stun).toBeGreaterThanOrEqual(36);
    list.push(...r.go(2, UP | ATTACK), ...r.go(10));
    expect(list.some((e) => e.type === 'moveStart' && e.move === 'launch')).toBe(true);
  });
  test('trên không U đẻ trứng: rơi xuống sàn thì nằm đó mà nổ', () => {
    const r = yard(side, 60);
    r.go(12, JUMP);
    const list = r.go(1, SKILL);
    for (let i = 0; i < 90 && !r.hits(list, 'airS'); i++) list.push(...r.go(1));
    expect(r.hits(list, 'airS')).toBe(1);
    expect(r.foe.y).toBeGreaterThan(0);
  });
  test('đạp Double Drumstick xong bật lên, còn đá thêm được', () => {
    const r = yard(side, 30);
    r.go(6, JUMP);
    Object.assign(r.foe, { action: 'hitstun', y: r.me.y, vy: 500, stun: 30 });
    const list = [...r.go(14, ATTACK), ...r.go(1), ...r.go(40, ATTACK)];
    expect(list.filter((e) => e.type === 'moveStart').map((e) => e.move).slice(0, 3)).toEqual(['airJ', 'airJ2', 'airJ']);
  });
  test('I bỏ đối thủ vào túi, quay, rồi sút văng đi xa; người đang bay cũng túm được; đỡ không được', () => {
    for (const other of [0, DOWN]) {
      const r = yard(side, 110);
      const x = r.foe.x;
      const list = r.act(SUPER, other);
      expect([list.some((e) => e.type === 'grab'), r.hits(list, 'ult')]).toEqual([true, 1]);
      runUntil(r.s, () => r.foe.action === 'knockdown');
      expect(Math.abs(r.foe.x - x)).toBeGreaterThan(15000);
    }
    const air = yard(side, 70);
    Object.assign(air.foe, { action: 'hitstun', y: 5000, vy: 500, stun: 60 });
    expect(air.act(SUPER).some((e) => e.type === 'grab')).toBe(true);
  });
  test('nhảy rồi I: mưa cú đá, cú cuối phá đỡ', () => {
    const r = yard(side, 80);
    r.go(10, JUMP);
    const list = r.go(1, SUPER, DOWN);
    for (let i = 0; i < 160; i++) list.push(...r.go(1, 0, DOWN));
    expect(list.some((e) => e.type === 'guardBreak')).toBe(true);
    const open = yard(side, 80);
    open.go(10, JUMP);
    const all = open.go(1, SUPER);
    for (let i = 0; i < 200; i++) all.push(...open.go(1));
    expect(open.hits(all, 'airUlt')).toBeGreaterThanOrEqual(9);
  });
  test('S + I vào phim từ 90 px, tốn ba vạch', () => {
    const near = yard(side, 80), far = yard(side, 130);
    const total = (list: readonly GameEvent[]) => list.filter((e) => e.type === 'cinematicHit').length;
    const { behaviors } = characters.cocky.moves.super;
    const film = behaviors.find((b) => b.type === 'cinematic')!;
    expect(total(near.go(720, DOWN | SUPER))).toBe(film.hits.length);
    expect(total(far.go(720, DOWN | SUPER))).toBe(0);
    expect(near.me.meter).toBeLessThanOrEqual(METER_MAX - 3 * METER_BAR);
  });

  test('lão gà: giữ J ba cú, khăn quất từ xa kéo đối thủ lại gần', () => {
    const r = yard(side, 80, true);
    const list = r.go(1, ATTACK);
    for (let i = 0; i < 160 && !r.hits(list, 'j3'); i++) list.push(...r.go(1, ATTACK));
    expect((['j1', 'j2', 'j3'] as const).map((m) => r.hits(list, m))).toEqual([1, 1, 1]);
    expect(r.ahead()).toBeLessThan(7000);
  });
  test('lão gà U: nón xoay giữ đối thủ, ông rảnh tay lúc nón còn quay', () => {
    const r = yard(side, 200, true);
    const list = r.act(SKILL);
    expect(isActionable(r.me)).toBe(true);
    const before = r.hits(list, 'neutralS');
    const x = r.foe.x;
    list.push(...r.go(70));
    expect([before < 5, r.hits(list, 'neutralS'), r.foe.x]).toEqual([true, 5, x]);
  });
  test('lão gà D + U: đi xuyên qua, dừng sau lưng 62 px, một nhịp sau mới nổ', () => {
    const r = yard(side, 150, true);
    const list = r.go(1, RIGHT | SKILL);
    runUntil(r.s, () => r.me.actionFrame === 18);
    expect([r.ahead(), r.foe.action]).toEqual([-6200, 'idle']);
    for (let i = 0; i < 20; i++) list.push(...r.go(1));
    expect(r.hits(list, 'forwardS')).toBe(1);
    expect(r.foe.action).toBe('hitstun');
  });
  test('lão gà D + U khi đối thủ sát tường: không ai ra khỏi sàn, đòn vẫn trúng', () => {
    const r = yard(side, 60, true, side ? 32 : 608);
    r.foe.x = side ? 2000 : 62000;
    const list = r.act(RIGHT | SKILL);
    expect(r.hits(list, 'forwardS')).toBe(1);
    for (const f of r.s.fighters) expect([f.x >= 2000, f.x <= 62000]).toEqual([true, true]);
  });
  test('lão gà W + U: khăn bắt được cả người đang bay, giật qua đầu ra sau lưng', () => {
    for (const y of [0, 7000]) {
      const r = yard(side, 120, true);
      if (y) Object.assign(r.foe, { action: 'hitstun', y, vy: 400, stun: 60 });
      const list = r.act(UP | SKILL);
      expect([list.some((e) => e.type === 'grab'), r.ahead() < 0, r.foe.action]).toEqual([true, true, 'hitstun']);
    }
  });
  test('lão gà W + U lúc sau lưng là tường: đối thủ vẫn ra phía bên kia, trong sàn', () => {
    const r = yard(side, 100, true);
    r.me.x = side ? 62000 : 2000;
    r.foe.x = side ? 52000 : 12000;
    r.act(UP | SKILL);
    expect(r.ahead()).toBeLessThan(0);
    for (const f of r.s.fighters) expect([f.x >= 2000, f.x <= 62000]).toEqual([true, true]);
  });
  test('lão gà S + U: gà con chạy tới mổ năm nhịp', () => {
    const r = yard(side, 180, true);
    const list = r.act(DOWN | SKILL);
    list.push(...r.go(90));
    expect(r.hits(list, 'downS')).toBe(5);
  });
  test('lão gà trên không U: ngồi nón đáp xuống, đối thủ vẫn đứng', () => {
    const r = yard(side, 20, true);
    r.go(14, JUMP);
    const list = r.act(SKILL);
    expect(r.hits(list, 'airS')).toBe(2);
    expect([r.foe.action, r.foe.y]).toEqual(['hitstun', 0]);
  });
  test('lão gà I: một cú đá trúng từ đầu kia màn hình', () => {
    const r = yard(side, 560, true);
    expect(r.hits(r.act(SUPER), 'ult')).toBe(1);
  });
  test('lão gà nhảy rồi I: túi khổng lồ úp xuống, phá đỡ', () => {
    const r = yard(side, 110, true);
    r.go(10, JUMP);
    const list = r.go(1, SUPER, DOWN);
    for (let i = 0; i < 160; i++) list.push(...r.go(1, 0, DOWN));
    expect(list.some((e) => e.type === 'guardBreak')).toBe(true);
  });
  test('lão gà S + I tốn một vạch, xong phim là về dạng thường', () => {
    const r = yard(side, 120, true);
    const list = r.go(760, DOWN | SUPER);
    expect(list.filter((e) => e.type === 'cinematicHit').length).toBeGreaterThanOrEqual(2);
    expect([r.me.form, list.some((e) => e.type === 'formEnd')]).toEqual([0, true]);
  });
});

test('hết giờ lúc đối thủ còn trong túi: họ được thả ra, cả hai động đậy lại được', () => {
  const r = yard(0, 44);
  r.go(1, SUPER);
  for (let i = 0; i < 90 && r.foe.action !== 'grabbed'; i++) r.go(1);
  expect(r.foe.action).toBe('grabbed');
  r.s.timer = 1;
  const list = r.go(30);
  expect(list.some((e) => e.type === 'roundEnd')).toBe(true);
  expect([r.me.holdLeft, r.foe.action === 'grabbed']).toEqual([0, false]);
});

describe('W + I: gáy', () => {
  test('đang gáy mà đối thủ bung nộ hất ra thì cũng mất hết nấc, dù không mất máu', () => {
    const r = yard(0, 60);
    r.me.gains = 3;
    r.foe.meter = METER_MAX;
    r.go(20, UP | SUPER);
    Object.assign(r.foe, { action: 'hitstun', actionFrame: 0, stun: 30 });
    const list = r.go(30, UP | SUPER, Btn.BURST);
    expect(list.some((e) => e.type === 'hit' && e.move === 'burst')).toBe(true);
    expect(r.me.gains).toBe(0);
  });
  const crow = (hold: number) => {
    const r = yard(0, 400);
    r.go(hold, UP | SUPER);
    r.go(120);
    return r.me.gains;
  };
  test('giữ càng lâu càng nhiều nấc, tối đa bốn, giữ mãi cũng không gáy mãi', () => {
    const got = [2, 60, 90, 130, 300].map(crow);
    expect(got[0]).toBe(1);
    expect(got).toEqual([...got].sort((a, b) => a - b));
    expect([got.at(-2), got.at(-1), characters.cocky.gains!.max]).toEqual([4, 4, 4]);
  });
  test('mỗi nấc đau thêm, tuyệt chiêu cũng vậy, dạng lão gà cũng được hưởng', () => {
    for (const old of [false, true]) {
      const lost = [0, 4].map((gains) => {
        const r = yard(0, 44, old);
        r.me.gains = gains;
        const hp = r.foe.hp;
        r.act(ATTACK);
        return hp - r.foe.hp;
      });
      expect(lost[1]! / lost[0]!).toBeGreaterThan(1.1);
      expect(defOf(yard(0, 44, old).me).gains?.crow).toBe(true);
    }
  });
  test('đang gáy mà bị đánh, bị vật hay bị sân gây đòn thì mất sạch', () => {
    const hit = yard(0, 60);
    hit.me.gains = 2;
    hit.go(40, UP | SUPER);
    expect(hit.me.gains).toBeGreaterThan(2);
    hit.go(30, UP | SUPER, LEFT | ATTACK);
    expect(hit.me.gains).toBe(0);
    const thrown = yard(0, 36);
    thrown.me.gains = 3;
    thrown.go(22, UP | SUPER);
    const list = thrown.go(30, UP | SUPER, LEFT | ATTACK);
    expect([list.some((e) => e.type === 'grab' || e.type === 'hit'), thrown.me.gains]).toEqual([true, 0]);
  });
  test('bị đánh lúc không gáy thì không mất; vật trúng không được thêm nấc', () => {
    const r = yard(0, 36);
    r.me.gains = 2;
    r.go(20, 0, ATTACK);
    expect(r.me.gains).toBe(2);
    const t = yard(0, 36);
    t.act(RIGHT | ATTACK);
    expect(t.me.gains).toBe(0);
  });
});
test('uống trà đá hồi máu, bị đánh thì đổ phần còn lại', () => {
  const r = yard(0, 400, true);
  r.me.hp = 300;
  r.act(UP | SUPER);
  expect(r.me.hp).toBe(430);
  const h = yard(0, 60, true);
  h.me.hp = 300;
  h.go(50, UP | SUPER, LEFT | ATTACK);
  h.go(60);
  expect(h.me.hp).toBeLessThan(400);
});
test('dạng lão gà chậm hơn, với xa hơn, chiêu nào cũng khác tên', () => {
  const a = characters.cocky, b = forms.cocky!;
  const reach = (c: typeof a) => Math.max(...(['j1', 'j2', 'j3'] as const).map((m) => c.moves[m].hitboxes[0]!.box.x + c.moves[m].hitboxes[0]!.box.w));
  expect([b.run < a.run, reach(b) > reach(a) * 1.5]).toEqual([true, true]);
  const used = (Object.keys(a.moves) as MoveId[]).filter((m) => !['j4', 'j5', 'extra', 'extra2'].includes(m));
  expect(used.filter((m) => a.moves[m].name === b.moves[m].name).sort()).toEqual(['burst', 'transform']);
});
describe('chỉ giữ phím cũng ra chuỗi dài', () => {
  const played = (list: GameEvent[]) => [...new Set(list.filter((e) => e.type === 'hit' && e.fighter === 0).map((e) => e.move))];
  test('giữ J, rồi giữ D + U, rồi giữ W + U', () => {
    const r = yard(0, 40);
    const list = r.go(70, ATTACK);
    while (r.me.move !== 'forwardS') list.push(...r.go(1, RIGHT | SKILL));
    for (let i = 0; i < 110; i++) list.push(...r.go(1, UP | SKILL));
    expect(played(list)).toEqual(expect.arrayContaining(['j1', 'j2', 'j3', 'forwardS', 'upS', 'extra2']));
    expect(played(list).length).toBeGreaterThanOrEqual(6);
  });
  test('lão gà: giữ J, giữ U, giữ S + U, giữ D + U', () => {
    const r = yard(0, 40, true);
    const list = r.go(66, ATTACK);
    for (const [key, move] of [[SKILL, 'neutralS'], [DOWN | SKILL, 'downS'], [RIGHT | SKILL, 'forwardS']] as const) for (let i = 0; i < 90 && r.me.move !== move; i++) list.push(...r.go(1, key));
    list.push(...r.go(80));
    expect(played(list)).toEqual(['j1', 'j2', 'j3', 'neutralS', 'downS', 'forwardS']);
  });
});

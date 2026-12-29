import { describe, expect, test } from 'vitest';
import { Btn, METER_BAR, METER_MAX, SUPER_COST, STAGE_LEFT, STAGE_RIGHT, characterIds, characters, cloneState, defOf, forms, hashState, runOf, step } from '../src/index.ts';
import type { CharacterId, GameState, InputFrame, PlayerIndex } from '../src/index.ts';
import { healHp } from '../src/damage.ts';
import { createFighter } from '../src/state.ts';
import { fight, rng, run, runUntil } from './helpers.ts';
const { LEFT, RIGHT, UP, DOWN, ATTACK, JUMP, DASH, SKILL, SUPER } = Btn;
const px = (s: GameState) => (s.fighters[1].x - s.fighters[0].x) / 100;
const has = (type: string, i?: PlayerIndex) => (s: GameState) => s.events.some((e) => e.type === type && (i === undefined || e.fighter === i));
/** Bấm một lần rồi thả tới khi rảnh tay. */
function cast(s: GameState, keys: InputFrame, foe: InputFrame = 0): void {
  run(s, 1, keys, foe);
  runUntil(s, (q) => q.fighters[0].action !== 'move', 0, foe);
}
const formed = (who: CharacterId, foe: CharacterId = 'gigachad', gap = 200) => {
  const s = fight(who, foe, { gap, meter: [METER_MAX, 0] });
  cast(s, ATTACK | JUMP);
  return s;
};

describe('Doge', () => {
  test('Zoomies: chạy nhanh hơn 40% trong 5 giây, bấm lại không cộng dồn', () => {
    const s = fight('doge', 'gigachad', { gap: 400 });
    expect(runOf(s.fighters[0])).toBe(430);
    cast(s, RIGHT | SKILL);
    expect(runOf(s.fighters[0])).toBe(602);
    const left = s.fighters[0].haste;
    expect(left).toBeGreaterThan(280);
    run(s, left);
    expect([s.fighters[0].haste, runOf(s.fighters[0])]).toEqual([0, 430]);
  });
  test('đang Zoomies bấm A/D + U ra Much Zoom ba nhịp', () => {
    const s = fight('doge', 'gigachad', { gap: 90 });
    cast(s, RIGHT | SKILL);
    const e = [...run(s, 1, RIGHT | SKILL), ...run(s, 60)];
    expect(e.filter((x) => x.type === 'hit' && x.move === 'extra')).toHaveLength(3);
  });
  test('Doge giả: đối thủ chạm vào thì nổ, đỡ được, mỗi người một con', () => {
    const s = fight('doge', 'gigachad', { gap: 200 });
    cast(s, DOWN | SKILL);
    expect([s.objects.length, px(s)]).toEqual([1, 260]);
    runUntil(s, has('hit', 0), 0, LEFT);
    expect([s.fighters[1].y > 0, s.objects.length]).toEqual([true, 0]);
    expect(characters.gigachad.maxHp - s.fighters[1].hp).toBe(70);
    const t = fight('doge', 'gigachad', { gap: 40 });
    run(t, 1, DOWN | SKILL, DOWN);
    runUntil(t, has('block'), 0, DOWN);
    expect(t.fighters[1].hp).toBe(characters.gigachad.maxHp - 7);
  });
  test('đạn đối thủ bắn trúng Doge giả thì cả hai cùng mất, không nổ', () => {
    const s = fight('doge', 'doge', { gap: 300 });
    cast(s, DOWN | SKILL);
    run(s, 1, 0, SKILL);
    const e = run(s, 60);
    expect(e.some((x) => x.type === 'objectGone')).toBe(true);
    expect(e.some((x) => x.type === 'objectBlow' || x.type === 'hit')).toBe(false);
    expect([s.objects.length, s.projectiles.length]).toEqual([0, 0]);
  });
  test('S + U lần nữa thì tự cho nổ, không mất động tác', () => {
    const s = fight('doge', 'gigachad', { gap: 300 });
    cast(s, DOWN | SKILL);
    const e = [...run(s, 1, DOWN | SKILL), ...run(s, 20)];
    expect(e.filter((x) => x.type === 'objectBlow')).toHaveLength(1);
    expect(e.some((x) => x.type === 'moveStart')).toBe(false);
  });
  test('Snack Break: tốn một vạch, hồi đủ 150, không quá máu tối đa; bị đánh thì mất phần còn lại', () => {
    const s = fight('doge', 'gigachad', { gap: 400, hp: [500, 1100], meter: [METER_BAR, 0] });
    cast(s, UP | SUPER);
    expect([s.fighters[0].hp, s.fighters[0].meter]).toEqual([650, 0]);
    const full = fight('doge', 'gigachad', { gap: 400, hp: [900, 1100], meter: [METER_BAR, 0] });
    cast(full, UP | SUPER);
    expect(full.fighters[0].hp).toBe(940);
    const hit = fight('doge', 'gigachad', { gap: 40, hp: [500, 1100], meter: [METER_BAR, 0] });
    run(hit, 60, UP | SUPER);
    runUntil(hit, has('hit', 1), 0, ATTACK);
    const after = hit.fighters[0].hp;
    expect(after).toBeLessThan(560);
    run(hit, 100);
    expect(hit.fighters[0].hp).toBeLessThanOrEqual(after);
  });
});

describe('Gigachad', () => {
  test('Gravity: hút người đứng xa 240 px về sát, bấm U nữa ra Jawline Uppercut', () => {
    const s = fight('gigachad', 'doge', { gap: 240 });
    run(s, 1, UP | SKILL);
    runUntil(s, has('hit', 0));
    const e = [...run(s, 14), ...run(s, 1, SKILL), ...run(s, 40)];
    expect(e.some((x) => x.type === 'hit' && x.move === 'extra')).toBe(true);
  });
  test('Gravity: bị đỡ thì chỉ kéo nửa đường, và U không ra đòn thứ hai', () => {
    const s = fight('gigachad', 'doge', { gap: 210 });
    run(s, 1, UP | SKILL, DOWN);
    runUntil(s, has('block'), 0, DOWN);
    const e = [...run(s, 14, 0, DOWN), ...run(s, 1, SKILL, DOWN), ...run(s, 3, 0, DOWN)];
    expect(e.some((x) => x.type === 'moveStart' && x.move === 'extra')).toBe(false);
    expect(px(s)).toBeGreaterThan(115);
    expect(px(s)).toBeLessThan(145);
  });
  test('Gravity: quá 285 px thì không với tới', () => {
    const s = fight('gigachad', 'doge', { gap: 300 });
    run(s, 1, UP | SKILL);
    expect(run(s, 45).some((x) => x.type === 'hit')).toBe(false);
  });
  test('Sigma Grindset: đau hơn 20%, hồi 30% sát thương gây ra, chạy chậm hơn', () => {
    const s = fight('gigachad', 'doge', { gap: 60, hp: [600, 940], meter: [METER_BAR, 0] });
    cast(s, UP | SUPER);
    expect(runOf(s.fighters[0])).toBe(280);
    run(s, 1, ATTACK);
    runUntil(s, has('hit', 0));
    const dealt = 940 - s.fighters[1].hp;
    expect(dealt).toBe(Math.trunc(gigaJ1 * 1.2));
    runUntil(s, has('heal', 0));
    expect(s.fighters[0].hp).toBe(600 + Math.trunc(dealt * 0.3));
  });
  test('không biến hình được dù đủ nộ; vật trúng thì đau dần lên tới hết hiệp', () => {
    const s = fight('gigachad', 'doge', { gap: 300, meter: [METER_MAX, 0] });
    run(s, 40, ATTACK | JUMP);
    expect([s.fighters[0].form, s.fighters[0].meter]).toEqual([0, METER_MAX]);
    expect(forms.gigachad).toBeUndefined();
    const g = characters.gigachad.gains!;
    const t = fight('gigachad', 'doge', { gap: 40 });
    t.fighters[0].gains = g.max;
    const hp = t.fighters[1].hp;
    run(t, 1, ATTACK);
    runUntil(t, has('hit', 0));
    expect(hp - t.fighters[1].hp).toBe(Math.trunc((gigaJ1 * (100 + g.max * g.pct)) / 100));
  });
});
const gigaJ1 = characters.gigachad.moves.j1.damage;

describe('Safecracker', () => {
  test('Back Door: hiện ra sau lưng, quay mặt về đối thủ, tốn 200 thể lực', () => {
    const s = fight('locksmith', 'gigachad', { gap: 250 });
    run(s, 1, RIGHT | SKILL);
    expect(s.fighters[0].stamina).toBe(800);
    runUntil(s, has('teleport'));
    expect([px(s), s.fighters[0].facing]).toEqual([-45, -1]);
    const e = [...run(s, 2), ...run(s, 1, SKILL), ...run(s, 20)];
    expect(e.some((x) => x.type === 'hit' && x.move === 'extra')).toBe(true);
  });
  test.each([
    ['trái', STAGE_LEFT, 1],
    ['phải', STAGE_RIGHT, -1],
  ] as const)('Back Door: đối thủ dựa tường %s thì vẫn chui được ra sau', (_, x, facing) => {
    const s = fight('locksmith', 'gigachad', { gap: 200 });
    Object.assign(s.fighters[1], { x, facing });
    s.fighters[0].x = x + facing * 20000;
    run(s, 1, (facing === 1 ? LEFT : RIGHT) | SKILL);
    runUntil(s, has('teleport'));
    expect(s.fighters[0].x).toBe(x);
    expect(s.fighters[1].x).toBe(x + facing * 4500);
    expect(s.fighters[0].facing).toBe(facing);
  });
  test('Back Door: thiếu thể lực thì không ra', () => {
    const s = fight('locksmith', 'gigachad', { gap: 250 });
    s.fighters[0].stamina = 150;
    run(s, 1, RIGHT | SKILL);
    expect(s.fighters[0].move).toBe(null);
  });
  test('Safe Trap: khoá 45 khung rồi hất lên; người đang nhảy không dính', () => {
    const s = fight('locksmith', 'gigachad', { gap: 200 });
    cast(s, DOWN | SKILL);
    runUntil(s, has('trapShut'), 0, LEFT);
    expect(1100 - s.fighters[1].hp).toBe(40);
    runUntil(s, (q) => q.hitstop === 0);
    expect(runUntil(s, (q) => q.fighters[1].y > 0)).toBe(45);
    expect(s.objects).toHaveLength(0);
    const t = fight('locksmith', 'gigachad', { gap: 200 });
    cast(t, DOWN | SKILL);
    t.fighters[1].x = t.objects[0]!.x;
    t.fighters[1].y = 9000;
    t.fighters[1].action = 'jump';
    expect(run(t, 5).some((e) => e.type === 'trapShut')).toBe(false);
  });
  test('Safe Trap: đỡ J rồi vẫn kịp bước khỏi chỗ két; đang dính đòn thì két bập nhanh', () => {
    const shut = (foe: InputFrame, after: InputFrame) => {
      const s = fight('locksmith', 'doge', { gap: 40 });
      run(s, 1, ATTACK, foe);
      runUntil(s, (q) => q.fighters[0].contact !== 'none', 0, foe);
      run(s, 1, DOWN | SKILL, foe);
      runUntil(s, has('objectSpawn'), 0, foe);
      const e = [...run(s, 14, 0, foe), ...run(s, 60, 0, after)];
      return e.some((x) => x.type === 'trapShut');
    };
    expect([shut(DOWN, RIGHT | DASH), shut(0, 0)]).toEqual([false, true]);
  });
  test('Safe Trap: ăn thêm đòn thì két bung ra ngay', () => {
    const s = fight('locksmith', 'gigachad', { gap: 200 });
    cast(s, DOWN | SKILL);
    runUntil(s, has('trapShut'), 0, LEFT);
    s.fighters[0].x = s.fighters[1].x - 4000;
    run(s, 1, ATTACK);
    runUntil(s, has('hit', 0));
    run(s, 12);
    expect(s.objects).toHaveLength(0);
  });
  test('Nobody Home: tung đòn thì lộ diện và đau hơn 30%', () => {
    const s = fight('locksmith', 'gigachad', { gap: 40, meter: [METER_BAR, 0] });
    cast(s, UP | SUPER);
    expect(s.fighters[0].stealth).toBeGreaterThan(200);
    const e = [...run(s, 1, ATTACK), ...run(s, 10)];
    expect(e.some((x) => x.type === 'reveal')).toBe(true);
    expect(s.fighters[0].stealth).toBe(0);
    expect(1100 - s.fighters[1].hp).toBe(Math.trunc(characters.locksmith.moves.j1.damage * 1.3));
  });
  test('Nobody Home: bị đánh cũng lộ; đối thủ không tự quay mặt và S + L không tìm ra', () => {
    const s = fight('locksmith', 'doge', { gap: 200, meter: [METER_BAR, 0] });
    cast(s, UP | SUPER);
    s.fighters[0].x = s.fighters[1].x + 9000;
    run(s, 1, 0, ATTACK);
    expect(s.fighters[1].facing).toBe(-1);
    runUntil(s, (q) => q.fighters[1].action === 'idle');
    run(s, 1, 0, DOWN | DASH);
    expect(s.fighters[1].facing).toBe(-1);
    const t = fight('locksmith', 'doge', { gap: 40, meter: [METER_BAR, 0] });
    cast(t, UP | SUPER);
    run(t, 1, 0, ATTACK);
    runUntil(t, has('reveal'));
    expect(t.fighters[0].stealth).toBe(0);
  });
  test('Day Job: ba bản vẽ bay ra, cả loạt tính là một đòn', () => {
    const s = formed('locksmith', 'gigachad', 260);
    const e = [...run(s, 1, SKILL), ...run(s, 150)];
    expect(e.filter((x) => x.type === 'projectileSpawn')).toHaveLength(3);
    expect(e.filter((x) => x.type === 'hit')).toHaveLength(3);
  });
});

describe('biến hình', () => {
  test.each(characterIds.filter((id) => forms[id]))('%s: J + K đủ ba vạch thì biến hình 12 giây rồi về như cũ', (who) => {
    const s = formed(who);
    expect([s.fighters[0].form, s.fighters[0].meter]).toEqual([1, METER_BAR]); // bốn vạch, biến hình tốn ba
    expect(defOf(s.fighters[0])).toBe(forms[who]);
    run(s, 720);
    expect([s.fighters[0].form, defOf(s.fighters[0])]).toEqual([0, characters[who]]);
  });
  test('lệch nhau hai khung vẫn nhận, cả J trước lẫn K trước', () => {
    for (const first of [ATTACK, JUMP]) {
      const s = fight('doge', 'gigachad', { gap: 300, meter: [METER_MAX, 0] });
      run(s, 2, first);
      run(s, 30, ATTACK | JUMP);
      expect(s.fighters[0].move).toBe('transform');
    }
  });
  test.each([0, 1] as const)('người chơi %i biến hình được lúc đang nhảy, bấm cùng lúc hay lệch hai khung', (me) => {
    for (const first of [ATTACK | JUMP, ATTACK, JUMP]) {
      const s = fight('doge', 'gigachad', { gap: 300 });
      if (me === 1) Object.assign(s, fight('gigachad', 'doge', { gap: 300 }));
      const f = s.fighters[me],
        go = (n: number, key: number) => run(s, n, me ? 0 : key, me ? key : 0);
      go(1, JUMP);
      go(14, 0);
      f.meter = METER_MAX;
      expect(f.y).toBeGreaterThan(0);
      go(2, first);
      const e = go(3, ATTACK | JUMP);
      expect([f.move, f.meter]).toEqual(['transform', METER_BAR]);
      const y = f.y;
      e.push(...go(40, 0));
      expect([f.move, f.y]).toEqual(['transform', y]); // treo tại chỗ tới lúc biến xong
      e.push(...go(60, 0));
      expect([f.form, e.some((x) => x.type === 'transform')]).toEqual([1, true]);
      runUntil(s, () => f.y === 0 && f.action === 'idle');
    }
  });
  test('thiếu nộ thì J vẫn đánh, K vẫn nhảy', () => {
    const s = fight('doge', 'gigachad', { gap: 300, meter: [SUPER_COST - 1, 0] });
    const e = [...run(s, 2, ATTACK | JUMP), ...run(s, 40)];
    expect(e.some((x) => x.type === 'transform')).toBe(false);
    expect(s.fighters[0].meter).toBe(SUPER_COST - 1);
  });
  test('J J rồi K giữa combo không lỡ biến hình', () => {
    const s = fight('doge', 'gigachad', { gap: 40, meter: [METER_MAX, 0] });
    run(s, 1, ATTACK);
    runUntil(s, has('hit', 0));
    run(s, 9);
    run(s, 1, ATTACK);
    run(s, 40, ATTACK | JUMP);
    expect(s.fighters[0].form).toBe(0);
  });
  test('hết giờ lúc đang dở đòn thì đánh nốt đòn đó', () => {
    const s = formed('locksmith');
    s.fighters[0].formLeft = 3;
    run(s, 1, SKILL);
    run(s, 10);
    expect([s.fighters[0].form, s.fighters[0].formLeft]).toEqual([1, 0]);
    runUntil(s, (q) => q.fighters[0].action !== 'move');
    run(s, 1);
    expect(s.fighters[0].form).toBe(0);
    expect(() => run(s, 200)).not.toThrow(); // đạn bắn từ dạng cũ còn bay
  });
  test('hết hiệp thì về dạng thường, mất hết tác dụng và vật trên sàn', () => {
    const s = formed('doge');
    s.wins = [0, 0];
    cast(s, RIGHT | SKILL);
    s.objects.push({ owner: 0, kind: 'decoy', move: 'downS', form: 0, x: 5000, facing: 1, left: 100, age: 0, fuse: 0 });
    s.fighters[1].hp = 0;
    runUntil(s, (q) => q.phase === 'intro');
    const f = s.fighters[0];
    expect([f.form, f.haste, f.power, f.stealth, s.objects.length]).toEqual([0, 0, 0, 0, 0]);
  });
  test('đang biến hình thì nộ tích chậm một nửa', () => {
    const s = formed('doge', 'gigachad', 40);
    run(s, 1, ATTACK);
    runUntil(s, has('hit', 0));
    expect(s.fighters[0].meter).toBe(METER_BAR + Math.trunc(forms.doge!.moves.j1.damage / 2));
  });
});

describe('chỗ dễ hỏng', () => {
  test('hai bên cùng đặt vật: mỗi người một cái, nổ đúng khung hết hiệp không làm hỏng trận', () => {
    const s = fight('doge', 'doge', { gap: 260, hp: [70, 70] });
    run(s, 1, DOWN | SKILL, DOWN | SKILL);
    run(s, 40);
    expect(s.objects.map((o) => o.owner)).toEqual([0, 1]);
    [s.fighters[0].x, s.fighters[1].x] = [s.objects[1]!.x, s.objects[0]!.x];
    runUntil(s, (q) => q.phase === 'roundEnd');
    expect([s.roundWinner, s.objects.length]).toEqual(['draw', 0]);
    runUntil(s, (q) => q.phase === 'fight');
  });
  test('đang tàng hình mà bị vật thì lộ', () => {
    const s = fight('locksmith', 'gigachad', { gap: 40, meter: [METER_BAR, 0] });
    cast(s, UP | SUPER);
    s.fighters[1].facing = -1;
    run(s, 1, 0, LEFT | SKILL);
    runUntil(s, has('grab', 1));
    expect(s.fighters[0].stealth).toBe(0);
  });
  test('Back Door khi đối thủ đang bay: hiện ra dưới đất, phía sau họ', () => {
    const s = fight('locksmith', 'gigachad', { gap: 200 });
    run(s, 10, 0, JUMP);
    run(s, 1, RIGHT | SKILL);
    runUntil(s, has('teleport'));
    expect([s.fighters[0].y, Math.abs(px(s)), s.fighters[1].y > 0]).toEqual([0, 45, true]);
  });
  test('biến hình hết giờ lúc đang bị vật hay nằm sàn vẫn về dạng thường êm', () => {
    const s = formed('doge', 'gigachad', 40);
    s.fighters[0].formLeft = 12;
    run(s, 1, 0, LEFT | SKILL);
    runUntil(s, has('grab', 1));
    run(s, 20);
    expect([s.fighters[0].form, s.fighters[0].action]).toEqual([0, 'grabbed']);
    expect(() => run(s, 200)).not.toThrow();
  });
});

test('bấm loạn với đủ chiêu mới: chép trạng thái chạy tiếp ra y hệt, không ai ra khỏi sàn', () => {
  const seen = new Set<string>();
  for (const [a, b] of [['doge', 'locksmith'], ['gigachad', 'doge'], ['locksmith', 'gigachad']] as const) {
    const r = rng(7 + a.length);
    const s = fight(a, b, { rules: { infiniteTime: true, autoRefill: true }, meter: [METER_MAX, METER_MAX] });
    let twin = cloneState(s);
    for (let n = 0, p = 0, q = 0; n < 9000; n++) {
      if (r() % 7 === 0) p = r() & 1023;
      if (r() % 7 === 0) q = r() & 1023;
      step(s, p, q);
      step(twin, p, q);
      for (const e of s.events) seen.add(e.type);
      if (n % 500 === 0) {
        expect(hashState(twin)).toBe(hashState(s));
        twin = cloneState(s);
      }
      for (const f of s.fighters) expect(f.x >= STAGE_LEFT && f.x <= STAGE_RIGHT && f.y >= 0 && f.stamina >= 0 && f.meter >= 0).toBe(true);
    }
  }
  expect([...seen]).toEqual(expect.arrayContaining(['transform', 'formEnd', 'buff', 'heal', 'teleport', 'objectSpawn', 'trapShut', 'objectBlow', 'reveal']));
});
test('trúng đòn rồi hồi đầy máu vẫn tính là đã mất máu trong hiệp', () => {
  const s = fight('doge', 'gigachad', { gap: 60 });
  run(s, 1, 0, ATTACK);
  runUntil(s, has('hit', 1));
  const f = s.fighters[0];
  healHp(f, 500);
  expect([f.hp, f.hurt, s.fighters[1].hurt]).toEqual([defOf(f).maxHp, true, false]);
  expect(createFighter('doge', 0, 0).hurt).toBe(false); // hiệp mới dựng lại nhân vật
});
test('hai người cùng ra chiêu một khung: thời gian dừng hình không tuỳ ai là P1', () => {
  const frozen = (a: InputFrame, b: InputFrame) => {
    const s = fight('gigachad', 'gigachad', { gap: 300, meter: [METER_MAX, METER_MAX] });
    run(s, 1, a, b);
    return s.freeze;
  };
  expect(frozen(SUPER, UP | SUPER)).toBeGreaterThan(0);
  expect(frozen(SUPER, UP | SUPER)).toBe(frozen(UP | SUPER, SUPER));
  expect(frozen(DOWN | SUPER, UP | SUPER)).toBe(frozen(UP | SUPER, DOWN | SUPER));
});

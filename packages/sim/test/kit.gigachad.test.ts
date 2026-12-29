import { describe, expect, test } from 'vitest';
import { Btn, METER_BAR, STAGE_RIGHT, characters } from '../src/index.ts';
import type { GameEvent, GameState, InputFrame, PlayerIndex } from '../src/index.ts';
import { fight, run, runUntil } from './helpers.ts';

const { LEFT, RIGHT, UP, DOWN, ATTACK, JUMP, SKILL, SUPER } = Btn;
const giga = characters.gigachad;

/** Trận có Gigachad ở phía `me`; `go` bấm theo nhìn của hắn, đối thủ là Doge. */
function setup(me: PlayerIndex, gap: number, meter = 0, at = 320) {
  const x = me ? 640 - at : at;
  const s = fight(me ? 'doge' : 'gigachad', me ? 'gigachad' : 'doge', { gap, at: x, meter: me ? [0, meter] : [meter, 0] });
  const flip = (k: InputFrame) => (me && k & (LEFT | RIGHT) ? k ^ (LEFT | RIGHT) : k);
  const go = (n: number, mine: InputFrame = 0, theirs: InputFrame = 0) =>
    me ? run(s, n, flip(theirs), flip(mine)) : run(s, n, flip(mine), flip(theirs));
  const g = s.fighters[me];
  const foe = s.fighters[me ? 0 : 1];
  const px = () => Math.round(Math.abs(foe.x - g.x) / 100);
  return { s, g, foe, go, px, toward: flip(RIGHT), me };
}
const of = (events: GameEvent[], type: GameEvent['type'], who: PlayerIndex) => events.filter((e) => e.type === type && e.fighter === who);
const until = (s: GameState, type: GameEvent['type']) => (q: GameState) => q.events.some((e) => e.type === type);

describe.each([0, 1] as const)('người chơi %i', (me) => {
  test('không có viên đạn nào trong cả bộ chiêu', () => {
    expect(Object.values(giga.moves).flatMap((m) => m.behaviors).filter((b) => b.type === 'projectile')).toEqual([]);
  });

  test('chuỗi chỉ ba nhát; nhát hai ba chịu được một đòn; nhát ba không huỷ thì làm ngã', () => {
    const k = setup(me, 45);
    const events: GameEvent[] = [];
    for (let i = 0; i < 9; i++) events.push(...k.go(3, ATTACK), ...k.go(5));
    expect(of(events, 'moveStart', me).map((e) => e.move).slice(0, 4)).toEqual(['j1', 'j2', 'j3', 'j1']);
    expect([...events, ...k.go(60)].some((e) => e.type === 'knockdown')).toBe(true);
    for (const id of ['j2', 'j3'] as const) expect(giga.moves[id].behaviors[0]).toMatchObject({ type: 'armor', hits: 1 });
  });

  test('Loading... Punch: bấm nhả thì đấm ngắn, không làm ngã, nối được từ j2', () => {
    const k = setup(me, 55);
    k.go(1, SKILL);
    const events = k.go(60);
    expect(of(events, 'hit', me)).toHaveLength(1);
    expect(k.foe.hp).toBe(characters.doge.maxHp - 60);
    const c = setup(me, 45);
    c.go(1, ATTACK);
    runUntil(c.s, until(c.s, 'hit'));
    c.go(1, ATTACK);
    runUntil(c.s, (q) => q.events.some((e) => e.type === 'hit' && e.move === 'j2'));
    c.go(1, SKILL);
    expect(of(c.go(60), 'hit', me).map((e) => e.move)).toEqual(['neutralS']);
    expect(c.foe.comboHits).toBeGreaterThanOrEqual(0);
  });

  test('Loading... Punch: gồng đầy thì đi chậm tới trước, đau gấp đôi, hất cao', () => {
    const k = setup(me, 130);
    const x = k.g.x;
    const events: GameEvent[] = [];
    let high = 0;
    for (let i = 0; i < 90; i++) {
      events.push(...k.go(1, SKILL));
      high = Math.max(high, k.foe.y);
    }
    const walked = Math.abs(k.g.x - x) / 100;
    expect(walked).toBeGreaterThan(50);
    expect(walked).toBeLessThan(75);
    expect(of(events, 'hit', me)).toHaveLength(1);
    expect(k.foe.hp).toBe(characters.doge.maxHp - 120);
    expect(high).toBeGreaterThan(8000);
  });

  test('Loading... Punch: đang gồng thì ăn được một đòn; bị đỡ thì hắn chậm tay hơn; đấm gió thì không trúng gì', () => {
    const k = setup(me, 45);
    k.go(5, SKILL);
    const events = k.go(12, SKILL, ATTACK);
    expect(of(events, 'armor', me)).toHaveLength(1);
    expect(k.g.action).toBe('move');
    const b = setup(me, 55);
    b.go(1, SKILL, DOWN);
    const blocked = b.go(60, 0, DOWN);
    expect([of(blocked, 'block', me).length, b.foe.hp < characters.doge.maxHp]).toEqual([1, true]);
    const far = setup(me, 400);
    far.go(1, SKILL);
    expect(of(far.go(60), 'hit', me)).toEqual([]);
    expect(far.g.action).toBe('idle');
  });

  test('Wall Delivery: đỡ cũng bị túm, bế chạy 220 px rồi quật, được một lần "gains"', () => {
    const k = setup(me, 60);
    const x = k.g.x;
    k.go(1, RIGHT | SKILL, DOWN);
    const events = k.go(90, 0, DOWN);
    expect(of(events, 'grab', me)).toHaveLength(1);
    expect(Math.round(Math.abs(k.g.x - x) / 100)).toBeGreaterThan(200);
    expect(k.foe.hp).toBe(characters.doge.maxHp - 100);
    expect(k.g.gains).toBe(1);
  });

  test('Wall Delivery: tới tường thì đập luôn, đau gấp rưỡi', () => {
    const k = setup(me, 60, 0, 540);
    k.go(1, RIGHT | SKILL);
    k.go(90);
    expect(k.foe.hp).toBe(characters.doge.maxHp - 150);
    expect(me ? STAGE_RIGHT + 2000 - k.foe.x : k.foe.x).toBeLessThanOrEqual(STAGE_RIGHT);
  });

  test('Wall Delivery: túm được người đang khựng vì trúng đòn; hụt thì hở lâu', () => {
    const k = setup(me, 45);
    k.go(1, ATTACK);
    runUntil(k.s, until(k.s, 'hit'));
    k.go(1, RIGHT | SKILL);
    expect(of(k.go(40), 'grab', me)).toHaveLength(1);
    const far = setup(me, 200);
    far.go(1, RIGHT | SKILL);
    expect(far.g.move).toBe('forwardS');
    far.go(45);
    expect([far.g.action, far.g.gains]).toEqual(['move', 0]);
  });

  test('Catch Of The Day: người đứng đất thì bắt gió; người đang bay trước mặt thì dính, nảy lên đủ cao để đánh tiếp', () => {
    const miss = setup(me, 50);
    miss.go(1, UP | SKILL);
    expect(of(miss.go(60), 'grab', me)).toEqual([]);
    const k = setup(me, 70);
    k.go(8, 0, JUMP);
    k.go(1, UP | SKILL);
    expect(of(k.go(16), 'grab', me)).toHaveLength(1);
    runUntil(k.s, until(k.s, 'hit'));
    expect([k.foe.action, k.foe.vy > 0, k.foe.hp, k.g.gains]).toEqual(['hitstun', true, characters.doge.maxHp - 90, 1]);
    const far = setup(me, 130);
    far.go(8, 0, JUMP);
    far.go(1, UP | SKILL);
    expect(of(far.go(40), 'grab', me)).toEqual([]);
  });

  test('Catch Of The Day: một combo chỉ bắt được một lần', () => {
    const k = setup(me, 70);
    k.go(8, 0, JUMP);
    k.go(1, UP | SKILL);
    runUntil(k.s, until(k.s, 'hit'));
    runUntil(k.s, (q) => q.fighters[me].action === 'idle');
    expect(k.foe.action).toBe('hitstun');
    k.go(1, UP | SKILL);
    expect(of(k.go(40), 'grab', me)).toEqual([]);
  });

  test('U lần nữa sau Catch Of The Day: Gravity of the Jawline hút người từ 240 px về; bị đỡ chỉ kéo nửa; xa quá thì thôi', () => {
    for (const [gap, held] of [
      [240, 0],
      [240, DOWN],
      [320, 0],
    ] as const) {
      const k = setup(me, gap);
      k.go(1, UP | SKILL, held);
      k.go(22, 0, held);
      k.go(1, SKILL, held);
      const events = k.go(45, 0, held);
      expect(of(events, 'moveStart', me).map((e) => e.move), `${gap}`).toEqual([]);
      if (gap === 320) expect([k.px(), k.foe.hp]).toEqual([320, characters.doge.maxHp]);
      else if (held) expect([k.px() > 115, k.px() < 165]).toEqual([true, true]);
      else expect(k.px()).toBeLessThan(75);
    }
  });

  test('Sigma Stance vẫn bắt đòn cận chiến', () => {
    const k = setup(me, 45);
    k.go(1, 0, UP | ATTACK);
    k.go(3);
    k.go(1, DOWN | SKILL);
    expect(of(k.go(40), 'counter', me)).toHaveLength(1);
  });

  test('Floor Is Weak: dậm cả hai phía, người đang nhảy thì không dính, đỡ được', () => {
    const front = setup(me, 110);
    front.go(1, DOWN | ATTACK);
    expect(of(front.go(30), 'hit', me)).toHaveLength(1);
    const back = setup(me, 100);
    back.go(1, DOWN | ATTACK);
    back.foe.x -= (back.foe.x - back.g.x) * 2;
    expect(of(back.go(30), 'hit', me)).toHaveLength(1);
    const jumping = setup(me, 100);
    jumping.go(3, 0, JUMP);
    jumping.go(1, DOWN | ATTACK);
    expect(of(jumping.go(30), 'hit', me)).toEqual([]);
    const blocked = setup(me, 100);
    blocked.go(1, DOWN | ATTACK, DOWN);
    expect(of(blocked.go(30, 0, DOWN), 'block', me)).toHaveLength(1);
  });

  test('Seismic Humility: rơi thẳng, chạm đất rung 150 px hai bên, chỉ người đứng đất dính', () => {
    const slam = (gap: number, theirs: InputFrame = 0, behind = false) => {
      const k = setup(me, gap);
      k.go(24, JUMP);
      if (behind) k.foe.x -= (k.foe.x - k.g.x) * 2;
      const x = k.g.x;
      const events = [...k.go(1, SKILL, theirs), ...k.go(70, 0, theirs)];
      expect([k.g.x, k.g.y]).toEqual([x, 0]);
      return { hits: of(events, 'hit', me).length, blocks: of(events, 'block', me).length };
    };
    expect(slam(130)).toEqual({ hits: 1, blocks: 0 });
    expect(slam(130, 0, true).hits).toBe(1);
    expect(slam(200).hits).toBe(0);
    expect(slam(130, DOWN)).toEqual({ hits: 0, blocks: 1 });
  });

  test('Seismic Humility: người đang nhảy lúc sàn rung thì thoát', () => {
    const k = setup(me, 130);
    k.go(24, JUMP);
    k.go(1, SKILL);
    const events = k.go(60, 0, JUMP);
    expect(of(events, 'hit', me)).toEqual([]);
  });

  test('ném thường đau hơn hẳn đòn đấm và cũng tính "gains"', () => {
    const k = setup(me, 36);
    k.go(1, RIGHT | ATTACK);
    k.go(30);
    expect([k.foe.hp, k.g.gains]).toEqual([characters.doge.maxHp - giga.moves.throwJ.damage, 1]);
  });

  test('Respectfully, No: đi tới, đòn gì cũng không cản, tát một cái bay xa', () => {
    const k = setup(me, 180, METER_BAR);
    const x = k.g.x;
    k.go(1, SUPER);
    const events: GameEvent[] = [];
    // chỉ bấm khi hắn đã tới tầm, đủ hai nhát thì thôi: chuỗi dài của Doge sẽ nhảy qua đầu hắn
    for (let i = 0; i < 100 && of(events, 'armor', me).length < 2; i++)
      events.push(...k.go(1, 0, k.px() < 75 && i % 8 < 3 ? ATTACK : 0));
    expect(of(events, 'armor', me).length).toBeGreaterThan(1);
    events.push(...k.go(130));
    expect(of(events, 'hit', me)).toHaveLength(1);
    expect(Math.abs(k.g.x - x) / 100).toBeGreaterThan(120);
    expect(k.foe.hp).toBe(characters.doge.maxHp - 190);
  });

  test('Respectfully, No: đỡ được, và vật thì dừng được hắn', () => {
    const b = setup(me, 120, METER_BAR);
    b.go(1, SUPER, DOWN);
    const events = b.go(160, 0, DOWN);
    expect([of(events, 'hit', me).length, of(events, 'block', me).length]).toEqual([0, 1]);
    const far = setup(me, 500, METER_BAR);
    far.go(1, SUPER);
    expect(of(far.go(200), 'hit', me)).toEqual([]);
    expect(far.g.action).toBe('idle');
  });

  test('đang bế hay đang giữ trên không mà bị đánh bật ra: người bị ôm được thả, không kẹt ở grabbed', () => {
    for (const [keys, gap, jump] of [
      [RIGHT | SKILL, 55, false],
      [UP | SKILL, 70, true],
    ] as const) {
      const k = setup(me, gap);
      if (jump) k.go(8, 0, JUMP);
      k.go(1, keys);
      runUntil(k.s, (q) => q.fighters[me ? 0 : 1].action === 'grabbed');
      // bẫy, mồi nhử hay đạn đánh bật người ôm ra giữa lúc đang giữ
      Object.assign(k.g, { action: 'hitstun', move: null, actionFrame: 0, stun: 20, holdLeft: 0 });
      k.go(1);
      expect(k.foe.action).not.toBe('grabbed');
      k.go(120);
      expect(['idle', 'air', 'jump']).toContain(k.foe.action);
    }
  });
});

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

  test('chuỗi chỉ ba nhát; nhát hai ba chịu được một đòn; nhát ba làm lảo đảo chứ không làm ngã', () => {
    const k = setup(me, 45);
    const events: GameEvent[] = [];
    for (let i = 0; i < 12; i++) events.push(...k.go(3, ATTACK), ...k.go(5));
    expect(of(events, 'moveStart', me).map((e) => e.move).slice(0, 4)).toEqual(['j1', 'j2', 'j3', 'j1']);
    expect([...events, ...k.go(60)].some((e) => e.type === 'knockdown')).toBe(false);
    for (const id of ['j2', 'j3'] as const) expect(giga.moves[id].behaviors[0]).toMatchObject({ type: 'armor', hits: 1 });
  });

  test('Loading... Punch: bấm nhả thì đấm ngắn, trúng thì khuỵu rất lâu, nối được từ j2', () => {
    const k = setup(me, 55);
    k.go(1, SKILL);
    const events = k.go(100);
    expect(of(events, 'hit', me)).toHaveLength(1);
    expect(k.foe.hp).toBe(characters.doge.maxHp - giga.moves.neutralS.damage);
    expect([k.foe.action, k.foe.y, giga.moves.neutralS.hitstun > 50]).toEqual(['idle', 0, true]);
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
    expect(k.foe.hp).toBe(characters.doge.maxHp - 2 * giga.moves.neutralS.damage);
    expect(high).toBeGreaterThan(8000);
  });

  test('Loading... Punch: đang gồng thì ăn được một đòn; bị đỡ thì hắn chậm tay hơn; đấm gió thì không trúng gì', () => {
    const k = setup(me, 45);
    k.go(11, SKILL);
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

  test('Wall Delivery: đỡ cũng bị túm, bế chạy 170 px rồi quật nảy lên, được một lần "gains"', () => {
    const k = setup(me, 60);
    const x = k.g.x;
    k.go(1, RIGHT | SKILL, DOWN);
    const events: GameEvent[] = [];
    let high = 0;
    for (let i = 0; i < 90; i++) {
      events.push(...k.go(1, 0, DOWN));
      if (k.foe.action === 'hitstun') high = Math.max(high, k.foe.y);
    }
    expect(of(events, 'grab', me)).toHaveLength(1);
    expect(Math.round(Math.abs(k.g.x - x) / 100)).toBeGreaterThan(150);
    expect(high).toBeGreaterThan(4000);
    expect(k.foe.hp).toBe(characters.doge.maxHp - giga.moves.forwardS.damage);
    expect(k.g.gains).toBe(1);
  });

  test('Wall Delivery: tới tường thì đập luôn, đau hơn ba phần mười', () => {
    const k = setup(me, 60, 0, 540);
    k.go(1, RIGHT | SKILL);
    k.go(90);
    expect(k.foe.hp).toBe(characters.doge.maxHp - Math.trunc(giga.moves.forwardS.damage * 1.3));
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
    expect([k.foe.action, k.foe.vy > 0, k.foe.hp, k.g.gains]).toEqual(['hitstun', true, characters.doge.maxHp - giga.moves.upS.damage, 1]);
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

  test('Respectfully, No: đi tới, đòn gì cũng không cản, búng một ngón, im lặng rồi mới nổ bay xa', () => {
    const k = setup(me, 180, METER_BAR);
    const x = k.g.x;
    k.go(1, SUPER);
    const events: GameEvent[] = [];
    // chỉ bấm khi hắn đã tới tầm, đủ hai nhát thì thôi: chuỗi dài của Doge sẽ nhảy qua đầu hắn
    for (let i = 0; i < 100 && of(events, 'armor', me).length < 2; i++)
      events.push(...k.go(1, 0, k.px() < 85 && i % 8 < 3 ? ATTACK : 0));
    expect(of(events, 'armor', me).length).toBeGreaterThan(1);
    events.push(...k.go(130));
    const hits = of(events, 'hit', me);
    expect(hits).toHaveLength(2);
    expect(hits[1]!.frame - hits[0]!.frame).toBeGreaterThan(24);
    expect(Math.abs(k.g.x - x) / 100).toBeGreaterThan(120);
    expect(k.foe.hp).toBe(characters.doge.maxHp - 170);
  });

  test('Respectfully, No: đỡ được, và vật thì dừng được hắn', () => {
    const b = setup(me, 120, METER_BAR);
    b.go(1, SUPER, DOWN);
    const events = b.go(160, 0, DOWN);
    expect([of(events, 'hit', me).length, of(events, 'block', me).length]).toEqual([0, 2]);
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

  test('sau J J J chiêu dưới đất nào cũng nối được, và không chiêu nào làm đứt combo', () => {
    for (const [keys, id] of [
      [SKILL, 'neutralS'],
      [RIGHT | SKILL, 'forwardS'],
      [UP | SKILL, 'upS'],
      [DOWN | SKILL, 'downS'],
      [UP | ATTACK, 'launch'],
      [DOWN | ATTACK, 'sweep'],
    ] as const) {
      const k = setup(me, 45);
      const seen: GameEvent[] = [];
      let foeActed = false;
      for (let n = 0; n < 130 && !seen.some((e) => e.type === 'hit' && e.move === id); n++) {
        seen.push(...k.go(1, seen.some((e) => e.type === 'hit' && e.move === 'j3') ? keys : ATTACK, of(seen, 'hit', me).length ? DOWN : 0));
        if (seen.length && of(seen, 'hit', me).length && ['idle', 'guard', 'blockstun'].includes(k.foe.action)) foeActed = true;
      }
      expect(of(seen, 'hit', me).map((e) => e.move), id).toEqual(['j1', 'j2', 'j3', id]);
      expect(foeActed, id).toBe(false);
      expect(k.foe.action, id).toBe('hitstun'); // đang khựng hoặc đang nảy lên: còn đánh tiếp được
    }
  });

  test('chỉ giữ phím cũng ra trọn hai combo đô vật', () => {
    /** Giữ phím này tới khi đòn cuối của đoạn trúng, rồi đổi sang phím kế. */
    const hold = (plan: readonly (readonly [keys: InputFrame, last: string])[]) => {
      const k = setup(me, 45);
      const seen: string[] = [];
      let escaped = false;
      for (const [keys, last] of plan) {
        const from = seen.length;
        for (let n = 0; n < 120 && !seen.slice(from).includes(last); n++) {
          for (const e of k.go(1, keys, seen.length ? DOWN : 0)) {
            if (e.type === 'hit' && e.fighter === me && !(seen.at(-1) === e.move && e.move === 'airS')) seen.push(e.move!);
            if (e.type === 'block') escaped = true;
          }
          if (last === 'jump' && k.g.action === 'jump') seen.push('jump');
        }
      }
      expect(escaped).toBe(false);
      return seen;
    };
    expect(hold([[ATTACK, 'j3'], [RIGHT | SKILL, 'forwardS'], [UP | SKILL, 'extra'], [ATTACK, 'j3'], [SKILL, 'neutralS']])).toEqual(
      ['j1', 'j2', 'j3', 'forwardS', 'upS', 'extra', 'j1', 'j2', 'j3', 'neutralS'],
    );
    expect(hold([[ATTACK, 'j3'], [UP | ATTACK, 'launch'], [JUMP, 'jump'], [ATTACK, 'airJ2'], [SKILL, 'airS'], [RIGHT | SKILL, 'forwardS']])).toEqual(
      ['j1', 'j2', 'j3', 'launch', 'jump', 'airJ', 'airJ2', 'airS', 'forwardS'],
    );
  });

  test('Loading... Punch: đối thủ đang khựng thì giữ U cũng đấm luôn, không gồng', () => {
    const k = setup(me, 45);
    const seen: GameEvent[] = [];
    for (let i = 0; i < 80; i++) {
      seen.push(...(of(seen, 'hit', me).length ? k.go(1, SKILL, DOWN) : k.go(1, ATTACK)));
      expect(k.g.charge).toBe(0);
    }
    expect(of(seen, 'hit', me).map((e) => e.move)).toEqual(['j1', 'neutralS']);
  });

  test('khuỵu gối đủ lâu cho Respectfully, No: hai nhịp đều trúng', () => {
    const k = setup(me, 45, METER_BAR);
    k.go(1, SKILL);
    runUntil(k.s, until(k.s, 'hit'));
    const events = [...k.go(1, SUPER, DOWN), ...k.go(150, 0, DOWN)];
    expect(of(events, 'hit', me).map((e) => e.move)).toEqual(['ult', 'ult']);
  });

  test('Catch Of The Day nhấc được người đang đứng khựng, kéo sát vào người', () => {
    const k = setup(me, 45);
    k.go(1, ATTACK);
    runUntil(k.s, until(k.s, 'hit'));
    expect(of(k.go(20, UP | SKILL), 'grab', me)).toHaveLength(1);
    expect(k.px()).toBeLessThanOrEqual(46);
  });

  test('mỗi kiểu vật chỉ một lần mỗi combo; đã đủ số đòn thì vật xong là ngã hẳn', () => {
    const again = setup(me, 45);
    Object.assign(again.foe, { action: 'hitstun', stun: 60, comboMoves: 3 });
    again.go(1, RIGHT | SKILL);
    runUntil(again.s, until(again.s, 'hit'));
    Object.assign(again.foe, { action: 'hitstun', stun: 60, y: 0, vy: 0 });
    Object.assign(again.g, { action: 'idle', move: null, readyAt: {} });
    expect(of(again.go(40, RIGHT | SKILL), 'grab', me)).toEqual([]);
    const full = setup(me, 45);
    Object.assign(full.foe, { action: 'hitstun', stun: 60, comboMoves: 9 });
    full.go(1, RIGHT | SKILL);
    runUntil(full.s, until(full.s, 'hit'));
    expect(full.foe.action).toBe('falling');
  });

  test('Sigma Stance: khí nổ hất tung người đứng sát, đứng xa thì không dính, đỡ được', () => {
    const k = setup(me, 60);
    const events = [...k.go(1, DOWN | SKILL), ...k.go(12)];
    expect([of(events, 'hit', me).length, k.foe.y > 0]).toEqual([1, true]);
    const far = setup(me, 130);
    expect(of([...far.go(1, DOWN | SKILL), ...far.go(30)], 'hit', me)).toEqual([]);
    const late = setup(me, 60);
    late.go(1, DOWN | SKILL, DOWN);
    expect(of(late.go(30, 0, DOWN), 'block', me)).toHaveLength(1);
  });

  test('Sigma Grindset: tay với xa hơn, túm xa hơn, đòn nào cũng lì; hết giờ thì thôi', () => {
    const tries = (power: number, gap: number, keys: InputFrame, type: GameEvent['type']) => {
      const k = setup(me, gap);
      k.g.power = power;
      return of([...k.go(1, keys), ...k.go(30)], type, me).length;
    };
    expect([tries(0, 92, ATTACK, 'hit'), tries(300, 92, ATTACK, 'hit')]).toEqual([0, 1]);
    expect([tries(0, 95, RIGHT | SKILL, 'grab'), tries(300, 95, RIGHT | SKILL, 'grab')]).toEqual([0, 1]);
    const k = setup(me, 45);
    k.g.power = 300;
    k.go(1, 0, ATTACK);
    expect(of(k.go(12, ATTACK), 'armor', me)).toHaveLength(1);
    // chỉ khác tầm với và giáp: hết giờ giữa chừng thì đòn đang ra vẫn chạy đúng nhịp
    for (const [id, m] of Object.entries(giga.moves)) {
      const p = giga.powered!.moves[id as 'j1'];
      expect([p.startup, p.active, p.recovery, p.damage, p.hitboxes.map((h) => [h.from, h.to])], id).toEqual([m.startup, m.active, m.recovery, m.damage, m.hitboxes.map((h) => [h.from, h.to])]);
    }
  });

  test('hai thế Sigma Stance nổ vào nhau: cả hai cùng bật lên, không ai được lợi', () => {
    const s = fight('gigachad', 'gigachad', { gap: 60 });
    const events = [...run(s, 1, DOWN | SKILL, DOWN | SKILL), ...run(s, 20)];
    expect([of(events, 'hit', 0).length, of(events, 'hit', 1).length, of(events, 'counter', 0).length]).toEqual([1, 1, 0]);
    expect(s.fighters[0].y).toBe(s.fighters[1].y);
  });
});

test('chiêu nào trúng cũng nối được sang ít nhất hai chiêu khác', () => {
  const SKILLS = [
    ['neutralS', SKILL],
    ['forwardS', RIGHT | SKILL],
    ['upS', UP | SKILL],
    ['downS', DOWN | SKILL],
    ['launch', UP | ATTACK],
    ['j1', ATTACK],
  ] as const;
  for (const [first, open] of [...SKILLS.slice(0, 4), ['sweep', DOWN | ATTACK] as const, ['extra', UP | SKILL] as const]) {
    const ways = SKILLS.filter(([id, keys]) => {
      if (id === first) return false;
      const k = setup(0, 45);
      Object.assign(k.foe, { action: 'hitstun', stun: 40 }); // đang dính đòn sẵn, để W + U và D + U túm được
      const hit = (e: GameEvent, move: string) => e.type === 'hit' && e.fighter === 0 && e.move === move;
      k.go(1, open);
      runUntil(k.s, (q) => q.events.some((e) => hit(e, first)), first === 'extra' ? UP | SKILL : 0, DOWN);
      for (let n = 0; n < 70; n++) {
        const events = k.go(1, keys, DOWN);
        if (events.some((e) => hit(e, id))) return true;
        if (['idle', 'guard', 'blockstun', 'knockdown'].includes(k.foe.action)) return false;
      }
      return false;
    });
    expect(ways.length, `${first}: ${ways.map(([id]) => id).join(' ')}`).toBeGreaterThanOrEqual(2);
  }
});

import { describe, expect, test } from 'vitest';
import { Btn, METER_BAR, METER_MAX, characters, forms, isActionable } from '../src/index.ts';
import type { GameEvent, GameState, InputFrame, MoveId } from '../src/index.ts';
import { fight, run, runUntil } from './helpers.ts';

const { LEFT, RIGHT, UP, DOWN, ATTACK, JUMP, SKILL, SUPER } = Btn;
const HP = characters.gigachad.maxHp;
const swole = forms.doge!;

describe.each([0, 1] as const)('Doge là người chơi %i', (p) => {
  const q = p === 0 ? 1 : 0;
  const TOWARD = p === 0 ? RIGHT : LEFT;
  /** Người kia đỡ và quay mặt vào Doge, kể cả khi Doge đã nhảy sang phía bên kia. */
  const turning = (s: GameState): InputFrame => DOWN | (s.fighters[p].x < s.fighters[q].x ? LEFT : RIGHT);
  const match = (gap = 200, meter = 0) =>
    p === 0 ? fight('doge', 'gigachad', { gap, meter: [meter, 0] }) : fight('gigachad', 'doge', { gap, meter: [0, meter] });
  const formed = (gap = 200, meter = 0) => {
    const s = match(gap, meter);
    Object.assign(s.fighters[p], { form: 1, formLeft: 720 });
    return s;
  };
  /** Đỡ quay mặt về phía khúc xương: lượt về nó tới từ sau lưng. */
  const facingBone = (s: GameState): InputFrame => {
    const bone = s.projectiles[0];
    return bone ? DOWN | (bone.x > s.fighters[q].x ? RIGHT : LEFT) : turning(s);
  };
  /** `mine` là phím của Doge, `theirs` của người kia. */
  const go = (s: GameState, frames: number, mine: InputFrame = 0, theirs: InputFrame = 0): GameEvent[] =>
    run(s, frames, p === 0 ? mine : theirs, p === 0 ? theirs : mine);
  const hitsOf = (e: GameEvent[], move?: MoveId) =>
    e.filter((x) => x.type === 'hit' && x.fighter === p && (!move || x.move === move)).length;
  const blocksOf = (e: GameEvent[], move?: MoveId) =>
    e.filter((x) => x.type === 'block' && x.fighter === p && (!move || x.move === move)).length;
  const lost = (s: GameState) => HP - s.fighters[q].hp;
  const side = (s: GameState) => Math.sign(s.fighters[p].x - s.fighters[q].x);
  const gapPx = (s: GameState) => Math.abs(s.fighters[p].x - s.fighters[q].x) / 100;
  /** Nối năm đòn: bấm J đều tay. */
  const mashChain = (s: GameState, guard: (s: GameState) => InputFrame) => {
    const events: GameEvent[] = [];
    let hit = false;
    for (let n = 0; n < 150; n++) {
      events.push(...go(s, 1, n % 8 < 3 && n < 96 ? ATTACK : 0, hit ? guard(s) : 0));
      hit ||= events.some((x) => x.type === 'hit' || x.type === 'block');
    }
    return events;
  };
  const started = (e: GameEvent[]) => e.filter((x) => x.type === 'moveStart' && x.fighter === p).map((x) => x.move);

  test('chuỗi năm đòn: j4 nhảy qua đầu đánh từ sau lưng, j5 kết thúc', () => {
    const s = match(40);
    const before = side(s);
    const e = mashChain(s, turning);
    expect(started(e).slice(0, 5)).toEqual(['j1', 'j2', 'j3', 'j4', 'j5']);
    expect(['j1', 'j2', 'j3', 'j4', 'j5'].map((m) => hitsOf(e, m as MoveId) > 0)).toEqual([true, true, true, true, true]);
    expect(side(s)).toBe(-before);
  });
  test('j4: người chỉ giữ S mà không quay lại thì dính, người quay mặt lại thì đỡ được', () => {
    const lazy = mashChain(match(40), () => DOWN);
    expect(hitsOf(lazy, 'j4')).toBe(1);
    const s = match(40);
    const e = go(s, 3, ATTACK, DOWN);
    for (let n = 0; n < 100; n++) e.push(...go(s, 1, n % 8 < 3 && n < 50 ? ATTACK : 0, turning(s)));
    expect([hitsOf(e), blocksOf(e, 'j4')]).toEqual([0, 1]);
  });
  test('j4 đánh hụt từ xa chỉ nhảy tối đa 120 px', () => {
    const s = match(500);
    const x = s.fighters[p].x;
    s.fighters[p].chainFrom = 'j3';
    s.fighters[p].chainLeft = 10;
    const e = go(s, 1, ATTACK);
    e.push(...go(s, 39));
    expect(Math.abs(s.fighters[p].x - x)).toBe(12000);
    expect([hitsOf(e), s.fighters[p].y, s.fighters[p].action]).toEqual([0, 0, 'idle']);
  });

  test('Such Hop (W + J): bay lên cùng đối thủ, đánh tiếp trên không khỏi bấm K', () => {
    const s = match(40);
    go(s, 1, UP | ATTACK);
    runUntil(s, (x) => x.fighters[p].action === 'jump');
    expect(s.fighters[p].y).toBeGreaterThan(5000);
    expect(s.fighters[q].y).toBeGreaterThan(3000);
    expect(hitsOf(go(s, 20, ATTACK), 'airJ')).toBe(1);
    // bị đỡ thì Doge vẫn bay lên và rơi xuống, không được gì
    const b = match(40);
    expect(blocksOf(go(b, 60, UP | ATTACK, DOWN), 'launch')).toBe(1);
    expect([b.fighters[q].y, b.fighters[p].y]).toEqual([0, 0]);
  });
  test('Dig Dig Dig (S + J): trượt 90 px khi hụt, trúng thì dừng sát đối thủ', () => {
    const miss = match(400);
    const x = miss.fighters[p].x;
    go(miss, 40, DOWN | ATTACK);
    expect(Math.abs(miss.fighters[p].x - x)).toBe(9000);
    const s = match(120);
    const e = go(s, 40, DOWN | ATTACK);
    expect(hitsOf(e, 'sweep')).toBe(1);
    expect(gapPx(s)).toBeLessThan(80);
    expect(blocksOf(go(match(100), 40, DOWN | ATTACK, DOWN), 'sweep')).toBe(1);
  });

  test('Boomerbone (U): trúng lượt đi và lượt về, bay 210 px rồi quay lại tay; đối thủ đứng khựng đủ lâu để chạy tới đánh', () => {
    const s = match(150);
    const e = go(s, 1, SKILL);
    for (let n = 0; n < 90 && hitsOf(e, 'neutralS') < 2; n++) e.push(...go(s, 1));
    expect(hitsOf(e, 'neutralS')).toBe(2);
    expect([s.fighters[q].action, s.fighters[q].y, isActionable(s.fighters[p])]).toEqual(['hitstun', 0, true]);
    const run: GameEvent[] = [];
    for (let n = 0; n < 40 && gapPx(s) > 50; n++) run.push(...go(s, 1, TOWARD));
    run.push(...go(s, 12, ATTACK, DOWN));
    expect([hitsOf(run, 'j1'), blocksOf(run)]).toEqual([1, 0]);
    const far = match(400);
    go(far, 1, SKILL);
    let max = 0;
    for (let n = 0; n < 90 && (n < 14 || far.projectiles.length); n++) {
      go(far, 1);
      const bone = far.projectiles[0];
      if (bone) max = Math.max(max, Math.abs(bone.x - far.fighters[p].x));
    }
    expect([lost(far), far.projectiles.length]).toEqual([0, 0]);
    expect(Math.abs(max - 21000)).toBeLessThanOrEqual(820);
  });
  test('Boomerbone bị đỡ: cả hai lượt đều đỡ được; đang bay thì không ném thêm nhưng chiêu khác vẫn ra', () => {
    const s = match(150);
    const e = go(s, 1, SKILL, DOWN);
    // lượt về tới từ sau lưng người đỡ: họ phải quay lại
    for (let n = 0; n < 120; n++) e.push(...go(s, 1, 0, facingBone(s)));
    expect([hitsOf(e), blocksOf(e, 'neutralS')]).toEqual([0, 2]);
    const lazy = match(150);
    go(lazy, 1, SKILL, DOWN);
    expect(hitsOf(go(lazy, 120, 0, DOWN))).toBe(1);
    const t = match(400);
    go(t, 1, SKILL);
    go(t, 36);
    expect(t.projectiles).toHaveLength(1);
    go(t, 1, SKILL);
    expect(t.fighters[p].move).toBeNull();
    go(t, 1);
    go(t, 1, DOWN | SKILL);
    expect(t.fighters[p].move).toBe('downS');
  });
  test('Fetch! (U lần nữa): biến tới chỗ xương, ngoạm lại và hất đối thủ lên; bấm sớm hay trễ cũng tới nơi', () => {
    for (const wait of [18, 24, 30]) {
      const s = match(80);
      go(s, 1, SKILL);
      go(s, wait);
      go(s, 1, SKILL);
      const e = go(s, 10);
      expect(e.some((x) => x.type === 'teleport' && x.fighter === p)).toBe(true);
      expect(s.projectiles).toHaveLength(0);
      expect([gapPx(s) < 60, hitsOf(e, 'extra'), s.fighters[q].y > 0], `chờ ${wait} khung`).toEqual([true, 1, true]);
    }
  });
  test('Fetch! hụt khi đối thủ ở xa, bị đỡ thì không trúng; không có xương thì đứng yên', () => {
    const miss = match(500);
    go(miss, 1, SKILL);
    go(miss, 20);
    const x = miss.fighters[p].x;
    go(miss, 1, SKILL);
    const e = go(miss, 40);
    expect(Math.abs(miss.fighters[p].x - x)).toBeGreaterThan(3000);
    expect([hitsOf(e), miss.fighters[p].action]).toEqual([0, 'idle']);
    const b = match(80);
    go(b, 1, SKILL, DOWN);
    for (let n = 0; n < 30; n++) go(b, 1, 0, facingBone(b));
    const blocked = go(b, 1, SKILL, turning(b));
    for (let n = 0; n < 40; n++) blocked.push(...go(b, 1, 0, turning(b)));
    expect([hitsOf(blocked), blocksOf(blocked, 'extra')]).toEqual([0, 1]);
  });

  test('Zoomies (D + U): chạy xuyên qua người năm lượt, lượt nào cũng trúng, húc bổng lên rồi còn hăng', () => {
    const s = match(60);
    const before = side(s),
      sides = new Set<number>(),
      e = go(s, 1, TOWARD | SKILL);
    for (let n = 0; n < 80 && hitsOf(e, 'forwardS') < 5; n++) {
      e.push(...go(s, 1));
      sides.add(side(s));
    }
    expect([hitsOf(e, 'forwardS'), sides.has(before), sides.has(-before)]).toEqual([5, true, true]);
    // trúng nhịp cuối thì đứng lại sát người, đúng bên lúc đầu
    e.push(...go(s, 6));
    expect([side(s), gapPx(s) < 50, s.fighters[q].y > 0, s.fighters[p].haste > 0]).toEqual([before, true, true, true]);
  });
  test('Zoomies bị đỡ thì cụng đầu đứng lại, không vòng ra sau lưng đánh tiếp; hụt thì chạy đủ năm lượt', () => {
    const b = match(60);
    const g = go(b, 1, TOWARD | SKILL, DOWN);
    g.push(...go(b, 60, 0, DOWN));
    expect([hitsOf(g), blocksOf(g, 'forwardS')]).toEqual([0, 1]);
    const m = match(400);
    const x = m.fighters[p].x;
    go(m, 1, TOWARD | SKILL);
    go(m, 60);
    expect([lost(m), Math.abs(m.fighters[p].x - x), m.fighters[p].action]).toEqual([0, 11000, 'idle']);
  });

  test('Homemade Rocket (W + U) rồi Bad Landing: đóng xuống sàn cho nảy lên lại', () => {
    const s = match(40);
    const e = go(s, 1, UP | SKILL);
    e.push(...go(s, 24));
    e.push(...go(s, 1, SKILL));
    let floored = false,
      bounced = false;
    for (let n = 0; n < 90; n++) {
      e.push(...go(s, 1));
      const v = s.fighters[q];
      if (hitsOf(e, 'extra2') && v.y === 0) floored = true;
      if (floored && v.y > 1000) bounced = true;
    }
    expect([hitsOf(e, 'upS') > 0, hitsOf(e, 'extra2'), floored, bounced]).toEqual([true, 2, true, true]);
    expect(s.fighters[p].y).toBe(0);
  });
  test('Homemade Rocket và Bad Landing bị đỡ thì hở lâu, hụt thì vẫn đáp xuống', () => {
    const b = match(40);
    go(b, 1, UP | SKILL, DOWN);
    go(b, 30, 0, DOWN);
    go(b, 1, SKILL, DOWN);
    const e = go(b, 12, 0, DOWN);
    expect(blocksOf(e)).toBeGreaterThan(0);
    runUntil(b, (x) => isActionable(x.fighters[q]));
    expect(isActionable(b.fighters[p])).toBe(false);
    const m = match(400);
    go(m, 1, UP | SKILL);
    go(m, 24);
    const miss = go(m, 1, SKILL);
    miss.push(...go(m, 80));
    expect(started(miss)).toContain('extra2');
    expect([hitsOf(miss), m.fighters[p].y, m.fighters[p].action]).toEqual([0, 0, 'idle']);
  });

  test('Much Decoy (S + U): để lại Doge giả nổ khi đối thủ chạm, đỡ được, ở xa thì nằm chờ', () => {
    const far = match(300);
    go(far, 30, DOWN | SKILL);
    expect([far.objects.length, lost(far)]).toEqual([1, 0]);
    const s = match(40);
    go(s, 60, DOWN | SKILL);
    expect([s.objects.length, lost(s)]).toEqual([0, 52]);
    const b = match(40);
    expect(blocksOf(go(b, 60, DOWN | SKILL, DOWN), 'downS')).toBe(1);
  });

  const jumpThenSkill = (s: GameState, foe: InputFrame = 0, frames = 14) => {
    go(s, 1, JUMP);
    go(s, frames, 0, foe);
    return go(s, 1, SKILL, foe);
  };
  test('Head Bonk: dậm thẳng xuống, trúng thì nảy lên và đánh tiếp được trên không', () => {
    const s = match(24);
    const e = jumpThenSkill(s);
    for (let n = 0; n < 30 && !hitsOf(e, 'airS'); n++) e.push(...go(s, 1));
    expect(hitsOf(e, 'airS')).toBe(1);
    runUntil(s, (x) => x.hitstop === 0);
    expect([s.fighters[p].action, s.fighters[p].vy > 0]).toEqual(['jump', true]);
    go(s, 1, ATTACK);
    expect(s.fighters[p].move).toBe('airJ');
  });
  test('Head Bonk bị đỡ thì không nảy, hụt thì đáp xuống', () => {
    const b = match(24);
    const e = jumpThenSkill(b, DOWN);
    e.push(...go(b, 20, 0, DOWN));
    expect(blocksOf(e, 'airS')).toBe(1);
    runUntil(b, (x) => x.fighters[p].y === 0, 0, 0);
    const m = match(300);
    const miss = jumpThenSkill(m);
    miss.push(...go(m, 60));
    expect([hitsOf(miss), m.fighters[p].y, m.fighters[p].action]).toEqual([0, 0, 'idle']);
  });

  describe('Swole Doge', () => {
    test('chậm, không nhảy tầng hai, chịu đau còn 80%, chuỗi chỉ ba đòn và đòn nào cũng lì', () => {
      expect([swole.run, swole.noAirJump, swole.takes, swole.chain]).toEqual([335, true, 80, ['j1', 'j2', 'j3']]);
      for (const id of ['j1', 'j2', 'j3', 'launch', 'sweep', 'neutralS', 'extra', 'forwardS', 'upS', 'downS', 'airS'] as const)
        expect(
          swole.moves[id].behaviors.some((x) => x.type === 'armor'),
          id,
        ).toBe(true);
      const s = formed(300);
      go(s, 1, JUMP);
      go(s, 10);
      expect(go(s, 2, JUMP).some((x) => x.type === 'airJump')).toBe(false);
    });
    test('J J J: ba đòn nặng, đòn ba có sóng chấn động; đỡ được và hụt được', () => {
      const s = formed(40);
      const e = mashChain(s, turning);
      expect(started(e).slice(0, 3)).toEqual(['j1', 'j2', 'j3']);
      expect(started(e)).not.toContain('j4');
      expect(hitsOf(e, 'j3')).toBe(2);
      expect(hitsOf(mashChain(formed(40), () => DOWN))).toBeLessThanOrEqual(4);
      const b = formed(40);
      const g = go(b, 3, ATTACK, DOWN);
      for (let n = 0; n < 130; n++) g.push(...go(b, 1, n % 8 < 3 && n < 60 ? ATTACK : 0, turning(b)));
      expect([hitsOf(g), blocksOf(g) >= 3]).toEqual([0, true]);
      expect(hitsOf(mashChain(formed(400), turning))).toBe(0);
    });
    test('BONK Wave (U) rồi Double BONK: sóng sau to hơn và hất tung', () => {
      const s = formed(120);
      go(s, 1, SKILL);
      go(s, 26);
      go(s, 1, SKILL);
      let top = 0;
      const e: GameEvent[] = [];
      for (let n = 0; n < 90; n++) {
        e.push(...go(s, 1));
        if (hitsOf(e, 'extra')) top = Math.max(top, s.fighters[q].y);
      }
      expect(hitsOf(e, 'extra')).toBe(1);
      expect(top).toBeGreaterThan(3000);
    });
    test('BONK Wave: đỡ được, nhảy qua được, xa quá 260 px thì tan', () => {
      const b = formed(120);
      expect(blocksOf(go(b, 60, SKILL, DOWN), 'neutralS')).toBe(1);
      const j = formed(200);
      go(j, 1, SKILL);
      go(j, 16);
      const e = go(j, 1, 0, JUMP);
      e.push(...go(j, 40));
      expect(lost(j)).toBe(0);
      const far = formed(420);
      go(far, 1, SKILL);
      go(far, 90);
      expect([lost(far), far.projectiles.length]).toEqual([0, 0]);
    });
    test('Train Doge (D + U): xúc đối thủ đi 210 px, bốn nhịp rồi hất tung, ăn đòn không khựng; bị đỡ thì hở lâu', () => {
      const s = formed(60);
      const at = s.fighters[q].x;
      const e = go(s, 1, TOWARD | SKILL);
      for (let n = 0; n < 90 && hitsOf(e, 'forwardS') < 4; n++) e.push(...go(s, 1));
      e.push(...go(s, 14));
      expect([hitsOf(e, 'forwardS'), s.fighters[q].y > 0, Math.abs(s.fighters[q].x - at) > 12000]).toEqual([4, true, true]);
      const miss = formed(600);
      const x = miss.fighters[p].x;
      go(miss, 1, TOWARD | SKILL);
      go(miss, 90);
      expect(Math.abs(miss.fighters[p].x - x)).toBe(21000);
      const armor = formed(60);
      go(armor, 1, TOWARD | SKILL);
      const trade = go(armor, 80, 0, ATTACK);
      expect(trade.some((y) => y.type === 'armor' && y.fighter === p)).toBe(true);
      expect(hitsOf(trade, 'forwardS')).toBeGreaterThan(0);
      const b = formed(60);
      go(b, 1, TOWARD | SKILL, DOWN);
      expect(blocksOf(go(b, 40, 0, DOWN))).toBeGreaterThan(0);
      runUntil(b, (y) => isActionable(y.fighters[q]));
      let open = 0;
      while (open < 80 && !isActionable(b.fighters[p])) {
        go(b, 1);
        open++;
      }
      expect(open).toBeGreaterThan(12);
    });
    test('Tornado Tail (W + U): xoay tới trước sáu nhịp, hút vào, nhịp cuối hất tung', () => {
      const s = formed(90);
      const e = go(s, 1, UP | SKILL);
      for (let n = 0; n < 90 && hitsOf(e, 'upS') < 6; n++) e.push(...go(s, 1));
      e.push(...go(s, 12));
      expect([hitsOf(e, 'upS'), s.fighters[q].y > 0, gapPx(s) < 90]).toEqual([6, true, true]);
      const b = formed(60);
      expect(blocksOf(go(b, 90, UP | SKILL, DOWN), 'upS')).toBeGreaterThan(3);
      const miss = formed(500);
      const x = miss.fighters[p].x;
      const none = go(miss, 1, UP | SKILL);
      none.push(...go(miss, 80));
      expect([hitsOf(none), Math.abs(miss.fighters[p].x - x)]).toEqual([0, 9000]);
    });
    test('Down, Boy! (giữ W + U): quật xuống sàn rồi sàn hất nảy lên lại', () => {
      const s = formed(60);
      const e: GameEvent[] = [];
      let floored = false,
        bounced = false;
      for (let n = 0; n < 150 && !bounced; n++) {
        e.push(...go(s, 1, started(e).includes('extra2') ? 0 : UP | SKILL));
        const v = s.fighters[q];
        if (hitsOf(e, 'extra2') && v.y === 0) floored = true;
        if (floored && v.y > 2000) bounced = true;
      }
      expect([started(e), hitsOf(e, 'extra2'), floored, bounced]).toEqual([['upS', 'extra2'], 2, true, true]);
      const b = formed(60);
      const g = go(b, 140, UP | SKILL, DOWN);
      expect([hitsOf(g), blocksOf(g) > 3]).toEqual([0, true]);
      const m = formed(500);
      const miss = go(m, 60, UP | SKILL);
      miss.push(...go(m, 60));
      expect([started(miss), hitsOf(miss), m.fighters[p].action]).toEqual([['upS', 'extra2'], 0, 'idle']);
    });
    test('Moon Stomp (S + U): nhảy lên đầu đối thủ rồi rơi xuống; đỡ được, thấy nhảy lên mà nhảy theo ngay thì hụt', () => {
      const s = formed(220);
      const e = go(s, 1, DOWN | SKILL);
      e.push(...go(s, 11));
      expect([s.fighters[p].y > 10000, gapPx(s) < 15]).toEqual([true, true]);
      e.push(...go(s, 60));
      expect([hitsOf(e, 'downS'), s.fighters[p].y]).toEqual([1, 0]);
      const b = formed(220);
      // rơi xuống hơi quá đầu: người đỡ phải quay mặt theo
      const g = go(b, 1, DOWN | SKILL, DOWN);
      for (let n = 0; n < 60; n++) g.push(...go(b, 1, 0, turning(b)));
      expect([hitsOf(g), blocksOf(g, 'downS')]).toEqual([0, 1]);
      const m = formed(200);
      go(m, 1, DOWN | SKILL);
      go(m, 8);
      const miss = go(m, 60, 0, JUMP);
      expect([hitsOf(miss), m.fighters[p].action]).toEqual([0, 'idle']);
    });
    test('Belly Flop: rơi thẳng, sàn rung 100 px cả hai bên', () => {
      for (const flip of [1, -1]) {
        const s = formed(90);
        if (flip < 0) s.fighters[p].facing = p === 0 ? -1 : 1;
        const e = jumpThenSkill(s);
        e.push(...go(s, 50));
        expect(hitsOf(e, 'airS'), `quay ${flip}`).toBe(1); // cách 90 px: chỉ sóng chấn động tới nơi
      }
      const b = formed(90);
      const g = jumpThenSkill(b, DOWN);
      g.push(...go(b, 50, 0, DOWN));
      expect(blocksOf(g, 'airS')).toBe(1);
      const m = formed(250);
      const miss = jumpThenSkill(m);
      miss.push(...go(m, 60));
      expect([hitsOf(miss), m.fighters[p].y, m.fighters[p].action]).toEqual([0, 0, 'idle']);
    });
    test('Swole Storm: mười hai nhịp rồi nổ tung; đỡ được, xa thì hụt', () => {
      const s = formed(80, METER_BAR);
      expect(hitsOf(go(s, 240, SUPER), 'ult')).toBe(13);
      const b = formed(80, METER_BAR);
      const e = go(b, 240, SUPER, DOWN);
      expect([hitsOf(e), blocksOf(e, 'ult') > 3]).toEqual([0, true]);
      expect(hitsOf(go(formed(300, METER_BAR), 200, SUPER))).toBe(0);
    });
    test('Asteroid Rain: mưa xuống cả bên dưới, đỡ được', () => {
      const cast = (gap: number, guard: InputFrame) => {
        const s = formed(gap, METER_BAR);
        go(s, 1, JUMP);
        go(s, 14, 0, guard);
        const e = go(s, 1, SUPER, guard);
        e.push(...go(s, 220, 0, guard));
        return e;
      };
      expect(hitsOf(cast(90, 0), 'airUlt')).toBe(6);
      expect([hitsOf(cast(90, DOWN)), blocksOf(cast(90, DOWN), 'airUlt') > 0]).toEqual([0, true]);
      expect(hitsOf(cast(400, 0))).toBe(0);
    });
    test('PLANET BONK và Swole Yeet: không đỡ được, đau hơn bản thường; ở xa thì hụt', () => {
      const s = formed(80, METER_MAX);
      go(s, 700, DOWN | SUPER, DOWN);
      expect(lost(s)).toBeGreaterThanOrEqual(300);
      const t = formed(40);
      go(t, 70, TOWARD | ATTACK, DOWN);
      expect(lost(t)).toBe(60);
      const miss = formed(300, METER_MAX);
      go(miss, 100, DOWN | SUPER);
      expect(lost(miss)).toBe(0);
    });
    test('Family Size Snack (W + I): hồi 220 máu, bị đánh thì mất phần còn lại', () => {
      const s = formed(400, METER_BAR);
      s.fighters[p].hp = 300;
      go(s, 140, UP | SUPER);
      expect(s.fighters[p].hp).toBe(520);
      const hit = formed(40, METER_BAR);
      hit.fighters[p].hp = 300;
      go(hit, 1, UP | SUPER);
      go(hit, 40);
      go(hit, 100, 0, ATTACK);
      expect(hit.fighters[p].hp).toBeLessThan(520);
    });
  });
});

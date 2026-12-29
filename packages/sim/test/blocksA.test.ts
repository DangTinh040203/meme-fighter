import { afterEach, describe, expect, test } from 'vitest';
import { Btn, characterIds, characters, forms } from '../src/index.ts';
import type { Behavior, CharacterDef, GameEvent, InputFrame, MoveDef, MoveId, PlayerIndex } from '../src/index.ts';
import { fight, run } from './helpers.ts';

/** Thay tạm vài đòn của Doge rồi trả lại sau mỗi test. */
const doge = characters.doge as { -readonly [K in keyof CharacterDef]: CharacterDef[K] },
  moves = doge.moves as Record<MoveId, MoveDef>,
  original = { ...moves },
  chain = doge.chain;
afterEach(() => {
  Object.assign(moves, original);
  doge.chain = chain;
});
const plain: MoveDef = {
  ...original.neutralS,
  startup: 4,
  active: 2,
  recovery: 14,
  damage: 40,
  stamina: 0,
  hitstun: 30,
  blockstun: 20,
  pushHit: 0,
  pushBlock: 0,
  hitstop: 0,
  knockdown: false,
  launch: 0,
  hitboxes: [],
};
const make = (id: MoveId, behaviors: Behavior[], more: Partial<MoveDef> = {}): void => void (moves[id] = { ...plain, ...more, behaviors });
const near = [{ from: 5, to: 6, box: { x: 0, y: 0, w: 90, h: 90 } }];
const duel = (me: PlayerIndex, gap: number) => {
  const s = fight('doge', 'doge', { gap, meter: [1200, 1200] });
  const foe: PlayerIndex = me === 0 ? 1 : 0;
  const go = (n: number, a: InputFrame = 0, b: InputFrame = 0): GameEvent[] => run(s, n, me === 0 ? a : b, me === 0 ? b : a);
  /** bấm rồi thả */
  const tap = (a: InputFrame) => [...go(1, a), ...go(1)];
  return { s, go, tap, foe, a: s.fighters[me], d: s.fighters[foe] };
};
const count = (ev: GameEvent[], type: string) => ev.filter((e) => e.type === type).length;
const started = (ev: GameEvent[], who: PlayerIndex) => ev.filter((e) => e.type === 'moveStart' && e.fighter === who).map((e) => e.move);

describe.each([0, 1] as const)('chuỗi J riêng, người chơi %i ra đòn', (me) => {
  const mash = (n: number, foeKey: InputFrame = 0) => {
    const { go } = duel(me, 40);
    const ev: GameEvent[] = [];
    for (let i = 0; i < n; i++) ev.push(...go(1, i % 6 < 3 ? Btn.ATTACK : 0, foeKey));
    return started(ev, me);
  };
  test('dài ba hay năm đòn đều ra đúng thứ tự, trúng hay bị đỡ cũng vậy', () => {
    doge.chain = ['j1', 'j2', 'j3', 'j4', 'j5'];
    expect(mash(200).slice(0, 5)).toEqual(['j1', 'j2', 'j3', 'j4', 'j5']);
    expect(mash(200, Btn.DOWN).slice(0, 5)).toEqual(['j1', 'j2', 'j3', 'j4', 'j5']);
    doge.chain = ['j1', 'j5', 'j3'];
    expect(mash(200).slice(0, 4)).toEqual(['j1', 'j5', 'j3', 'j1']);
  });
  test('sau đòn lướt là đòn thứ hai của chuỗi; bị đánh giữa chừng thì về lại đòn đầu', () => {
    doge.chain = ['j1', 'j5', 'j3'];
    const { go, a } = duel(me, 60);
    go(1, Btn.DASH);
    go(3);
    const ev: GameEvent[] = [];
    for (let i = 0; i < 60; i++) ev.push(...go(1, i % 6 < 3 ? Btn.ATTACK : 0));
    expect(started(ev, me).slice(0, 2)).toEqual(['dashJ', 'j5']);
    Object.assign(a, { action: 'hitstun', stun: 60, move: null });
    go(70);
    expect(started(go(3, Btn.ATTACK), me)).toEqual(['j1']);
  });
});

describe.each([0, 1] as const)('bấm U nhiều lần, người chơi %i ra đòn', (me) => {
  test('đòn hai lại dẫn tới đòn ba, giữ nguyên hướng vẫn được; bấm sớm thì chờ', () => {
    make('upS', [{ type: 'followUp', from: 8, onHit: false }]);
    make('extra', [{ type: 'followUp', from: 8, onHit: false, into: 'extra2' }]);
    const { go } = duel(me, 300);
    go(1, Btn.SKILL | Btn.UP);
    go(5);
    const ev = [...go(1, Btn.SKILL | Btn.UP), ...go(10), ...go(1, Btn.SKILL | Btn.UP), ...go(3)];
    expect(started(ev, me)).toEqual(['extra', 'extra2']);
  });
  test('đang bay lên vì chiêu: U ra đòn hai chứ không ra chiêu trên không', () => {
    make('upS', [{ type: 'dash', from: 2, to: 10, dx: 0, dy: 9000, stopOnContact: false }, { type: 'followUp', from: 6, onHit: false, into: 'extra2' }]);
    const { go, a } = duel(me, 300);
    go(1, Btn.SKILL | Btn.UP);
    go(8);
    expect(a.y).toBeGreaterThan(0);
    expect(started([...go(1, Btn.SKILL), ...go(2)], me)).toEqual(['extra2']);
  });
  test('onHit: hụt hay bị đỡ thì không ra; bị đánh giữa chừng thì thôi', () => {
    make('neutralS', [{ type: 'followUp', from: 6, onHit: true, into: 'extra2' }], { hitboxes: near });
    const hit = duel(me, 60);
    hit.go(1, Btn.SKILL);
    hit.go(6);
    expect(started([...hit.go(1, Btn.SKILL), ...hit.go(2)], me)).toEqual(['extra2']);
    for (const [gap, key] of [[400, 0], [60, Btn.DOWN]] as const) {
      const no = duel(me, gap);
      no.go(1, Btn.SKILL, key);
      no.go(6, 0, key);
      expect(started([...no.go(1, Btn.SKILL, key), ...no.go(2, 0, key)], me)).not.toContain('extra2');
    }
    const cut = duel(me, 60);
    cut.go(1, Btn.SKILL);
    cut.go(6);
    Object.assign(cut.a, { action: 'hitstun', stun: 30, move: null });
    expect(started(cut.go(5, Btn.SKILL), me)).toEqual([]);
  });
  test('freeInAir: hết đòn mà còn trên không thì đánh tiếp được ngay', () => {
    const up: Behavior = { type: 'dash', from: 2, to: 19, dx: 0, dy: 12000, stopOnContact: false };
    make('upS', [up], { freeInAir: true });
    const one = duel(me, 300);
    one.go(1, Btn.SKILL | Btn.UP);
    one.go(22);
    expect(one.a.action).toBe('jump');
    expect(started(one.go(2, Btn.ATTACK), me)).toEqual(['airJ']);
    make('upS', [up]);
    const two = duel(me, 300);
    two.go(1, Btn.SKILL | Btn.UP);
    two.go(22);
    expect(two.a.action).toBe('move');
  });
  test('bounceUp: trúng thì nảy lên và đánh tiếp trên không, hụt hay bị đỡ thì không', () => {
    make('airS', [], { hitboxes: [{ from: 5, to: 12, box: { x: -30, y: -60, w: 90, h: 120 } }], active: 8, bounceUp: 700 });
    const drop = (gap: number) => {
      const g = duel(me, gap);
      Object.assign(g.a, { action: 'jump', y: 6000, vy: 0 });
      g.go(1, Btn.SKILL);
      const ev = g.go(12);
      return { ...g, ev };
    };
    const hit = drop(20);
    expect([count(hit.ev, 'hit'), hit.a.action]).toEqual([1, 'jump']);
    expect(hit.a.vy).toBeGreaterThan(0);
    expect(started(hit.go(2, Btn.ATTACK), me)).toEqual(['airJ']);
    expect(drop(300).a.action).not.toBe('jump');
  });
});

describe.each([0, 1] as const)('dịch chuyển kiểu mới, người chơi %i ra đòn', (me) => {
  test('rise: hiện ra trên đầu đối thủ', () => {
    make('neutralS', [{ type: 'teleport', frame: 5, gap: 10, rise: 60 }]);
    const { go, a, d } = duel(me, 300);
    go(1, Btn.SKILL);
    go(4);
    expect(a.y).toBeGreaterThan(5500);
    expect(Math.abs(a.x - d.x)).toBe(1000);
  });
  test('reach: xa quá thì tới được ngần ấy, vẫn quay mặt về đối thủ', () => {
    make('neutralS', [{ type: 'teleport', frame: 5, gap: 50, reach: 100 }]);
    const { go, a, d } = duel(me, 400);
    const x = a.x,
      foeX = d.x;
    go(1, Btn.SKILL);
    go(5);
    expect([a.x, d.x]).toEqual([x + 10000 * (foeX > x ? 1 : -1), foeX]);
    expect(a.facing).toBe(foeX > x ? 1 : -1);
  });
  test('to shot: tới chỗ đạn và cầm lấy nó, không có đạn thì đứng yên', () => {
    make('neutralS', [{ type: 'projectile', frame: 5, box: { x: -5, y: 0, w: 10, h: 10 }, speed: 300, range: null, y: 40, blocksSkill: false }]);
    make('downS', [{ type: 'teleport', frame: 5, gap: 0, to: 'shot' }]);
    make('forwardS', [{ type: 'teleport', frame: 5, gap: 0, to: 'shot' }]);
    const { s, go, a, d } = duel(me, 500);
    const x = a.x;
    go(1, Btn.SKILL);
    go(25);
    const shotX = s.projectiles[0]!.x;
    const key = d.x > a.x ? Btn.RIGHT : Btn.LEFT;
    const ev = [...go(1, Btn.SKILL | key), ...go(6)];
    expect(count(ev, 'teleport')).toBe(2);
    expect(Math.abs(a.x - x)).toBeGreaterThan(Math.abs(shotX - x));
    expect(a.y).toBeGreaterThan(0);
    expect(s.projectiles).toEqual([]);
    go(60);
    const now = a.x;
    expect(count([...go(1, Btn.SKILL | key), ...go(6)], 'teleport')).toBe(0);
    expect(a.x).toBe(now);
  });
});

describe.each([0, 1] as const)('gồng và vác, người chơi %i ra đòn', (me) => {
  const charge: Behavior = { type: 'charge', at: 3, max: 20, pct: 200, fullLaunch: 900 };
  const damage = (hold: number, id: 'neutralS' | 'j1' = 'neutralS') => {
    make(id, [charge], { hitboxes: near, kind: id === 'j1' ? 'heavy' : 'special' });
    const { go, d } = duel(me, 60);
    const key = id === 'j1' ? Btn.ATTACK : Btn.SKILL,
      hp = d.hp;
    go(hold, key);
    const ev = go(40);
    return { lost: hp - d.hp, high: d.y > 0 || count(ev, 'knockdown') > 0 };
  };
  test('giữ càng lâu càng đau, đầy thì hất tung; nút J cũng gồng được', () => {
    expect([damage(1), damage(13), damage(60)]).toEqual([
      { lost: 40, high: false },
      { lost: 60, high: false },
      { lost: 80, high: true },
    ]);
    expect(damage(23, 'j1').lost).toBe(80);
  });
  test('bị đánh lúc gồng thì mất, lần sau gồng lại từ đầu', () => {
    make('neutralS', [charge], { hitboxes: near });
    const { go, a } = duel(me, 60);
    go(12, Btn.SKILL);
    expect(a.charge).toBeGreaterThan(0);
    Object.assign(a, { action: 'hitstun', stun: 5, move: null });
    go(80);
    go(1, Btn.SKILL);
    expect([a.move, a.charge]).toEqual(['neutralS', 0]);
  });
  test('carry: vác đối thủ chạy tới, gặp tường thì đập luôn và đau hơn', () => {
    make('neutralS', [{ type: 'commandGrab', range: 8000, lock: 20, recovery: 10, grabsHitstun: false, carry: 200, wallPct: 150 }]);
    const slam = (at: number) => {
      const { s, go, a, d } = duel(me, 60);
      const dir = me === 0 ? 1 : -1;
      a.x = me === 0 ? at : 64000 - at;
      d.x = a.x + 6000 * dir;
      const from = d.x,
        hp = d.hp;
      go(1, Btn.SKILL);
      go(40);
      return { moved: Math.abs(d.x - from), lost: hp - d.hp, held: s.fighters.some((f) => f.action === 'grabbed') };
    };
    const open = slam(10000);
    expect(open).toMatchObject({ lost: 40, held: false });
    expect(open.moved).toBeGreaterThanOrEqual(20000);
    expect(slam(50000)).toMatchObject({ lost: 60, held: false });
  });
});

test('đòn gồng không có hành vi hay hitbox nào đúng khung gồng, kẻo nó lặp lại mỗi khung', () => {
  for (const id of characterIds)
    for (const def of [characters[id], forms[id] ?? characters[id]])
      for (const [move, m] of Object.entries(def.moves)) {
        const c = m.behaviors.find((b) => b.type === 'charge');
        if (!c) continue;
        expect(m.behaviors.filter((b) => 'frame' in b && b.frame === c.at), `${def.name} ${move}`).toEqual([]);
        expect(m.hitboxes.filter((h) => h.from <= c.at && h.to >= c.at), `${def.name} ${move}`).toEqual([]);
      }
});

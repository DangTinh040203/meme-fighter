import { LAUNCH_HIGH } from '../constants.ts';
import type { Behavior, CharacterDef, HitWindow, MoveDef, MoveId, NormalId } from '../types.ts';
import { makeNormals } from './normals.ts';
const base = makeNormals({ damagePct: 110, startupAdd: 2, reachPct: 100 });
/** Đòn thường của riêng Gigachad: giữ nhịp khung chung, đổi tên, tầm với và số nhịp. */
const own = (id: NormalId, name: string, box: HitWindow['box'], more: Partial<MoveDef> = {}): MoveDef => ({
  ...base[id],
  name,
  hitboxes: [{ ...base[id].hitboxes[0]!, box }],
  ...more,
});
const armor = (to: number): MoveDef['behaviors'] => [{ type: 'armor', from: 1, to, hits: 1 }];
/** Chuỗi của đô vật chỉ ba nhát: chậm, dài, hai nhát sau vừa ăn một đòn vừa đánh tiếp; nhát ba làm lảo đảo để vật tiếp. */
const chain = (id: 'j2' | 'j3', name: string, startup: number, box: HitWindow['box'], more: Partial<MoveDef>): MoveDef =>
  own(id, name, box, {
    startup,
    hitboxes: [{ from: startup + 1, to: startup + base[id].active, box }],
    behaviors: armor(startup + base[id].active),
    ...more,
  });
const normals: Record<NormalId | 'extra2', MoveDef> = {
  j5: base.j5,
  extra2: base.extra2,
  j1: own('j1', 'One Finger Is Enough', { x: 8, y: 26, w: 58, h: 56 }),
  j2: chain('j2', 'Bicep Says Hi', 10, { x: 8, y: 20, w: 62, h: 64 }, { hitstun: 20 }),
  // không làm ngã: đối thủ lảo đảo đủ lâu cho mọi chiêu; không huỷ thì hở, J tiếp là bị đỡ
  j3: chain('j3', 'Chest Bump', 12, { x: 8, y: 14, w: 68, h: 70 }, { damage: 42, hitstun: 26, recovery: 22 }),
  // không nằm trong chuỗi, không phím nào ra được
  j4: base.j4,
  // nhấc bổng một tay: chậm, hất rất cao
  launch: own('launch', 'Human Curl', { x: 0, y: 20, w: 56, h: 80 }, { launch: LAUNCH_HIGH, damage: 46 }),
  // dậm sàn: sóng sát đất cả hai bên, chỉ người đang đứng mới dính
  sweep: own('sweep', 'Floor Is Weak', { x: -120, y: 0, w: 240, h: 10 }),
  dashJ: own('dashJ', 'Hair Flip Tackle', { x: 8, y: 14, w: 60, h: 68 }, { damage: 48 }),
  airJ: own('airJ', 'Hammock Kick', { x: 0, y: -3, w: 44, h: 45 }),
  airJ2: own('airJ2', 'Slam Dunk', { x: -4, y: -10, w: 52, h: 62 }, { damage: 54 }),
};
const plain: CharacterDef = {
  gains: { max: 5, pct: 3 },
  id: 'gigachad',
  name: 'Gigachad',
  tagline: 'Slow wrestler, walks through hits, loves to grab',
  maxHp: 1020,
  run: 330,
  dash: 630,
  jumpVy: 924,
  jumpVx: 240,
  gravity: 50,
  stand: { x: -22, y: 0, w: 44, h: 92 },
  air: { x: -22, y: 0, w: 44, h: 80 },
  push: { x: -18, y: 0, w: 36, h: 70 },
  chain: ['j1', 'j2', 'j3'],
  moves: {
    ...normals,
    neutralS: {
      name: 'Loading... Punch',
      kind: 'special',
      startup: 14,
      active: 4,
      recovery: 22,
      damage: 54,
      guard: 'mid',
      // trúng thì khuỵu xuống, đứng im rất lâu: đủ cho một chuỗi J mới, hay cho hắn thong thả đi bộ tới (I)
      hitstun: 56,
      blockstun: 18,
      pushHit: 4,
      pushBlock: 20,
      hitstop: 12,
      knockdown: false,
      launch: 0,
      plant: 1000,
      hitboxes: [{ from: 15, to: 18, box: { x: 8, y: 24, w: 68, h: 56 } }],
      behaviors: [
        { type: 'armor', from: 11, to: 18, hits: 1 },
        // gồng đứng ở khung 12; lướt một khung đặt đúng khung đó nên gồng bao lâu thì bước tới bấy lâu
        { type: 'charge', at: 12, max: 45, pct: 200, fullLaunch: 1000, quick: true },
        { type: 'dash', from: 12, to: 12, dx: 130, dy: 0, stopOnContact: false },
      ],
    },
    forwardS: {
      name: 'Wall Delivery',
      kind: 'special',
      startup: 8,
      active: 5,
      recovery: 40,
      damage: 80,
      guard: 'unblockable',
      hitstun: 0,
      blockstun: 0,
      pushHit: 0,
      pushBlock: 0,
      hitstop: 0,
      knockdown: true,
      launch: 820, // quật xuống sàn hay vào tường rồi nảy lên: bắt tiếp được
      hitboxes: [],
      // bế chạy tới 170 px; chạm tường thì đập luôn, đau gấp rưỡi
      behaviors: [{ type: 'commandGrab', range: 6200, lock: 28, recovery: 14, grabsHitstun: true, carry: 170, wallPct: 130, hug: 44 }],
    },
    upS: {
      name: 'Catch Of The Day',
      kind: 'special',
      startup: 8,
      active: 12,
      recovery: 24,
      damage: 70,
      guard: 'unblockable',
      hitstun: 0,
      blockstun: 0,
      pushHit: 0,
      pushBlock: 0,
      hitstop: 0,
      knockdown: true,
      launch: 700, // đập xuống rồi người ta nảy lên: nối được thêm một lần
      hitboxes: [],
      // người còn tỉnh thì chỉ bắt được lúc đang bay; đang khựng thì đứng đất cũng bị nhấc lên
      behaviors: [
        { type: 'invuln', from: 1, to: 6 },
        { type: 'commandGrab', range: 7900, lock: 28, recovery: 14, grabsHitstun: true, air: true, hoists: true, hug: 46 },
        { type: 'followUp', from: 14, onHit: false },
      ],
    },
    extra: {
      name: 'Gravity of the Jawline',
      kind: 'special',
      startup: 10,
      active: 5,
      recovery: 15,
      damage: 30,
      guard: 'mid',
      hitstun: 38,
      blockstun: 14,
      pushHit: 0,
      pushBlock: 0,
      hitstop: 6,
      knockdown: false,
      launch: 0,
      plant: 900, // người đang nảy thì bị ghì xuống sàn, vẫn đứng: đánh lại chuỗi J được
      pullTo: 46,
      hitboxes: [{ from: 11, to: 15, box: { x: 0, y: 0, w: 260, h: 220 } }],
      behaviors: [],
    },
    support: {
      name: 'Sigma Grindset',
      kind: 'support',
      startup: 4,
      active: 1,
      recovery: 5,
      damage: 0,
      guard: 'mid',
      hitstun: 0,
      blockstun: 0,
      pushHit: 0,
      pushBlock: 0,
      hitstop: 0,
      knockdown: false,
      launch: 0,
      hitboxes: [],
      behaviors: [{ type: 'buff', frame: 5, buff: 'power', duration: 360 }],
    },
    transform: {
      name: 'Ascended',
      kind: 'support',
      startup: 12,
      active: 1,
      recovery: 33,
      damage: 0,
      guard: 'mid',
      hitstun: 0,
      blockstun: 0,
      pushHit: 0,
      pushBlock: 0,
      hitstop: 0,
      knockdown: false,
      launch: 0,
      hitboxes: [],
      behaviors: [
        { type: 'invuln', from: 1, to: 46 },
        { type: 'transform', frame: 13, duration: 720 },
      ],
    },
    downS: {
      name: 'Sigma Stance',
      kind: 'special',
      startup: 6,
      active: 19,
      recovery: 20,
      damage: 40,
      guard: 'mid',
      hitstun: 30,
      blockstun: 12,
      pushHit: 0,
      pushBlock: 20,
      hitstop: 14, // phản đòn hay nổ khí đều khựng lâu cho ngầu
      knockdown: false,
      launch: 800,
      // gồng một cái là khí nổ quanh người: ai đứng sát thì bật tung lên, rồi vẫn đứng đó chờ phản đòn
      hitboxes: [{ from: 7, to: 9, box: { x: -56, y: 0, w: 126, h: 100 } }],
      behaviors: [{ type: 'counter', from: 3, to: 25, damage: 100, recovery: 26 }],
    },
    throwJ: {
      name: 'Light Lift',
      kind: 'heavy',
      startup: 4,
      active: 2,
      recovery: 22,
      damage: 54,
      guard: 'unblockable',
      hitstun: 0,
      blockstun: 18,
      pushHit: 0,
      pushBlock: 26,
      hitstop: 0,
      knockdown: false,
      launch: 720,
      hitboxes: [],
      behaviors: [{ type: 'commandGrab', range: 5200, lock: 20, recovery: 8, grabsHitstun: false }],
    },
    burst: {
      name: "Nah, I'd Win",
      kind: 'special',
      startup: 2,
      active: 4,
      recovery: 18,
      damage: 0,
      guard: 'unblockable',
      hitstun: 0,
      blockstun: 18,
      pushHit: 0,
      pushBlock: 26,
      hitstop: 12,
      knockdown: true,
      launch: 0,
      hitboxes: [{ from: 3, to: 6, box: { x: -60, y: 0, w: 120, h: 110 } }],
      behaviors: [{ type: 'invuln', from: 1, to: 14 }],
    },
    airS: {
      name: 'Seismic Humility',
      kind: 'special',
      startup: 8,
      active: 29,
      recovery: 10,
      damage: 30,
      guard: 'mid',
      hitstun: 36,
      blockstun: 18,
      pushHit: 0,
      pushBlock: 14,
      hitstop: 8,
      knockdown: false,
      launch: 0,
      plant: 1200, // trúng người đang bay thì dí xuống sàn cho sóng chấn động đón
      // thân rơi xuống trúng một lần, chạm đất thì sàn rung 150 px hai bên, chỉ người đứng đất mới dính
      hitboxes: [
        { from: 9, to: 30, box: { x: -20, y: -8, w: 60, h: 72 }, damage: 20 },
        { from: 33, to: 37, box: { x: -150, y: 0, w: 300, h: 10 } },
      ],
      behaviors: [
        { type: 'dash', from: 9, to: 31, dx: 0, dy: -30000, stopOnContact: false },
        { type: 'landing', frame: 32 },
      ],
    },
    // thong thả đi bộ tới (đòn gì cũng không cản được, chỉ vật mới dừng được), búng một ngón vào trán, im lặng, rồi mới nổ
    ult: {
      name: 'Respectfully, No',
      kind: 'super',
      startup: 48,
      active: 30,
      recovery: 46,
      damage: 140,
      guard: 'mid',
      hitstun: 40,
      blockstun: 28,
      pushHit: 0,
      pushBlock: 26,
      hitstop: 12,
      finishStop: 26,
      // bay thật xa: ngã từ từ, chạm đất mới nằm
      knockdown: true,
      juggle: true,
      launch: 760,
      launchVx: 760,
      hitboxes: [
        { from: 49, to: 52, box: { x: 0, y: 8, w: 92, h: 100 }, damage: 30 },
        { from: 73, to: 78, box: { x: -10, y: 0, w: 170, h: 130 } },
      ],
      behaviors: [
        { type: 'armor', from: 1, to: 78, hits: 99 },
        { type: 'dash', from: 1, to: 46, dx: 17500, dy: 0, stopOnContact: false },
      ],
    },
    airUlt: {
      name: 'Sigma Meteor',
      kind: 'super',
      startup: 20,
      active: 32,
      recovery: 28,
      damage: 105,
      guard: 'mid',
      hitstun: 36,
      blockstun: 20,
      pushHit: 0,
      pushBlock: 8,
      hitstop: 6,
      finishStop: 24,
      knockdown: true,
      launch: 0,
      bounce: 0, // người đang bay rơi theo, vẫn còn trong tầm cột chấn động
      // thân lao trúng một lần, chạm đất thì chấn động nổ ra hai bên
      hitboxes: [
        { from: 21, to: 46, box: { x: -20, y: -14, w: 72, h: 90 }, damage: 45 },
        { from: 48, to: 52, box: { x: -90, y: 0, w: 180, h: 170 } },
      ],
      behaviors: [
        { type: 'invuln', from: 1, to: 20 }, // vọt lên trời thì không ai với tới
        { type: 'armor', from: 21, to: 46, hits: 3 },
        { type: 'hover', from: 1, to: 20, minY: 9000 },
        { type: 'dash', from: 21, to: 46, dx: 22000, dy: -32000, stopOnContact: false },
        { type: 'landing', frame: 47 },
      ],
    },
    super: {
      name: 'Gigachad Mode',
      kind: 'super',
      startup: 5,
      active: 2,
      recovery: 50,
      damage: 360,
      guard: 'unblockable',
      hitstun: 0,
      blockstun: 0,
      pushHit: 0,
      pushBlock: 0,
      hitstop: 0,
      knockdown: true,
      launch: 0,
      hitboxes: [],
      behaviors: [
        { type: 'commandGrab', range: 8000, lock: 0, recovery: 10, grabsHitstun: true },
        {
          type: 'cinematic',
          duration: 600,
          // một cú búng tay, im lặng, rồi cả dãy núi lẫn mặt trăng tách đôi; khớp với cảnh trong apps/web/src/render/cinematics/gigachad.ts
          hits: [
            { at: 366, damage: 60 },
            { at: 440, damage: 240 },
            { at: 548, damage: 60 },
          ],
        },
      ],
    },
  },
};

/** Đang Sigma Grindset: mỗi cú đánh kéo theo một đợt sóng đá nên với xa hơn hẳn, đòn thường nào cũng lì, tay vật thò dài. Số khung giữ nguyên. */
const REACH = 145;
const GRIP = 165;
const wider = (h: HitWindow): HitWindow => ({ ...h, box: { ...h.box, w: Math.trunc((h.box.w * REACH) / 100), x: h.box.x < 0 ? Math.trunc((h.box.x * REACH) / 100) : h.box.x } });
const WAVY: readonly MoveId[] = ['j1', 'j2', 'j3', 'launch', 'sweep', 'dashJ', 'airJ', 'airJ2', 'neutralS', 'downS'];
const powered = (id: MoveId, m: MoveDef): MoveDef => {
  const grips = m.behaviors.map((b): Behavior => (b.type === 'commandGrab' && m.kind !== 'super' ? { ...b, range: Math.trunc((b.range * GRIP) / 100) } : b));
  if (!WAVY.includes(id)) return { ...m, behaviors: grips };
  const lazy = m.behaviors.some((b) => b.type === 'armor' || b.type === 'counter');
  return { ...m, hitboxes: m.hitboxes.map(wider), behaviors: lazy ? grips : [{ type: 'armor', from: 1, to: m.startup + m.active, hits: 1 }, ...grips] };
};
const strong: CharacterDef = {
  ...plain,
  moves: Object.fromEntries((Object.entries(plain.moves) as [MoveId, MoveDef][]).map(([id, m]) => [id, powered(id, m)])) as Record<MoveId, MoveDef>,
};
export const gigachad: CharacterDef = { ...plain, powered: strong };

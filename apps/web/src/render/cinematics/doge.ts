import type Phaser from 'phaser';
import fxSheet from '../../art/fx/sheet.json' with { type: 'json' };
import { skins } from '../../characters/skins.ts';
import { lookOf } from '../animation.ts';
import type { MakeCinematic } from './types.ts';

// Không import fighterView.ts: file đó đọc `skins` ngay lúc nạp, mà `skins` lại đang chờ file này.
const fxFrame = (name: string) => fxSheet.poses.indexOf(name);
const fxImage = (scene: Phaser.Scene) =>
  scene.add
    .image(0, 0, 'fx', 0)
    .setOrigin(fxSheet.cell.x / fxSheet.cell.w, fxSheet.cell.y / fxSheet.cell.h)
    .setScale(0.5);

// "BAY LÊN TRĂNG". Các mốc khớp với `hits` của super trong packages/sim/src/characters/doge.ts.
const LIFT = 28;
const CANDLES = [50, 66] as const;
const LAND = 104;
const PLANT = 126;
const CRASH = 140;
const FALL = 154;
const BOOM = 186;
const END = 204;
const W = 640;
const H = 360;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
/** 0..1 khi khung đi từ a tới b */
const span = (f: number, a: number, b: number) => clamp((f - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Graphics chỉ đọc x, y; nạp Phaser thật ở đây thì test chạy ngoài trình duyệt sẽ hỏng */
const vec = (x: number, y: number) => ({ x, y }) as Phaser.Math.Vector2;
const inCubic = (t: number) => t * t * t;
const outCubic = (t: number) => 1 - (1 - t) ** 3;
const inOut = (t: number) => t * t * (3 - 2 * t);
/** vọt quá đích một chút rồi lắng lại */
const outBack = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
/** số "ngẫu nhiên" cố định theo i, để tua lại vẫn y hệt */
const noise = (i: number) => {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
const mixColor = (a: number, b: number, t: number) =>
  [16, 8, 0].reduce((sum, k) => sum | (Math.round(lerp((a >> k) & 255, (b >> k) & 255, t)) << k), 0);

export const dogeCinematic: MakeCinematic = (scene, s, attacker) => {
  const foe = attacker === 0 ? 1 : 0;
  const foeSkin = skins[s.fighters[foe].char];
  const me = skins[s.fighters[attacker].char].art;
  const root = scene.add.container(0, 0).setDepth(40);
  const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => {
    root.add(o);
    return o;
  };
  const back = add(scene.add.graphics());
  const rocket = fxImage(scene);
  const actor = (key: string, art: typeof me) =>
    scene.add
      .image(0, 0, key)
      .setOrigin(art.cell.x / art.cell.w, art.cell.y / art.cell.h)
      .setScale(0.5);
  const dog = actor(lookOf(s, attacker), me);
  const guy = actor(lookOf(s, foe), foeSkin.art);
  const rope = scene.add.graphics();
  const ship = add(scene.add.container(0, 0, [rocket, guy, rope, dog]));
  const front = add(scene.add.graphics());
  const bits = Array.from({ length: 46 }, () => add(fxImage(scene)));
  const boom = add(fxImage(scene));
  const label = (size: number, color: string) =>
    add(
      scene.add
        .text(0, 0, '', {
          fontFamily: '"Comic Sans MS", cursive',
          fontSize: size,
          fontStyle: 'bold',
          color,
          stroke: '#241712',
          strokeThickness: 6,
          resolution: 2,
        })
        .setOrigin(0.5),
    );
  const big = label(40, '#ffffff');
  const side = [label(18, '#ff4fd8'), label(18, '#37e0ff'), label(18, '#fff04a')];
  const flash = add(scene.add.rectangle(W / 2, H / 2, W + 80, H + 80, 0xffffff));

  const pose = (name: string) => me.poses.indexOf(name);
  const foePose = (clip: 'grabbed' | 'hitstun' | 'falling' | 'ko') => foeSkin.art.actions[clip].poses[0]!;
  const put = (img: Phaser.GameObjects.Image, frame: number, x: number, y: number, angle = 0, size = 1, flip = 1) =>
    img
      .setVisible(true)
      .setFrame(frame, false, false)
      .setPosition(x, y)
      .setAngle(angle)
      .setScale(0.5 * size * flip, 0.5 * size);
  const words = (list: readonly (readonly [text: string, from: number, to: number, x: number, y: number])[], f: number) =>
    side.forEach((t, i) => {
      const w = list[i];
      const on = !!w && f >= w[1] && f < w[2];
      t.setVisible(on);
      if (!w || !on) return;
      const k = f - w[1];
      t.setText(w[0])
        .setPosition(w[3], w[4] - k * 0.35)
        .setAngle(Math.sin(f * 0.16 + i * 2) * 7)
        .setScale(outBack(clamp(k / 9)))
        .setAlpha(clamp((w[2] - f) / 6));
    });
  const shout = (text: string, f: number, from: number, to: number, x: number, y: number, color: string, size = 1) => {
    if (f < from || f >= to) return;
    big
      .setVisible(true)
      .setText(text)
      .setColor(color)
      .setPosition(x, y)
      .setScale(size * lerp(1.9, 1, outCubic(clamp((f - from) / 7))))
      .setAngle(Math.sin(f * 0.5) * 2 - 4)
      .setAlpha(clamp((to - f) / 5));
  };

  const sky = (top: number, bottom: number) => {
    for (let i = 0; i < 24; i++) back.fillStyle(mixColor(top, bottom, i / 23), 1).fillRect(-40, -40 + i * 18.6, W + 80, 19);
  };
  const stars = (dx: number, dy: number, alpha: number) => {
    for (let i = 0; i < 80; i++) {
      const near = 0.3 + noise(i) * 0.9;
      const wrap = (v: number, n: number) => ((v % n) + n) % n;
      const x = wrap(noise(i + 100) * 720 + dx * near, 720) - 40;
      const y = wrap(noise(i + 200) * 440 + dy * near, 440) - 40;
      back.fillStyle(i % 7 ? 0xffffff : 0xffe27a, alpha * near).fillCircle(x, y, 0.5 + near * 1.1);
    }
  };
  const clouds = (scroll: number, alpha: number) => {
    for (let i = 0; i < 7; i++) {
      const depth = 0.6 + (i % 3) * 0.5;
      const y = ((noise(i + 7) * 520 + scroll * depth) % 520) - 80;
      const x = noise(i + 40) * W;
      back.fillStyle(0xffffff, alpha * (0.4 + depth * 0.3));
      for (const [ox, oy, r] of [
        [-26, 4, 15],
        [0, -4, 22],
        [26, 4, 16],
      ] as const)
        back.fillCircle(x + ox * depth, y + oy * depth, r * depth);
    }
  };
  /** Nến giá: cao dần theo x; `crash` > 0 thì cây cuối cắm thẳng xuống. */
  const chartY = (x: number) => 300 - x * 0.52 - Math.sin(x * 0.045) * 16;
  const chart = (scroll: number, drop: number, shown: number) => {
    back.lineStyle(1, 0xffffff, 0.14);
    for (let i = 0; i < 9; i++) back.lineBetween(-40, i * 44, W + 40, i * 44);
    for (let i = 0; i < 14; i++) {
      const gx = i * 52 - (scroll % 52);
      back.lineBetween(gx, -40, gx, H + 40);
    }
    for (let i = 0; i < 46; i++) {
      const wx = i * 26;
      const x = wx - scroll;
      if (x < -40 || x > W + 40 || wx > shown) continue;
      const y = chartY(wx) + scroll * 0.52 + drop;
      const h = 26 + noise(i) * 26;
      const up = noise(i + 9) > 0.16;
      back
        .fillStyle(up ? 0x35d07f : 0xe0393e, 0.95)
        .fillRect(x - 8, y, 16, h)
        .fillRect(x - 1, y - 12, 2, h + 24);
    }
  };
  const moon = (cx: number, cy: number, r: number) => {
    back.fillStyle(0xfff6d8, 0.12).fillCircle(cx, cy, r * 1.04);
    back.fillStyle(0xf1ead6, 1).fillCircle(cx, cy, r);
    for (let i = 0; i < 16; i++) {
      const a = -Math.PI * (0.22 + 0.56 * noise(i + 60)); // chỉ chỏm trên của mặt trăng lọt vào màn hình
      const d = r * (0.84 + noise(i + 80) * 0.12);
      const q = r * (0.012 + noise(i + 90) * 0.022);
      back.fillStyle(0xcfc5ab, 1).fillEllipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, q * 2.4, q * 1.5);
      back.fillStyle(0xddd4bd, 1).fillEllipse(cx + Math.cos(a) * d + q * 0.2, cy + Math.sin(a) * d + q * 0.2, q * 1.9, q * 1.05);
    }
  };
  const earth = (cx: number, cy: number, r: number) => {
    back.fillStyle(0x8fd8ff, 0.25).fillCircle(cx, cy, r * 1.1);
    back.fillStyle(0x3d8fe0, 1).fillCircle(cx, cy, r);
    for (const [x, y, q] of [
      [-0.3, -0.35, 0.34],
      [0.32, -0.1, 0.28],
      [-0.08, 0.42, 0.3],
      [0.5, 0.42, 0.16],
    ] as const)
      back.fillStyle(0x5cc46a, 1).fillEllipse(cx + x * r, cy + y * r, q * r * 1.7, q * r * 1.1);
  };
  /** vệt gió quét qua màn hình; angle tính bằng radian */
  const wind = (f: number, angle: number, speed: number, color = 0xffffff, alpha = 0.55) => {
    for (let i = 0; i < 16; i++) {
      const along = ((noise(i + 300) * 900 + f * speed * (0.7 + noise(i) * 0.6)) % 900) - 450;
      const across = (noise(i + 330) - 0.5) * 760;
      const x = W / 2 + Math.cos(angle) * along - Math.sin(angle) * across;
      const y = H / 2 + Math.sin(angle) * along + Math.cos(angle) * across;
      const len = 26 + noise(i + 360) * 60;
      front
        .lineStyle(1.5 + noise(i + 5) * 1.5, color, alpha)
        .lineBetween(x, y, x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    }
  };
  /** Cả hai trên tên lửa. Gốc toạ độ của `ship` là đuôi tên lửa, mũi hướng lên. */
  const board = (f: number, dogPose: string, foeClip: 'grabbed' | 'hitstun') => {
    rocket
      .setVisible(true)
      .setFrame(fxFrame(`dogeRocket${(f >> 1) % 2 ? 1 : 2}`), false, false)
      .setPosition(0, 0)
      .setScale(0.86)
      .setAngle(0);
    const jig = Math.sin(f * 1.1) * 1.4;
    put(guy, foePose(foeClip), 6, -84 + jig, 6 + Math.sin(f * 0.8) * 4, 0.92, -1);
    put(dog, pose(dogPose), -34, -30 - jig, -8 + Math.sin(f * 0.6) * 4, 0.92);
    rope.clear().setVisible(true);
    for (const y of [-122, -110]) {
      rope.lineStyle(5, 0x241712, 1).lineBetween(-18, y + jig, 30, y + 5 + jig);
      rope.lineStyle(2.6, 0xe0393e, 1).lineBetween(-18, y + jig, 30, y + 5 + jig);
    }
  };
  const smoke = (from: number, f: number, x: number, y: number, n: number, spread: number) => {
    for (let i = 0; i < n; i++) {
      const t = clamp((f - from - i * 0.6) / 26);
      if (t <= 0 || t >= 1) continue;
      const a = -Math.PI * noise(i + 500);
      const d = outCubic(t) * spread * (0.4 + noise(i + 520));
      front
        .fillStyle(i % 3 ? 0xf4ecdf : 0xd9cdbd, 0.9 * (1 - t))
        .fillCircle(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.45, 10 + 18 * t);
    }
  };

  const ground = (f: number) => {
    // 1. đếm ngược trên bãi phóng rồi vọt lên
    const t = inCubic(span(f, LIFT, 44));
    sky(mixColor(0x6d6fae, 0x2b4fa0, t), mixColor(0xffc9a0, 0x9fd4ff, t));
    clouds(f * 0.6 + t * 420, 0.7);
    const y = 300 + t * 260;
    back.fillStyle(0xc79a86, 1).fillRect(-40, y, W + 80, 420);
    back.fillStyle(0x8f6a5c, 1).fillRect(-40, y, W + 80, 5);
    back.fillStyle(0x5a5666, 1).fillRect(236, y - 8, 168, 10);
    // tháp phóng bằng ghế nhựa chồng lên nhau
    for (let i = 0; i < 6; i++)
      back
        .fillStyle(i % 2 ? 0x3f7fd6 : 0xe0484a, 1)
        .fillRect(396 - i, y - 26 - i * 20, 34, 5)
        .fillRect(399, y - 24 - i * 20, 4, 18)
        .fillRect(422, y - 24 - i * 20, 4, 18);
    const rumble = span(f, 8, LIFT) * 2.6;
    ship
      .setPosition(320 + Math.sin(f * 2.6) * rumble, lerp(290, 210, t) + Math.cos(f * 3.1) * rumble)
      .setAngle(0)
      .setScale(lerp(1.5, 1.2, t));
    board(f, f < 14 ? 'astroCool' : 'astroRide', 'grabbed');
    smoke(12, f, 320, y - 4, 26, 190);
    if (f > LIFT) wind(f, Math.PI / 2, 26 * t, 0xffffff, 0.5 * t);
    if (f < 9) shout('3', f, 0, 9, 180, 150, '#ffe27a', 1.6);
    else if (f < 18) shout('2', f, 9, 18, 180, 150, '#ff9a3c', 1.7);
    else if (f < LIFT) shout('1', f, 18, LIFT, 180, 150, '#ff5a3c', 1.8);
    else shout('LIFTOFF!', f, LIFT, 45, 320, 90, '#ffffff');
    words([['such seatbelt', 6, 28, 480, 120]], f);
  };
  const stonks = (f: number) => {
    // 2. bay dọc theo biểu đồ xanh, mỗi mốc CANDLES húc vỡ một cây nến
    const t = span(f, 44, 86);
    const speed = 210 * t + 330 * inCubic(t);
    const night = inOut(span(f, 64, 86));
    sky(mixColor(0x173a5c, 0x0b0a24, night), mixColor(0x2f8f83, 0x1b1746, night));
    stars(-speed, speed * 0.6, night);
    chart(speed, night * 160, 2000);
    const wave = Math.sin(f * 0.24);
    ship
      .setPosition(lerp(150, 300, outCubic(span(f, 44, 62))) + night * 40, 262 - wave * 14 - night * 26)
      .setAngle(48 + Math.cos(f * 0.24) * 9)
      .setScale(1.2);
    board(f, (f >> 2) % 2 ? 'astroRide' : 'astroRide2', 'hitstun');
    wind(f, Math.PI * 0.84, 24, 0xd9ffe9, 0.5);
    CANDLES.forEach((at, c) => {
      const k = (f - at) / 16;
      if (k < 0 || k >= 1) return;
      for (let i = 0; i < 12; i++) {
        const a = noise(i + c * 30) * Math.PI * 2;
        const d = 20 + outCubic(k) * (50 + noise(i + 3) * 70);
        front
          .fillStyle(i % 3 ? 0x35d07f : 0xffffff, 1 - k)
          .fillRect(430 + Math.cos(a) * d, 150 + Math.sin(a) * d + k * k * 40, 9 * (1 - k) + 2, 16 * (1 - k) + 2);
      }
    });
    const gain = Math.round(lerp(1, 999, inCubic(t)));
    shout(`+${gain}%`, f, 45, 88, 500, 268, '#4dff9a', 1 + 0.35 * t);
    words(
      [
        ['very profit', 50, 74, 110, 140],
        ['much altitude', 62, 86, 150, 190],
        ['wow', 70, 86, 560, 110],
      ],
      f,
    );
  };
  const lunar = (f: number) => {
    // 3. đáp xuống mặt trăng, cắm cờ, rồi biểu đồ đỏ lòm
    const come = outCubic(span(f, 86, LAND));
    const red = inOut(span(f, CRASH, CRASH + 8));
    sky(mixColor(0x0b0a24, 0x3a0710, red), mixColor(0x1b1746, 0x7a1020, red));
    stars(-f * 0.5, 0, 1);
    earth(530, 84, 34);
    const surface = 262;
    moon(320, surface + lerp(900, 520, come), 520);
    rope.setVisible(false);
    rocket.setVisible(false);
    ship.setPosition(0, 0).setAngle(0).setScale(1);
    // đối thủ cắm đầu xuống trước, Doge đáp xuống sau, nhún nhảy theo trọng lực mặt trăng
    const drop = inCubic(span(f, 90, LAND));
    const stuck = f >= LAND;
    put(
      guy,
      foePose('ko'),
      lerp(470, 400, drop),
      lerp(-60, 214, drop) + (stuck ? Math.sin(f * 0.9) * Math.max(0, 8 - (f - LAND) * 0.4) : 0),
      stuck ? 84 : f * 24,
      1.15,
      -1,
    );
    const hop = f < 116 ? Math.abs(Math.sin(span(f, 92, 116) * Math.PI)) * 74 : 0;
    const dx = lerp(150, 268, inOut(span(f, 92, 116)));
    const planted = f >= PLANT;
    const panic = f >= CRASH;
    const name = panic ? ((f >> 1) % 2 ? 'panic1' : 'panic2') : planted ? 'astroCool' : f >= 116 ? 'astroUp' : 'astroRide2';
    const squash = planted && !panic ? 1 + 0.12 * Math.max(0, 1 - (f - PLANT) / 8) : 1;
    put(
      dog,
      pose(planted && f < PLANT + 5 ? 'astroPlant' : name),
      dx + (panic ? Math.sin(f * 2.2) * 3 : 0),
      surface - 4 - hop,
      0,
      1.25 * squash,
    );
    if (f >= 116) {
      // cán cờ hạ xuống rồi rung bần bật
      const fall = inCubic(span(f, 118, PLANT));
      const wobble = planted ? Math.sin(f * 1.6) * Math.max(0, 10 - (f - PLANT)) * 0.9 : 0;
      const px = 330;
      const py = lerp(140, surface + 6, fall);
      const tip = py - 128;
      front.lineStyle(7, 0x241712, 1).lineBetween(px, py, px + wobble, tip);
      front.lineStyle(3.4, 0xe9e4ff, 1).lineBetween(px, py, px + wobble, tip);
      const at = (u: number, v: number) => vec(px + wobble + u, tip + v + Math.sin(u * 0.09 - f * 0.35) * 4 * (u / 74));
      const edge = [
        ...Array.from({ length: 8 }, (_, i) => at(i * 11, 0)),
        ...Array.from({ length: 8 }, (_, i) => at(77 - i * 11, 46)),
      ];
      front.fillStyle(0xffd34d, 1).fillPoints(edge, true).lineStyle(3, 0x241712, 1).strokePoints(edge, true);
      const c = at(38, 27);
      front.fillStyle(0x241712, 1).fillEllipse(c.x, c.y + 3, 17, 13);
      for (const [ox, oy] of [
        [-11, -5],
        [-4, -11],
        [4, -11],
        [11, -5],
      ] as const)
        front.fillCircle(c.x + ox, c.y + oy, 3.4);
    }
    smoke(LAND, f, 400, surface + 4, 14, 120);
    smoke(PLANT, f, 330, surface + 4, 10, 90);
    if (!panic) {
      shout('CRASH!', f, LAND, LAND + 14, 470, 130, '#fff04a', 1.1);
      words(
        [
          ['one small boop', PLANT + 2, CRASH, 170, 150],
          ['such crater', 108, 124, 520, 200],
          ['wow', PLANT, CRASH, 460, 170],
        ],
        f,
      );
      return;
    }
    // bảng giá rơi tự do che nửa màn hình
    const u = span(f, CRASH, FALL);
    const pts = [
      [60, 70],
      [130, 52],
      [190, 74],
      [250, 38],
      [310, 60],
      [360, 26],
      [430, 330],
    ] as const;
    const shown = outCubic(u) * (pts.length - 1);
    const path = pts.flatMap(([x, y], i) => {
      if (i <= shown) return [vec(x, y)];
      if (i - shown >= 1) return [];
      const [ax, ay] = pts[i - 1]!;
      const k = 1 - (i - shown);
      return [vec(lerp(ax, x, k), lerp(ay, y, k))];
    });
    front.lineStyle(13, 0x241712, 1).strokePoints(path).lineStyle(7, 0xff3b3b, 1).strokePoints(path);
    words([], f);
    shout(`-${Math.round(99 * outCubic(clamp(u * 1.3)))}%`, f, CRASH, FALL + 1, 510, 160, '#ff4b4b', 1.5);
  };
  const plunge = (f: number) => {
    // 4. rơi về trái đất, càng lúc càng nhanh
    const t = span(f, FALL, BOOM);
    const near = inCubic(span(f, FALL, BOOM));
    const day = inOut(span(f, FALL + 8, BOOM - 6));
    sky(mixColor(0x3a0710, 0x4a86d8, day), mixColor(0x7a1020, 0xffb37a, day));
    stars(0, -t * 900, 1 - day);
    clouds(4000 - t * 2200, day * 0.8);
    earth(320, lerp(420, 640, near), lerp(70, 400, near));
    const x = lerp(230, 330, inOut(t)) + Math.sin(f * 1.9) * 4;
    ship
      .setPosition(x, lerp(40, 170, inOut(t)) + Math.cos(f * 2.3) * 4)
      .setAngle(168 + Math.sin(f * 0.5) * 12)
      .setScale(lerp(1, 1.35, t));
    board(f, (f >> 1) % 2 ? 'panic1' : 'panic2', 'hitstun');
    // mũi tên lửa cháy
    for (let i = 0; i < 18; i++) {
      const k = (f * 0.09 + noise(i)) % 1;
      front
        .fillStyle([0xff5a1f, 0xffb01f, 0xffe066][i % 3]!, (1 - k) * 0.85)
        .fillCircle(x + (noise(i + 70) - 0.5) * 80 * (1 - k * 0.5), lerp(250, 40, k), (1 - k) * 18 + 3);
    }
    wind(f, -Math.PI / 2, 40, 0xffe0c0, 0.6);
    words(
      [
        ['very gravity', FALL + 2, FALL + 22, 130, 130],
        ['no refund', FALL + 9, BOOM, 520, 120],
        ['MOMMYYY', FALL + 15, BOOM, 480, 250],
      ],
      f,
    );
  };
  const crater = (f: number) => {
    // 5. nổ tung ra toàn xu
    const k = f - BOOM;
    const t = clamp(k / (END - BOOM));
    sky(0x6d6fae, 0xffc9a0);
    back.fillStyle(0xc79a86, 1).fillRect(-40, 292, W + 80, 140);
    back.fillStyle(0x8f6a5c, 1).fillRect(-40, 292, W + 80, 5);
    back.fillStyle(0x4b3a3c, 1).fillEllipse(320, 304, 250, 34);
    back.lineStyle(4, 0x4b3a3c, 1);
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * Math.PI;
      back.lineBetween(
        320 + Math.cos(a) * 120,
        304 + Math.sin(a) * 14,
        320 + Math.cos(a) * 230 * outCubic(t),
        304 + Math.sin(a) * 60 * outCubic(t),
      );
    }
    ship.setPosition(0, 0).setAngle(0).setScale(1);
    rocket.setVisible(false);
    rope.setVisible(false);
    const up = Math.sin(Math.min(1, t * 1.1) * Math.PI);
    put(guy, foePose('falling'), 390 + t * 60, 290 - up * 120, f * 19, 1.2, -1);
    put(dog, pose(t < 0.6 ? 'panic1' : 'astroCool'), 262 - t * 24, 298 - up * 70, t < 0.6 ? -f * 15 : 0, 1.2);
    for (let i = 0; i < 3; i++) {
      const r = outCubic(clamp((k - i * 2) / 14)) * (190 + i * 70);
      front.lineStyle(10 * (1 - t) + 1, [0xffffff, 0xffe066, 0xff8a1f][i]!, 1 - t).strokeEllipse(320, 292, r * 2, r);
    }
    smoke(BOOM, f, 320, 296, 26, 300);
    boom
      .setVisible(true)
      .setFrame(fxFrame('dogeHit2'), false, false)
      .setPosition(320, 262)
      .setScale(lerp(1, 6, outCubic(clamp(k / 7))))
      .setAngle(k * 5)
      .setAlpha(clamp(1 - k / 9));
    bits.forEach((c, i) => {
      const a = -Math.PI * (0.08 + 0.84 * noise(i + 700));
      const v = 9 + noise(i + 720) * 13;
      const x = 320 + Math.cos(a) * v * k * 1.5;
      const y = 280 + Math.sin(a) * v * k + 0.42 * k * k;
      c.setVisible(k > 0)
        .setFrame(fxFrame(`dogeCoin${((i + (k >> 1)) % 4) + 1}`), false, false)
        .setPosition(x, y)
        .setScale(0.5 + noise(i + 740) * 0.7)
        .setAngle(k * (i % 2 ? 9 : -9));
    });
    words([], f);
    shout('KABOOM!!!', f, BOOM, END + 1, 320, 120, '#ffe27a', 1.5);
  };

  return {
    fullScreen: true,
    grey: false,
    update(_s, frame) {
      back.clear();
      front.clear();
      big.setVisible(false);
      boom.setVisible(false);
      for (const b of bits) b.setVisible(false);
      const f = Math.min(frame, END);
      if (f < 44) ground(f);
      else if (f < 86) stonks(f);
      else if (f < FALL) lunar(f);
      else if (f < BOOM) plunge(f);
      else crater(f);
      // rung tắt dần sau mỗi cú, tính theo khung nên tua lại vẫn y hệt
      const kick = (
        [
          [LIFT, 9],
          [CANDLES[0], 7],
          [CANDLES[1], 7],
          [LAND, 13],
          [PLANT, 8],
          [BOOM, 20],
        ] as const
      ).reduce(
        (sum, [at, power]) => (f >= at && f < at + 14 ? sum + power * (1 - (f - at) / 14) : sum),
        f > FALL && f < BOOM ? 3 * span(f, FALL, BOOM) : 0,
      );
      root.setPosition(Math.sin(f * 2.7) * kick, Math.cos(f * 3.5) * kick * 0.8);
      const blink = [
        [0, 5],
        [44, 4],
        [86, 5],
        [CRASH, 3],
        [FALL, 5],
        [BOOM, 8],
      ].reduce((a, [at, n]) => (f >= at! && f < at! + n! ? Math.max(a, 1 - (f - at!) / n!) : a), 0);
      flash.setVisible(blink > 0).setAlpha(blink);
    },
    destroy: () => root.destroy(true),
  };
};

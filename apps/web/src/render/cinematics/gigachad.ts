import type { CharacterId, GameState, PlayerIndex } from '@meme/sim';
import { source as chad, tween } from '../../../../../tools/art/gigachad.ts';
import { source as doge } from '../../../../../tools/art/doge.ts';
import { mix } from '../../../../../tools/art/rig.ts';
import type { Pose } from '../../../../../tools/art/rig.ts';
import type { ActionClip } from '../animation.ts';
import { drawPuppet } from './gigachadPuppet.ts';
import type { Puppet } from './gigachadPuppet.ts';
import type { MakeCinematic } from './types.ts';

/** Các mốc phải khớp với `hits` của `super` trong packages/sim/src/characters/gigachad.ts. */
export const BEATS = [48, 72, 96, 120] as const;
export const QUIET = 144;
export const FLICK = 174;
export const SPLAT = 186;
const BEAT = 24,
  W = 640,
  H = 360,
  FLOOR = 318;
const CAPTIONS: readonly (readonly [fan: string, enjoyer: string])[] = [
  ['đi tập 6 buổi / tuần', 'tạ tự tới nhà xin nâng'],
  ['gồng để chụp hình', 'máy ảnh tự gồng'],
  ['bấm nát bàn phím', 'đứng yên cũng trúng'],
  ['tìm cách thoát combo', 'không biết thoát là gì'],
];
type Ctx = CanvasRenderingContext2D;

const clamp = (t: number) => Math.max(0, Math.min(1, t));
const span = (f: number, a: number, b: number) => clamp((f - a) / (b - a));
const smooth = (t: number) => t * t * (3 - 2 * t);
const out = (t: number) => 1 - (1 - t) ** 3;
/** vọt quá đà rồi mới dừng */
const back = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const decay = (t: number, k: number) => (t < 0 ? 0 : Math.exp(-t / k));

// ---- dáng ----
const P = chad.poses as Readonly<Record<string, Pose>>;
const base = P['idle1']!;
const noArms: Pose = { armF: { to: [-29, -18], hide: true }, armB: { to: [30, -19], hide: true } };
const wide: Pose = { legF: { to: [-16, -4] }, legB: { to: [15, -4] } };
/** ngực to ra mà đầu vẫn giữ cỡ */
const chest = (x: number, y: number): Pose => ({ torso: { scale: [x, y] }, head: { scale: [1 / x, 1 / y] } });
const pose = (...p: Pose[]): Pose => mix(base, wide, ...p);
/** bốn dáng thi thể hình, mỗi nhịp trống một dáng */
const SHOW: readonly Pose[] = [
  pose(chest(1.12, 1.06), noArms, { gunF: { art: 'pump' }, gunB: { art: 'pump' }, head: { art: 'grin' } }),
  pose(chest(1.18, 1.1), {
    armB: { to: [30, -19], hide: true },
    gunB: { art: 'pump', scale: 1.15, z: 32 },
    armF: { to: [14, -34], bend: -1, z: 34 },
    torso: { rot: -10 },
    head: { rot: 18, art: 'arch' },
  }),
  pose(chest(1.42, 1.16), {
    armF: { to: [-20, -22], bend: -1 },
    armB: { to: [21, -22], bend: 1, z: 19 },
    head: { art: 'closed', rot: -6 },
  }),
  pose(chest(1.24, 1.04), noArms, {
    hips: { move: [0, 3] },
    gunF: { art: 'pump', rot: 8, scale: [1.12, -1.12], move: [-1, 2], z: 34 },
    gunB: { art: 'pump', rot: -8, scale: [1.12, -1.12], move: [1, 2], z: 33 },
    head: { art: 'glow', move: [0, 3] },
  }),
];
const coil = (p: Pose): Pose =>
  mix(tween(p, P['crouch']!, 0.45), { neck: { hide: false }, head: { art: 'closed' }, hips: { move: [0, 6] } });
const BACK = mix(base, { head: { art: 'back' }, armF: { to: [-31, -20] }, armB: { to: [32, -21] } });
const RELAX = mix(base, { head: { art: 'smirk' }, armF: { to: [-31, -20] }, armB: { to: [32, -21] } });
const AIM = pose({ armB: { to: [54, -64], art: 'fist', z: 40 }, torso: { rot: 4 }, head: { rot: -4, art: 'smirk' } });
const FLICKED = pose({
  armB: { to: [62, -68], art: 'point', rot: 14, z: 40, size: 1.15 },
  torso: { rot: 9 },
  head: { rot: -9, art: 'closed' },
});
const COOL = P['shade1']!;

/** dáng ở khung f của đoạn gồng: co người trước nhịp, bung quá đà đúng nhịp, rồi nhún theo nhạc */
function showPose(f: number): Pose {
  const i = Math.max(0, Math.min(3, Math.trunc((f - BEATS[0]) / BEAT))),
    t = f - BEATS[i]!,
    now = SHOW[i]!;
  if (t > BEAT - 7 && i < 3) return tween(now, coil(i === 2 ? now : SHOW[i + 1]!), smooth(span(t, BEAT - 7, BEAT - 1)));
  const settled = tween(coil(now), now, 0.55 + 0.45 * back(span(t, 0, 7))),
    pump = 1 + 0.025 * Math.sin((t / BEAT) * Math.PI * 4);
  return mix(settled, { root: { scale: [1 / pump, pump] } });
}

// ---- nền ----
function rays(c: Ctx, x: number, y: number, turn: number, dark: string, light: string): void {
  c.fillStyle = dark;
  c.fillRect(0, 0, W, H);
  c.fillStyle = light;
  c.beginPath();
  for (let i = 0; i < 14; i++) {
    const a = turn + (i * Math.PI) / 7;
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a) * 800, y + Math.sin(a) * 800);
    c.lineTo(x + Math.cos(a + 0.2) * 800, y + Math.sin(a + 0.2) * 800);
  }
  c.fill();
}
/** cột nhạc phonk dọc đáy màn hình, giật theo nhịp */
function equalizer(c: Ctx, f: number, power: number, color: string): void {
  c.fillStyle = color;
  const hit = decay((f - BEATS[0] + BEAT * 10) % BEAT, 7);
  for (let i = 0; i < 32; i++) {
    const wave = 0.5 + 0.5 * Math.sin(i * 1.9 + f * 0.23) * Math.cos(i * 0.7 - f * 0.17);
    const h = 8 + (22 + 92 * hit) * wave * power;
    for (let y = 0; y < h; y += 9) c.fillRect(i * 20 + 2, H - y - 7, 16, 7);
  }
}
function floor(c: Ctx, dark: string): void {
  const g = c.createLinearGradient(0, FLOOR - 14, 0, H);
  g.addColorStop(0, `${dark}00`);
  g.addColorStop(0.5, dark);
  c.fillStyle = g;
  c.fillRect(0, FLOOR - 14, W, H);
}
function text(
  c: Ctx,
  s: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  edge = '#000000',
  align: CanvasTextAlign = 'center',
) {
  c.font = `italic 900 ${size}px "Arial Black", Impact, sans-serif`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = Math.max(3, size * 0.2);
  c.strokeStyle = edge;
  c.strokeText(s, x, y);
  c.fillStyle = fill;
  c.fillText(s, x, y);
}
function gleam(c: Ctx, x: number, y: number, r: number, turn = 0): void {
  if (r <= 0) return;
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.moveTo(0, -r);
  for (const [px, py] of [
    [r, 0],
    [0, r],
    [-r, 0],
    [0, -r],
  ] as const)
    c.quadraticCurveTo(0, 0, px, py);
  c.fill();
  c.restore();
}
function letterbox(c: Ctx, k: number): void {
  c.fillStyle = '#000000';
  c.fillRect(0, 0, W, 34 * k);
  c.fillRect(0, H - 34 * k, W, 34 * k + 1);
}
/** phóng to quanh điểm (x, y), đưa điểm đó về (tx, ty) */
function camera(c: Ctx, zoom: number, x: number, y: number, tx: number, ty: number): void {
  c.translate(tx, ty);
  c.scale(zoom, zoom);
  c.translate(-x, -y);
}
const crackLines = Array.from({ length: 13 }, (_, i) => {
  const a = (i / 13) * Math.PI * 2 + Math.sin(i * 7.3) * 0.2;
  return Array.from({ length: 6 }, (_, k) => {
    const r = 24 + k * (48 + 14 * Math.sin(i * 3.1 + k)),
      b = a + 0.12 * Math.sin(i * 5.7 + k * 2.3);
    return [Math.cos(b) * r, Math.sin(b) * r] as const;
  });
});
/** kính màn hình nứt ra từ (x, y) */
function glass(c: Ctx, x: number, y: number, k: number): void {
  c.save();
  c.translate(x, y);
  c.lineJoin = 'round';
  for (const [w, color] of [
    [5, '#15161b'],
    [2.2, '#ffffff'],
  ] as const) {
    c.lineWidth = w;
    c.strokeStyle = color;
    c.beginPath();
    for (const l of crackLines) {
      const n = Math.max(2, Math.ceil(l.length * k));
      l.slice(0, n).forEach(([px, py], j) => (j ? c.lineTo(px, py) : c.moveTo(px, py)));
    }
    for (const ring of [1, 3])
      if (k * 6 > ring)
        crackLines.forEach((l, i) => {
          if (i % 4 === 3) return;
          const next = crackLines[(i + 1) % crackLines.length]!;
          c.moveTo(...l[ring]!);
          c.lineTo(...next[ring]!);
        });
    c.stroke();
  }
  c.restore();
}

export const gigachadCinematic: MakeCinematic = (scene, start, attacker) => {
  const foe: PlayerIndex = attacker === 0 ? 1 : 0,
    sources = { doge, gigachad: chad },
    mirror = start.fighters[0].char === start.fighters[1].char;
  const puppet = (id: CharacterId, i: PlayerIndex): Puppet => ({
    rig: sources[id].rig,
    colors: i === 1 && mirror ? sources[id].p2 : {},
  });
  const me = puppet(start.fighters[attacker].char, attacker),
    victimId = start.fighters[foe].char,
    them = puppet(victimId, foe);
  /** dáng đầu tiên của một động tác, tra theo clip nên nhân vật kia vẽ lại dáng nào cũng được */
  const act = (a: ActionClip, n = 0): Pose => {
    const clip = sources[victimId].actions[a],
      names = 'poses' in clip ? clip.poses : clip;
    return sources[victimId].poses[names[n % names.length]!]!;
  };
  const hurt = act('hitstun'),
    dizzy = act('dizzy'),
    dizzy2 = act('dizzy', 1),
    flying = act('falling');
  const side = start.fighters[attacker].facing; // nạn nhân đứng bên nào thì trong cảnh cũng bên đó
  const at = (x: number) => W / 2 + (x - W / 2) * side;

  const key = 'gigachad-cinematic';
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, W * 2, H * 2)!,
    c = tex.context;
  const img = scene.add
    .image(W / 2, H / 2, key)
    .setScale(0.51)
    .setDepth(40);
  let drawn = -1;

  /** 0–48: quay lưng, từ từ quay lại, rồi máy quay lao vào quai hàm */
  function entrance(f: number): void {
    const turn = smooth(span(f, 8, 30)),
      push = smooth(span(f, 28, 42));
    c.fillStyle = '#050507';
    c.fillRect(0, 0, W, H);
    c.save();
    camera(
      c,
      lerp(1.5 + f * 0.004, 4.2, push),
      lerp(320, 332, push),
      lerp(FLOOR - 74, FLOOR - 150, push),
      W / 2,
      lerp(200, 190, push),
    );
    const cone = c.createRadialGradient(320, 200, 10, 320, 200, 230);
    cone.addColorStop(0, '#ffffff');
    cone.addColorStop(0.45, '#a9adb8');
    cone.addColorStop(1, '#05050700');
    c.globalAlpha = smooth(span(f, 0, 14));
    c.fillStyle = cone;
    c.beginPath();
    c.moveTo(300, -120);
    c.lineTo(340, -120);
    c.lineTo(450, FLOOR);
    c.lineTo(190, FLOOR);
    c.fill();
    c.globalAlpha = 1;
    // bụi bay trong luồng sáng
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 24; i++) {
      const y = FLOOR - ((i * 47 + f * (0.6 + (i % 5) * 0.25)) % 260);
      c.globalAlpha = 0.5;
      c.fillRect(250 + ((i * 61) % 140) + Math.sin(f / 9 + i) * 4, y, 1.4, 1.4);
    }
    c.globalAlpha = 1;
    const spin = Math.cos(turn * Math.PI), // 1 = lưng, -1 = mặt
      breathe = 1 + 0.012 * Math.sin(f / 5);
    const front = mix(RELAX, { head: { rot: lerp(14, -3, span(f, 20, 40)), art: f > 34 ? 'arch' : 'smirk' } });
    drawPuppet(c, me, mix(spin > 0 ? BACK : front, { torso: { scale: [breathe, breathe] } }), {
      x: 320,
      y: FLOOR,
      scale: 2.2,
      flip: side,
      squash: Math.max(0.2, Math.abs(spin)),
    });
    c.restore();
    // ánh kim chạy dọc quai hàm
    const g = span(f, 36, 47);
    if (g > 0 && g < 1) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      gleam(c, at(lerp(276, 420, smooth(g))), lerp(300, 236, smooth(g)), 90 * Math.sin(g * Math.PI), g * 1.4);
      c.restore();
    }
    letterbox(c, out(span(f, 0, 10)));
    const title = 'GIGACHAD MODE'.slice(0, Math.ceil(13 * span(f, 6, 26)));
    if (title && f < 44) text(c, title, W / 2, H - 58, 30, '#ffffff');
  }

  /** 48–144: bốn dáng gồng, mỗi nhịp một sóng chấn động */
  function show(f: number): void {
    const i = Math.max(0, Math.min(3, Math.trunc((f - BEATS[0]) / BEAT))),
      t = f - BEATS[i]!,
      kick = decay(t, 5),
      light = i % 2 === 1; // nền đảo đen trắng theo nhịp
    const shake = kick * 7;
    c.save();
    camera(c, 1 + 0.2 * kick + t * 0.0016, at(270), 170, at(270) + Math.sin(f * 2.7) * shake, 170 + Math.cos(f * 3.3) * shake);
    c.rotate((light ? 1 : -1) * 0.02 * kick);
    rays(c, at(230), 170, f * 0.012 * (light ? -1 : 1), light ? '#d9dbe0' : '#0b0b0f', light ? '#ffffff' : '#26272e');
    equalizer(c, f, 1, light ? '#8b8e98' : '#5a5d68');
    floor(c, light ? '#9a9da6' : '#000000');
    // vòng sóng từ bắp tay ra tới nạn nhân
    for (const [late, w] of [
      [0, 14],
      [3, 8],
      [6, 4],
    ] as const) {
      const r = out(span(t - late, 0, 13));
      if (r <= 0 || r >= 1) continue;
      c.globalAlpha = 1 - r;
      c.lineWidth = w;
      c.strokeStyle = light ? '#15161b' : '#ffffff';
      c.beginPath();
      c.ellipse(at(230), 190, 40 + 420 * r, 30 + 240 * r, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.globalAlpha = 1;
    // nạn nhân: mỗi nhịp bật ra, xoay một vòng nhỏ rồi loạng choạng bò lại
    const reel = Math.sin(clamp(t / 16) * Math.PI),
      hitPose = t < 12 ? hurt : tween(dizzy, dizzy2, 0.5 + 0.5 * Math.sin(f / 4));
    drawPuppet(c, them, hitPose, {
      x: at(494 + 46 * reel + (t < 6 ? Math.sin(f * 4) * 5 : 0)),
      y: FLOOR - 58 * reel,
      scale: 1.7,
      flip: side === 1 ? -1 : 1,
      angle: -34 * reel * (i % 2 ? 1 : -1) + Math.sin(f / 5) * 4,
    });
    const stomp = t < 3 ? -6 * (3 - t) : 0;
    drawPuppet(c, me, showPose(f), { x: at(230), y: FLOOR + stomp, scale: 2.35 + 0.12 * kick, flip: side });
    if (t < 12) gleam(c, at(230 + [58, 92, -70, 0][i]!), [150, 170, 190, 128][i]!, 46 * Math.sin((t / 12) * Math.PI), t * 0.1);
    c.restore();
    if (t < 2) {
      c.fillStyle = light ? '#000000' : '#ffffff';
      c.globalAlpha = 0.75 - t * 0.35;
      c.fillRect(0, 0, W, H);
      c.globalAlpha = 1;
    }
    letterbox(c, 1);
    const [fan, enjoyer] = CAPTIONS[i]!,
      drop = back(span(t, 0, 8)),
      rise = back(span(t, 5, 13));
    text(c, 'FAN', lerp(-80, 48, drop), 58, 15, '#b9bcc6');
    text(c, fan, lerp(-240, 78, drop), 58, 19, '#e4e6ea', '#000000', 'left');
    text(c, 'ENJOYER', lerp(W + 90, 76, rise), H - 56, 15, '#ffffff');
    text(c, enjoyer, lerp(W + 130, 132, rise), H - 56, 25, '#ffffff', '#000000', 'left');
  }

  /** 144–174: tắt nhạc. Một chữ. Rồi giơ một ngón tay. */
  function quiet(f: number): void {
    c.fillStyle = '#000000';
    c.fillRect(0, 0, W, H);
    if (f < 160) {
      const k = span(f, QUIET, 160);
      c.save();
      camera(c, 3.3 + k * 0.5, 0, FLOOR - 166, at(200), 190);
      drawPuppet(c, me, mix(RELAX, { head: { art: f < 151 ? 'closed' : 'arch', rot: lerp(8, -4, smooth(k)) } }), {
        x: 0,
        y: FLOOR,
        scale: 2.2,
        flip: side,
      });
      c.restore();
      const yes = f - 149;
      if (yes >= 0) text(c, 'YES.', at(478), 180, 78 * (1 + 0.5 * decay(yes, 2)) + yes * 0.5, '#ffffff');
      return;
    }
    const t = f - 160,
      lift = back(span(t, 0, 7)),
      load = smooth(span(t, 7, 14));
    rays(c, at(400), 150, f * 0.004, '#050507', `rgba(255,255,255,${0.05 + load * 0.12})`);
    floor(c, '#000000');
    c.save();
    camera(c, 1 + load * 0.16, at(400), 170, at(400), 170);
    drawPuppet(c, them, tween(dizzy, dizzy2, 0.5 + 0.5 * Math.sin(f / 2)), {
      x: at(424) + Math.sin(f * 3.1) * 2 * load,
      y: FLOOR,
      scale: 1.9,
      flip: side === 1 ? -1 : 1,
    });
    const pull = tween(RELAX, AIM, lift);
    drawPuppet(
      c,
      me,
      mix(pull, { armB: { ...pull['armB'], to: [lerp(pull['armB']!.to![0], 48, load), pull['armB']!.to![1]] } }),
      {
        x: at(236),
        y: FLOOR,
        scale: 2.3,
        flip: side,
      },
    );
    gleam(c, at(236 + 2.3 * 62), FLOOR - 2.3 * 66, 34 * load, f * 0.2);
    c.restore();
  }

  /** 174–204: búng. Nạn nhân bay ra khỏi màn hình, dính vào kính rồi tuột xuống. */
  function flick(f: number): void {
    const t = f - FLICK,
      fly = span(f, FLICK, SPLAT),
      stuck = f - SPLAT,
      quake = 9 * decay(stuck, 4) + 6 * decay(t, 3);
    c.save();
    c.translate(Math.sin(f * 2.9) * quake, Math.cos(f * 3.7) * quake);
    rays(c, at(400), 170, f * 0.03, '#ff4fa3', '#ffd23f');
    equalizer(c, f, 0.6, '#b14bff');
    // người búng: đeo kính, quay đi, không thèm nhìn
    drawPuppet(c, me, t < 12 ? tween(AIM, FLICKED, back(span(t, 0, 4))) : COOL, {
      x: at(236 - out(span(t, 12, 28)) * 30),
      y: FLOOR,
      scale: 2.3,
      flip: side,
    });
    for (let r = 0; r < 3; r++) {
      const k = out(span(t - r * 2, 0, 12));
      if (k <= 0 || k >= 1) continue;
      c.globalAlpha = 1 - k;
      c.lineWidth = 12 - r * 3;
      c.strokeStyle = '#ffffff';
      c.beginPath();
      c.arc(at(400), 160, 20 + 380 * k, 0, Math.PI * 2);
      c.stroke();
    }
    c.globalAlpha = 1;
    const near = fly * fly,
      slide = stuck > 5 ? 150 * span(stuck, 5, 19) ** 2 : 0,
      size = stuck < 0 ? lerp(1.9, 5, near) : 5 + 0.5 * decay(stuck, 2);
    if (stuck >= 0) glass(c, at(414), 178, out(span(stuck, 0, 5)));
    drawPuppet(
      c,
      them,
      stuck < 0 ? flying : mix(hurt, { root: { scale: [1 + 0.18 * decay(stuck, 4), 1 - 0.14 * decay(stuck, 4)] } }),
      {
        x: at(lerp(424, 414, near)),
        y: lerp(FLOOR, 180 + 45 * 5, near) + slide,
        scale: size,
        flip: side === 1 ? -1 : 1,
        angle: stuck < 0 ? 720 * fly * side : -8 * side,
      },
    );
    if (stuck >= 0) {
      c.globalAlpha = 0.4;
      glass(c, at(414), 178, out(span(stuck, 0, 5)));
      c.globalAlpha = 1;
      text(c, 'BÚNG NHẸ THÔI MÀ', W / 2, lerp(H + 40, 300, back(span(stuck, 1, 8))), 30, '#ffffff');
    }
    c.restore();
    if (t < 3 || (stuck >= 0 && stuck < 2)) {
      c.fillStyle = '#ffffff';
      c.globalAlpha = t < 3 ? 0.95 - t * 0.3 : 0.6;
      c.fillRect(0, 0, W, H);
      c.globalAlpha = 1;
    }
  }

  return {
    fullScreen: true,
    get grey() {
      return drawn < FLICK; // màu trở lại đúng cú búng
    },
    update(_s: Readonly<GameState>, frame: number) {
      if (frame === drawn) return;
      drawn = frame;
      c.setTransform(2, 0, 0, 2, 0, 0);
      c.globalAlpha = 1;
      c.clearRect(0, 0, W, H);
      if (frame < BEATS[0]) entrance(frame);
      else if (frame < QUIET) show(frame);
      else if (frame < FLICK) quiet(frame);
      else flick(frame);
      tex.refresh();
    },
    destroy() {
      img.destroy();
      scene.textures.remove(key);
    },
  };
};

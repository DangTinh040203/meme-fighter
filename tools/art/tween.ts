/** Tự vẽ các dáng nằm giữa hai dáng chính, rồi trải mỗi đoạn thành đúng một ô hình cho mỗi khung của sim. */
import { KNOCKDOWN_FRAMES, PREJUMP_FRAMES } from '@meme/sim';
import type { CharacterDef, MoveDef, MoveId } from '@meme/sim';
import type { ActionClip, Victim } from '../../apps/web/src/render/animation.ts';
import type { LimbPose, PartPose, Pose, Rig, Vec } from './rig.ts';
import type { CharacterSource, ClipSource, MoveSource, Poses } from './sheet.ts';

type Any = PartPose & LimbPose;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const vec = (a: Vec, b: Vec, t: number): Vec => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const both = (s: PartPose['scale'] = 1): Vec => (typeof s === 'number' ? [s, s] : s);
const hidden = (rig: Rig, k: string, q: Any | undefined) => q?.hide ?? (!!rig.parts[k]?.hidden && !q);
const torso = (rig: Rig, p: Pose) => p.body?.art ?? Object.keys(rig.parts.body?.art ?? {})[0];
/** `bat_2`, `bat_3`: hai khung liền nhau của cùng một động tác vẽ sẵn */
const kin = (rig: Rig, a: Pose, b: Pose) => { const f = (p: Pose) => /^(.+)_\d+$/.exec(torso(rig, p) ?? '')?.[1]; return f(a) !== undefined && f(a) === f(b); };
const flips = (a: Pose, b: Pose) => both(a.root?.scale)[0] * both(b.root?.scale)[0] < 0;

/** Dáng ở `t` giữa a (0) và b (1); t > 1 là vung quá đà. Số thì nội suy; mặt, thứ tự lớp, khớp gập thì đổi ở giữa đường. */
export function between(rig: Rig, a: Pose, b: Pose, t: number): Pose {
  if (flips(a, b)) { // quay lưng: chỉ bóp nhẹ (bóp mạnh thì người dẹt như que), qua giữa đường thì thay bằng dáng kia
    const p = t < 0.5 ? a : b, [x, y] = both(p.root?.scale);
    return { ...p, root: { ...p.root, scale: [x * Math.max(0.8, Math.abs(Math.cos(Math.PI * t))), y] } };
  }
  if (torso(rig, a) !== torso(rig, b)) { // hai kiểu thân khác nhau (đứng, bốn chân, ngồi): trộn khớp sẽ rời đầu, lệch vai, nên đổi hẳn dáng ở giữa đường
    const p = t < 0.5 ? a : b, r = a.root ?? {}, s = b.root ?? {}, z = vec(both(r.scale), both(s.scale), t);
    const k = rig.picture && !kin(rig, a, b) ? Math.sin(Math.PI * t) : 0; // ảnh không trộn được: giãn ngang một chút lúc đổi tấm, mắt sẽ thấy là vung nhanh chứ không phải nhảy hình; khung vẽ sẵn liền nhau thì không cần
    return { ...p, root: { move: vec(r.move ?? [0, 0], s.move ?? [0, 0], t), rot: lerp(r.rot ?? 0, s.rot ?? 0, t), scale: [z[0] * (1 + 0.09 * k), z[1] * (1 - 0.06 * k)] } };
  }
  const out: Record<string, Any> = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const p: Any = a[k] ?? {}, q: Any = b[k] ?? {}, near = t < 0.5 ? p : q, offA = hidden(rig, k, a[k]), offB = hidden(rig, k, b[k]);
    const pick = { ...(near.art !== undefined && { art: near.art }), ...(near.z !== undefined && { z: near.z }) };
    if (offA && offB) { out[k] = { ...near, hide: true }; continue; }
    if (offA !== offB) {
      const seen = offA ? q : p, w = offA ? t : 1 - t, prop = !!rig.parts[k]?.hidden;
      // đồ cầm tay phình ra từ chỗ của nó; vệt gió, tia loé chỉ có ở đúng dáng chính; phần thân thì đổi ở giữa đường
      if (prop ? !seen.move || w < 0.35 : offA ? t < 0.5 : t >= 0.5) out[k] = { ...seen, hide: true };
      else { const s = both(seen.scale), z = prop ? 0.4 + 0.6 * Math.min(1, (w - 0.35) / 0.65) : 1; out[k] = prop ? { ...seen, scale: [s[0] * z, s[1] * z] } : seen; }
      continue;
    }
    if (rig.limbs[k]) {
      if (!p.to || !q.to) throw new Error(`pose thiếu đích cho "${k}"`);
      out[k] = { ...pick, ...(near.bend !== undefined && { bend: near.bend }), to: vec(p.to, q.to, t), rot: lerp(p.rot ?? 0, q.rot ?? 0, t), size: lerp(p.size ?? 1, q.size ?? 1, t) };
    } else out[k] = { ...pick, move: vec(p.move ?? [0, 0], q.move ?? [0, 0], t), rot: lerp(p.rot ?? 0, q.rot ?? 0, t), scale: vec(both(p.scale), both(q.scale), t) };
  }
  return out;
}
/** Chỗ dịch xa nhất giữa hai dáng, px logic: xa thì cần nhiều hình xen giữa hơn. */
export function distance(a: Pose, b: Pose): number {
  if (flips(a, b)) return 30;
  let far = a.body?.art !== b.body?.art ? 24 : 0;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const p: Any = a[k] ?? {}, q: Any = b[k] ?? {}, m = p.move ?? [0, 0], n = q.move ?? [0, 0], s = both(p.scale), z = both(q.scale), arm = k === 'root' ? 0.9 : 0.4;
    if (p.to && q.to) far = Math.max(far, Math.hypot(p.to[0] - q.to[0], p.to[1] - q.to[1]));
    far = Math.max(far, Math.hypot(m[0] - n[0], m[1] - n[1]) + Math.abs((p.rot ?? 0) - (q.rot ?? 0)) * arm * (p.to ? 0.3 : 1) + Math.hypot(s[0] - z[0], s[1] - z[1]) * 30);
  }
  return far;
}

/** Clip với tên dáng thay cho chỉ số ô ảnh. */
export interface NamedClip { poses: readonly string[]; each?: number; out?: readonly string[] }
export interface NamedMove { startup: NamedClip; active: NamedClip; recovery: NamedClip; hold?: NamedClip; charging?: NamedClip; victim?: readonly Victim[]; hit?: NamedClip }
export interface Tweened { poses: Poses; actions: Record<ActionClip, NamedClip>; moves: Record<MoveId, NamedMove> }

const slowIn = (t: number) => t * t, slowOut = (t: number) => 1 - (1 - t) ** 3, smooth = (t: number) => t * t * (3 - 2 * t), wave = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
const list = (c: ClipSource) => ('poses' in c ? c.poses : c), round = (v: number) => Math.round(v * 10) / 10;
/** đòn này thường nối từ dáng ra đòn của đòn nào */
const AFTER: Partial<Record<MoveId, MoveId>> = { j2: 'j1', j3: 'j2', j4: 'j3', j5: 'j4', airJ2: 'airJ' };

/** `px`: cứ dịch chừng này px thì có một hình xen giữa. Số càng lớn thì càng ít hình. */
export function tween(src: Omit<CharacterSource, 'p2' | 'portrait'>, def: CharacterDef, px: number): Tweened {
  const poses: Record<string, Pose> = { ...src.poses };
  const key = (k: string) => { const p = src.poses[k]; if (!p) throw new Error(`chưa vẽ pose "${k}"`); return p; };
  /** Tên dáng ở `t` giữa a và b, tự đăng ký hình. t được làm tròn theo số hình xen giữa, nên lượt đi và lượt về dùng chung hình. */
  const at = (a: string, b: string, t: number, partial = false): string => {
    if (a === b) return a;
    const n = Math.max(1, Math.min(10, Math.round(distance(key(a), key(b)) / px))); let i = Math.round(t * n);
    if (partial) i = Math.max(Math.min(1, n - 1), Math.min(n - 1, i));
    if (i <= 0) return a; if (i >= n) return b;
    const [from, to, k] = a < b ? [a, b, i] : [b, a, n - i], name = `${from}>${to}:${k}/${n}`;
    poses[name] ??= between(src.rig, key(from), key(to), k / n); return name;
  };
  /** b nhưng vung quá đà thêm một chút, theo chiều đi từ a */
  const past = (a: string, b: string, by: number): string => {
    if (a === b || flips(key(a), key(b)) || distance(key(a), key(b)) < 8) return b;
    const name = `${a}>${b}+${by}`; poses[name] ??= between(src.rig, key(a), key(b), 1 + by); return name;
  };
  const go = (a: string, b: string, n: number, ease: (t: number) => number) => Array.from({ length: n }, (_, i) => at(a, b, ease((i + 1) / n)));
  const hold = (k: string, n: number) => Array.from({ length: Math.max(0, n) }, () => k);
  /** các dáng chia đều cho n khung, giống hệt `pick` */
  const slots = (names: readonly string[], n: number) => names.map((k, i) => ({ k, from: Math.ceil((i * n) / names.length), n: Math.ceil(((i + 1) * n) / names.length) - Math.ceil((i * n) / names.length) }));
  /** các dáng nối nhau: đi trong tối đa `max` khung đầu của mỗi ô rồi giữ */
  const run = (names: readonly string[], n: number, from: string, max: number, ease: (t: number) => number) => {
    let prev = from; return slots(names, n).flatMap((s) => { const go1 = prev === s.k ? 0 : Math.min(max, s.n), a = prev; prev = s.k; return [...go(a, s.k, go1, ease), ...hold(s.k, s.n - go1)]; });
  };
  /** vài khung cuối bắt đầu trôi về dáng kế tiếp, để không giật khi đổi động tác */
  const leave = (seq: string[], to: string, most = 5) => {
    const last = seq.at(-1); if (!last || last === to || !src.poses[last]) return seq;
    let still = 0; while (seq.at(-1 - still) === last) still++;
    const n = Math.min(most, Math.trunc(still * 0.6)); return [...seq.slice(0, seq.length - n), ...Array.from({ length: n }, (_, i) => at(last, to, smooth((i + 1) / (n + 1))))];
  };
  /** vòng lặp. `snap`: giữ dáng chính nửa đầu nhịp (đòn đánh liên hoàn cần dứt khoát) */
  const loop = (names: readonly string[], each: number, snap = false): NamedClip => {
    const u = each >= 8 && each % 2 === 0 ? 2 : 1, seq: string[] = [];
    names.forEach((k, i) => { for (let j = 0; j < each; j += u) { const t = j / each; seq.push(at(k, names[(i + 1) % names.length]!, snap ? smooth(Math.max(0, t * 2 - 1)) : wave(t))); } });
    return { poses: seq, each: u };
  };
  const act = src.actions, idle = list(act.idle)[0]!, up = list(act.jump)[0]!, down = list(act.jump).at(-1)!, N = KNOCKDOWN_FRAMES;
  const once = (c: ClipSource, from: string, n: number, ease = slowOut): NamedClip => ({ poses: run(list(c), N, from, n, ease) });
  /** khựng quá đà lúc trúng đòn rồi mới về dáng chính; `out` chạy theo số khung choáng còn lại */
  const reel = (c: ClipSource): NamedClip => {
    const seq = run(list(c), N, list(c)[0]!, 6, smooth), k = seq[0]!, last = seq.at(-1)!;
    [0.16, 0.16, 0.16, 0.08, 0.08].forEach((by, i) => { seq[i] = past(idle, k, by); });
    return { poses: seq, out: [0.25, 0.5, 0.75].map((t) => at(last, idle, t)) };
  };
  const plain = (c: ClipSource, from: string, n: number) => ('each' in c ? loop(c.poses, c.each) : once(c, from, n));
  const fall = list(act.falling), hurt = list(act.hitstun)[0]!, flat = list(act.dash);
  const actions: Record<ActionClip, NamedClip> = {
    idle: plain(act.idle, idle, 6), run: plain(act.run, idle, 4), dizzy: plain(act.dizzy, hurt, 6), win: plain(act.win, idle, 6),
    guard: plain(act.guard, idle, 4), prejump: { poses: [...run(list(act.prejump), PREJUMP_FRAMES, idle, 2, slowOut), ...hold(list(act.prejump).at(-1)!, N - PREJUMP_FRAMES)] },
    hitstun: 'each' in act.hitstun ? loop(act.hitstun.poses, act.hitstun.each) : reel(act.hitstun), blockstun: 'each' in act.blockstun ? loop(act.blockstun.poses, act.blockstun.each) : reel(act.blockstun),
    falling: 'each' in act.falling && fall.length > 2 ? loop(fall, act.falling.each) : { poses: [...run(fall, 2 * 8, hurt, 8, smooth), ...hold(fall.at(-1)!, N - 16)] },
    knockdown: { poses: leave(run(list(act.knockdown), N, list(act.knockdown)[0]!, 9, smooth), idle, 6) },
    grabbed: plain(act.grabbed, list(act.grabbed)[0]!, 0), ko: plain(act.ko, list(act.ko)[0]!, 6),
    // nhảy chọn hình theo vận tốc, lướt chọn nhóm theo hướng: xem poseAt
    jump: { poses: list(act.jump).slice(1).flatMap((k, i) => { const a = list(act.jump)[i]!; return Array.from({ length: 12 }, (_, j) => at(a, k, j / 11)); }) },
    dash: flat.length === 3 ? { poses: flat.flatMap((k, i) => [at([idle, idle, down][i]!, k, 0.5), at([idle, idle, down][i]!, k, 0.8), k, k]) } : { poses: flat },
  };
  if (list(act.jump).length < 2) actions.jump = { poses: list(act.jump) };

  const move = (id: MoveId, m: MoveSource, d: MoveDef): NamedMove => {
    const S = list(m.startup), A = list(m.active), R = list(m.recovery), first = A[0]!, last = A.at(-1)!, back = AFTER[id];
    const air = id === 'airJ' || id === 'airJ2', rest = air ? down : idle;
    const from = d.kind === 'super' ? S[0]! : back ? list(src.moves[back]!.active).at(-1)! : id === 'burst' ? hurt : id === 'dashJ' ? flat[0]! : air ? up : id === 'airS' ? down : idle; // đại chiêu đứng hình ngay ở khung 1 nên phải đủ dáng luôn
    // lấy đà: vào dáng nhanh rồi chậm dần; một, hai khung cuối đã vút về phía dáng ra đòn
    let startup: NamedClip;
    if ('each' in m.startup) startup = loop(m.startup.poses, m.startup.each);
    else {
      const seq = run(S, d.startup, from, 14, slowOut), n = d.startup >= 10 ? 2 : d.startup >= 3 ? 1 : 0;
      (n === 2 ? [0.25, 0.6] : [0.45]).slice(0, n).forEach((t, i) => { seq[d.startup - n + i] = at(S.at(-1)!, first, t, true); });
      startup = { poses: seq };
    }
    // ra đòn: khung đầu và mọi khung có hitbox là đúng dáng chính, chỉ xen hình vào các khung trống
    const strikes = (k: number) => d.hitboxes.some((h) => k + d.startup + 1 >= h.from && k + d.startup + 1 <= h.to);
    const hits = slots(A, d.active), active: NamedClip = 'each' in m.active ? loop(m.active.poses, m.active.each, true) : { poses: hits.flatMap((s, i) => {
      const next = hits[i + 1]?.k ?? s.k, n = Math.min(3, s.n - 1);
      return Array.from({ length: s.n }, (_, j) => { const k = j - (s.n - n); return k < 0 || strikes(s.from + j) ? s.k : at(s.k, next, slowIn((k + 1) / (n + 1)), true); });
    }) };
    // thu đòn: vung quá đà một chút, giữ, rồi êm dần về dáng nghỉ
    let recovery: NamedClip;
    if ('each' in m.recovery) recovery = loop(m.recovery.poses, m.recovery.each);
    else {
      const seq = run(R, d.recovery, last, 12, smooth);
      if (R[0] === last && (slots(R, d.recovery)[0]?.n ?? 0) >= 4) for (const i of [0, 1, 2]) if (seq[i] === last) seq[i] = past(S.at(-1)!, last, i < 2 ? 0.08 : 0.04);
      recovery = { poses: leave(seq, rest) };
    }
    const out: NamedMove = { startup, active, recovery }, grab = d.behaviors.find((b) => b.type === 'commandGrab'), cine = d.behaviors.find((b) => b.type === 'cinematic'), counter = d.behaviors.find((b) => b.type === 'counter');
    if (m.hold) {
      const H = list(m.hold), n = cine?.duration ?? grab?.lock ?? H.length;
      const spin = 'each' in m.hold ? loop(m.hold.poses, m.hold.each) : null;
      out.hold = { poses: spin ? Array.from({ length: n }, (_, k) => spin.poses[Math.trunc(k / spin.each!) % spin.poses.length]!) : run(H, n, last, 8, smooth) };
      if (m.victim) { // nạn nhân đi mượt cùng tay người túm: mỗi khung một chỗ
        const V = m.victim; let prev = V[0]!;
        out.victim = slots(V.map((_, i) => String(i)), n).flatMap((s, i) => {
          const a = prev, b = V[i]!, reach = Math.min(8, s.n); prev = b;
          return Array.from({ length: s.n }, (_, j) => { const t = smooth(Math.min(1, (j + 1) / reach)); return { x: round(lerp(a.x, b.x, t)), y: round(lerp(a.y, b.y, t)), angle: round(lerp(a.angle, b.angle, t)), ...(b.hidden && { hidden: true as const }) }; });
        });
      }
    }
    if (m.charging) out.charging = 'each' in m.charging ? loop(m.charging.poses, m.charging.each) : { poses: list(m.charging) };
    if (m.hit) {
      const H = list(m.hit), n = (counter?.recovery ?? grab?.recovery ?? d.recovery) + 1;
      out.hit = 'each' in m.hit ? loop(m.hit.poses, m.hit.each) : { poses: leave(run(H, n, H[0]!, 8, smooth), rest) };
    }
    return out;
  };
  const moves = Object.fromEntries((Object.entries(src.moves) as [MoveId, MoveSource][]).map(([id, m]) => [id, move(id, m, def.moves[id])])) as Record<MoveId, NamedMove>;
  // bỏ các hình không khung nào dùng tới
  const used = new Set([...Object.keys(src.poses), ...Object.values(actions).flatMap((c) => [...c.poses, ...(c.out ?? [])]), ...Object.values(moves).flatMap((m) => [m.startup, m.active, m.recovery, m.hold, m.charging, m.hit].flatMap((c) => c?.poses ?? []))]);
  return { poses: Object.fromEntries(Object.entries(poses).filter(([k]) => used.has(k))), actions, moves };
}

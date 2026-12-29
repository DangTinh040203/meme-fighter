/** Con rối SVG. Đơn vị: px logic (thế giới 640x360). (0,0) = điểm giữa hai bàn chân, x hướng về đối thủ, y hướng XUỐNG như SVG. */
export type Vec = readonly [number, number];
/** shape được viền mực; detail vẽ đè lên shape, không viền. */
export interface Art { shape: string; detail?: string }
export interface Part { in?: string; at: Vec; z: number; art: Readonly<Record<string, Art>>; hidden?: boolean }
/** Hình của một xương, vẽ từ (0,0) tới (len, 0). Nhận độ dài thay vì bị kéo giãn, để viền không bị méo. */
export type Bone = (len: number) => Art;
/** Tay hoặc chân: hai xương nối từ khớp `at` (trong part `in`) tới điểm đích của pose; xa quá thì xương tự dài ra. */
export interface Limb { in: string; at: Vec; z: number; len: Vec; bend: 1 | -1; bones: readonly [Bone, Bone]; end: Readonly<Record<string, Art>>; flat?: boolean }
/** `picture`: mỗi dáng là một tấm ảnh trọn người (part `body`), chỉ `root` cử động. */
export interface Rig { ink: string; line: number; picture?: true; parts: Readonly<Record<string, Part>>; limbs: Readonly<Record<string, Limb>> }
export interface PartPose { move?: Vec; rot?: number; scale?: number | Vec; art?: string; z?: number; hide?: boolean }
export interface LimbPose { to?: Vec; bend?: 1 | -1; rot?: number; art?: string; size?: number; z?: number; hide?: boolean }
/** Tên part/limb -> thay đổi so với rig. `root` xoay/dời/bóp cả hình quanh (0,0). */
export type Pose = Readonly<Record<string, PartPose & LimbPose>>;

type Mat = readonly [number, number, number, number, number, number];
const mul = (m: Mat, n: Mat): Mat => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const local = (at: Vec, deg = 0, scale: number | Vec = 1): Mat => {
  const r = (deg * Math.PI) / 180, [sx, sy] = typeof scale === 'number' ? [scale, scale] : scale;
  return [Math.cos(r) * sx, Math.sin(r) * sx, -Math.sin(r) * sy, Math.cos(r) * sy, at[0], at[1]];
};
const add = (a: Vec, b: Vec = [0, 0]): Vec => [a[0] + b[0], a[1] + b[1]];
const n = (v: number) => String(Math.round(v * 1000) / 1000);
const DEG = 180 / Math.PI;

/** Pose chồng lên pose: từng part gộp theo field. */
export function mix(...poses: readonly Pose[]): Pose {
  const out: Record<string, PartPose & LimbPose> = {};
  for (const p of poses) for (const [k, v] of Object.entries(p)) out[k] = { ...out[k], ...v };
  return out;
}

/** Vẽ một pose thành các thẻ SVG quanh (0,0). Cùng z thì liền một khối; khác z thì có viền ngăn cách. */
export function drawPose(rig: Rig, pose: Pose): string {
  for (const k of Object.keys(pose)) if (k !== 'root' && !rig.parts[k] && !rig.limbs[k]) throw new Error(`rig không có "${k}"`);
  const items: { z: number; m: Mat; art: Art }[] = [];
  const variant = (from: Readonly<Record<string, Art>>, name: string | undefined, who: string): Art => {
    const a = from[name ?? Object.keys(from)[0]!]; if (!a) throw new Error(`"${who}" không có hình "${name}"`); return a;
  };
  const world = (name: string): Mat => {
    const p = rig.parts[name]; if (!p) throw new Error(`không có part "${name}"`);
    const q = pose[name], m = local(add(p.at, q?.move), q?.rot, q?.scale);
    return p.in ? mul(world(p.in), m) : m;
  };
  for (const [name, p] of Object.entries(rig.parts)) {
    const q = pose[name]; if (q?.hide ?? (p.hidden && !q)) continue;
    items.push({ z: q?.z ?? p.z, m: world(name), art: variant(p.art, q?.art, name) });
  }
  for (const [name, l] of Object.entries(rig.limbs)) {
    const q = pose[name]; if (!q?.to) throw new Error(`pose thiếu đích cho "${name}"`); if (q.hide) continue;
    const m = world(l.in), sx = m[0] * l.at[0] + m[2] * l.at[1] + m[4], sy = m[1] * l.at[0] + m[3] * l.at[1] + m[5];
    const dx = q.to[0] - sx, dy = q.to[1] - sy, [a, b] = l.len, far = Math.hypot(dx, dy) || 0.001;
    const d = Math.max(Math.abs(a - b) + 0.01, Math.min(far, a + b)), k = Math.max(1, far / (a + b)), base = Math.atan2(dy, dx);
    const at1 = base - (q.bend ?? l.bend) * Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
    const ex = sx + Math.cos(at1) * a * k, ey = sy + Math.sin(at1) * a * k, at2 = Math.atan2(q.to[1] - ey, q.to[0] - ex);
    const z = q.z ?? l.z;
    items.push({ z, m: local([sx, sy], at1 * DEG), art: l.bones[0](a * k) }, { z, m: local([ex, ey], at2 * DEG), art: l.bones[1](Math.hypot(q.to[0] - ex, q.to[1] - ey)) });
    items.push({ z, m: local(q.to, (l.flat ? 0 : at2 * DEG) + (q.rot ?? 0), q.size), art: variant(l.end, q.art, name) });
  }
  const root = local(pose.root?.move ?? [0, 0], pose.root?.rot, pose.root?.scale);
  const groups = new Map<number, typeof items>(); for (const i of items) groups.set(i.z, [...(groups.get(i.z) ?? []), i]);
  const tag = (m: Mat, attrs: string, body: string) => `<g transform="matrix(${m.map(n).join(' ')})"${attrs}>${body}</g>`;
  const body = [...groups].sort((a, b) => a[0] - b[0]).map(([, g]) =>
    g.map((i) => tag(i.m, ` stroke="${rig.ink}" stroke-width="${rig.line * 2}" stroke-linejoin="round" stroke-linecap="round"`, i.art.shape)).join('') +
    g.map((i) => tag(i.m, '', i.art.shape + (i.art.detail ?? ''))).join('')).join('');
  return tag(root, '', body);
}

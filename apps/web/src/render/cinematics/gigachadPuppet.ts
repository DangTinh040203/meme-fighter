import { drawPose } from '../../../../../tools/art/rig.ts';
import type { Pose, Rig } from '../../../../../tools/art/rig.ts';

/** Vẽ con rối SVG của `tools/art` thẳng lên canvas, nên phóng to cỡ nào cũng nét và khung nào cũng có dáng riêng. */
type Attrs = Record<string, string>;
const paths = new Map<string, Path2D>();
const pathOf = (d: string): Path2D => {
  let p = paths.get(d);
  if (!p) paths.set(d, (p = new Path2D(d)));
  return p;
};
const num = (v: string | undefined, or = 0): number => (v === undefined ? or : Number(v));
function shapeOf(tag: string, a: Attrs): Path2D | null {
  if (tag === 'path') return pathOf(a['d'] ?? '');
  const p = new Path2D();
  if (tag === 'circle') p.arc(num(a['cx']), num(a['cy']), num(a['r']), 0, Math.PI * 2);
  else if (tag === 'ellipse') p.ellipse(num(a['cx']), num(a['cy']), num(a['rx']), num(a['ry']), 0, 0, Math.PI * 2);
  else if (tag === 'rect') p.roundRect(num(a['x']), num(a['y']), num(a['width']), num(a['height']), num(a['rx']));
  else return null;
  return p;
}
function move(ctx: CanvasRenderingContext2D, transform: string): void {
  for (const [, fn, args] of transform.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const v = args!
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (fn === 'matrix') ctx.transform(v[0]!, v[1]!, v[2]!, v[3]!, v[4]!, v[5]!);
    else if (fn === 'translate') ctx.translate(v[0]!, v[1] ?? 0);
    else if (fn === 'scale') ctx.scale(v[0]!, v[1] ?? v[0]!);
    else if (fn === 'rotate') {
      ctx.translate(v[1] ?? 0, v[2] ?? 0);
      ctx.rotate((v[0]! * Math.PI) / 180);
      ctx.translate(-(v[1] ?? 0), -(v[2] ?? 0));
    }
  }
}
function drawSvg(ctx: CanvasRenderingContext2D, svg: string): void {
  const inherited: Attrs[] = [{}];
  for (const [, close, tag, body, selfClose] of svg.matchAll(/<(\/?)(\w+)([^>]*?)(\/?)>/g)) {
    if (close) {
      if (tag !== 'g') continue;
      ctx.restore();
      inherited.pop();
      continue;
    }
    const own: Attrs = {};
    for (const [, k, v] of body!.matchAll(/([\w-]+)="([^"]*)"/g)) own[k!] = v!;
    const { transform, ...rest } = own,
      a = { ...inherited.at(-1), ...rest };
    if (tag === 'g' && selfClose) continue;
    ctx.save();
    if (transform) move(ctx, transform);
    if (tag === 'g') {
      inherited.push(a);
      continue;
    }
    const p = shapeOf(tag!, a);
    if (p) {
      ctx.globalAlpha *= num(a['opacity'], 1);
      if (a['fill'] !== 'none') {
        ctx.fillStyle = a['fill'] ?? '#000';
        ctx.fill(p);
      }
      if (a['stroke'] && a['stroke'] !== 'none') {
        ctx.strokeStyle = a['stroke'];
        ctx.lineWidth = num(a['stroke-width'], 1);
        ctx.lineCap = (a['stroke-linecap'] ?? 'butt') as CanvasLineCap;
        ctx.lineJoin = (a['stroke-linejoin'] ?? 'miter') as CanvasLineJoin;
        ctx.stroke(p);
      }
    }
    ctx.restore();
  }
}
export interface Puppet {
  rig: Rig;
  /** màu gốc -> màu của người chơi 2, hoặc rỗng */
  colors: Readonly<Record<string, string>>;
}
export interface Place {
  x: number;
  y: number;
  scale: number;
  flip?: 1 | -1;
  /** độ, quanh tâm người */
  angle?: number;
  /** bóp ngang, dùng để xoay người */
  squash?: number;
}
/** (x, y) là chỗ hai bàn chân; `angle` xoay quanh điểm cao 45 px trên chân. */
export function drawPuppet(ctx: CanvasRenderingContext2D, who: Puppet, pose: Pose, at: Place): void {
  const svg = drawPose(who.rig, pose).replace(/#[0-9a-f]{6}(?![0-9a-f])/g, (c) => who.colors[c] ?? c);
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.scale(at.scale * (at.flip ?? 1) * (at.squash ?? 1), at.scale);
  if (at.angle) {
    ctx.translate(0, -45);
    ctx.rotate((at.angle * Math.PI) / 180);
    ctx.translate(0, 45);
  }
  drawSvg(ctx, svg);
  ctx.restore();
}

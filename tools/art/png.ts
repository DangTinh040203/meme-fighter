/** Ghi PNG 256 màu bằng zlib của Node: nhẹ hơn PNG đủ màu khoảng ba lần, mắt không thấy khác vì hình chỉ có vài chục mảng màu phẳng. */
import { crc32, deflateSync, inflateSync } from 'node:zlib';

export interface Bitmap { width: number; height: number; pixels: Uint8Array } // RGBA
interface Tone { key: number; n: number; c: readonly number[] } // c = kênh màu đã nhân alpha
const rgba = (p: Uint8Array, i: number) => [p[i]!, p[i + 1]!, p[i + 2]!, p[i + 3]!] as const;

/** Gom màu của HAI ảnh cùng hình khác màu về chung một bảng chỉ số: hai file chỉ khác nhau ở bảng màu. */
export function encodePair(one: Bitmap, two: Bitmap): [Buffer, Buffer] {
  const { width: w, height: h } = one, a = one.pixels, b = two.pixels, tones = new Map<number, Tone & { at: number }>();
  const keyAt = (i: number) => ((((((a[i]! >> 2) * 64 + (a[i + 1]! >> 2)) * 64 + (a[i + 2]! >> 2)) * 64 + (a[i + 3]! >> 2)) * 64 + (b[i]! >> 2)) * 64 + (b[i + 1]! >> 2)) * 64 + (b[i + 2]! >> 2);
  for (let i = 0; i < a.length; i += 4) {
    if (!a[i + 3]) continue;
    const key = keyAt(i), t = tones.get(key); if (t) { t.n++; continue; }
    const al = a[i + 3]! / 255; tones.set(key, { key, n: 1, at: i, c: [a[i]! * al, a[i + 1]! * al, a[i + 2]! * al, a[i + 3]!, b[i]! * al, b[i + 1]! * al, b[i + 2]! * al] });
  }
  // cắt dần nhóm màu lệch nhau nhiều nhất cho tới khi đủ 255 nhóm (ô 0 để dành cho trong suốt)
  const box = (list: (Tone & { at: number })[]) => {
    let worst = 0, axis = 0, mid = 0; const n = list.reduce((s, t) => s + t.n, 0);
    for (let k = 0; k < 7; k++) {
      const m = list.reduce((s, t) => s + t.c[k]! * t.n, 0) / n, v = list.reduce((s, t) => s + (t.c[k]! - m) ** 2 * t.n, 0);
      if (v > worst) { worst = v; axis = k; mid = m; }
    }
    return { list, worst, axis, mid };
  };
  const boxes = tones.size ? [box([...tones.values()])] : [];
  while (boxes.length < 255) {
    let k = 0; for (let i = 1; i < boxes.length; i++) if (boxes[i]!.worst > boxes[k]!.worst) k = i;
    const b0 = boxes[k]; if (!b0 || b0.worst < 1) break;
    boxes.splice(k, 1, box(b0.list.filter((t) => t.c[b0.axis]! <= b0.mid)), box(b0.list.filter((t) => t.c[b0.axis]! > b0.mid)));
  }
  const slot = new Map<number, number>(), colors = [0, ...boxes.map(({ list }, i) => {
    for (const t of list) slot.set(t.key, i + 1);
    return list.reduce((m, t) => (t.n > m.n ? t : m)).at; // lấy màu gặp nhiều nhất, để mảng phẳng giữ đúng màu gốc
  })];
  const raw = Buffer.alloc((w + 1) * h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (a[i + 3]) raw[y * (w + 1) + x + 1] = slot.get(keyAt(i))!;
  const data = deflateSync(raw, { level: 9, memLevel: 9 });
  return [a, b].map((p) => {
    const list = colors.map((at, i) => (i ? rgba(p, at) : ([0, 0, 0, 0] as const)));
    const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 3, 0, 0, 0], 8);
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', Buffer.from(list.flatMap((c) => c.slice(0, 3)))), chunk('tRNS', Buffer.from(list.map((c) => c[3]))), chunk('IDAT', data), chunk('IEND', Buffer.alloc(0))]);
  }) as [Buffer, Buffer];
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(data.length + 12); out.writeUInt32BE(data.length, 0); out.write(type, 4, 'latin1'); data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, data.length + 8)), data.length + 8); return out;
}
/** Nội dung PNG sau khi giải nén: zlib trên máy khác có thể nén ra byte khác, nên --check so bằng cái này. */
export function unpacked(png: Buffer): Buffer {
  const rest: Buffer[] = [], data: Buffer[] = [];
  for (let i = 8; i + 12 <= png.length; ) { const n = png.readUInt32BE(i), type = png.toString('latin1', i + 4, i + 8); (type === 'IDAT' ? data : rest).push(png.subarray(i + 8, i + 8 + n)); i += n + 12; }
  return Buffer.concat([...rest, data.length ? inflateSync(Buffer.concat(data)) : Buffer.alloc(0)]);
}

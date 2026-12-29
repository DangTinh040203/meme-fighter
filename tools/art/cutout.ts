/** Tách nhân vật khỏi nền xanh lá của ảnh AI: mép lông trong dần, khử ánh xanh, mỗi dáng thành một mảnh riêng. */
export interface Pixels { width: number; height: number; pixels: Uint8Array }
/** Khung chữ nhật của một dáng, px ảnh; r và b không tính. */
export interface Piece { id: number; l: number; t: number; r: number; b: number; area: number }

/** Ảnh RGBA nền xanh -> ảnh RGBA nền trong suốt (chưa nhân alpha). `grey`: nhân vật trắng đen thì mép cũng trắng đen. */
export function keyGreen(src: Pixels, grey = false): Pixels {
  const p = src.pixels, out = new Uint8Array(p.length), w = src.width, corners = [0, w - 1, (src.height - 1) * w, src.height * w - 1].map((i) => [p[i * 4]!, p[i * 4 + 1]!, p[i * 4 + 2]!] as const);
  const bg = corners.reduce((a, c) => (c[1] - Math.max(c[0], c[2]) > a[1] - Math.max(a[0], a[2]) ? c : a)), full = bg[1] - Math.max(bg[0], bg[2]);
  for (let i = 0; i < out.length; i += 4) {
    const r = p[i]!, g = p[i + 1]!, b = p[i + 2]!, mix = Math.max(0, g - Math.max(r, b)) / full, a = mix < 0.06 ? 1 : Math.max(0, 1 - (mix - 0.06) / 0.8);
    if (a <= 0.03) continue;
    const back = (c: number, k: number) => Math.max(0, Math.min(255, Math.round((c - k * (1 - a)) / a))), R = back(r, bg[0]), B0 = back(b, bg[2]), B = a < 0.97 && !grey ? Math.max(B0, Math.round(R * 0.62)) : B0, G = back(g, bg[1]);
    if (grey) { const v = a < 0.97 ? Math.min(R, B, G) : Math.round((R + B) / 2); out[i] = out[i + 1] = out[i + 2] = v; }
    else { out[i] = R; out[i + 2] = B; out[i + 1] = Math.min(G, a < 0.97 ? Math.round(R * 0.62 + B * 0.38) : Math.max(R, B)); } // ở mép lông: kéo về nâu
    out[i + 3] = Math.round(a * 255);
  }
  return { ...src, pixels: out };
}
/** Các mảnh rời nhau, xếp theo hàng rồi theo cột như đọc chữ. `label`: điểm ảnh nào thuộc mảnh nào. */
export function pieces(img: Pixels, min: number): { list: Piece[]; label: Int32Array } {
  const { width: w, height: h, pixels: px } = img, label = new Int32Array(w * h), stack: number[] = [], all: Piece[] = [];
  for (let s = 0, id = 0; s < w * h; s++) {
    if (label[s] || px[s * 4 + 3]! < 150) continue;
    label[s] = ++id; stack.push(s); const q: Piece = { id, l: w, t: h, r: 0, b: 0, area: 0 };
    while (stack.length) {
      const p = stack.pop()!, x = p % w, y = (p - x) / w; q.area++; if (x < q.l) q.l = x; if (x >= q.r) q.r = x + 1; if (y < q.t) q.t = y; if (y >= q.b) q.b = y + 1;
      for (const n of [x + 1 < w ? p + 1 : -1, x ? p - 1 : -1, p + w, p - w]) if (n >= 0 && n < w * h && !label[n] && px[n * 4 + 3]! >= 150) { label[n] = id; stack.push(n); }
    }
    if (q.area >= min) all.push(q);
  }
  const rows: Piece[][] = [];
  for (const q of all.sort((a, b) => a.t + a.b - b.t - b.b)) { const row = rows.at(-1), y = (q.t + q.b) / 2; if (row && y - (row[0]!.t + row[0]!.b) / 2 < h * 0.22) row.push(q); else rows.push([q]); }
  return { list: rows.flatMap((r) => r.sort((a, b) => a.l - b.l)), label };
}
/** Một dáng cắt riêng, chỉ giữ điểm ảnh của nó và phần mép mờ sát bên. */
export function lift(img: Pixels, label: Int32Array, q: Piece): Pixels {
  const M = 3, W = q.r - q.l + 2 * M, H = q.b - q.t + 2 * M, out = new Uint8Array(W * H * 4), { width: w, height: h } = img;
  const mine = (x: number, y: number) => { for (let j = -M; j <= M; j++) for (let i = -M; i <= M; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < w && Y < h && label[Y * w + X] === q.id) return true; } return false; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x + q.l - M, Y = y + q.t - M, i = (Y * w + X) * 4; if (X < 0 || Y < 0 || X >= w || Y >= h || !img.pixels[i + 3]) continue;
    if (label[Y * w + X] === q.id || mine(X, Y)) out.set(img.pixels.subarray(i, i + 4), (y * W + x) * 4);
  }
  return { width: W, height: H, pixels: out };
}

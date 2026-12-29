/** Tách nhân vật khỏi nền xanh lá của ảnh AI: mép lông trong dần, khử ánh xanh, mỗi dáng thành một mảnh riêng. */
export interface Pixels { width: number; height: number; pixels: Uint8Array }
/** Khung chữ nhật của một dáng, px ảnh; r và b không tính. */
export interface Piece { id: number; l: number; t: number; r: number; b: number; area: number }

/** Ảnh RGBA nền xanh -> ảnh RGBA nền trong suốt (chưa nhân alpha). `edge`: khử ánh xanh ở mép về màu lông nâu, về màu da và vải, hay cả hình là đen trắng. */
export function keyGreen(src: Pixels, edge: 'fur' | 'plain' | 'grey' = 'fur'): Pixels {
  const p = src.pixels, out = new Uint8Array(p.length), w = src.width, corners = [0, w - 1, (src.height - 1) * w, src.height * w - 1].map((i) => [p[i * 4]!, p[i * 4 + 1]!, p[i * 4 + 2]!] as const);
  const bg = corners.reduce((a, c) => (c[1] - Math.max(c[0], c[2]) > a[1] - Math.max(a[0], a[2]) ? c : a)), full = bg[1] - Math.max(bg[0], bg[2]);
  for (let i = 0; i < out.length; i += 4) {
    const r = p[i]!, g = p[i + 1]!, b = p[i + 2]!, mix = Math.max(0, g - Math.max(r, b)) / full, a = mix < 0.06 ? 1 : Math.max(0, 1 - (mix - 0.06) / 0.8);
    if (a <= 0.03) continue;
    const back = (c: number, k: number) => Math.max(0, Math.min(255, Math.round((c - k * (1 - a)) / a))), R = back(r, bg[0]), B0 = back(b, bg[2]);
    out[i + 3] = Math.round(a * 255);
    if (edge === 'grey') { out[i] = out[i + 1] = out[i + 2] = Math.round((R + B0) / 2); continue; } // chỉ đo bằng đỏ và lam vì lục bị nền hắt vào
    if (edge === 'plain') { out[i] = R; out[i + 2] = B0; out[i + 1] = Math.min(back(g, bg[1]), a < 0.97 ? Math.round((R + B0) / 2) : Math.max(R, B0)); continue; }
    const B = a < 0.97 ? Math.max(B0, Math.round(R * 0.62)) : B0, G = back(g, bg[1]);
    out[i] = R; out[i + 2] = B; out[i + 1] = Math.min(G, a < 0.97 ? Math.round(R * 0.62 + B * 0.38) : Math.max(R, B)); // ở mép lông: kéo về nâu
  }
  return { ...src, pixels: out };
}
/** Mọi mảng liền nhau từ `min` điểm ảnh trở lên. `label`: điểm ảnh nào thuộc mảng nào. */
function blobs(img: Pixels, min: number): { all: Piece[]; label: Int32Array } {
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
  return { all, label };
}
/** Các mảnh rời nhau, xếp theo hàng rồi theo cột như đọc chữ. */
export function pieces(img: Pixels, min: number): { list: Piece[]; label: Int32Array } {
  const { all, label } = blobs(img, min), h = img.height, rows: Piece[][] = [];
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
/** Xoá vạch kẻ ô mà máy vẽ hay tự thêm: hàng hoặc cột nào đặc gần kín thì bỏ, cả phần mép mờ hai bên. */
function eraseLines({ width: w, height: h, pixels: px }: Pixels): void {
  const solid = (n: number, at: (k: number) => number) => { let c = 0; for (let k = 0; k < n; k++) if (px[at(k) * 4 + 3]! > 90) c++; return c > n * 0.94; };
  const cols = Array.from({ length: w }, (_, x) => x).filter((x) => solid(h, (y) => y * w + x)), rows = Array.from({ length: h }, (_, y) => y).filter((y) => solid(w, (x) => y * w + x)), M = 2;
  for (const c of cols) for (let x = Math.max(0, c - M); x <= Math.min(w - 1, c + M); x++) for (let y = 0; y < h; y++) px[(y * w + x) * 4 + 3] = 0;
  for (const r of rows) for (let y = Math.max(0, r - M); y <= Math.min(h - 1, r + M); y++) for (let x = 0; x < w; x++) px[(y * w + x) * 4 + 3] = 0;
}
/** Tấm lưới: mỗi ô một người, thứ tự như đọc chữ (nửa ảnh trên từ trái sang, rồi nửa dưới). Đồ rời và mẩu vụn nhập vào người gần nhất. `ground`: mặt đất của từng hàng; `row`: từng người ở hàng nào. */
export function grid(img: Pixels, cols: number, rows: number): { list: Piece[]; label: Int32Array; ground: number[]; row: number[] } {
  eraseLines(img);
  const found = blobs(img, 40), { label } = found, all = found.all.sort((a, b) => b.area - a.area), most = all[0]?.area ?? 0;
  // người thì to gần bằng nhau; tấm vẽ đồ vật có món nhỏ hơn nhiều nên lấy thêm cho đủ số ô
  const big = all.filter((q, i) => q.area >= most * (i < cols * rows ? 0.04 : 0.33)), rest = all.slice(big.length);
  const row = (q: Piece) => Math.min(rows - 1, Math.trunc(((q.t + q.b) / 2 / img.height) * rows)), list = Array.from({ length: rows }, (_, r) => big.filter((q) => row(q) === r).sort((a, b) => a.l + a.r - b.l - b.r)).flat();
  const far = (a: Piece, b: Piece) => Math.hypot(Math.max(0, a.l - b.r, b.l - a.r), Math.max(0, a.t - b.b, b.t - a.b)), owner = new Map<number, number>();
  for (const q of rest) {
    const to = big.reduce((m, p) => (far(q, p) < far(q, m) ? p : m)); if (far(q, to) > img.height * 0.12) continue; // xa quá thì là bụi của nền
    owner.set(q.id, to.id); to.l = Math.min(to.l, q.l); to.t = Math.min(to.t, q.t); to.r = Math.max(to.r, q.r); to.b = Math.max(to.b, q.b);
  }
  if (owner.size) for (let i = 0; i < label.length; i++) label[i] = owner.get(label[i]!) ?? label[i]!;
  return { list, label, ground: Array.from({ length: rows }, (_, r) => Math.max(0, ...list.filter((q) => row(q) === r).map((q) => q.b))), row: list.map(row) };
}

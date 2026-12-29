import { KNOCKDOWN_FRAMES } from '@meme/sim';
import type { CharacterId } from '@meme/sim';
import { skins } from '../../characters/skins.ts';
import { drawnAt, pick } from '../../render/animation.ts';
import type { CharacterArt } from '../../render/animation.ts';
import { calm, h } from '../dom.ts';
export type Pose = 'idle' | 'win';
export interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Khung nhỏ nhất (trong ô ảnh) chứa hết các hình của mấy động tác này, để nhân vật lấp đầy chỗ mà không bị giật khi đổi hình. */
export function boundsOf(art: CharacterArt, poses: readonly Pose[]): Bounds {
  const { x: cx, y: cy } = art.cell,
    px = art.scale ?? 2;
  const all = poses
    .flatMap((p) => art.actions[p].poses)
    .map((i) => {
      const d = drawnAt(art, i),
        [, , w, h, dx, dy] = art.frames[d.frame]! as [number, number, number, number, number, number];
      const l = cx + d.x * px + (dx - cx) * d.sx,
        t = cy + d.y * px + (dy - cy) * d.sy;
      return { l, t, r: l + w * d.sx, b: t + h * d.sy };
    });
  const x = Math.min(...all.map((f) => f.l)),
    y = Math.min(...all.map((f) => f.t));
  return { x, y, w: Math.max(...all.map((f) => f.r)) - x, h: Math.max(...all.map((f) => f.b)) - y };
}
interface Sheet {
  /** null = còn đang tải; giải nén ở luồng nền nên lúc bấm chọn không bị khựng */
  img: ImageBitmap | null;
}
const sheets = new Map<string, Sheet>();
function sheetOf(url: string): Sheet {
  let s = sheets.get(url);
  if (!s) {
    const made: Sheet = { img: null };
    fetch(url)
      .then((r) => r.blob())
      .then((b) => createImageBitmap(b))
      .then(
        (img) => {
          made.img = img;
        },
        () => sheets.delete(url),
      );
    sheets.set(url, made);
    s = made;
  }
  return s;
}
export interface FighterCanvas {
  readonly el: HTMLCanvasElement;
  /** `look` 1 là bộ màu của người 2 khi đấu gương; `flip` thì quay mặt sang trái */
  show(char: CharacterId, o?: { look?: 0 | 1; flip?: boolean; pose?: Pose }): void;
}
/** Nhân vật cử động trong trang web, vẽ từ đúng bộ ảnh dùng trong trận. Tự dừng khi bị gỡ khỏi trang. */
export function fighterCanvas(className = ''): FighterCanvas {
  const el = h('canvas', { className: `fighter ${className}`.trim(), attrs: { 'aria-hidden': 'true' } });
  const ctx = el.getContext('2d')!;
  let now: { art: CharacterArt; sheet: Sheet; box: Bounds; flip: boolean; pose: Pose } | null = null;
  let drawn = '';
  let away = 0;
  const still = calm();
  const size = new ResizeObserver(() => {
    const k = Math.min(2, devicePixelRatio || 1);
    el.width = Math.round(el.clientWidth * k);
    el.height = Math.round(el.clientHeight * k);
    drawn = '';
  });
  size.observe(el);
  const paint = (time: number): void => {
    away = el.isConnected ? 0 : away + 1;
    if (away > 60) {
      size.disconnect();
      return;
    }
    requestAnimationFrame(paint);
    if (!now?.sheet.img || !el.width) return;
    const { art, box, flip, pose } = now,
      { img } = now.sheet;
    const i = pick(art.actions[pose], still ? 0 : Math.trunc(time / (1000 / 60)), KNOCKDOWN_FRAMES);
    const key = `${i}:${flip}`;
    if (key === drawn) return;
    drawn = key;
    const d = drawnAt(art, i),
      px = art.scale ?? 2;
    const [sx, sy, w, height, dx, dy] = art.frames[d.frame]! as [number, number, number, number, number, number];
    const k = Math.min(el.width / box.w, el.height / box.h);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.imageSmoothingQuality = 'high';
    // đứng giữa, chân chạm đáy
    ctx.setTransform(flip ? -k : k, 0, 0, k, el.width / 2, el.height);
    // về chỗ bàn chân, nghiêng và co giãn quanh đó
    ctx.translate(art.cell.x + d.x * px - box.x - box.w / 2, art.cell.y + d.y * px - box.y - box.h);
    ctx.rotate((d.angle * Math.PI) / 180);
    ctx.scale(d.sx, d.sy);
    ctx.drawImage(img, sx, sy, w, height, dx - art.cell.x, dy - art.cell.y, w, height);
  };
  requestAnimationFrame(paint);
  return {
    el,
    show: (char, { look = 0, flip = false, pose = 'idle' } = {}) => {
      const { art, looks } = skins[char];
      now = { art, sheet: sheetOf(looks[look].sprites), box: boundsOf(art, [pose]), flip, pose };
      drawn = '';
    },
  };
}

import type { KeyPair } from '../settings/settings.ts';
/** Ý định trong menu, dù bấm bằng bàn phím hay tay cầm. */
export type NavAction = 'left' | 'right' | 'up' | 'down' | 'ok' | 'back';
export interface NavPress {
  p: 0 | 1;
  a: NavAction;
}
const FROM = [
  ['left', 'left'],
  ['right', 'right'],
  ['up', 'up'],
  ['down', 'down'],
  ['attack', 'ok'],
  ['jump', 'back'],
] as const;
const ARROWS: Record<string, NavAction> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
/** Phím đang gán cho trận đấu cũng dùng để chọn trong menu: Đánh = chọn, Nhảy = quay lại. */
export function navOf(keys: KeyPair, code: string): NavPress | null {
  for (const p of [0, 1] as const) for (const [key, a] of FROM) if (keys[p][key].includes(code)) return { p, a };
  const a = ARROWS[code]; // mũi tên luôn đi được, kể cả khi đã gán lại phím
  return a ? { p: 1, a } : null;
}
interface Spot {
  left: number;
  top: number;
  width: number;
  height: number;
}
/** Ô gần nhất theo một hướng; -1 = không có. Ô lệch hẳn sang bên bị tính xa hơn. */
export function nearest(from: Spot, all: readonly Spot[], a: 'left' | 'right' | 'up' | 'down'): number {
  const mid = (r: Spot) => [r.left + r.width / 2, r.top + r.height / 2] as const;
  const [x, y] = mid(from);
  let best = -1,
    cost = Infinity;
  all.forEach((r, i) => {
    const [u, v] = mid(r);
    const flat = a === 'left' || a === 'right';
    const along = (flat ? u - x : v - y) * (a === 'left' || a === 'up' ? -1 : 1);
    const across = Math.abs(flat ? v - y : u - x);
    if (along <= 2 || (flat && across > Math.max(from.height, r.height))) return;
    // hai ô chồng nhau theo chiều kia (nút rộng nằm trên hai nút nhỏ) thì coi như thẳng hàng
    const gap = Math.max(0, across - (flat ? from.height + r.height : from.width + r.width) / 2);
    const c = along + gap * 2 + across / 10;
    if (c < cost) [best, cost] = [i, c];
  });
  return best;
}
/** Chuyển ô đang chọn trong một màn hình, hoặc bấm nó. */
export function moveFocus(root: HTMLElement, a: NavAction): void {
  const all = [...root.querySelectorAll<HTMLElement>('button:not(:disabled), input')].filter((e) => e.offsetParent);
  const on = document.activeElement as HTMLElement | null;
  if (!on || !all.includes(on)) {
    (root.querySelector<HTMLElement>('[data-first]') ?? all[0])?.focus();
    return;
  }
  if (a === 'ok') on.click();
  else if (a !== 'back')
    all[
      nearest(
        on.getBoundingClientRect(),
        all.map((e) => e.getBoundingClientRect()),
        a,
      )
    ]?.focus();
}

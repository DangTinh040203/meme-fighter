import { characters } from '@meme/sim';
import { skins } from '../../characters/skins.ts';
import type { Screen } from '../app.ts';
import { chunky, h, screen } from '../dom.ts';
import { sideNames } from '../flow.ts';
import type { Setup } from '../flow.ts';
const SHOW_MS = 1500;
/** Thẻ giới thiệu trước trận. Bấm gì cũng bỏ qua được. */
export function vsScreen(setup: Setup, done: () => void): Screen {
  const names = sideNames(setup.mode);
  const half = (side: 0 | 1) => {
    const id = setup.chars[side],
      look = side === 1 && id === setup.chars[0] ? 1 : 0;
    return h(
      'div',
      { className: `half p${side + 1}` },
      h('img', { src: skins[id].looks[look].portrait, alt: '' }),
      h('div', { className: 'plate' }, h('b', { className: 'badge' }, names[side]), h('h2', {}, characters[id].name)),
    );
  };
  const { el } = screen(
    'vs',
    h('p', { className: 'where' }, h('span', {}, setup.stage.name), h('small', {}, setup.stage.rule)),
    chunky('div', 'VS', 'vs-mark'),
    h('p', { className: 'skip' }, 'Press anything to skip'),
  );
  el.prepend(half(0), half(1));
  let over = false;
  const next = () => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    done();
  };
  const timer = window.setTimeout(next, SHOW_MS);
  el.onclick = next;
  return {
    el,
    onKey: () => {
      next();
      return true;
    },
    onAction: next,
    dispose: () => clearTimeout(timer),
  };
}

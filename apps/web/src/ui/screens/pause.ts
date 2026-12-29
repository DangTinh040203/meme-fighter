import type { Screen } from '../app.ts';
import { button, chunky, h, screen } from '../dom.ts';
export const pauseScreen = (o: { resume(): void; howTo(): void; reselect(): void; quit(): void }): Screen => ({
  el: screen(
    'pause',
    h(
      'div',
      { className: 'sheet' },
      chunky('h1', 'PAUSED', 'heading'),
      h('p', { className: 'sub' }, 'Go drink some water.'),
      button('Resume', o.resume, 'primary'),
      button('How to play', o.howTo),
      button('Change characters', o.reselect),
      button('Main menu', o.quit, 'dark'),
    ),
  ).el,
  back: o.resume,
});

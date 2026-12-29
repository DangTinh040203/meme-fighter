import { characterIds } from '@meme/sim';
import { toggleFullscreen } from '../../input/shortcuts.ts';
import { stages } from '../../stages.ts';
import type { App, Screen } from '../app.ts';
import { fighterCanvas } from '../components/fighterCanvas.ts';
import { lights } from '../components/lights.ts';
import { button, chunky, h, screen } from '../dom.ts';
import { choose, home } from '../flow.ts';
import { howToScreen } from './howTo.ts';
import { settingsScreen } from './settings.ts';
export function titleScreen(app: App): Screen {
  const back = () => home(app);
  const left = fighterCanvas('title-left'),
    right = fighterCanvas('title-right');
  left.show(characterIds[0]!);
  right.show(characterIds[1] ?? characterIds[0]!, { flip: true });
  const main = button('VS CPU', () => choose(app, 'cpu'), 'primary huge');
  main.dataset['first'] = '';
  const { el } = screen(
    'title',
    lights(),
    left.el,
    right.el,
    h(
      'div',
      { className: 'title-mid' },
      h(
        'h1',
        { className: 'logo', attrs: { 'aria-label': 'Meme Fighter' } },
        chunky('div', 'MEME', 'logo-a'),
        chunky('div', 'FIGHTER', 'logo-b'),
      ),
      h('p', { className: 'ribbon' }, h('span', {}, 'Two memes enter. One gets rekt.')),
      h(
        'nav',
        { className: 'title-menu' },
        main,
        h(
          'div',
          { className: 'row' },
          button('2 Players', () => choose(app, 'versus')),
          button('Training', () => choose(app, 'training')),
        ),
        h(
          'div',
          { className: 'row' },
          button('How to play', () => app.go(howToScreen(app, { back })), 'small dark'),
          button('Settings', () => app.go(settingsScreen(app, { back })), 'small dark'),
          button('Fullscreen', () => void toggleFullscreen().catch(() => undefined), 'small dark'),
        ),
      ),
    ),
  );
  el.prepend(h('img', { className: 'backdrop', src: stages[0].image, alt: '' }));
  return { el };
}

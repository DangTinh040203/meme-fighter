import { characters } from '@meme/sim';
import type { GameState } from '@meme/sim';
import { skins } from '../../characters/skins.ts';
import { lookOf } from '../../render/animation.ts';
import type { Screen } from '../app.ts';
import { fighterCanvas } from '../components/fighterCanvas.ts';
import { button, chunky, h, screen } from '../dom.ts';
import { sideNames } from '../flow.ts';
import type { Setup } from '../flow.ts';
export function resultScreen(o: {
  state: Readonly<GameState>;
  setup: Setup;
  again(): void;
  reselect(): void;
  home(): void;
}): Screen {
  const { state, setup } = o;
  const w = state.winner === 0 || state.winner === 1 ? state.winner : null;
  const names = sideNames(setup.mode);
  const show = (side: 0 | 1, pose: 'win' | 'idle') => {
    const v = fighterCanvas(pose);
    v.show(state.fighters[side].char, { look: lookOf(state, side).endsWith('-p2') ? 1 : 0, flip: side === 1, pose });
    return v.el;
  };
  const first = button('Rematch', o.again, 'primary');
  first.dataset['first'] = '';
  const verdict =
    w === null
      ? 'Nobody wins, everybody hurts'
      : setup.mode === 'versus'
        ? `${names[w]} wins`
        : w === 0
          ? 'You did the thing!'
          : 'Skill issue detected';
  const { el } = screen(
    `result ${w === null ? 'tie' : `p${w + 1}`}`,
    h('div', { className: 'podium' }, ...(w === null ? [show(0, 'idle'), show(1, 'idle')] : [show(w, 'win')])),
    h(
      'div',
      { className: 'verdict' },
      h('b', { className: 'badge' }, verdict),
      chunky('h1', w === null ? 'Draw' : `${characters[state.fighters[w].char].name} wins`, 'big'),
      h('blockquote', {}, w === null ? 'Both got rekt.' : skins[state.fighters[w].char].winQuote),
      h(
        'p',
        { className: 'score', attrs: { 'aria-label': `Rounds ${state.wins[0]} to ${state.wins[1]}` } },
        h('span', { className: 'one' }, String(state.wins[0])),
        ' – ',
        h('span', { className: 'two' }, String(state.wins[1])),
      ),
      h(
        'nav',
        {},
        first,
        h(
          'div',
          { className: 'row' },
          button('Change characters', o.reselect, 'small'),
          button('Main menu', o.home, 'small dark'),
        ),
      ),
    ),
  );
  el.prepend(h('img', { className: 'backdrop dim', src: setup.stage.image, alt: '' }));
  return { el };
}

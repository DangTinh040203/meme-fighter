import { characters } from '@meme/sim';
import type { GameState } from '@meme/sim';
import { skins } from '../../characters/skins.ts';
import { menu } from '../app.ts';
import type { App, Screen } from '../app.ts';
export function resultScreen(
  _app: App,
  o: { state: Readonly<GameState>; again(): void; reselect(): void; home(): void },
): Screen {
  const w = o.state.winner;
  const who = w === 0 || w === 1 ? o.state.fighters[w].char : null;
  return {
    el: menu(
      who ? `${characters[who].name} wins` : 'Draw',
      [
        ['Rematch', o.again],
        ['Change characters', o.reselect],
        ['Main menu', o.home],
      ],
      who ? skins[who].winQuote : 'Both got rekt.',
    ),
  };
}

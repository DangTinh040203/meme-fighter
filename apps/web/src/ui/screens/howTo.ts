import type { Action } from '../../input/keyboard.ts';
import { keyLabel } from '../../settings/keyLabel.ts';
import type { App, Screen } from '../app.ts';
import { button, chunky, h, screen } from '../dom.ts';
export const ACTION_NAMES: readonly [Action, string][] = [
  ['left', 'Left'],
  ['right', 'Right'],
  ['up', 'Up'],
  ['down', 'Guard'],
  ['attack', 'Attack'],
  ['jump', 'Jump'],
  ['dash', 'Dash'],
  ['skill', 'Skill'],
  ['super', 'Super'],
  ['burst', 'Combo escape'],
];
type Part = Action | 'side' | '×4' | '×2';
const MOVES: readonly [keys: readonly Part[], name: string, note: string][] = [
  [['attack', '×4'], 'Chain', 'Mash it. Four hits, zero thoughts.'],
  [['up', 'attack'], 'Launch', 'Jump after them, keep hitting.'],
  [['down', 'attack'], 'Sweep', 'Ankles were never safe.'],
  [['side', 'attack'], 'Throw', 'Up close only. Beats guarding.'],
  [['side', 'skill'], 'Other skills', 'Each direction differs. Air too.'],
  [['jump', '×2'], 'Double jump', 'Physics is optional.'],
  [['down', 'dash'], 'Rush in', 'Hello there. Up + Dash flies up.'],
  [['super'], 'Super', 'Costs 1 bar.'],
  [['down', 'super'], 'Mega super', 'Costs 3 bars. Worth it.'],
  [['burst'], 'Combo escape', 'Costs 1 bar. Nope right out.'],
  [['dash'], 'Quick rise', 'When knocked down. Up, king.'],
];
const BARS: readonly [string, string, string][] = [
  ['hp', 'Health', 'Empty means rekt. Win 2 rounds.'],
  ['stamina', 'Stamina', 'Dash and guard drain it.'],
  ['meter', 'Super', 'Hit, guard or suffer to fill it.'],
];
export function howToScreen(app: App, o: { back(): void }): Screen {
  let who: 0 | 1 = 0;
  const cap = (code: string, p: 0 | 1) => h('kbd', { className: `p${p + 1}` }, keyLabel(code));
  const caps = (p: 0 | 1, a: Action) => {
    const el = h('span', { className: 'caps' });
    app.settings.value.keys[p][a].forEach((c, i) => {
      if (i) el.append(h('small', {}, 'or'));
      el.append(cap(c, p));
    });
    return el;
  };
  const keys = h(
    'div',
    { className: 'keys' },
    h('h2', {}, 'Buttons'),
    h('b', { className: 'badge red' }, 'Player 1'),
    h('b', { className: 'badge blue' }, 'Player 2'),
    ...ACTION_NAMES.flatMap(([a, name]) => [h('span', {}, name), caps(0, a), caps(1, a)]),
  );
  const list = h('div', { className: 'moves' });
  const tabs = ([0, 1] as const).map((p) =>
    button(
      `P${p + 1} keys`,
      () => {
        who = p;
        draw();
      },
      'small',
    ),
  );
  const draw = () => {
    tabs.forEach((b, p) => b.setAttribute('aria-pressed', String(p === who)));
    const one = (x: Part): Node => {
      if (x === '×4' || x === '×2') return h('strong', {}, x);
      if (x === 'side') return h('kbd', { className: `p${who + 1}` }, 'Direction');
      return cap(app.settings.value.keys[who][x][0]!, who);
    };
    list.replaceChildren(
      ...MOVES.map(([parts, name, note]) =>
        h(
          'div',
          { className: 'move' },
          h(
            'span',
            { className: 'caps' },
            ...parts.flatMap((x, i) => (i && !x.startsWith('×') ? [h('small', {}, '+'), one(x)] : [one(x)])),
          ),
          h('b', {}, name),
          h('p', {}, note),
        ),
      ),
    );
  };
  draw();
  const first = button('Got it', o.back, 'primary');
  first.dataset['first'] = '';
  return {
    el: screen(
      'howto board',
      chunky('h1', 'How to play', 'heading'),
      h(
        'div',
        { className: 'columns' },
        h(
          'section',
          { className: 'sheet' },
          keys,
          h('h2', {}, 'Bars'),
          h(
            'div',
            { className: 'bars' },
            ...BARS.map(([k, name, note]) => h('div', {}, h('i', { className: k }), h('b', {}, name), h('p', {}, note))),
          ),
        ),
        h(
          'section',
          { className: 'sheet' },
          h('header', {}, h('h2', {}, 'Moves'), h('div', { className: 'row' }, ...tabs)),
          list,
        ),
      ),
      h('footer', { className: 'row' }, h('p', { className: 'hint' }, 'Esc pauses a fight. Gamepads just work.'), first),
    ).el,
    back: o.back,
  };
}

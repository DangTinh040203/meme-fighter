import type { Action } from '../../input/keyboard.ts';
import { keyLabel } from '../../settings/keyLabel.ts';
import { DEFAULTS, rebind } from '../../settings/settings.ts';
import type { App, Screen } from '../app.ts';
import { button, chunky, h, screen } from '../dom.ts';
import { ACTION_NAMES } from './howTo.ts';
export function settingsScreen(app: App, o: { back(): void }): Screen {
  const store = app.settings;
  let waiting: { p: 0 | 1; a: Action } | null = null;
  const sound = h('div', { className: 'sound' }),
    keys = h('div', { className: 'keys' });
  const drawSound = (): void => {
    const s = store.value;
    sound.replaceChildren(
      ...(
        [
          ['master', 'Master volume'],
          ['music', 'Music'],
          ['sfx', 'Effects'],
        ] as const
      ).map(([k, name]) => {
        const out = h('output', {}, String(s.volume[k]));
        const i = h('input', { type: 'range', min: '0', max: '100', value: String(s.volume[k]) });
        const fill = () => i.style.setProperty('--fill', `${i.value}%`);
        fill();
        i.oninput = () => {
          out.textContent = i.value;
          fill();
          store.update({ volume: { ...store.value.volume, [k]: Number(i.value) } });
        };
        return h('label', {}, h('span', {}, name), i, out);
      }),
      h(
        'label',
        { className: 'check' },
        h('span', {}, 'Mute'),
        h('input', {
          type: 'checkbox',
          checked: s.muted,
          onchange: (e: Event) => store.update({ muted: (e.target as HTMLInputElement).checked }),
        }),
      ),
      h('span', { className: 'label' }, 'Online input delay (frames)'),
      h(
        'div',
        { className: 'row', attrs: { role: 'group', 'aria-label': 'Online input delay' } },
        ...[0, 1, 2, 3, 4].map((n) => {
          const b = button(
            String(n),
            () => {
              store.update({ inputDelay: n });
              for (const x of b.parentElement!.children) x.setAttribute('aria-pressed', String(x === b));
            },
            'small',
          );
          b.setAttribute('aria-pressed', String(n === s.inputDelay));
          return b;
        }),
      ),
    );
  };
  const drawKeys = (): void => {
    const at = [...keys.querySelectorAll('button')].indexOf(document.activeElement as HTMLButtonElement);
    keys.replaceChildren(
      h('h2', {}, 'Buttons'),
      h('b', { className: 'badge red' }, 'Player 1'),
      h('b', { className: 'badge blue' }, 'Player 2'),
      ...ACTION_NAMES.flatMap(([a, name]) => [
        h('span', {}, name),
        ...([0, 1] as const).map((p) => {
          const text = store.value.keys[p][a].map(keyLabel).join(' or ');
          const on = waiting?.p === p && waiting.a === a;
          return h(
            'button',
            {
              type: 'button',
              className: `bind p${p + 1}${on ? ' waiting' : ''}`,
              onclick: () => {
                waiting = { p, a };
                drawKeys();
              },
              attrs: { 'aria-label': `Player ${p + 1}, ${name}: ${on ? 'waiting' : text}` },
            },
            on ? 'Press a key…' : text,
          );
        }),
      ]),
    );
    if (at >= 0) keys.querySelectorAll('button')[at]?.focus(); // vẽ lại thì trả ô chọn về chỗ cũ
  };
  drawSound();
  drawKeys();
  const first = button('Done', o.back, 'primary');
  first.dataset['first'] = '';
  return {
    el: screen(
      'settings board',
      chunky('h1', 'Settings', 'heading'),
      h(
        'div',
        { className: 'columns' },
        h('section', { className: 'sheet' }, h('h2', {}, 'Sound & stuff'), sound),
        h(
          'section',
          { className: 'sheet' },
          h('p', { className: 'sub' }, 'Click one, then press the new key. Esc cancels.'),
          keys,
        ),
      ),
      h(
        'footer',
        { className: 'row' },
        button(
          'Reset to defaults',
          () => {
            waiting = null;
            store.update(DEFAULTS);
            drawSound();
            drawKeys();
          },
          'dark',
        ),
        first,
      ),
    ).el,
    back: o.back,
    onKey: (code) => {
      if (!waiting) return false;
      const w = waiting;
      waiting = null;
      if (code !== 'Escape') store.update({ keys: rebind(store.value.keys, w.p, w.a, code) });
      drawKeys();
      return true;
    },
  };
}

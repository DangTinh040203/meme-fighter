import { characterIds, characters } from '@meme/sim';
import type { CharacterId } from '@meme/sim';
import { skins } from '../../characters/skins.ts';
import { stages } from '../../stages.ts';
import type { App, Screen } from '../app.ts';
import { fighterCanvas } from '../components/fighterCanvas.ts';
import { button, chunky, h, screen } from '../dom.ts';
import { LEVEL_NAMES, randomFighter, sideNames } from '../flow.ts';
import type { Setup } from '../flow.ts';
import { keyLabel } from '../../settings/keyLabel.ts';
import { LEVELS, SelectModel } from '../selectModel.ts';
import type { Mode, SelectStart } from '../selectModel.ts';
const SLOTS = 8;
const STAGE_SLOTS = 4;
type Side = 0 | 1;
export function selectScreen(
  app: App,
  o: { mode: Mode; start: SelectStart; back(): void; onDone(setup: Setup, start: SelectStart): void },
): Screen {
  const cells: readonly (CharacterId | null)[] = [...characterIds, null]; // null = ngẫu nhiên
  const m = new SelectModel({ mode: o.mode, cells: cells.length, stages: stages.length, start: o.start });
  const names = sideNames(o.mode);
  let done = false;
  const start = (): void => {
    if (done) return;
    done = true;
    const chars = [cells[m.cursor[0]] ?? randomFighter(), cells[m.cursor[1]] ?? randomFighter()] as const;
    o.onDone(
      { mode: o.mode, chars, stage: stages[m.stage]!, level: m.level },
      { cursor: [...m.cursor], stage: m.stage, level: m.level },
    );
  };
  const then = (fn: () => void) => () => {
    fn();
    draw();
  };

  const heading = h('h1', { className: 'chunky heading' });
  const panels = ([0, 1] as const).map((side) => {
    const view = fighterCanvas();
    const mystery = h('div', { className: 'mystery', attrs: { 'aria-hidden': 'true' } }, '?');
    const name = h('h2'),
      tag = h('p');
    const state = button(
      '',
      then(() => m.edit(side)),
      'state',
    );
    const el = h(
      'section',
      { className: `side p${side + 1}`, attrs: { 'aria-label': names[side] } },
      h('div', { className: 'pose' }, h('b', { className: 'badge' }, names[side]), view.el, mystery),
      h('div', { className: 'info' }, name, tag, state),
    );
    el.onclick = (e) => {
      if (!(e.target as Element).closest('button')) then(() => m.edit(side))();
    };
    return { el, view, mystery, name, tag, state, shown: '' };
  });

  const roster = h('div', { className: 'roster', attrs: { role: 'group', 'aria-label': 'Fighters' } });
  const tiles = cells.map((id, i) => {
    const b = h(
      'button',
      {
        type: 'button',
        className: `tile${id ? '' : ' random'}`,
        onclick: then(() => m.choose(i)),
      },
      id ? h('img', { src: skins[id].looks[0].portrait, alt: '' }) : h('i', {}, '?'),
      h('span', { className: 'tile-name' }, id ? characters[id].name : 'Random'),
      h('em', { className: 'mark one', attrs: { 'aria-hidden': 'true' } }, o.mode === 'versus' ? 'P1' : 'You'),
      h('em', { className: 'mark two', attrs: { 'aria-hidden': 'true' } }, o.mode === 'versus' ? 'P2' : names[1]),
    );
    roster.append(b);
    return b;
  });
  for (let i = cells.length; i < SLOTS; i++)
    roster.append(h('div', { className: 'tile soon' }, h('i', {}, '?'), h('span', { className: 'tile-name' }, 'Soon')));

  const stageRow = h('div', { className: 'stages', attrs: { role: 'group', 'aria-label': 'Stages' } });
  const stageTiles = stages.map((s, i) => {
    const b = h(
      'button',
      {
        type: 'button',
        className: 'stage',
        onclick: then(() => {
          m.stage = i;
        }),
      },
      h('img', { src: s.thumb, alt: '' }),
      h('span', {}, s.name),
    );
    stageRow.append(b);
    return b;
  });
  for (let i = stages.length; i < STAGE_SLOTS; i++) stageRow.append(h('div', { className: 'stage soon' }, h('span', {}, 'Soon')));

  const levels = LEVELS.map((l) =>
    button(
      LEVEL_NAMES[l],
      then(() => {
        m.level = l;
      }),
      `level ${l}`,
    ),
  );
  const go = button('FIGHT!', start, 'primary fight');
  go.dataset['first'] = '';
  const hint = h('p', { className: 'hint' });
  const { el, frame } = screen(
    'select',
    button('Back', o.back, 'small dark corner'),
    heading,
    panels[0]!.el,
    h(
      'div',
      { className: 'middle' },
      roster,
      stageRow,
      h(
        'div',
        { className: 'launch' },
        o.mode === 'cpu' &&
          h(
            'div',
            { className: 'levels', attrs: { role: 'group', 'aria-label': 'CPU difficulty' } },
            h('b', {}, 'CPU'),
            ...levels,
          ),
        go,
      ),
      hint,
    ),
    panels[1]!.el,
  );
  const backdrop = h('img', { className: 'backdrop dim', alt: '' });
  el.prepend(backdrop);

  const say = (): string => {
    if (m.ready) return 'Ready to get rekt?';
    if (o.mode === 'versus') return 'Pick your memes';
    return m.active === 0 ? 'Pick your meme' : o.mode === 'cpu' ? "Pick the CPU's meme" : 'Pick a punching bag';
  };
  const key = (p: Side, a: 'attack' | 'jump') => keyLabel(app.settings.value.keys[p][a][0]!);
  const help = (): string => {
    const both = (a: 'attack' | 'jump') => (o.mode === 'versus' ? `${key(0, a)} / ${key(1, a)}` : key(0, a));
    return m.ready
      ? `${both('attack')} fight · ←→ stage${o.mode === 'cpu' ? ' · ↑↓ difficulty' : ''} · ${both('jump')} undo`
      : `Move to choose · ${both('attack')} lock in · ${both('jump')} undo`;
  };
  function draw(): void {
    const text = say();
    if (heading.getAttribute('aria-label') !== text) {
      heading.setAttribute('aria-label', text);
      heading.replaceChildren(...chunky('h2', text).childNodes);
    }
    hint.textContent = help();
    panels.forEach((x, i) => {
      const side = i as Side,
        id = cells[m.cursor[side]] ?? null,
        twin = side === 1 && id !== null && id === cells[m.cursor[0]],
        now = `${id}:${twin}`;
      x.el.classList.toggle('active', !m.locked[side] && (o.mode === 'versus' || m.active === side));
      x.el.classList.toggle('locked', m.locked[side]);
      x.state.firstElementChild!.textContent = m.locked[side]
        ? 'Ready!'
        : o.mode === 'versus' || m.active === side
          ? 'Choosing…'
          : 'Waiting';
      x.state.setAttribute('aria-label', `${names[side]}: ${m.locked[side] ? 'ready, change' : 'choose'}`);
      if (x.shown === now) return;
      x.shown = now;
      x.name.textContent = id ? characters[id].name : 'Random';
      x.tag.textContent = id ? characters[id].tagline : 'Feeling lucky, punk?';
      x.view.el.hidden = !id;
      x.mystery.hidden = !!id;
      if (id) x.view.show(id, { look: twin ? 1 : 0, flip: side === 1 });
    });
    tiles.forEach((b, i) => {
      for (const side of [0, 1] as const) {
        b.classList.toggle(`on${side + 1}`, m.cursor[side] === i);
        b.classList.toggle(`lock${side + 1}`, m.cursor[side] === i && m.locked[side]);
      }
    });
    stageTiles.forEach((b, i) => b.setAttribute('aria-pressed', String(i === m.stage)));
    levels.forEach((b, i) => b.setAttribute('aria-pressed', String(LEVELS[i] === m.level)));
    go.classList.toggle('hot', m.ready);
    if (backdrop.getAttribute('src') !== stages[m.stage]!.image) backdrop.src = stages[m.stage]!.image;
  }
  frame.dataset['mode'] = o.mode;
  draw();
  return {
    el,
    back: o.back,
    onAction: (press) => {
      const r = m.act(press);
      if (r === 'fight') start();
      else if (r === 'leave') o.back();
      else draw();
    },
  };
}

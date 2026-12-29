import { Btn, COMBOS, characterIds, characters, stepKeys } from '@meme/sim';
import type { CharacterId, ComboStep } from '@meme/sim';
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
type Part = Action | 'side' | 'then' | '×4' | '×2';
const MOVES: readonly [keys: readonly Part[], name: string, note: string][] = [
  [['attack', '×4'], 'Chain', 'Mash it. Four hits, zero thoughts.'],
  [['up', 'attack'], 'Launch', 'Jump after them, keep hitting.'],
  [['down', 'attack'], 'Sweep', 'Ankles were never safe.'],
  [['side', 'attack'], 'Throw', 'Up close only. Beats guarding.'],
  [['side', 'skill'], 'Other skills', 'Each direction differs. Air too.'],
  [['jump', '×2'], 'Double jump', 'Physics is optional.'],
  [['down', 'dash'], 'Rush in', 'Hello there. Up + Dash flies up.'],
  [['super'], 'Super', 'Costs 1 bar.'],
  [['jump', 'then', 'super'], 'Air super', 'Costs 1 bar. Death from above.'],
  [['down', 'super'], 'Mega super', 'Costs 3 bars. Worth it.'],
  [['burst'], 'Combo escape', 'Costs 1 bar. Nope right out.'],
  [['dash'], 'Quick rise', 'When knocked down. Up, king.'],
];
/** Câu đùa của từng combo; các bước lấy từ COMBOS của sim nên luôn đúng với trận thật. */
const COMBO_NOTES: Record<string, string> = {
  'Bad Dog': 'Boop, slap, wiggle, bone. Wow.',
  'Air Bud': "No rule says a dog can't fly.",
  'Dig Site': 'Found a bone. It was yours.',
  'Gym Membership': 'Cardio first, then gains.',
  'Moon Mission': 'One-way ticket.',
  'Bone Appetit': 'Cloudy, with a chance of femurs.',
  'Leg Day': 'Nobody skips it.',
  'Three Sets': 'You are the barbell.',
  'Alley-Oop': 'Curl, jump, dunk, sit.',
  'Jawline Tax': 'Drop the beat, pay the chin.',
  'Final Form': 'Talk less. Flex more.',
  'Sigma Landing': 'The dinosaurs skipped leg day too.',
  'Wrong Password': 'Tried everything. Even the crowbar.',
  'Upstairs Neighbor': 'Sorry about the noise. And the safe.',
  'Lost and Found': 'Found your ankles instead.',
  'Breaking and Entering': 'Door was open. Still used the crowbar.',
  Jackpot: 'It was 1234 all along.',
  'Make It Rain': 'Gold is heavy. So is the safe.',
};
const BUTTON_OF: readonly [number, Action][] = [
  [Btn.UP, 'up'],
  [Btn.DOWN, 'down'],
  [Btn.ATTACK, 'attack'],
  [Btn.JUMP, 'jump'],
  [Btn.DASH, 'dash'],
  [Btn.SKILL, 'skill'],
  [Btn.SUPER, 'super'],
];
/** Các nút của một bước combo, hướng đứng trước. */
const partsOf = (step: ComboStep): Part[] => {
  const { keys, sided } = stepKeys(step);
  return [...(sided ? (['side'] as const) : []), ...BUTTON_OF.filter(([bit]) => keys & bit).map(([, a]) => a)];
};
const BARS: readonly [string, string, string][] = [
  ['hp', 'Health', 'Empty means rekt. Win 2 rounds.'],
  ['stamina', 'Stamina', 'Dash and guard drain it.'],
  ['meter', 'Super', 'Hit, guard or suffer to fill it.'],
];
export function howToScreen(app: App, o: { back(): void }): Screen {
  let who: 0 | 1 = 0,
    page: CharacterId | 'moves' = 'moves';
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
  const pages = (['moves', ...characterIds] as const).map((id) => ({
    id,
    tab: button(
      id === 'moves' ? 'Moves' : characters[id].name,
      () => {
        page = id;
        draw();
      },
      'small',
    ),
  }));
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
    pages.forEach((x) => x.tab.setAttribute('aria-pressed', String(x.id === page)));
    const one = (x: Part): Node => {
      if (x === '×4' || x === '×2') return h('strong', {}, x);
      if (x === 'then') return h('small', {}, x);
      if (x === 'side') return h('kbd', { className: `p${who + 1}` }, 'Direction');
      return cap(app.settings.value.keys[who][x][0]!, who);
    };
    const chord = (parts: readonly Part[], times: number) =>
      h(
        'span',
        { className: 'caps' },
        ...parts.flatMap((x, i) => (i ? [h('small', {}, '+'), one(x)] : [one(x)])),
        times > 1 && h('strong', {}, `×${times}`),
      );
    /** J J J viết gọn thành J ×3. */
    const chords = (steps: readonly ComboStep[]) => {
      const groups: { parts: Part[]; times: number }[] = [];
      for (const x of steps) {
        const parts = partsOf(x),
          last = groups.at(-1);
        if (last?.parts.join() === parts.join()) last.times++;
        else groups.push({ parts, times: 1 });
      }
      return groups.map((g) => chord(g.parts, g.times));
    };
    if (page !== 'moves') {
      list.replaceChildren(
        ...COMBOS[page]
          .filter((c) => c.guide)
          .map((c) =>
            h(
              'div',
              { className: 'combo' },
              h('b', {}, c.name),
              h('p', {}, COMBO_NOTES[c.name]),
              c.bars > 0 && h('em', {}, c.bars === 1 ? '1 bar' : `${c.bars} bars`),
              h('div', { className: 'steps' }, ...chords(c.steps)),
            ),
          ),
        h('p', { className: 'tip' }, 'Press the next key as soon as a hit lands. A bit early is fine.'),
      );
      return;
    }
    list.replaceChildren(
      ...MOVES.map(([parts, name, note]) =>
        h(
          'div',
          { className: 'move' },
          h(
            'span',
            { className: 'caps' },
            ...parts.flatMap((x, i) =>
              i && !x.startsWith('×') && x !== 'then' && parts[i - 1] !== 'then' ? [h('small', {}, '+'), one(x)] : [one(x)],
            ),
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
          h('header', {}, h('div', { className: 'row' }, ...pages.map((x) => x.tab)), h('div', { className: 'row' }, ...tabs)),
          list,
        ),
      ),
      h('footer', { className: 'row' }, h('p', { className: 'hint' }, 'Esc pauses a fight. Gamepads just work.'), first),
    ).el,
    back: o.back,
  };
}

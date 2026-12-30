import { Btn, COMBOS, characterIds, characters, forms, stepKeys } from '@meme/sim';
import type { CharacterId, Combo, ComboStep, MoveId } from '@meme/sim';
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
  [['attack', '×4'], 'Chain', 'Mash it or just hold it. Zero thoughts.'],
  [['up', 'attack'], 'Launch', 'Jump after them. Some kick higher.'],
  [['down', 'attack'], 'Sweep', 'Ankles were never safe.'],
  [['side', 'attack'], 'Throw', 'Up close only. Beats guarding.'],
  [['side', 'skill'], 'Other skills', 'Each direction differs. Air too.'],
  [['skill', 'then', 'skill'], 'Follow-up', 'Part two. Or keep holding Skill.'],
  [['jump', '×2'], 'Double jump', 'Physics is optional.'],
  [['down', 'dash'], 'Rush in', 'Hello there. Up + Dash flies up.'],
  [['up', 'super'], 'Power-up', 'Costs 1 bar. Snack, flex or vanish.'],
  [['super'], 'Super', 'Costs 1 bar.'],
  [['jump', 'then', 'super'], 'Air super', 'Costs 1 bar. Death from above.'],
  [['down', 'super'], 'Mega super', 'Costs 3 of 4 bars. Worth it.'],
  [['attack', 'jump'], 'Transform', 'Costs 3 of 4 bars. Lasts 12 seconds. Mega super then costs 1 bar and ends it.'],
  [['burst'], 'Combo escape', 'Costs 1 bar. Nope right out.'],
  [['dash'], 'Quick rise', 'When knocked down. Up, king.'],
];
/** Chiêu riêng của từng người; tên lấy từ sim, ở đây chỉ kể nó làm gì. */
const KIT_KEYS: readonly [move: MoveId, keys: readonly Part[]][] = [
  ['neutralS', ['skill']],
  ['forwardS', ['side', 'skill']],
  ['upS', ['up', 'skill']],
  ['downS', ['down', 'skill']],
  ['extra', ['skill', 'then', 'skill']],
  ['airS', ['jump', 'then', 'skill']],
  ['support', ['up', 'super']],
  ['transform', ['attack', 'jump']],
];
const KIT_NOTES: Readonly<Record<CharacterId, Partial<Record<MoveId, string>>>> = {
  doge: {
    neutralS: 'Boomerbone: hits going out and coming back. Hold U: Fetch!',
    forwardS: 'Zoomies: runs through them again and again. Then 5 fast seconds.',
    upS: 'A rocket carries both up. Hold U: Bad Landing.',
    downS: 'A fake Doge that explodes. Same keys again: boom now.',
    extra: 'Teleports to the bone and bites.',
    extra2: 'Belly first. They bounce, so keep hitting.',
    airS: 'Head Bonk: stomp, bounce off. Twice knocks down.',
    support: 'Eats a snack, heals. Get hit and the snack is gone.',
    transform: '12 seconds: Swole Doge. All new moves: fire, quakes, a tornado, a train.',
  },
  gigachad: {
    neutralS: 'Hold to load it. On hit they just stand there. Use that.',
    forwardS: 'Express delivery to the floor. They bounce, you follow.',
    upS: 'Catches flyers and the already dizzy. Hold: the chin pulls.',
    downS: 'One flex pops them up. Hit the flex and regret it.',
    extra: 'Gravity of the Jawline, after Catch Of The Day.',
    airS: 'Straight down. On hit they stay put: keep going.',
    support: '6 seconds: longer reach, no flinching, heals on hit.',
    ult: 'Walks through everything. One finger. Grabs stop him.',
    throwJ: 'Every grab: 3% stronger, up to five.',
  },
  locksmith: {
    neutralS: 'Chains them to the spot. Their U is locked for 3 seconds.',
    forwardS: 'In one door, out behind them. Hold U for the dial.',
    upS: 'Hooks them and goes up. Then J, J, U in the air.',
    downS: 'An open safe. It shuts, then it spits them up.',
    extra: 'After Back Door: cracks them open. K or W + J next.',
    airS: 'Nails them to the floor with keys. Then J, J, J.',
    support: 'Invisible for 4 seconds. First hit hurts more.',
    transform: '12 seconds as an engineer: ruler, tape, stamp, crane.',
  },
  oiia: {
    neutralS: 'A copy runs in from behind. On hit: jump or W + J.',
    forwardS: 'Same sandwich, same bread.',
    upS: 'Carries them into the sky. Again: Big Spin.',
    downS: 'Yells twice. Again: much louder, from anywhere.',
    extra: 'After OIIA!: a wall of noise.',
    airS: 'Throws a fidget spinner at the floor.',
    support: 'Lifts a whole moon with a friend. Drops it on you.',
    transform: '12 golden seconds: claws, blinks, a comet and a long sunbeam.',
  },
  cocky: {
    neutralS: 'A bag, over your head. On hit, hold U: he flies in feet first.',
    forwardS: 'Way too many kicks, all forward. Then W + U or W + J.',
    upS: 'Kicks his way up. Again: heel first, back down. They stay standing.',
    downS: 'Digs like a chicken. Dirt in the face, long stun.',
    extra: 'After Bag Head: a flying kick from anywhere.',
    airS: 'Lays an egg. The egg has opinions.',
    support: 'Hold to crow: +4% each, up to four. Get hit mid-crow: all gone.',
    transform: '12 seconds as his own grandpa: slow, long reach, hat, scarf, chicks.',
  },
};
/** Trong KIT_NOTES phím viết bằng chữ cái mặc định của người 1; lúc hiện ra thì đổi thành phím thật của người đang xem. */
const NOTE_KEYS: Readonly<Record<string, Action>> = { W: 'up', S: 'down', J: 'attack', K: 'jump', U: 'skill', I: 'super' };
/** Câu đùa của từng combo; các bước lấy từ COMBOS của sim nên luôn đúng với trận thật. */
const COMBO_NOTES: Record<string, string> = {
  'Six Piece Nugget': 'Sauce not included.',
  'Combo Meal': 'Would you like kicks with that?',
  'Left Holding the Bag': 'It is on your head.',
  'Why He Crossed the Road': 'To kick you.',
  'Frequent Flyer': 'For a bird that cannot fly.',
  'Free Delivery': 'Right to your face.',
  'Wing It': 'He had no plan. It worked.',
  'Peck, Peck, Yeet': 'In that order.',
  'Bagging Groceries': 'You are the groceries.',
  'Curbside Pickup': 'He picked. You went up.',
  'Drum Circle': 'Two drums. Both are thighs.',
  'Rain of Feet': 'Cloudy, with a chance of claws.',
  'Snooze Button': 'There is no snooze button.',
  'Five in the Morning': 'The whole street is up now.',
  'Noise Complaint': 'Filed. Ignored.',
  'Hat Rack': 'You are the rack.',
  'In No Hurry': 'He had all day.',
  'Second Helping': 'Grandpa says you look thin.',
  'Over the Shoulder': 'Like a rice sack.',
  'Feeding Time': 'They eat ankles.',
  'Reserved Seating': 'It was his seat.',
  'Eyes Closed': 'He did not even look.',
  'Dinner, Then a Nap': 'You get the nap.',
  'Doggy Bag': 'For a very big dog.',
  'Catch of the Day': 'Threw you back.',
  'Five Star Scratch': 'Would scratch again.',
  'Alarm Clock': 'Good morning. From above.',
  'Up, Down, Around': 'Gravity is a suggestion.',
  'Sunset Boulevard': 'The sun sets. On you.',
  'Sunrise Service': 'Wear sunscreen.',
  'Halo Effect': 'Looks innocent.',
  'Fetch!': 'Throw, teleport, bite, regret.',
  'Such Rocket': 'Much up. Very down.',
  'Stick, Not Ball': 'He brings it back himself.',
  'Bone Breaker': 'Corner of the yard.',
  'Head Pats': 'Pat pat bonk.',
  'Lick, Yeet, Rocket': 'In that order.',
  'Go Long': 'Way too long.',
  'Leg Day Earthquake': 'The neighbors felt it.',
  'Wave Goodbye': 'BONK goes the floor.',
  'Moon Slam': 'What goes up is very heavy.',
  'Protein Snack': 'Chew, then storm.',
  'Bad Dog': 'Boop, slap, wiggle, bone. Wow.',
  'Air Bud': "No rule says a dog can't fly.",
  'Dig Site': 'Found a bone. It was yours.',
  'Gym Membership': 'Cardio first, then gains.',
  'Moon Mission': 'One-way ticket.',
  'Good Boy Marathon': 'Up, down, around, up again.',
  'Whole Dog Park': 'Every dog. One you.',
  'Two Sticks': 'He wanted both.',
  'Cardio Day': 'With asteroids.',
  'Extinction Event': 'It worked on the dinosaurs.',
  'Bone Appetit': 'Cloudy, with a chance of femurs.',
  'Leg Day': 'Nobody skips it.',
  'Three Sets': 'You are the barbell.',
  'Wall Sit': 'Sit on the wall. All of you.',
  'Slam Dunk Contest': 'Nobody else entered.',
  'Spot Me': 'Run over, lift you.',
  'Free Spotter': 'He spots you. From the floor.',
  'Chin Check': 'Is it still there?',
  'Elevator Music': 'Going up. Going nowhere.',
  'Chin Reaction': 'Up, then back again.',
  'Black Hole Chin': 'Nothing escapes it.',
  'Full Body Day': 'Arms, chest, chin.',
  'Gains Goblin': 'Throw, sip, throw again.',
  'Loading Complete': '99%... 99%... delivered.',
  'Alley-Oop': 'Curl, jump, dunk, sit.',
  'Jawline Tax': 'Jump now, pay later.',
  'Final Form': 'Talk less. Flex more.',
  'Sigma Landing': 'The dinosaurs skipped leg day too.',
  'Wrong Password': 'Locked out. Then locked in.',
  'Upstairs Neighbor': 'Sorry about the noise. And the keys.',
  'Lost and Found': 'Found you. In a safe.',
  'Breaking and Entering': 'He used the door. Both of them.',
  Jackpot: 'It was 1234 all along.',
  'Make It Rain': 'Gold is heavy. So is the safe.',
  Walkies: 'Who wants to go outside?',
  'Fake Doge News': 'Do not trust every Doge online.',
  'Zoomie Overload': 'Three a.m. energy.',
  'Swole Patrol': 'Every day is arm day.',
  'Come Here, Bro': 'Hug first, questions later.',
  'Drop and Give Me One': 'One push-up. Yours.',
  'Pre-Workout': 'Scoop, shake, ship.',
  'Too Big to Fail': 'The bank called. It wants the chin.',
  'Behind You': 'Your phone was in my pocket.',
  'Inside Job': 'It is always the locksmith.',
  'Full Heist': 'Took the lock, the key and the ceiling.',
  'Express Shipping': 'Signature required. On your face.',
  'Penthouse Safe': 'Watch your head.',
  'Return to Sender': 'Locked, then sent by air mail.',
  'No Refunds': 'All boxes are final.',
  'Storage Wars': 'Sold, to the person on the floor.',
  'Smash and Grab': 'Mostly smash.',
  'Vanishing Act': 'Now you see the lock.',
  'Perfect Crime': 'No witnesses. Three padlocks.',
  'Locked In': 'The corner was the safe all along.',
  'Final Final v3': 'This one is really the last one.',
  'Crane Operator': 'He watched one video about it.',
  'Everything Must Go': 'Including you.',
  'Scope Creep': 'One small change. Eight times.',
  'Client Sign-Off': 'Sign here. And here. And under this wall.',
  Overtime: 'Paid by the hour, hits by the second.',
  'Use Your Inside Voice': 'He does not have one.',
  'Spin Cycle': 'Do not put cats in the washer.',
  'Copy, Paste, Spin': 'Ctrl + C, Ctrl + Meow.',
  'Sandwich to Go': 'You are the ham.',
  'Nine Lives': 'He used three. You used one.',
  'Infinite Cat Glitch': 'The devs know. The devs are cats.',
  'Loud and Fast': 'Like 4 a.m. in the hallway.',
  Meowtiplayer: 'Two players. Same cat.',
  'Moon Landing': 'One small paw.',
  'Cat-astrophe': 'The vase was next.',
  'Ceiling Fan': 'Biggest fan of yours.',
  'Herding Cats': 'It went as planned. For the cats.',
  'Whole Shelter': 'They all came for you.',
  'Adopt Them All': 'You said you wanted one more.',
  'Golden Retriever': 'Still a cat. Do not ask.',
  'Here, There, Everywhere': 'Check behind you. And behind that.',
  'Gold Rush': 'Shiny, loud, and in your face.',
  'Cat Tower': 'Going up. Way up.',
  'Cat in Orbit': 'Hold the keys. Enjoy the view.',
  'Ninth Life in Space': 'Houston, we have a tabby.',
  'Satellite Dish': 'Now showing: only cats.',
};
const PAGE_SIZE = 4;
/** Combo của một người, chia từng trang: hay dùng trước, khó hơn sau, cuối cùng là của dạng biến hình. */
export function comboPages(id: CharacterId): readonly { title: string; combos: readonly Combo[] }[] {
  const all = COMBOS[id];
  const groups: readonly [string, readonly Combo[]][] = [
    ['Start here', all.filter((c) => c.guide && !c.form)],
    ['More combos', all.filter((c) => !c.guide && !c.form)],
    [`${forms[id]?.moves.transform.name ?? ''} only`, all.filter((c) => c.form)],
  ];
  return groups.flatMap(([title, list]) =>
    Array.from({ length: Math.ceil(list.length / PAGE_SIZE) }, (_, k) => ({
      title,
      combos: list.slice(k * PAGE_SIZE, (k + 1) * PAGE_SIZE),
    })),
  );
}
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
    page: CharacterId | 'moves' = 'moves',
    view: 'kit' | 'combos' = 'kit',
    leaf = 0;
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
        leaf = 0;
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
  const views = (['kit', 'combos'] as const).map((id) => ({
    id,
    tab: button(
      id === 'kit' ? 'Skills' : 'Combos',
      () => {
        view = id;
        leaf = 0;
        draw();
      },
      'small',
    ),
  }));
  const turn = (by: 1 | -1) => () => {
    const n = page === 'moves' ? 1 : comboPages(page).length;
    leaf = (leaf + by + n) % n;
    draw();
  };
  const title = h('b', { className: 'leaf' });
  const pager = h('div', { className: 'row' }, button('Previous', turn(-1), 'small'), title, button('Next', turn(1), 'small'));
  const second = h('div', { className: 'row second' }, ...views.map((x) => x.tab), pager);
  const draw = () => {
    second.hidden = page === 'moves';
    pager.hidden = page === 'moves' || view === 'kit';
    views.forEach((x) => x.tab.setAttribute('aria-pressed', String(x.id === view)));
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
    /** Các nút của một chiêu: dấu cộng giữa hai nút bấm cùng lúc, chữ "then" giữa hai lần bấm. */
    const combo = (parts: readonly Part[]) =>
      h(
        'span',
        { className: 'caps' },
        ...parts.flatMap((x, i) =>
          i && !x.startsWith('×') && x !== 'then' && parts[i - 1] !== 'then' ? [h('small', {}, '+'), one(x)] : [one(x)],
        ),
      );
    if (page !== 'moves' && view === 'kit') {
      const own = app.settings.value.keys[who],
        told = (note: string) => note.replace(/\b[WSJKUI]\b/g, (c) => keyLabel(own[NOTE_KEYS[c]!][0]!));
      const id = page;
      list.replaceChildren(
        ...KIT_KEYS.filter(([move]) => KIT_NOTES[id][move]).map(([move, parts]) =>
          h(
            'div',
            { className: 'move kit' },
            combo(parts),
            h('b', {}, characters[id].moves[move].name),
            h('p', {}, told(KIT_NOTES[id][move]!)),
          ),
        ),
      );
      return;
    }
    if (page !== 'moves') {
      const leaves = comboPages(page),
        now = leaves[leaf]!;
      title.textContent = `${now.title} (${leaf + 1}/${leaves.length})`;
      list.replaceChildren(
        ...now.combos.map((c) =>
          h(
            'div',
            { className: 'combo' },
            h('b', {}, c.name),
            h('p', {}, COMBO_NOTES[c.name] ?? (c.corner ? 'Only next to a wall.' : '')),
            c.bars > 0 && h('em', {}, c.bars === 1 ? '1 bar' : `${c.bars} bars`),
            h('div', { className: 'steps' }, ...chords(c.steps)),
          ),
        ),
      );
      return;
    }
    list.replaceChildren(
      ...MOVES.map(([parts, name, note]) => h('div', { className: 'move' }, combo(parts), h('b', {}, name), h('p', {}, note))),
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
          second,
          list,
        ),
      ),
      h(
        'footer',
        { className: 'row' },
        h(
          'p',
          { className: 'hint' },
          'Holding a key counts: hold J to keep punching, hold U for the second part. Tap a side twice to dash. Esc pauses.',
        ),
        first,
      ),
    ).el,
    back: o.back,
  };
}

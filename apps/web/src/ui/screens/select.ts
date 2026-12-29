import { characters } from '@meme/sim';
import type { CharacterId } from '@meme/sim';
import { skins } from '../../characters/skins.ts';
import type { App, Screen } from '../app.ts';
export type Mode = 'versus' | 'training' | 'cpu';
export function selectScreen(app: App, o: { mode: Mode; onDone(p1: CharacterId, p2: CharacterId): void }): Screen {
  const ids = Object.keys(characters) as CharacterId[];
  const el = document.createElement('div');
  el.className = 'menu';
  const h = document.createElement('h1');
  const cards = document.createElement('div');
  cards.className = 'cards';
  el.append(h, cards);
  const cursor = [0, 1];
  const picked: (CharacterId | null)[] = [null, null];
  let done = false;
  const turn = (): 0 | 1 => (picked[0] === null ? 0 : 1);
  const buttons = ids.map((id, i) => {
    const b = document.createElement('button');
    b.className = 'card';
    const c = characters[id];
    b.innerHTML = '<img alt=""><b></b><div class="tag"></div>';
    b.querySelector('img')!.src = skins[id].looks[0].portrait;
    b.querySelector('b')!.textContent = c.name;
    b.querySelector('div')!.textContent = c.tagline;
    b.onclick = () => pick(turn(), i);
    cards.append(b);
    return b;
  });
  const draw = () => {
    h.textContent =
      picked[0] && o.mode !== 'versus'
        ? o.mode === 'cpu'
          ? 'Choose the CPU fighter'
          : 'Choose the dummy'
        : 'Choose your fighter';
    buttons.forEach((b, i) => {
      b.classList.toggle('p1', cursor[0] === i);
      b.classList.toggle('p2', cursor[1] === i);
    });
  };
  function pick(p: 0 | 1, i: number) {
    if (done || picked[p]) return;
    cursor[p] = i;
    picked[p] = ids[i]!;
    draw();
    if (picked[0] && picked[1]) {
      done = true;
      o.onDone(picked[0], picked[1]);
    }
  }
  const move = (p: 0 | 1, d: number) => {
    if (!picked[p]) {
      cursor[p] = Math.max(0, Math.min(ids.length - 1, cursor[p]! + d));
      draw();
    }
  };
  draw();
  return {
    el,
    onKey: (code) => {
      const [a, b] = app.settings.value.keys;
      const act = (k: typeof a, p: 0 | 1) => {
        if (k.left.includes(code)) move(p, -1);
        else if (k.right.includes(code)) move(p, 1);
        else if (k.attack.includes(code)) pick(p, cursor[p]!);
      };
      act(a, o.mode === 'versus' ? 0 : turn());
      if (o.mode === 'versus') act(b, 1);
    },
  };
}

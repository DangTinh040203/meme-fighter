import type { Action } from '../../input/keyboard.ts';
import { keyLabel } from '../../settings/keyLabel.ts';
import { DEFAULTS, rebind } from '../../settings/settings.ts';
import type { App, Screen } from '../app.ts';
const ROWS: readonly [Action, string][] = [
  ['left', 'Trái'],
  ['right', 'Phải'],
  ['up', 'Lên'],
  ['down', 'Đỡ'],
  ['attack', 'Đánh'],
  ['jump', 'Nhảy'],
  ['dash', 'Lướt'],
  ['skill', 'Chiêu'],
  ['super', 'Tuyệt chiêu'],
  ['burst', 'Thoát combo'],
];
export function settingsScreen(app: App, o: { back(): void }): Screen {
  const el = document.createElement('div');
  el.className = 'menu settings';
  const store = app.settings;
  let waiting: { p: 0 | 1; a: Action } | null = null;
  const draw = (): void => {
    const s = store.value;
    el.replaceChildren();
    const h = document.createElement('h1');
    h.textContent = 'Cài đặt';
    el.append(h);
    for (const [k, name] of [
      ['master', 'Âm lượng chung'],
      ['music', 'Nhạc'],
      ['sfx', 'Hiệu ứng'],
    ] as const) {
      const l = document.createElement('label');
      l.textContent = `${name} `;
      const i = document.createElement('input');
      i.type = 'range';
      i.min = '0';
      i.max = '100';
      i.value = String(s.volume[k]);
      i.oninput = () => store.update({ volume: { ...store.value.volume, [k]: Number(i.value) } });
      l.append(i);
      el.append(l);
    }
    const mute = document.createElement('label');
    const c = document.createElement('input');
    c.type = 'checkbox';
    c.checked = s.muted;
    c.onchange = () => store.update({ muted: c.checked });
    mute.append(c, ' Tắt tiếng');
    el.append(mute);
    const d = document.createElement('label');
    d.textContent = 'Độ trễ phím khi online ';
    const sel = document.createElement('select');
    for (let i = 0; i <= 4; i++) sel.append(new Option(`${i} khung`, String(i), false, i === s.inputDelay));
    sel.onchange = () => store.update({ inputDelay: Number(sel.value) });
    d.append(sel);
    el.append(d);
    const grid = document.createElement('div');
    grid.className = 'keys';
    for (const [a, name] of ROWS) {
      const t = document.createElement('span');
      t.textContent = name;
      grid.append(t);
      for (const p of [0, 1] as const) {
        const b = document.createElement('button');
        const keys = s.keys[p][a].map(keyLabel).join(' hoặc ');
        const on = waiting?.p === p && waiting.a === a;
        b.textContent = on ? 'Bấm phím mới…' : keys;
        b.setAttribute('aria-label', `Người ${p + 1}, ${name}: ${on ? 'đang chờ' : keys}`);
        b.onclick = () => {
          waiting = { p, a };
          draw();
        };
        grid.append(b);
      }
    }
    el.append(grid);
    const reset = document.createElement('button');
    reset.textContent = 'Đặt lại mặc định';
    reset.onclick = () => {
      store.update(DEFAULTS);
      draw();
    };
    const done = document.createElement('button');
    done.textContent = 'Xong';
    done.onclick = o.back;
    el.append(reset, done);
  };
  draw();
  return {
    el,
    onKey: (code) => {
      if (!waiting) {
        if (code === 'Escape') o.back();
        return;
      }
      const w = waiting;
      waiting = null;
      if (code !== 'Escape') store.update({ keys: rebind(store.value.keys, w.p, w.a, code) });
      draw();
    },
  };
}

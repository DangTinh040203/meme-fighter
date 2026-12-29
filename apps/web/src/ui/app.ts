import type { GameState } from '@meme/sim';
import type { Match } from '../match/match.ts';
import type { SettingsStore } from '../settings/settings.ts';
import type { GameHost } from '../render/gameHost.ts';
import { pauseScreen } from './screens/pause.ts';
export interface Screen {
  readonly el: HTMLElement;
  onKey?(code: string): void;
  dispose?(): void;
}
export interface MatchOptions {
  create(): Match;
  panel?: HTMLElement;
  onEnd(state: Readonly<GameState>): void;
  onQuit(): void;
}
const RESULT_DELAY_MS = 2000;
const debug = new URLSearchParams(location.search).has('debug');
export class App {
  readonly settings: SettingsStore;
  #root: HTMLElement;
  #host: GameHost;
  #screen: Screen | null = null;
  #match: Match | null = null;
  #opts: MatchOptions | null = null;
  #poll = 0;
  constructor(root: HTMLElement, host: GameHost, settings: SettingsStore) {
    this.settings = settings;
    this.#root = root;
    this.#host = host;
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (e.code === 'Escape' && this.#match) {
        this.#togglePause();
        return;
      }
      this.#screen?.onKey?.(e.code);
    });
  }
  get playing(): boolean {
    return this.#match !== null;
  }
  show(screen: Screen | null): void {
    this.#screen?.dispose?.();
    this.#screen?.el.remove();
    this.#screen = screen;
    if (screen) {
      this.#root.append(screen.el);
      screen.el.querySelector('button')?.focus();
    }
  }
  startMatch(o: MatchOptions): void {
    if (this.#match) return;
    const m = o.create();
    this.#match = m;
    this.#opts = o;
    this.show(null);
    this.#host.play(m);
    if (o.panel) this.#root.append(o.panel);
    if (debug)
      Object.assign(window, {
        __meme: {
          match: m,
          skip: (n: number) => {
            for (let i = 0; i < n; i++) m.tick();
          },
        },
      });
    let since = 0;
    this.#poll = window.setInterval(() => {
      if (m.status !== 'ended') return;
      since ||= performance.now();
      if (performance.now() - since >= RESULT_DELAY_MS) {
        const s = m.state;
        this.#stop();
        o.onEnd(s);
      }
    }, 100);
  }
  #togglePause(): void {
    if (this.#screen) {
      this.show(null);
      this.#host.pause(false);
      return;
    }
    this.#host.pause(true);
    this.show(
      pauseScreen({
        resume: () => this.#togglePause(),
        quit: () => {
          const o = this.#opts;
          this.#stop();
          o?.onQuit();
        },
      }),
    );
  }
  #stop(): void {
    clearInterval(this.#poll);
    this.#opts?.panel?.remove();
    this.#host.stop();
    this.#match?.dispose();
    this.#match = null;
    this.#opts = null;
    this.show(null);
  }
}
export function menu(title: string, buttons: readonly [string, () => void][], note = ''): HTMLElement {
  const el = document.createElement('div');
  el.className = 'menu';
  const h = document.createElement('h1');
  h.textContent = title;
  el.append(h);
  if (note) {
    const p = document.createElement('p');
    p.textContent = note;
    el.append(p);
  }
  for (const [label, fn] of buttons) {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = fn;
    el.append(b);
  }
  return el;
}

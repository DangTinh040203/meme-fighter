import { Btn } from '@meme/sim';
import type { GameState } from '@meme/sim';
import { GamepadSource, padsForVersus } from '../input/gamepad.ts';
import type { Match } from '../match/match.ts';
import type { SettingsStore } from '../settings/settings.ts';
import type { GameHost } from '../render/gameHost.ts';
import type { Stage } from '../stages.ts';
import { calm } from './dom.ts';
import { moveFocus, navOf } from './nav.ts';
import type { NavAction, NavPress } from './nav.ts';
import { howToScreen } from './screens/howTo.ts';
import { pauseScreen } from './screens/pause.ts';
export interface Screen {
  readonly el: HTMLElement;
  /** xem phím trước mọi thứ khác; trả về true = đã dùng phím này */
  onKey?(code: string): boolean;
  /** tự xử lý di chuyển trong menu; bỏ trống thì chuyển ô chọn theo hướng */
  onAction?(press: NavPress): void;
  back?(): void;
  dispose?(): void;
}
export interface MatchOptions {
  create(): Match;
  stage: Stage;
  panel?: HTMLElement;
  onEnd(state: Readonly<GameState>): void;
  onReselect(): void;
  onQuit(): void;
}
const RESULT_DELAY_MS = 2000;
const PAD: readonly [number, NavAction][] = [
  [Btn.LEFT, 'left'],
  [Btn.RIGHT, 'right'],
  [Btn.UP, 'up'],
  [Btn.DOWN, 'down'],
  [Btn.ATTACK | Btn.JUMP, 'ok'],
  [Btn.DASH, 'back'],
];
const START = 9;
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
      const paused = this.#match !== null && this.#screen !== null;
      if (this.#key(e)) e.preventDefault();
      // phím bấm trong bảng tạm dừng không được lọt xuống trận thành một cú đấm
      if (paused && e.code !== 'F1') e.stopImmediatePropagation();
    });
    window.addEventListener('pointerdown', () => delete root.dataset['nav']);
    this.#watchPads();
  }
  /** gọi khi đã biết ai đánh ai, ở sân nào */
  warm: GameHost['warm'] = (chars, stage) => this.#host.warm(chars, stage);
  get playing(): boolean {
    return this.#match !== null;
  }
  show(screen: Screen | null): void {
    this.#screen?.dispose?.();
    this.#screen?.el.remove();
    this.#screen = screen;
    if (!screen) return;
    this.#root.append(screen.el);
    (screen.el.querySelector<HTMLElement>('[data-first]') ?? screen.el.querySelector('button'))?.focus({ preventScroll: true });
  }
  /** Đổi màn hình có tấm rèm chéo quét ngang; màn mới dùng được ngay, không phải chờ rèm. */
  go(screen: Screen | null): void {
    this.show(screen);
    this.#wipe();
  }
  startMatch(o: MatchOptions): void {
    if (this.#match) return;
    const m = o.create();
    this.#match = m;
    this.#opts = o;
    this.go(null);
    this.#host.play(m, o.stage);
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
  pause(): void {
    if (!this.#match) return;
    this.#host.pause(true);
    const leave = (then: (o: MatchOptions) => void) => () => {
      const o = this.#opts;
      this.#stop();
      if (o) then(o);
    };
    this.show(
      pauseScreen({
        resume: () => {
          this.show(null);
          this.#host.pause(false);
        },
        howTo: () => this.show(howToScreen(this, { back: () => this.pause() })),
        reselect: leave((o) => o.onReselect()),
        quit: leave((o) => o.onQuit()),
      }),
    );
  }
  /** true = phím đã được menu dùng */
  #key(e: KeyboardEvent): boolean {
    const s = this.#screen;
    if (!s) {
      if (e.code === 'Escape' && this.#match) this.pause();
      return false;
    }
    if (s.onKey?.(e.code)) return true;
    if (e.code === 'Escape') {
      s.back?.();
      return true;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    const press = navOf(this.settings.value.keys, e.code);
    if (!press) return false;
    const range = e.target instanceof HTMLInputElement && e.target.type === 'range';
    if (range && (press.a === 'left' || press.a === 'right')) return false; // để thanh trượt tự chạy
    this.#act(press);
    return true;
  }
  #act(press: NavPress): void {
    const s = this.#screen;
    if (!s) return;
    this.#root.dataset['nav'] = '';
    if (s.onAction) s.onAction(press);
    else if (press.a === 'back') s.back?.();
    else moveFocus(s.el, press.a);
  }
  /** Tay cầm trong menu: chỉ tính lúc nút vừa bấm xuống. */
  #watchPads(): void {
    const held = [0, 0];
    let start = false;
    const look = (): void => {
      requestAnimationFrame(look);
      const pads = navigator.getGamepads().filter((p) => p?.connected);
      if (pads.length === 0) return;
      const nowStart = pads.some((p) => p!.buttons[START]?.pressed);
      if (nowStart && !start) {
        if (this.#screen) this.#act({ p: 0, a: 'ok' });
        else this.pause();
      }
      start = nowStart;
      padsForVersus().forEach((n, i) => {
        if (n === null) return;
        const v = new GamepadSource(n).read(),
          fresh = v & ~held[i]!;
        held[i] = v;
        for (const [bits, a] of PAD) if (fresh & bits && this.#screen) this.#act({ p: i as 0 | 1, a });
      });
    };
    requestAnimationFrame(look);
  }
  #wipe(): void {
    const el = document.getElementById('wipe');
    if (!el || calm()) return;
    el.getAnimations().forEach((a) => a.cancel());
    el.animate(
      [
        { transform: 'translateX(0) skewX(-12deg)', visibility: 'visible' },
        { transform: 'translateX(130%) skewX(-12deg)', visibility: 'visible' },
      ],
      { duration: 380, easing: 'cubic-bezier(.6,0,.3,1)' },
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

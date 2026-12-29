import { characterIds } from '@meme/sim';
import type { CharacterId } from '@meme/sim';
import { createAi } from '../ai/ai.ts';
import { sound } from '../audio/sound.ts';
import type { AiLevel } from '../ai/params.ts';
import { AnySource, GamepadSource, padsForVersus } from '../input/gamepad.ts';
import { DoubleTapDash } from '../input/doubleTap.ts';
import { KeyboardSource } from '../input/keyboard.ts';
import type { InputSource } from '../input/keyboard.ts';
import { LocalMatch } from '../match/match.ts';
import type { Stage } from '../stages.ts';
import { DummySource } from '../training/dummy.ts';
import type { App } from './app.ts';
import { h } from './dom.ts';
import { resultScreen } from './screens/result.ts';
import { selectScreen } from './screens/select.ts';
import { titleScreen } from './screens/title.ts';
import { vsScreen } from './screens/vs.ts';
import type { Mode, SelectStart } from './selectModel.ts';
export const LEVEL_NAMES: Record<AiLevel, string> = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };
export interface Setup {
  mode: Mode;
  chars: readonly [CharacterId, CharacterId];
  stage: Stage;
  level: AiLevel;
}
export const sideNames = (mode: Mode): readonly [string, string] =>
  mode === 'versus' ? ['Player 1', 'Player 2'] : ['You', mode === 'cpu' ? 'CPU' : 'Dummy'];
/** lựa chọn lần trước, để quay lại màn chọn không phải làm lại từ đầu */
let last: SelectStart = { cursor: [0, 1], stage: 0, level: 'easy' };
export const home = (app: App): void => app.go(titleScreen(app));
export function choose(app: App, mode: Mode): void {
  void sound.say('ready', true);
  app.go(
    selectScreen(app, {
      mode,
      start: last,
      back: () => home(app),
      onDone: (setup, start) => {
        last = start;
        app.warm(setup.chars, setup.stage);
        app.go(vsScreen(setup, () => fight(app, setup)));
      },
    }),
  );
}
export const randomFighter = (): CharacterId => characterIds[Math.floor(Math.random() * characterIds.length)]!;
function matchBar(app: App, text: string | null): HTMLElement {
  const stop = h('button', {
    type: 'button',
    className: 'btn tiny',
    tabIndex: -1, // không bao giờ giữ focus, kẻo phím trong trận bấm trúng nó
    onclick: () => app.pause(),
    onmousedown: (e: MouseEvent) => e.preventDefault(),
  });
  stop.append(h('span', {}, 'Pause'));
  return h('div', { className: 'frame matchbar' }, h('div', {}, text !== null && h('b', { className: 'chip' }, text), stop));
}
export function fight(app: App, setup: Setup): void {
  const { mode, chars, stage, level } = setup;
  const human = (p: 0 | 1, pad: number | null): InputSource =>
    new DoubleTapDash(new AnySource(new KeyboardSource(window, app.settings.value.keys[p]), ...(pad === null ? [] : [new GamepadSource(pad)])));
  const training = mode === 'training';
  const cpu = mode === 'cpu';
  const pads = training || cpu ? ([0, null] as const) : padsForVersus();
  app.startMatch({
    stage,
    create: () =>
      new LocalMatch({
        characters: chars,
        sources: [
          human(0, pads[0]),
          training
            ? new DummySource(1)
            : cpu
              ? createAi({ level, seed: Math.floor(Math.random() * 2 ** 32), me: 1 })
              : human(1, pads[1]),
        ],
        ...(training ? { rules: { infiniteTime: true, autoRefill: true } } : {}),
      }),
    panel: matchBar(app, cpu ? `CPU: ${LEVEL_NAMES[level]}` : training ? 'Training' : null),
    onQuit: () => home(app),
    onReselect: () => choose(app, mode),
    onEnd: (state) =>
      app.go(
        resultScreen({
          state,
          setup,
          again: () => fight(app, setup),
          reselect: () => choose(app, mode),
          home: () => home(app),
        }),
      ),
  });
}

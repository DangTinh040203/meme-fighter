import type { CharacterId } from '@meme/sim';
import { AnySource, GamepadSource, padsForVersus } from '../../input/gamepad.ts';
import { KeyboardSource } from '../../input/keyboard.ts';
import type { InputSource } from '../../input/keyboard.ts';
import { keyLabel } from '../../settings/keyLabel.ts';
import { LocalMatch } from '../../match/match.ts';
import { AdvantageMeter } from '../../training/advantageMeter.ts';
import { DummySource } from '../../training/dummy.ts';
import { menu } from '../app.ts';
import type { App, Screen } from '../app.ts';
import { resultScreen } from './result.ts';
import { selectScreen } from './select.ts';
import { settingsScreen } from './settings.ts';
import { LEVEL_NAMES, levelScreen } from './level.ts';
import { createAi } from '../../ai/ai.ts';
import type { AiLevel } from '../../ai/ai.ts';
import type { Mode } from './select.ts';
/** Bảng phím ở màn chính, lấy từ cài đặt nên đổi phím thì chữ đổi theo. */
function keyHelp(app: App): HTMLElement {
  const el = document.createElement('p');
  el.className = 'help';
  const line = (p: 0 | 1) => {
    const k = app.settings.value.keys[p];
    const name = (a: keyof typeof k) => k[a].map(keyLabel).join(' hoặc ');
    return `Người ${p + 1}: ${name('up')} ${name('left')} ${name('down')} ${name('right')} di chuyển · ${name('light')} Nhẹ · ${name('heavy')} Mạnh · ${name('special')} Chiêu`;
  };
  el.textContent = [
    line(0),
    line(1),
    'Giữ lùi để đỡ · hướng + Chiêu ra chiêu khác nhau · Mạnh + Chiêu cùng lúc khi đầy nộ: tuyệt chiêu · Esc tạm dừng',
  ].join('\n');
  return el;
}
export function titleScreen(app: App): Screen {
  const home = () => app.show(titleScreen(app));
  const choose = (mode: Mode, level: AiLevel = 'easy') =>
    app.show(selectScreen(app, { mode, onDone: (a, b) => fight(mode, a, b, level) }));
  const fight = (mode: Mode, a: CharacterId, b: CharacterId, level: AiLevel): void => {
    const human = (p: 0 | 1, pad: number | null): InputSource =>
      new AnySource(new KeyboardSource(window, app.settings.value.keys[p]), ...(pad === null ? [] : [new GamepadSource(pad)]));
    const training = mode === 'training';
    const cpu = mode === 'cpu';
    const pads = training || cpu ? ([0, null] as const) : padsForVersus();
    const meter = new AdvantageMeter();
    const panel = document.createElement('div');
    panel.className = 'panel';
    panel.textContent = cpu ? `Máy: ${LEVEL_NAMES[level]}` : 'Luyện tập';
    app.startMatch({
      create: () =>
        new LocalMatch({
          characters: [a, b],
          sources: [
            human(0, pads[0]),
            training
              ? new DummySource(1)
              : cpu
                ? createAi({ level, seed: Math.floor(Math.random() * 2 ** 32), me: 1 })
                : human(1, pads[1]),
          ],
          ...(training ? { rules: { infiniteTime: true, autoRefill: true }, afterTick: (s) => meter.observe(s) } : {}),
        }),
      ...(training || cpu ? { panel } : {}),
      onQuit: home,
      onEnd: (state) =>
        app.show(resultScreen(app, { state, again: () => fight(mode, a, b, level), reselect: () => choose(mode, level), home })),
    });
  };
  const el = menu('MEME FIGHTER', [
    ['Đánh với máy', () => app.show(levelScreen({ onPick: (level) => choose('cpu', level), back: home }))],
    ['2 người 1 máy', () => choose('versus')],
    ['Luyện tập', () => choose('training')],
    ['Cài đặt', () => app.show(settingsScreen(app, { back: home }))],
  ]);
  el.append(keyHelp(app));
  return { el };
}

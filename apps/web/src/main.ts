import '@fontsource/lilita-one/400.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/900.css';
import { sound } from './audio/sound.ts';
import { watchVietnameseIme } from './input/imeWarning.ts';
import { guardShortcuts } from './input/shortcuts.ts';
import { createGameHost } from './render/gameHost.ts';
import { SettingsStore } from './settings/settings.ts';
import { App } from './ui/app.ts';
import { titleScreen } from './ui/screens/title.ts';
import './ui/styles.css';
const settings = new SettingsStore(localStorage);
const app = new App(document.getElementById('ui')!, createGameHost(document.getElementById('game')!), settings);
sound.attach(settings);
guardShortcuts(window, () => app.playing);
app.show(titleScreen(app));
const ime = document.getElementById('ime')!;
let timer = 0;
watchVietnameseIme(window, () => {
  ime.hidden = false;
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    ime.hidden = true;
  }, 5000);
});

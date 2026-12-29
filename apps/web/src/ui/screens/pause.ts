import { menu } from '../app.ts';
import type { Screen } from '../app.ts';
export const pauseScreen = (o: { resume(): void; quit(): void }): Screen => ({
  el: menu('Paused', [
    ['Resume', o.resume],
    ['Main menu', o.quit],
  ]),
});

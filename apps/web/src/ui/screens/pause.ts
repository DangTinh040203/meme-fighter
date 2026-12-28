import { menu } from '../app.ts';
import type { Screen } from '../app.ts';
export const pauseScreen = (o: { resume(): void; quit(): void }): Screen => ({
  el: menu('Tạm dừng', [
    ['Chơi tiếp', o.resume],
    ['Về màn chính', o.quit],
  ]),
});

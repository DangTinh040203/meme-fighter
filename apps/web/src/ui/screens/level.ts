import type { AiLevel } from '../../ai/params.ts';
import { menu } from '../app.ts';
import type { Screen } from '../app.ts';
export const LEVEL_NAMES: Record<AiLevel, string> = { easy: 'Dễ', normal: 'Vừa', hard: 'Khó' };
export const levelScreen = (o: { onPick(level: AiLevel): void; back(): void }): Screen => ({
  el: menu('Chọn mức', [
    ...(['easy', 'normal', 'hard'] as const).map((l): [string, () => void] => [LEVEL_NAMES[l], () => o.onPick(l)]),
    ['Quay lại', o.back],
  ]),
});

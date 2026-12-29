import { forms } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import { pic, strike } from './art.ts';
import type { Cuts, PictureSource } from './art.ts';
import { catSource, tidy } from './oiia.clips.ts';
import data from './oiia-form.cuts.json' with { type: 'json' };
export const cuts: Cuts = data;
const def = forms.oiia!, base = catSource(cuts, def);
const hit = (m: MoveId, art: string, rot = 0, most = 26) => strike(cuts, def, m, pic(art, [0, 0], rot), most);
/** Chớp: xoay một vòng thật nhanh rồi hiện ra bên kia với cú đẩy. */
const blink = (a: string, b: string, end: string) => ({ startup: ['spin1', 'spin3', 'spin5', 'thin'], active: [a, b], recovery: [b, end, 'idle1'] });
/** Mèo vàng: lơ lửng thay vì đứng, bay là là thay vì chạy, đi đâu cũng xoay. */
export const source: PictureSource = tidy({
  ...base,
  poses: {
    ...base.poses,
    idle1: pic('power_4', [0, -1], 0, 0.95), thin: pic('spin_2', [0, 0], 0, [0.4, 1.12]),
    blinkA: hit('upS', 'jab_5'), blinkB: hit('upS', 'jab_1'), blinkC: hit('extra', 'jab_2'), blinkD: hit('extra', 'rush_6'), blinkE: hit('extra2', 'orb_4', 0, 30), blinkF: hit('extra2', 'orb_6', -4),
    kickIn: hit('airS', 'air_1', 0, 16), dome: hit('ult', 'power_3', 0, 0), dome2: hit('ult', 'power_2', 0, 0),
  },
  actions: { ...base.actions, run: { poses: ['fly0', 'fly1', 'fly2', 'fly1'], each: 4 } },
  moves: {
    ...base.moves,
    neutralS: { startup: ['hurl5', 'hurl5'], active: ['hurl6'], recovery: ['hurl6', 'hurl7', 'idle1'] },
    upS: blink('blinkA', 'blinkB', 'jabEnd'), extra: blink('blinkC', 'blinkD', 'rush7'), extra2: blink('blinkE', 'blinkF', 'orb7'),
    downS: { startup: ['sign0', 'sign2'], active: ['point'], recovery: ['point', 'point', 'win4', 'idle1'] },
    airS: { startup: ['spin1', 'thin'], active: ['kickIn'], recovery: ['kickIn', 'air2', 'jump5'] },
    ult: { startup: ['rush0', 'rush1'], active: ['charge0', 'charge1', 'charge2', 'charge0', 'charge1', 'charge2', 'dome2', 'dome', 'dome2', 'dome', 'dome2', 'dome', 'dome2', 'dome'], recovery: ['dome', 'power4', 'power4b', 'power7', 'idle1'] },
  },
});

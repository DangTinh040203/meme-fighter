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
    sky0: pic('sky_0'), sky1: pic('sky_1'), skyKick: hit('launch', 'sky_2', 0, 12), sky3: pic('sky_3'), sky4: pic('sky_4', [0, 10]), sky5: pic('sky_5'),
    // cào, sao băng, bổ gót, luồng nắng
    claw0: pic('gclaw_0'), clawHit: hit('j1', 'gclaw_1'), claw2: pic('gclaw_2', [4, 0]), back0: pic('gclaw_3'), backHit: hit('j2', 'gclaw_4'), coil: pic('gclaw_5'), crossHit: hit('j3', 'gclaw_6', 0, 18), cool: pic('gclaw_7'),
    ball: pic('gcomet_0', [0, 6]), comet1: hit('j4', 'gcomet_1', 0, 14), comet2: hit('j4', 'gcomet_2', 0, 14), skid: pic('gcomet_3'), heel0: pic('gcomet_4'), heelHit: hit('j5', 'gcomet_5', 0, 22), perch: pic('gcomet_7'),
    airClaw: hit('airJ', 'gclaw_6', 0, 12), airHeel: hit('airJ2', 'gcomet_5', 0, 12), spear: pic('gcomet_6', [0, -4], 50), spear2: pic('gcomet_6', [0, -4], 54), glideA: pic('gcomet_1', [0, -10]), glideB: pic('gcomet_2', [0, -12]),
    wide: hit('sweep', 'gbeam_0', 0, 14), breath: pic('gbeam_0'), cup0: pic('gbeam_1'), cup1: pic('gbeam_2'), beamA: pic('gbeam_3', [4, 0]), beamB: pic('gbeam_4', [4, 0]), beamC: pic('gbeam_5', [2, 0]), tired: pic('gbeam_6'), proud: pic('gbeam_7'),
    drillA: pic('sky_6'), drillB: pic('sky_7'), drillC: pic('sky_6', [0, 0], -14), drillD: pic('sky_7', [0, 0], 12), dome: hit('ult', 'power_3', 0, 0), dome2: hit('ult', 'power_2', 0, 0),
  },
  actions: { ...base.actions, run: { poses: ['fly0', 'glideA', 'fly1', 'glideB', 'fly2', 'glideA'], each: 5 } },
  moves: {
    ...base.moves,
    j1: { startup: ['claw0'], active: ['clawHit'], recovery: ['clawHit', 'claw2', 'idle1'] },
    j2: { startup: ['thin', 'back0'], active: ['backHit'], recovery: ['backHit', 'coil', 'idle1'] },
    j3: { startup: ['coil', 'claw0'], active: ['crossHit', 'clawHit'], recovery: ['clawHit', 'claw2', 'cool', 'idle1'] },
    j4: { startup: ['coil', 'ball'], active: ['comet1', 'comet2', 'comet1'], recovery: ['comet2', 'skid', 'skid', 'idle1'] },
    j5: { startup: ['ball', 'heel0', 'heel0'], active: ['heelHit'], recovery: ['heelHit', 'perch', 'cool', 'idle1'] },
    sweep: { startup: ['coil'], active: { poses: ['wide', 'thin', 'back0', 'thin'], each: 3 }, recovery: ['wide', 'cool', 'idle1'] },
    dashJ: { startup: ['ball'], active: { poses: ['comet2', 'comet1'], each: 3 }, recovery: ['skid', 'skid', 'cool', 'idle1'] },
    airJ: { startup: ['claw0'], active: ['airClaw'], recovery: ['airClaw', 'claw2', 'jump5'] },
    airJ2: { startup: ['ball', 'heel0'], active: ['airHeel'], recovery: ['airHeel', 'jump5', 'jump6'] },
    forwardS: { startup: ['thin', 'ball'], active: ['spear', 'spear2', 'spear', 'perch', 'perch'], recovery: ['perch', 'cool', 'idle1'] },
    airUlt: { startup: ['thin', 'ball', 'ball', 'heel0'], active: ['spear', 'spear2', 'spear', 'spear2', 'spear', 'spear2', 'perch'], recovery: ['perch', 'perch', 'cool', 'idle1'] },
    super: { startup: ['breath', 'breath', 'cup0', 'cup1', 'cup1'], active: { poses: ['beamA', 'beamB', 'beamC', 'beamB'], each: 4 }, recovery: ['beamC', 'tired', 'tired', 'proud', 'idle1'] },
    neutralS: { startup: ['hurl5', 'hurl5'], active: ['hurl6'], recovery: ['hurl6', 'hurl7', 'idle1'] },
    upS: blink('blinkA', 'blinkB', 'jabEnd'), extra: blink('blinkC', 'blinkD', 'rush7'), extra2: blink('blinkE', 'blinkF', 'orb7'),
    downS: { startup: ['sign0', 'sign2'], active: ['point'], recovery: ['point', 'point', 'win4', 'idle1'] },
    launch: { startup: ['sky0', 'sky1'], active: ['skyKick'], recovery: ['skyKick', 'sky3', 'sky4'] },
    airS: { startup: ['spin1', 'sky5'], active: ['drillA', 'drillB', 'drillC', 'drillD', 'drillA', 'drillB', 'drillC', 'drillD'], recovery: ['drillA', 'sky5', 'jump5'] },
    ult: { startup: ['rush0', 'rush1'], active: ['charge0', 'charge1', 'charge2', 'charge0', 'charge1', 'charge2', 'dome2', 'dome', 'dome2', 'dome', 'dome2', 'dome', 'dome2', 'dome'], recovery: ['dome', 'power4', 'power4b', 'power7', 'idle1'] },
  },
});

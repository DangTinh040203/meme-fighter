import { characters } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import type { Vec } from '../rig.ts';
import { pic, strike } from './art.ts';
import type { Cuts, PictureSource } from './art.ts';
import data from './gigachad.cuts.json' with { type: 'json' };

export const cuts: Cuts = data;
const hit = (m: MoveId, art: string, move: Vec = [0, 0], rot = 0, scale: number | Vec = 1, most?: number) => strike(cuts, characters.gigachad, m, pic(art, move, rot, scale), most);
export const source: PictureSource = {
  rig: { ink: '', line: 0, picture: true, limbs: {}, parts: { body: { at: [0, 0], z: 0, art: Object.fromEntries(Object.keys(cuts).map((k) => [k, { shape: '' }])) } } },
  poses: {
    idle1: pic('idle'), idle2: pic('idle', [0, 0], 1, [1.025, 0.975]), idleM: pic('idle', [0, 0], -0.5, [1.01, 1]),
    run1: pic('run1', [0, -3], 0), runM: pic('step', [0, 0], 5), run2: pic('run2', [0, -3], 3, [0.98, 1.02]), dash1: pic('comb', [4, 0], 9, [1.06, 0.98]), dive: pic('dunk', [0, 0], 18),
    crouch: pic('crouch', [0, 0], 0, [1.06, 0.92]), jumpUp: pic('jump', [0, 0], -3, [0.97, 1.05]), jumpDown: pic('jump', [0, 0], 6),
    guard: pic('guard', [-2, 0], -2), guardLow: pic('guard', [-6, 0], -8, [1.04, 0.96]), hurt: pic('hurt', [-5, 0], -9), dizzy1: pic('dizzy', [-2, 0], -6), dizzy2: pic('dizzy', [2, 0], 6),
    fall1: pic('fall', [0, -8], -16), fall2: pic('fall', [0, -10], 4), lie: pic('lie'), getUp: pic('getUp'), held: pic('fall', [0, 0], -4), ko: pic('lie', [0, 0], 0, [1.04, 0.94]), win1: pic('win'), win2: pic('win', [0, 0], -3, [1.02, 1.03]),
    // đòn thường
    finger0: pic('dust', [-4, 0], -5), finger1: hit('j1', 'finger'), finger2: pic('finger', [-3, 0], -4),
    flexS0: pic('stance', [-6, 0], -9), flexS1: hit('j2', 'punch', [0, 0], 4), flexS2: pic('punch', [-2, 0], -2),
    chest0: pic('idle', [-8, 0], -13, [0.96, 1.02]), chest1: hit('j3', 'chest', [0, 0], 9, 1.06, 26), chest2: pic('chest', [6, 0], 2),
    hammerUp: pic('lift', [-6, 0], -12), hammer1: hit('j4', 'hammer', [0, 0], 0, 1.05), hammer2: pic('hammer', [6, 0], 5, [1.08, 0.95]), dust: pic('dust'),
    comb0: pic('comb', [-10, 0], -10), comb1: hit('dashJ', 'comb', [0, 0], 10, 1.05), comb2: pic('comb', [2, 0], 0),
    curl0: pic('crouch', [-4, 0], -4, [1.05, 0.9]), curl1: hit('launch', 'curl', [0, -2], -6, [1.04, 1.08]), curl2: pic('curl', [0, 0], 3),
    push0: pic('push', [-16, 0], 4, [0.86, 1]), push1: hit('sweep', 'push', [0, 0], 0, 1.03, 24), push2: pic('push', [0, 0], 2, [0.98, 0.95]),
    lounge0: pic('sit', [0, -4], -14), lounge1: hit('airJ', 'lounge', [0, -6]), dunk0: pic('dunk', [-4, -4], -26), dunk1: hit('airJ2', 'dunk', [0, 0], 30, 1.05), dunk2: pic('dunk', [0, 0], 38),
    // chiêu
    flex0: pic('crouch', [0, 0], 0, [1.1, 0.88]), flex1: pic('side', [0, 0], -4), drop1: pic('flex', [0, -2], 0, 1.14), drop2: pic('flex', [0, 0], 0, [1.12, 1.02]), drop3: pic('back', [0, 0], 0, 1.1),
    grab0: pic('stance', [-8, 0], -12), grab1: hit('forwardS', 'grab', [0, 0], 0, 1, 30), grabMiss: pic('grab', [0, 0], 8), grabJ: hit('throwJ', 'grab', [0, 0], -4, [0.86, 1], 24),
    hug: pic('curl', [2, 0], 3), lift01: pic('lift', [0, 0], 0, [1.08, 0.88]), lift: pic('lift', [0, 0], 0, [0.97, 1.05]), repDown: pic('lift', [0, 0], 0, [1.1, 0.84]), heave: pic('lift', [-6, 0], -16, 1.03), slam: pic('hammer', [6, 0], 8, 1.08), carry: pic('lift', [0, 0], -4), toss: pic('punch', [6, 0], 12, 1.04),
    jaw0: pic('crouch', [-2, 0], 8, [1.1, 0.8]), jaw1: hit('upS', 'jaw', [0, 2], -6, [0.98, 1.1]), jaw2: pic('jaw', [0, -2], 6), jaw3: pic('step', [0, 0], -4),
    sigma0: pic('idle', [-2, 0], -4), sigma1: pic('sigma'), sigma2: pic('sigma', [0, 0], -1.5, [1.015, 1.02]), sigma3: pic('sigma', [0, 0], 2), sigmaHit: pic('big', [8, 0], 2, 1.05), shade: pic('shades'), shade2: pic('shades', [0, 0], -3, 1.02),
    nah1: pic('sigma', [0, 0], -3, 1.08), sit0: pic('jump', [0, -4], -8), sit1: pic('sit', [0, 0], 0, [1.08, 1.04]), land: pic('sit', [0, 0], 0, [1.12, 0.88]),
    // JAWLINE SLASH
    turn0: pic('coil', [-8, 0], -8), cutA: hit('ult', 'slash', [0, 0], 4, 1.03), turnA: pic('coil', [0, 0], 0), cutB: hit('ult', 'slash', [0, 0], -10, 1.08), windX: pic('coil', [-12, 0], -14, 1.08), cutX: pic('slash', [14, 0], 12, 1.2), cool: pic('shades', [0, 0], 0),
    mode1: hit('super', 'grab', [0, 0], 4, 1.08, 26),
  },
  actions: {
    idle: { poses: ['idle1', 'idleM', 'idle2', 'idleM'], each: 13 }, run: { poses: ['run1', 'runM', 'run2', 'runM'], each: 6 }, dash: ['dash1', 'jumpUp', 'dive'], dizzy: { poses: ['dizzy1', 'dizzy2'], each: 12 },
    guard: ['guard'], prejump: ['crouch'], jump: ['jumpUp', 'jumpDown'], hitstun: ['hurt'], blockstun: ['guardLow'], falling: { poses: ['fall1', 'fall2'], each: 6 }, knockdown: ['lie', 'lie', 'getUp'], grabbed: ['held'], ko: ['ko'], win: { poses: ['win1', 'win2'], each: 14 },
  },
  moves: {
    j1: { startup: ['finger0'], active: ['finger1'], recovery: ['finger1', 'finger2', 'idle1'] },
    j2: { startup: ['flexS0'], active: ['flexS1'], recovery: ['flexS1', 'flexS2', 'idle1'] },
    j3: { startup: ['chest0'], active: ['chest1'], recovery: ['chest1', 'chest2', 'chest2', 'idle1'] },
    j4: { startup: ['hammerUp'], active: ['hammer1', 'hammer1', 'hammer2', 'hammer1'], recovery: ['hammer2', 'dust', 'dust', 'idle1'] },
    dashJ: { startup: ['comb0'], active: ['comb1'], recovery: ['comb1', 'comb2', 'idle1'] },
    launch: { startup: ['curl0'], active: ['curl1'], recovery: ['curl1', 'curl2', 'curl2', 'idle1'] },
    sweep: { startup: ['push0'], active: ['push1'], recovery: ['push1', 'push2', 'getUp', 'crouch'] },
    airJ: { startup: ['lounge0'], active: ['lounge1'], recovery: ['lounge1', 'lounge0', 'jumpDown'] }, airJ2: { startup: ['dunk0'], active: ['dunk1'], recovery: ['dunk1', 'dunk2', 'jumpDown'] },
    neutralS: { startup: ['flex0', 'flex1'], active: ['drop1', 'drop2', 'drop3', 'drop2', 'drop1'], recovery: ['drop2', 'flex1', 'idle1'] },
    forwardS: { startup: ['grab0'], active: ['grab1'], recovery: ['grab1', 'grabMiss', 'dust', 'dust', 'idle1'], hit: ['slam', 'hammer2', 'dust', 'dust'],
      hold: ['hug', 'hug', 'hug', 'lift01', 'lift01', 'lift', 'lift', 'repDown', 'repDown', 'repDown', 'lift01', 'lift', 'lift', 'lift01', 'repDown', 'lift01', 'lift', 'lift', 'repDown', 'repDown', 'lift', 'lift', 'heave', 'heave', 'slam', 'slam'], 
      victim: ([[30, 38, 0], [28, 42, 15], [24, 52, 35], [18, 80, 60], [10, 104, 82], [3, 126, 90], [3, 122, 90], [3, 110, 90], [3, 99, 90], [3, 97, 90], [3, 110, 90], [3, 127, 90], [3, 122, 90], [3, 110, 90], [3, 97, 90], [3, 110, 90], [3, 128, 90], [3, 122, 90], [3, 110, 90], [3, 112, 90], [3, 130, 90], [3, 123, 90], [-22, 114, 62], [-26, 110, 52], [40, 92, 140], [46, 32, 180]] as const).map(([x, y, angle]) => ({ x, y, angle })) },
    upS: { startup: ['jaw0'], active: ['jaw1'], recovery: ['jaw1', 'jaw2', 'jaw2', 'jaw3', 'idle1'] },
    downS: { startup: ['sigma0'], active: { poses: ['sigma1', 'sigma2'], each: 6 }, recovery: ['sigma3'], hit: ['sigmaHit', 'sigmaHit', 'shade', 'shade2', 'shade2'] },
    throwJ: { startup: ['flexS0'], active: ['grabJ'], recovery: ['grabJ', 'grabMiss'], hold: ['hug', 'carry', 'lift', 'carry', 'toss'], hit: ['toss'], 
      victim: [{ x: 32, y: 42, angle: 0 }, { x: 38, y: 58, angle: -8 }, { x: 38, y: 62, angle: 8 }, { x: 38, y: 58, angle: -4 }, { x: 36, y: 108, angle: 50 }] },
    burst: { startup: ['flex0'], active: ['nah1'], recovery: ['nah1', 'sigma3', 'idle1'] },
    airS: { startup: ['sit0'], active: ['sit1'], recovery: ['land', 'land', 'crouch'] },
    ult: { startup: ['turn0'], active: ['cutA', 'turnA', 'cutB', 'turnA', 'cutA', 'windX', 'windX', 'windX', 'cutX', 'cutX', 'cutX'], recovery: ['cutX', 'cool', 'cool', 'idle1'] },
    super: { startup: ['nah1'], active: ['mode1'], recovery: ['mode1', 'grabMiss', 'comb2', 'idle1'], hit: ['toss', 'dust'] },
  },
};

import { characters } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import type { Vec } from '../rig.ts';
import { pic, strike } from './art.ts';
import type { Cuts, PictureSource } from './art.ts';
import data from './doge.cuts.json' with { type: 'json' };

export const cuts: Cuts = data;
const hit = (m: MoveId, art: string, move: Vec = [0, 0], rot = 0, scale: number | Vec = 1, most?: number) => strike(cuts, characters.doge, m, pic(art, move, rot, scale), most);
export const source: PictureSource = {
  rig: { ink: '', line: 0, picture: true, limbs: {}, parts: { body: { at: [0, 0], z: 0, art: Object.fromEntries(Object.keys(cuts).map((k) => [k, { shape: '' }])) } } },
  poses: {
    idle1: pic('idle'), idle2: pic('idle', [1, 0], 1.5, [1.02, 0.965]), idleM: pic('idle', [0, 0], -1, [0.995, 1.01]),
    run1: pic('run1', [0, -5], -5), run2: pic('run2', [0, 0], 4), dash1: pic('zoom', [4, -5], -3, [1.1, 0.94]), dive: pic('zoom', [0, -6], 28),
    crouch: pic('crouch', [0, 0], 0, [1.08, 0.86]), jumpUp: pic('jump', [0, 0], -4, [0.96, 1.05]), jumpDown: pic('fall', [0, 0], 4),
    guard: pic('guard', [-2, 0], -3), guardLow: pic('guard', [-6, 0], -10, [1.04, 0.95]), hurt: pic('hurt', [-5, 0], -10), dizzy1: pic('dizzy', [-2, 0], -7), dizzy2: pic('dizzy', [2, 0], 7),
    fall1: pic('fly', [0, -8], -8), fall2: pic('fly', [0, -10], 10), lie: pic('lie'), getUp: pic('getUp'), held: pic('panic', [0, -4], -14), ko: pic('lie', [0, 0], 0, [1.05, 0.93]),
    win1: pic('win'), win2: pic('win', [0, -5], 0, [0.97, 1.05]),
    // đòn thường
    jab0: pic('idle', [-5, 0], -9, [1.02, 0.97]), jab1: hit('j1', 'jab'), jab2: pic('jab', [-2, 0], -4),
    slap0: pic('slapUp', [-6, 0], -12), slap1: hit('j2', 'slap', [0, 0], 6, [1.05, 1]), slap2: pic('slap', [6, 0], 13),
    butt0: pic('butt', [-10, 0], -8, [0.94, 1.03]), butt1: hit('j3', 'butt', [0, 0], 5, [1.08, 0.97]), butt2: pic('butt', [0, 0], -4),
    bone0: pic('bone', [-8, 0], -22), bone1: hit('j4', 'bone', [0, 0], 24, 1.1, 26), boneT: pic('bone', [2, 0], -8, 1.06), bone2: pic('bone', [6, 0], 34, [1.06, 0.98]),
    kick0: pic('zoom', [0, -4], -14), kick1: hit('dashJ', 'kick', [0, -16], -4), kick2: pic('kick', [4, -4], 8),
    launch0: pic('crouch', [-2, 0], 6, [1.1, 0.8]), launch1: hit('launch', 'bowl', [0, 0], 0, [1, 1.08]), launch2: pic('bowl', [0, -4], -8),
    dig0: pic('dig', [-12, 0], -4, [0.94, 1.04]), dig1: hit('sweep', 'dig', [0, 0], 3, [1.05, 0.96]), dig2: pic('dig', [2, 0], -3),
    paddle0: pic('jump', [0, -2], -14), paddle1: hit('airJ', 'paddle', [0, -4], 6), paddle2: hit('airJ', 'paddle', [0, -4], -10, [1.04, 1]), loafUp: pic('loaf', [0, -8], -14, [0.92, 1.1]), loafDown: hit('airJ2', 'loaf', [0, 4], 6, [1.12, 0.92]), loafSat: pic('loaf', [0, 0], 0, [1.05, 0.94]),
    // chiêu
    bark0: pic('bark', [-8, 0], -16, [0.95, 1.04]), wow1: pic('bark', [6, 0], 9, [1.12, 1]), wow2: pic('bark', [0, 0], -2),
    zoom0: pic('dig', [-10, 0], 0, [0.9, 1.02]), zoom1: pic('zoom', [2, -7], -2, [1.14, 0.93]), zoom2: pic('run2', [2, -3], 5, [1.08, 0.97]), zoom3: pic('pant', [4, 0], 4),
    rocket0: pic('crouch', [0, 0], 0, [1.14, 0.78]), rocket1: pic('rocket', [0, -2], -5, [0.96, 1.08]), rocket2: pic('rocket', [0, -2], 5, [0.95, 1.1]), rocket3: pic('panic', [0, -2], 4),
    bat0: pic('batUp', [-4, 0], -6), bat1: pic('batUp', [-6, 0], -14, [0.98, 1.05]), bonk1: hit('downS', 'bonk', [0, 0], 14, [1.05, 0.98]), bonk2: pic('bonk', [4, 0], 20, [1.08, 0.94]), bonk3: pic('bonk', [0, 0], 3), bonkAir: hit('airS', 'bonk', [0, -2], 26),
    grab1: hit('throwJ', 'grab'), hug: pic('grab', [-3, 0], -6), lick1: pic('grab', [0, 0], 2, [1.03, 1]), lick2: pic('grab', [-2, 0], -9, [0.98, 1.03]), toss: pic('bowl', [0, 0], -14),
    shake1: pic('roar', [0, 0], -6, 1.03), shake2: pic('roar', [0, 0], 6, [1.08, 0.98]),
    // GỒNG
    gong0: pic('pant', [0, 0], 6), gong1: pic('flex', [0, 0], 0, [0.8, 0.86]), gong2: pic('flex', [0, 0], 0, [1.1, 1.06]),
    punch1: hit('ult', 'punchA', [0, 0], 3), punch2: hit('ult', 'punchB', [0, 0], 0, [1.04, 1]), punch3: hit('ult', 'upper', [0, 0], 14), call: pic('call'), mega0: pic('megaUp', [-8, 0], -24), mega1: hit('ult', 'megaHit', [0, 0], 14, 1.06), megaRest: pic('megaHit', [2, 0], 4), deflate: pic('pant', [0, 0], 0, [1.06, 0.94]),
    leash0: pic('crouch', [-6, 0], -8), leash1: hit('super', 'grab', [0, 0], 4, [1.12, 1], 30),
  },
  actions: {
    idle: { poses: ['idle1', 'idleM', 'idle2', 'idleM'], each: 11 }, run: { poses: ['run1', 'run2'], each: 7 }, dash: ['dash1', 'jumpUp', 'dive'], dizzy: { poses: ['dizzy1', 'dizzy2'], each: 12 },
    guard: ['guard'], prejump: ['crouch'], jump: ['jumpUp', 'jumpDown'], hitstun: ['hurt'], blockstun: ['guardLow'], falling: { poses: ['fall1', 'fall2'], each: 6 }, knockdown: ['lie', 'lie', 'getUp'], grabbed: ['held'], ko: ['ko'], win: { poses: ['win1', 'win2'], each: 10 },
  },
  moves: {
    j1: { startup: ['jab0'], active: ['jab1'], recovery: ['jab1', 'jab2', 'idle1'] },
    j2: { startup: ['slap0'], active: ['slap1'], recovery: ['slap1', 'slap2', 'slap2', 'idle1'] },
    j3: { startup: ['butt0'], active: ['butt1'], recovery: ['butt1', 'butt2', 'butt1', 'butt2', 'idle1'] },
    j4: { startup: ['bone0'], active: ['bone1', 'bone1', 'boneT', 'boneT', 'bone1', 'bone1'], recovery: ['bone2', 'bone2', 'dizzy1', 'idle1'] },
    dashJ: { startup: ['kick0'], active: ['kick1'], recovery: ['kick1', 'kick2', 'getUp'] },
    launch: { startup: ['launch0'], active: ['launch1'], recovery: ['launch1', 'launch2', 'launch2', 'idle1'] },
    sweep: { startup: ['dig0'], active: ['dig1'], recovery: ['dig2', 'dig0', 'dig2', 'crouch'] },
    airJ: { startup: ['paddle0'], active: ['paddle1', 'paddle2'], recovery: ['paddle1', 'jumpDown'] },
    airJ2: { startup: ['loafUp'], active: ['loafDown'], recovery: ['loafDown', 'loafSat', 'jumpDown'] },
    neutralS: { startup: ['bark0'], active: ['wow1'], recovery: ['wow1', 'wow1', 'wow2', 'idle1'] },
    forwardS: { startup: ['zoom0'], active: { poses: ['zoom1', 'zoom2'], each: 3 }, recovery: ['zoom3', 'zoom3', 'dizzy1', 'idle1'] },
    upS: { startup: ['rocket0'], active: { poses: ['rocket1', 'rocket2'], each: 2 }, recovery: ['rocket3', 'jumpDown', 'getUp'] },
    downS: { startup: ['bat0', 'bat1', 'bat0', 'bat1'], active: ['bonk1'], recovery: ['bonk1', 'bonk2', 'bonk3', 'idle1'] },
    throwJ: { startup: ['jab0'], active: ['grab1'], recovery: ['grab1', 'jab2', 'idle1'], hold: ['hug', 'lick1', 'lick2', 'lick1', 'lick2', 'toss'], hit: ['toss', 'win1'],
      victim: [{ x: 30, y: 38, angle: 0 }, { x: 34, y: 38, angle: 8 }, { x: 33, y: 41, angle: 14 }, { x: 34, y: 38, angle: 8 }, { x: 33, y: 41, angle: 14 }, { x: 2, y: 112, angle: 70 }] },
    burst: { startup: ['guardLow'], active: ['shake2', 'shake1'], recovery: ['shake2', 'shake1', 'shake2', 'idle1'] },
    airS: { startup: ['bat1'], active: ['bonkAir'], recovery: ['bonk2', 'bonk3', 'jumpDown'] },
    ult: { startup: ['gong0', 'gong1', 'gong2'], active: ['punch1', 'punch2', 'punch3', 'punch2', 'punch1', 'punch2', 'punch3', 'punch2', 'call', 'mega0', 'mega0', 'mega1', 'mega1'], recovery: ['mega1', 'megaRest', 'gong2', 'gong1', 'deflate', 'deflate', 'idle1'] },
    super: { startup: ['leash0'], active: ['leash1'], recovery: ['leash1', 'zoom3', 'idle1'], hit: ['win1', 'win2'] },
  },
};

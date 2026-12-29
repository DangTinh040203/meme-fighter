import { forms } from '@meme/sim';
import type { MoveId } from '@meme/sim';
import type { Vec } from '../rig.ts';
import { pic, pictureRig, sequence, strike } from './art.ts';
import type { Cuts, PictureSource } from './art.ts';
import data from './doge-form.cuts.json' with { type: 'json' };

/** Swole Doge: mọi dáng đều vẽ sẵn, chỉ dời và nghiêng nhẹ cho các khung khác nhau. */
export const cuts: Cuts = data;
const hit = (m: MoveId, art: string, move: Vec = [0, 0], rot = 0, scale: number | Vec = 1, most?: number) => strike(cuts, forms.doge!, m, pic(art, move, rot, scale), most);
const run = <K extends string>(m: MoveId, art: K, frames: readonly number[], peak: number, most?: number) => sequence(cuts, forms.doge!, m, art, frames, peak, most);
/** cả chuỗi giữ nguyên: tên0, tên1... */
const all = (name: string, art: string, frames: readonly number[], move: Vec = [0, 0], rot = 0) => Object.fromEntries(frames.map((i) => [`${name}${i}`, pic(`${art}_${i}`, move, rot)]));
export const source: PictureSource = {
  rig: pictureRig(cuts),
  poses: {
    idle1: pic('idle_0'), idle2: pic('idle_1'), idle3: pic('idle_2'), idle4: pic('idle_3'), ...all('flop', 'flop', [0, 1, 2, 3]), ...all('stomp', 'stomp', [0, 1, 2, 3]), ...all('guard', 'guard', [0, 1, 2]),
    ...all('run', 'run', [0, 1, 4]), run2: pic('run_2', [0, -4]), run3: pic('run_3', [0, -4]),
    ...all('jump', 'jump', [0, 1, 2, 3, 4, 5]), land: pic('jump_6'), rise: pic('jump_7'),
    ...all('hurt', 'hurt', [0, 1, 2]), dizzy1: pic('dizzy_0', [-1, 0], -4), dizzy2: pic('dizzy_1', [2, 0], 4), held: pic('hurt_3', [0, -6], -14),
    ...all('fly', 'fly', [0, 1, 2, 3], [0, -8]), bump: pic('fly_4'), flat: pic('fly_5'), lie: pic('fly_6'), ko: pic('fly_7'), ...all('up', 'up', [0, 1, 2, 3, 4]), win1: pic('win_0'), win2: pic('win_1'), win3: pic('win_2'),
    ...run('j1', 'jab', [0, 1, 2, 3], 2), ...run('j2', 'slap', [0, 1, 2, 3], 2), butt0: pic('butt_0', [-4, 0]), butt1: hit('j3', 'butt_1', [0, 0], 0, [1.1, 0.98], 26), butt2: hit('j3', 'butt_2', [0, 0], 0, 0.98, 14), butt3: pic('butt_3'), ...run('j4', 'bone', [0, 1, 2, 3], 2, 26), boneUp: pic('bone_1', [-6, 0], -12),
    ...run('launch', 'bowl', [0, 1, 2, 3], 2), dig0: pic('dig_0', [-6, 0]), dig1: hit('sweep', 'dig_1', [0, 0], 0, 1, 26), dig2: hit('sweep', 'dig_2', [0, 0], 0, 1, 26), dig3: pic('dig_3'), ...run('dashJ', 'kick', [0, 1, 2, 3, 4], 3),
    dash0: pic('dash_0', [2, -3]), brake: pic('dash_2'), up45: pic('dash_0', [0, -2], -26), dive: pic('dash_1', [0, -4], 34),
    air0: pic('air_0'), air1: hit('airJ', 'air_1'), air2: hit('airJ', 'air_2', [0, 0], 6), air3: pic('air_3'), loaf0: pic('loaf_0', [0, -4]), loaf1: hit('airJ2', 'loaf_1', [0, -2]), loaf2: pic('loaf_2'), loaf3: pic('loaf_3'),
    ...all('bonk', 'bonk', [0, 1, 2, 3]), swing0: pic('swing_0', [2, 0]), swing1: pic('swing_1', [0, 0]), swing2: pic('swing_2', [-4, 0]), ...run('j3', 'slam', [0, 1, 2, 3], 0, 26),
    smash0: pic('smash_0'), smash1: hit('airS', 'swing_1', [0, -4], 8), smash2: hit('airS', 'swing_2', [0, -4], -6), smash3: pic('smash_1'),
    ...all('burst', 'burst', [0, 1, 2]), ...all('bark', 'bark', [0, 1, 2]), bark3: pic('bark_2', [6, 0], 5, [1.05, 0.98]), grab0: hit('throwJ', 'grab_0'), hug: pic('guard_0', [2, 0], 4), lick: pic('guard_2', [3, 0], -5, [1.04, 0.99]), toss: pic('storm_3', [0, 0], -4), leash: hit('super', 'grab_0', [0, 0], 4, 1.04, 30),
    ...all('ride', 'ride', [0, 1, 2, 3]), bull0: pic('bull_0'), bull1: pic('bull_1', [2, -4]), bull2: pic('bull_2', [2, 0]), bull3: pic('bull_3'),
    ...all('snack', 'snack', [0, 1, 2, 3, 4, 5]), ...all('storm', 'storm', [0, 1, 2, 3, 4, 5, 6, 7]), ...all('spin', 'spin', [0, 1, 2, 3, 4]), roar: pic('roar'), flexed: pic('flexed'), stance: pic('stance'),
    gong: pic('flex', [0, 0], 0, [0.92, 0.94]), gong2: pic('flex', [0, 0], 0, [1.1, 1.06]),
    punch1: hit('ult', 'mega_0', [0, 0], 2), punch2: hit('ult', 'mega_3'), punch3: hit('ult', 'mega_1', [0, 0], 4), punch4: hit('ult', 'mega_2'), punch5: hit('ult', 'upper', [0, 0], 14), call: pic('call'), mega0: pic('megaUp', [-8, 0], -24), mega1: hit('ult', 'megaHit', [0, 0], 4), megaRest: pic('megaHit', [0, 0], -3),
  },
  actions: {
    idle: { poses: ['idle1', 'idle2', 'idle3', 'idle4'], each: 9 }, run: { poses: ['run0', 'run1', 'run2', 'run3', 'run4'], each: 4 }, dash: ['dash0', 'up45', 'dive'], dizzy: { poses: ['dizzy1', 'dizzy2'], each: 12 },
    guard: { poses: ['guard0', 'guard2'], each: 14 }, prejump: ['jump0'], jump: ['jump1', 'jump2', 'jump3', 'jump4', 'jump5'], hitstun: ['hurt0', 'hurt1', 'hurt2'], blockstun: ['guard1'], falling: ['fly0', 'fly1', 'fly2', 'fly3'],
    knockdown: ['bump', 'flat', 'lie', 'up0', 'up1', 'up2', 'up3', 'up4'], grabbed: ['held'], ko: ['ko'], win: { poses: ['win1', 'win2', 'win3', 'win2'], each: 16 },
  },
  moves: {
    j1: { startup: ['jab0', 'jab1'], active: ['jab2'], recovery: ['jab2', 'jab3', 'idle1'] },
    j2: { startup: ['slap0', 'slap1'], active: ['slap2'], recovery: ['slap2', 'slap3', 'idle1'] },
    // gậy đập sàn, sóng chạy ra hai bên
    j3: { startup: ['swing0', 'swing1'], active: ['slam0', 'slam1'], recovery: ['slam1', 'slam2', 'slam3', 'idle1'] },
    j4: { startup: ['bone0', 'boneUp'], active: ['bone2', 'bone2', 'bone1', 'bone1', 'bone2', 'bone2'], recovery: ['bone3', 'bone3', 'bone0', 'idle1'] },
    dashJ: { startup: ['kick0', 'kick1', 'kick2'], active: ['kick3'], recovery: ['kick3', 'kick4', 'rise'] },
    launch: { startup: ['bowl0', 'bowl1'], active: ['bowl2'], recovery: ['bowl2', 'bowl3', 'bowl3', 'idle1'] },
    sweep: { startup: ['dig0'], active: ['dig1'], recovery: ['dig2', 'dig1', 'dig3', 'idle1'] },
    airJ: { startup: ['air0'], active: ['air1', 'air2'], recovery: ['air3', 'jump5'] },
    airJ2: { startup: ['loaf0'], active: ['loaf1'], recovery: ['loaf1', 'loaf2', 'loaf3'] },
    neutralS: { startup: ['bonk0', 'bonk1', 'bonk2', 'swing0'], active: ['swing1'], recovery: ['slam0', 'slam1', 'slam2', 'bonk3'] },
    // tàu hoả: cúi đầu húc bằng bốn chân
    forwardS: { startup: ['bull0'], active: { poses: ['bull1', 'bull2'], each: 4 }, recovery: ['brake', 'bull3', 'bull3', 'idle1'] },
    extra: { startup: ['bonk2', 'swing0', 'swing0', 'swing1'], active: ['slam0'], recovery: ['slam1', 'slam2', 'slam1', 'bonk3'] },
    upS: { startup: ['spin0'], active: { poses: ['spin1', 'spin2', 'spin3', 'spin4'], each: 3 }, recovery: ['spin3', 'spin0', 'idle1'] },
    // bật lên, giơ bàn chân khổng lồ rồi rơi cả người xuống
    downS: { startup: ['stomp0', 'stomp0', 'stomp1', 'stomp1', 'stomp2', 'stomp2'], active: ['stomp3'], recovery: ['stomp3', 'stomp3', 'rise', 'idle1'] },
    support: { startup: ['snack4'], active: ['snack0'], recovery: ['snack1', 'snack0', 'snack1', 'snack0', 'snack1', 'snack2', 'snack2', 'snack3', 'snack5'] },
    transform: { startup: ['gong'], active: ['roar'], recovery: ['roar', 'roar', 'flexed', 'flexed', 'stance'] },
    throwJ: { startup: ['jab0'], active: ['grab0'], recovery: ['grab0', 'jab3', 'idle1'], hold: ['hug', 'lick', 'hug', 'lick', 'hug', 'toss'], hit: ['toss', 'win1'],
      victim: [{ x: 34, y: 42, angle: 0 }, { x: 38, y: 44, angle: 8 }, { x: 34, y: 42, angle: 2 }, { x: 38, y: 44, angle: 10 }, { x: 34, y: 42, angle: 4 }, { x: 4, y: 126, angle: 70 }] },
    burst: { startup: ['burst0'], active: ['burst1'], recovery: ['burst2', 'burst2', 'idle1'] },
    // nhảy sấp; khung 19 (chạm sàn) rơi vào dáng nằm bẹp
    airS: { startup: ['flop0', 'flop1'], active: ['flop2', 'flop2', 'flop2', 'flop2', 'flop3', 'flop3', 'flop3'], recovery: ['flop3', 'flop3', 'up3', 'rise'] },
    ult: { startup: ['gong', 'gong2'], active: { poses: ['spin1', 'spin2', 'spin3', 'spin4'], each: 3 }, recovery: ['roar', 'flexed', 'win2', 'idle1'] },
    // cùng nhịp với Bone Rain của Doge thường: năm nhịp xương, gọi khúc khổng lồ, giáng xuống
    airUlt: { startup: ['storm0', 'storm1', 'storm2'], active: ['storm5', 'storm6', 'storm5', 'storm6', 'storm5', 'storm3', 'storm4'], recovery: ['storm5', 'storm7', 'storm7', 'storm7', 'land', 'land', 'rise', 'idle1'] },
    super: { startup: ['jab1'], active: ['leash'], recovery: ['leash', 'jab3', 'idle1'], hit: ['win1', 'win2'] },
  },
};

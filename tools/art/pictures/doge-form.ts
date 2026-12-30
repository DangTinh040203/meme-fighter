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
/** cùng một dáng trong `n` ô liền nhau: để đặt dáng đúng khung khi mỗi ô là 2 khung */
const hold = <K extends string>(pose: K, n: number): K[] => Array.from({ length: n }, () => pose);
const WHIRL = ['whirl1', 'whirl2', 'whirl3', 'whirl4', 'whirl5', 'whirl6'] as const;
export const source: PictureSource = {
  rig: pictureRig(cuts),
  poses: {
    idle1: pic('idle_0'), ...all('flop', 'flop', [0, 1, 2, 3]), ...all('stomp', 'stomp', [0, 1, 2, 3]), ...all('guard', 'guard', [0, 1, 2]),
    ...all('run', 'run', [0, 1, 4]), run2: pic('run_2', [0, -4]), run3: pic('run_3', [0, -4]),
    ...all('jump', 'jump', [0, 1, 2, 3, 4, 5]), land: pic('jump_6'), rise: pic('jump_7'),
    ...all('hurt', 'hurt', [0, 1, 2]), whack0: pic('whack_0', [-2, 0], -3), whack1: pic('whack_1', [-4, 0]), whack2: pic('whack_2', [-3, 0]), whack3: pic('whack_3', [-1, 0]), dizzy1: pic('dizzy_0', [-1, 0], -4), dizzy2: pic('dizzy_1', [2, 0], 4), held: pic('hurt_3', [0, -6], -14),
    ...all('fly', 'fly', [0, 1, 2, 3], [0, -8]), bump: pic('fly_4'), flat: pic('fly_5'), lie: pic('fly_6'), ko: pic('fly_7'), ...all('up', 'up', [0, 1, 2, 3, 4]), win1: pic('win_0'), win2: pic('win_1'), win3: pic('win_2'),
    ...run('j1', 'jab', [0, 1, 2, 3], 2), whack4: pic('whack_4', [9, 0]), whack5: pic('whack_5', [4, 0]), ...run('j2', 'slap', [0, 1, 2, 3], 2), whack6: pic('whack_6', [2, 0]), whack7: hit('j2', 'whack_7', [0, 0], 0, 1, 10), ...run('j4', 'bone', [0, 1, 2, 3], 2, 26), boneUp: pic('bone_1', [-6, 0], -12),
    ...run('launch', 'bowl', [0, 1, 2, 3], 2), dig0: pic('dig_0', [-6, 0]), dig1: hit('sweep', 'dig_1', [10, 0], 0, 1, 26), dig2: hit('sweep', 'dig_2', [10, 0], 0, 1, 26), dig3: pic('dig_3'), ...run('dashJ', 'kick', [0, 1, 2, 3, 4], 3), kick3: hit('dashJ', 'kick_3', [16, 0]),
    dash0: pic('dash_0', [2, -3]), brake: pic('dash_2'), up45: pic('dash_0', [0, -2], -26), dive: pic('dash_1', [0, -4], 34),
    air0: pic('air_0'), air1: hit('airJ', 'air_1'), air2: hit('airJ', 'air_2', [0, 0], 6), air3: pic('air_3'), loaf0: pic('loaf_0', [0, -4]), loaf1: hit('airJ2', 'loaf_1', [0, -2]), loaf2: pic('loaf_2'), loaf3: pic('loaf_3'),
    ...all('bonk', 'bonk', [0, 1, 2, 3]), ...all('club', 'club', [0, 1, 2]), club3: pic('club_3', [11, 0]), club4: pic('club_4', [6, 0]), swing0: pic('swing_0', [2, 0]), swing1: pic('swing_1', [0, 0]), ...run('j3', 'slam', [0, 1, 2, 3], 0, 26),
    ...all('burst', 'burst', [0, 1, 2]), grab0: hit('throwJ', 'grab_0'), hug: pic('guard_0', [2, 0], 4), lick: pic('guard_2', [3, 0], -5, [1.04, 0.99]), toss: pic('storm_3', [0, 0], -4), leash: hit('super', 'grab_0', [0, 0], 4, 1.04, 30),
    bull0: pic('bull_0'), bull1: pic('bull_1', [2, -4]), bull2: pic('bull_2', [2, 0]), bull3: pic('bull_3'),
    ...all('snack', 'snack', [0, 1, 2, 3, 4, 5]), ...all('storm', 'storm', [0, 1, 2, 3, 4, 5, 6, 7]), ...all('whirl', 'whirl', [0, 1, 2, 3, 4, 5, 6, 7]), roar: pic('roar'), flexed: pic('flexed'), stance: pic('stance'),
    gong: pic('flex', [0, 0], 0, [0.92, 0.94]), gong2: pic('flex', [0, 0], 0, [1.1, 1.06]),
  },
  actions: {
    idle: ['idle1'], run: { poses: ['run0', 'run1', 'run2', 'run3', 'run4'], each: 4 }, dash: ['dash0', 'up45', 'dive'], dizzy: { poses: ['dizzy1', 'dizzy2'], each: 12 },
    guard: { poses: ['guard0', 'guard2'], each: 14 }, prejump: ['jump0'], jump: ['jump1', 'jump2', 'jump3', 'jump4', 'jump5'], hitstun: ['hurt0', 'whack0', 'whack1', 'hurt1', 'whack2', 'hurt2', 'whack3'], blockstun: ['guard1'], falling: ['fly0', 'fly1', 'fly2', 'fly3'],
    knockdown: ['bump', 'flat', 'lie', 'up0', 'up1', 'up2', 'up3', 'up4'], grabbed: ['held'], ko: ['ko'], win: { poses: ['win1', 'win2', 'win3', 'win2'], each: 16 },
  },
  moves: {
    j1: { startup: ['jab0', 'jab1'], active: ['jab2'], recovery: ['whack4', 'whack4', 'whack5', 'jab3', 'idle1'] },
    j2: { startup: ['whack6', 'slap0', 'slap1'], active: ['slap2'], recovery: ['slap2', 'whack7', 'whack7', 'slap3', 'idle1'] },
    // gậy đập sàn, sóng chạy ra hai bên
    j3: { startup: ['club0', 'club1', 'club2', 'swing1'], active: ['slam0', 'slam1'], recovery: ['slam1', 'club3', 'slam3', 'club4', 'idle1'] },
    j4: { startup: ['bone0', 'boneUp'], active: ['bone2', 'bone2', 'bone1', 'bone1', 'bone2', 'bone2'], recovery: ['bone3', 'bone3', 'bone0', 'idle1'] },
    dashJ: { startup: ['kick0', 'kick1', 'kick2'], active: ['kick3'], recovery: ['kick3', 'kick4', 'rise'] },
    launch: { startup: ['bowl0', 'bowl1'], active: ['bowl2'], recovery: ['bowl2', 'bowl3', 'bowl3', 'idle1'] },
    sweep: { startup: ['dig0'], active: ['dig1'], recovery: ['dig2', 'dig1', 'dig3', 'idle1'] },
    airJ: { startup: ['air0'], active: ['air1', 'air2'], recovery: ['air3', 'jump5'] },
    airJ2: { startup: ['loaf0'], active: ['loaf1'], recovery: ['loaf1', 'loaf2', 'loaf3'] },
    neutralS: { startup: ['bonk0', 'bonk1', 'club1', 'club2'], active: ['swing1'], recovery: ['slam0', 'slam1', 'club3', 'club4', 'bonk3'] },
    // tàu hoả: cúi đầu húc bằng bốn chân
    forwardS: { startup: ['bull0'], active: { poses: ['bull1', 'bull2'], each: 4 }, recovery: ['brake', 'bull3', 'bull3', 'idle1'] },
    extra: { startup: ['bonk2', 'club1', 'club2', 'swing0', 'swing1'], active: ['slam0'], recovery: ['slam1', 'slam2', 'club3', 'club4', 'bonk3'] },
    upS: { startup: ['whirl0'], active: { poses: ['whirl1', 'whirl2', 'whirl3', 'whirl4', 'whirl5', 'whirl6'], each: 2 }, recovery: ['whirl4', 'whirl5', 'whirl6', 'whirl7', 'whirl7', 'whack2', 'idle1'] },
    // Down, Boy!: vung gậy quật xuống ở khung 10, dộng thêm một nhịp ở khung 20
    extra2: { startup: ['swing0', 'swing1', 'swing1'], active: ['slam0', 'slam0', 'slam1', 'slam1', 'slam0', 'slam2', 'slam2'], recovery: ['slam2', 'club3', 'club4', 'bonk3', 'idle1'] },
    // bật lên, giơ bàn chân khổng lồ rồi rơi cả người xuống
    downS: { startup: ['stomp0', 'stomp0', 'stomp1', 'stomp1', 'stomp2', 'stomp2'], active: ['stomp3'], recovery: ['stomp3', 'stomp3', 'rise', 'idle1'] },
    support: { startup: ['snack4'], active: ['snack0'], recovery: ['snack1', 'snack0', 'snack1', 'snack0', 'snack1', 'snack2', 'snack2', 'snack3', 'snack5'] },
    transform: { startup: ['gong'], active: ['roar'], recovery: ['roar', 'roar', 'flexed', 'flexed', 'stance'] },
    throwJ: { startup: ['jab0'], active: ['grab0'], recovery: ['grab0', 'jab3', 'idle1'], hold: ['hug', 'lick', 'hug', 'lick', 'hug', 'toss'], hit: ['toss', 'win1'],
      victim: [{ x: 34, y: 42, angle: 0 }, { x: 38, y: 44, angle: 8 }, { x: 34, y: 42, angle: 2 }, { x: 38, y: 44, angle: 10 }, { x: 34, y: 42, angle: 4 }, { x: 4, y: 126, angle: 70 }] },
    burst: { startup: ['burst0'], active: ['burst1'], recovery: ['burst2', 'burst2', 'idle1'] },
    // nhảy sấp; khung 19 (chạm sàn) rơi vào dáng nằm bẹp
    airS: { startup: ['flop0', 'flop1'], active: [...hold('flop2', 10), ...hold('flop3', 5)], recovery: ['flop3', 'flop3', 'up3', 'rise'] },
    // mỗi ô 2 khung: xoay từ khung 19, gồng nén lại từ khung 85, gầm ở khung 96
    ult: { startup: ['gong', 'gong2', 'whirl0'], active: [...Array.from({ length: 33 }, (_, i) => WHIRL[i % 6]!), ...hold('flexed', 5), ...hold('roar', 4)], recovery: ['roar', 'roar', 'win2', 'win2', 'idle1'] },
    // mỗi ô 2 khung: năm thiên thạch từ khung 17 (cách 10), gọi quả to nhất từ khung 63, giáng xuống ở khung 78; chạm đất ở khung 104
    airUlt: {
      startup: ['storm0', 'storm1', 'storm2'],
      active: [...(['storm5', 'storm6', 'storm5', 'storm6'] as const).flatMap((p) => hold(p, 5)), ...hold('storm5', 3), ...hold('storm3', 6), ...hold('storm4', 5)],
      recovery: [...hold('storm5', 2), ...hold('storm7', 8), ...hold('land', 5), ...hold('rise', 3), ...hold('idle1', 3)],
    },
    super: { startup: ['jab1'], active: ['leash'], recovery: ['leash', 'jab3', 'idle1'], hit: ['win1', 'win2'] },
  },
};

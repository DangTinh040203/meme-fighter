import type { CharacterDef, MoveId } from '@meme/sim';
import type { Vec } from '../rig.ts';
import { pic, pictureRig, sequence, strike } from './art.ts';
import type { Cuts, PictureSource } from './art.ts';
const ALL = [0, 1, 2, 3, 4, 5, 6, 7];
/** Dáng chỉ phân thân mới dùng, xem apps/web/src/characters/oiiaFx.ts. */
export const CLONES = ['upper1', 'upper2', 'upper3', 'upper4', 'upper5', 'fly0', 'fly1', 'fly2', 'orb0', 'orb2', 'orbHit', 'orbUp', 'lift0', 'lift1', 'roar', 'roar2', 'clap', 'drill1', 'smash0', 'smash1', 'win4', 'win7', ...ALL.map((i) => `spin${i}`)];
/** Bỏ những dáng không động tác nào và không phân thân nào dùng tới. */
export function tidy(s: PictureSource): PictureSource {
  const used = new Set([...CLONES, ...[...Object.values(s.actions), ...Object.values(s.moves).flatMap((m) => [m.startup, m.active, m.recovery, m.hold ?? [], m.hit ?? []])].flatMap((c) => ('poses' in c ? c.poses : c))]);
  return { ...s, poses: Object.fromEntries(Object.entries(s.poses).filter(([name]) => used.has(name))), clones: CLONES };
}
/** Hoạt ảnh của Spin Cat; mèo vàng dùng lại các dáng này rồi đổi vài động tác. */
export function catSource(cuts: Cuts, def: CharacterDef): PictureSource {
  const hit = (m: MoveId, art: string, move: Vec = [0, 0], rot = 0, scale: number | Vec = 1, most = 26) => strike(cuts, def, m, pic(art, move, rot, scale), most);
  const row = <K extends string>(m: MoveId, art: K, frames: readonly number[], peak: number, most = 26) => sequence(cuts, def, m, art, frames, peak, most);
  /** Khung dùng thẳng, không dời: tên_số -> tênsố. */
  const flat = (art: string, frames: readonly number[], move: Vec = [0, 0], rot = 0) => Object.fromEntries(frames.map((i) => [`${art}${i}`, pic(`${art}_${i}`, move, rot)]));
  const whirl = ALL.map((i) => `spin${i}`);
  return {
    rig: pictureRig(cuts),
    poses: {
      idle1: pic('idle_0'), stance: pic('stance'), ...flat('win', ALL), ...flat('run', ALL),
      dash1: pic('dash_1', [2, -2]), glide: pic('dash_2', [4, -6]), low: pic('dash_3', [4, -4]), brake: pic('dash_4', [-2, 0]),
      crouch: pic('jump_0'), ...flat('jump', [1, 2, 3, 4, 5, 6]), land: pic('jump_7'), up45: pic('jump_1', [0, -4], 14), plunge: pic('dive_1', [0, -4]),
      guard0: pic('guard_0', [-2, 0]), guard1: pic('guard_1', [-2, 0]), guard2: pic('guard_1', [-2, 0], 0, [1.02, 0.98]), guardLow: pic('guard_2', [-5, 0], -4), guard3: pic('guard_3'),
      hurt0: pic('guard_4', [-3, 0]), hurt1: pic('guard_5', [-2, 0]), hurt2: pic('guard_6', [-4, 0]), dizzy1: pic('guard_7', [-1, 0], -4), dizzy2: pic('guard_7', [2, 0], 4), held: pic('hurt_2', [0, -4], -10),
      hit0: pic('hit_0', [0, -6]), hit1: pic('hit_1', [0, -8]), hit2: pic('hit_2', [0, -8]), hit3: pic('hit_3'), hit4: pic('hit_4'), ko: pic('hit_5'), hit6: pic('hit_6'), hit7: pic('hit_7'),
      // đòn thường
      ...row('j1', 'jab', [0, 1, 2], 1), jabEnd: pic('jab_7'), hook0: pic('jab_3', [2, 0]), hook1: pic('jab_4', [6, 0]), hook2: hit('j2', 'jab_5'), hook3: pic('jab_6', [6, 0]),
      ...row('j3', 'slide', [0, 1, 2, 3, 4, 5, 7], 3), ...row('j4', 'kick', [0, 1, 2, 3, 4, 5, 6, 7], 2, 40),
      sign0: pic('pray_0'), sign1: pic('pray_1'), sign2: pic('pray_2'), point: pic('pray_7'),
      drill0: pic('spin_2', [0, 0], 0, [0.5, 1.1]), drill1: hit('sweep', 'pray_3', [0, 0], 0, 1, 0), drill2: hit('sweep', 'pray_4', [0, 0], 0, 1, 0), drillEnd: pic('dive_7'),
      zoom0: pic('dash_1', [-4, 0]), zoomKick: hit('dashJ', 'kick_2', [0, 0], 0, 1, 18), zoomEnd: pic('kick_6', [4, 0]),
      air0: pic('air_0'), airKick: hit('airJ', 'air_1', [0, 0], 0, 1, 14), air2: pic('air_2'), air3: pic('air_3'), air4: pic('air_4'), airSlam: hit('airJ2', 'air_5', [0, 0], 6, 1, 14), air6: pic('air_6'), air7: pic('air_7'),
      // chiêu
      ...flat('upper', [1, 2, 3, 4, 5]),
      ...flat('rush', [0, 1, 7]), fly0: pic('rush_3', [6, -6]), fly1: pic('rush_4', [6, -8]), fly2: pic('rush_5', [6, -8]), clap: hit('neutralS', 'rush_6'), rushEnd: pic('rush_6', [2, 0]),
      ...flat('palm', [0, 1, 5, 6, 7]), yell: hit('downS', 'palm_2', [0, 0], 0, 1, 10), yell2: hit('downS', 'palm_3', [0, 0], 0, 1.03, 10), roar: pic('palm_4', [2, 0], 0, 1.06), roar2: pic('palm_4', [3, 0], 0, [1.1, 1.03]),
      orb0: pic('orb_0'), orb1: pic('orb_1'), orb2: pic('orb_2', [-3, 0]), orbHit: hit('upS', 'orb_3', [0, 0], 0, 1, 14), snatch: hit('super', 'sky_6', [0, 0], 0, 1, 40), orbUp: hit('upS', 'orb_4', [0, 0], 4, 1, 14), orbUp2: hit('upS', 'orb_5', [0, 0], 0, 1, 14), orbUp3: hit('upS', 'orb_6', [0, 0], -4, 1, 14), orb7: pic('orb_7'),
      big0: pic('moon_2', [-3, 0]), big1: pic('moon_3', [-4, 0]), bigHit: hit('extra2', 'moon_4', [0, 0], 0, 1.04), bigEnd: pic('moon_4', [4, 0], 6),
      ...flat('hurl', [0, 1, 2, 3, 4, 5, 6, 7]),
      lift0: pic('moon_0'), lift1: pic('moon_1'), lift1b: pic('moon_1', [0, 0], 0, [1.03, 0.97]), leap: pic('moon_2', [4, -10]), leap2: pic('moon_3', [4, -16]), smash0: hit('support', 'moon_4', [0, -8]), smash1: hit('support', 'moon_5'), smash2: pic('moon_6', [6, 0]), smash3: pic('moon_7'),
      power0: pic('power_0'), power1: pic('power_1'), power2: pic('power_2'), power3: pic('power_3'), power4: pic('power_4', [0, -6]), power4b: pic('power_4', [0, -9]), power5: pic('power_5'), power6: pic('power_6'), power7: pic('power_7'),
      hugReach: hit('throwJ', 'jab_5', [0, 0], 0, 1, 20), hugMiss: pic('jab_5', [0, 0], 6), hug0: pic('guard_0', [2, 0]), hug1: pic('guard_1', [2, 0], 4), toss: pic('moon_4', [0, 0], -6),
      ...flat('spin', ALL), lotus: pic('pray_5', [0, -14]), lotus2: pic('pray_5', [0, -18]), sky: pic('pray_6', [0, -8]),
      charge0: hit('ult', 'rush_3', [0, -6], 0, 1, 18), charge1: hit('ult', 'rush_4', [0, -8], 0, 1, 18), charge2: hit('ult', 'rush_5', [0, -8], 0, 1, 18), blast: hit('ult', 'rush_6', [0, 0], 0, 1.06),
    },
    actions: {
      idle: ['idle1'], run: { poses: ALL.map((i) => `run${i}`), each: 3 }, dash: ['dash1', 'up45', 'plunge'], dizzy: { poses: ['dizzy1', 'dizzy2'], each: 12 },
      guard: { poses: ['guard1', 'guard2'], each: 14 }, prejump: ['crouch'], jump: ['jump1', 'jump2', 'jump3', 'jump4', 'jump5', 'jump6'], hitstun: ['hurt0', 'hurt1', 'hurt2'], blockstun: ['guardLow'], falling: ['hit0', 'hit1', 'hit2'],
      knockdown: ['hit3', 'hit4', 'ko', 'hit6', 'hit7', 'land'], grabbed: ['held'], ko: ['ko'],
      win: { poses: ['win0', 'win0', 'win0', ...whirl, ...whirl, 'win1', 'win1', 'win2', 'win2', 'win1', 'win1', 'win2', 'win2', 'win3', 'win3', 'win3', ...whirl, 'win4', 'win4', 'win4', 'win5', 'win5', 'win5', 'win6', 'win6', 'win7', 'win7', 'win7'], each: 5 },
    },
    moves: {
      j1: { startup: ['jab0'], active: ['jab1'], recovery: ['jab2', 'jabEnd', 'idle1'] },
      j2: { startup: ['hook0', 'hook1'], active: ['hook2'], recovery: ['hook2', 'hook3', 'jabEnd', 'idle1'] },
      j3: { startup: ['slide0', 'slide1'], active: ['slide3'], recovery: ['slide3', 'slide2', 'slide4', 'slide5', 'slide7', 'idle1'] },
      j4: { startup: ['kick0', 'kick1'], active: ['kick2'], recovery: ['kick2', 'kick3', 'kick4', 'kick5', 'kick6', 'kick7', 'idle1'] },
      launch: { startup: ['sign0', 'sign1'], active: ['sign2'], recovery: ['sign2', 'point', 'idle1'] },
      sweep: { startup: ['sign0', 'drill0'], active: { poses: ['drill1', 'drill2'], each: 2 }, recovery: ['drillEnd', 'land', 'idle1'] },
      dashJ: { startup: ['zoom0', 'kick1'], active: ['zoomKick'], recovery: ['zoomKick', 'zoomEnd', 'kick7', 'idle1'] },
      airJ: { startup: ['air0'], active: ['airKick'], recovery: ['airKick', 'air2', 'jump5'] },
      airJ2: { startup: ['air3', 'air4'], active: ['airSlam'], recovery: ['airSlam', 'air6', 'air7', 'jump5'] },
      neutralS: { startup: ['rush0', 'rush1'], active: ['clap'], recovery: ['clap', 'rushEnd', 'rush7', 'idle1'] },
      forwardS: { startup: ['rush0', 'rush1'], active: ['clap'], recovery: ['clap', 'rushEnd', 'rush7', 'idle1'] },
      downS: { startup: ['palm0', 'palm1'], active: ['yell', 'yell2'], recovery: ['yell2', 'yell', 'palm5', 'palm6', 'palm7'] },
      extra: { startup: ['palm1'], active: ['roar'], recovery: ['roar', 'roar2', 'roar', 'roar2', 'palm5', 'palm6', 'palm7'] },
      upS: { startup: ['orb0', 'orb2'], active: ['orbHit', 'orbUp', 'orbUp2', 'orbUp3'], recovery: ['orbUp3', 'orb7', 'jump5', 'jump6', 'land'] },
      extra2: { startup: ['big0', 'big1'], active: ['bigHit'], recovery: ['bigHit', 'bigEnd', 'jump5', 'jump6', 'land'] },
      airS: { startup: ['hurl0', 'hurl1'], active: ['hurl2'], recovery: ['hurl3', 'hurl3', 'hurl4', 'jump5'] },
      support: { startup: ['lift0', 'lift1', 'lift1b', 'lift1', 'leap', 'leap2'], active: ['smash0', 'smash1'], recovery: ['smash1', 'smash2', 'smash2', 'smash2', 'smash3', 'idle1'] },
      transform: { startup: ['power0', 'power1'], active: ['power2'], recovery: ['power2', 'power3', 'power4', 'power4b', 'power5', 'power7'] },
      throwJ: { startup: ['hook0'], active: ['hugReach'], recovery: ['hugReach', 'hugMiss', 'idle1'], hold: ['hug0', 'hug1', 'hug0', 'hug1', 'big1', 'toss'], hit: ['toss', 'win3'],
        victim: [{ x: 32, y: 42, angle: 0 }, { x: 35, y: 43, angle: 6 }, { x: 32, y: 42, angle: 0 }, { x: 35, y: 44, angle: 8 }, { x: 10, y: 100, angle: 80 }, { x: 40, y: 66, angle: 50 }] },
      burst: { startup: ['power0'], active: ['power3'], recovery: ['power3', 'power6', 'idle1'] },
      ult: { startup: ['rush0', 'rush1'], active: ['charge0', 'charge1', 'charge2', 'charge1', 'charge0', 'charge1', 'charge2', 'blast', 'blast'], recovery: ['blast', 'rushEnd', 'rush7', 'power7', 'idle1'] },
      airUlt: { startup: ['hurl0', 'hurl1'], active: ['hurl2'], recovery: ['hurl3', 'hurl3', 'hurl4', 'hurl4', 'jump5', 'jump6', 'land', 'land'] },
      // chắp tay gọi phân thân, rồi ngồi thiền xoay tròn giữa đám mèo
      super: { startup: ['sign0', 'sign1'], active: ['snatch'], recovery: ['sky', 'power3', 'win4', 'win4', 'idle1'] },
    },
  };
}

import type { CharacterId, MoveId } from '@meme/sim';
import { formArt } from './formArt.ts';
import cockyArt from '../art/cocky/animations.json' with { type: 'json' };
import cockyPortraitP2 from '../art/cocky/portrait-p2.webp';
import cockyPortrait from '../art/cocky/portrait.webp';
import cockySpritesP2 from '../art/cocky/sprites-p2.webp';
import cockySprites from '../art/cocky/sprites.webp';
import dogeArt from '../art/doge/animations.json' with { type: 'json' };
import dogePortraitP2 from '../art/doge/portrait-p2.webp';
import dogePortrait from '../art/doge/portrait.webp';
import dogeSpritesP2 from '../art/doge/sprites-p2.webp';
import dogeSprites from '../art/doge/sprites.webp';
import chadArt from '../art/gigachad/animations.json' with { type: 'json' };
import chadPortraitP2 from '../art/gigachad/portrait-p2.webp';
import chadPortrait from '../art/gigachad/portrait.webp';
import chadSpritesP2 from '../art/gigachad/sprites-p2.webp';
import chadSprites from '../art/gigachad/sprites.webp';
import lockArt from '../art/locksmith/animations.json' with { type: 'json' };
import lockPortraitP2 from '../art/locksmith/portrait-p2.webp';
import lockPortrait from '../art/locksmith/portrait.webp';
import lockSpritesP2 from '../art/locksmith/sprites-p2.webp';
import lockSprites from '../art/locksmith/sprites.webp';
import catArt from '../art/oiia/animations.json' with { type: 'json' };
import catPortraitP2 from '../art/oiia/portrait-p2.webp';
import catPortrait from '../art/oiia/portrait.webp';
import catSpritesP2 from '../art/oiia/sprites-p2.webp';
import catSprites from '../art/oiia/sprites.webp';
import catBoom from '../art/scenes/catboom.webp';
import catCrater from '../art/scenes/catcrater.webp';
import catEyes from '../art/scenes/cateyes.webp';
import catOrbit from '../art/scenes/catorbit.webp';
import catStorm from '../art/scenes/catstorm.webp';
import cfEye from '../art/scenes/cf-eye.webp';
import cfRain from '../art/scenes/cf-rain.webp';
import cfRiver from '../art/scenes/cf-river.webp';
import cfSplit from '../art/scenes/cf-split.webp';
import ckAlley from '../art/scenes/ck-alley.webp';
import ckHorizon from '../art/scenes/ck-horizon.webp';
import ckRide from '../art/scenes/ck-ride.webp';
import ckRoost from '../art/scenes/ck-roost.webp';
import ckWires from '../art/scenes/ck-wires.webp';
import d3boom from '../art/scenes/d3boom.webp';
import d3crater from '../art/scenes/d3crater.webp';
import d3lava from '../art/scenes/d3lava.webp';
import d3moon from '../art/scenes/d3moon.webp';
import d3pad from '../art/scenes/d3pad.webp';
import d3planet from '../art/scenes/d3planet.webp';
import d3strato from '../art/scenes/d3strato.webp';
import chadDawn from '../art/scenes/g3dawn.webp';
import chadJaw from '../art/scenes/g3jaw.webp';
import chadMoon from '../art/scenes/g3moon.webp';
import chadPlain from '../art/scenes/g3plain.webp';
import chadSplit from '../art/scenes/g3split.webp';
import chadTemple from '../art/scenes/g3temple.webp';
import l3burst from '../art/scenes/l3burst.webp';
import l3calm from '../art/scenes/l3calm.webp';
import l3door from '../art/scenes/l3door.webp';
import l3fall from '../art/scenes/l3fall.webp';
import l3hall from '../art/scenes/l3hall.webp';
import type { CharacterArt } from '../render/animation.ts';
import { cockyScene } from '../render/cinematics/cocky.ts';
import { cockyFormScene } from '../render/cinematics/cockyForm.ts';
import { dogeScene } from '../render/cinematics/doge.ts';
import { swoleScene } from '../render/cinematics/swole.ts';
import { gigachadScene } from '../render/cinematics/gigachad.ts';
import { play } from '../render/cinematics/player.ts';
import { locksmithScene } from '../render/cinematics/locksmith.ts';
import { oiiaScene } from '../render/cinematics/oiia.ts';
import type { MakeCinematic } from '../render/cinematics/types.ts';
import type { EffectSpec, Spark } from '../render/effects.ts';
import type { MoveFxTable } from '../render/moveFx.ts';
import type { MovePaintTable } from '../render/movePaint.ts';
import { cockyFx, oldMasterFx } from './cockyFx.ts';
import { dogeFx, swoleFx } from './dogeFx.ts';
import { gigachadBursts, gigachadFx, gigachadPower, gigachadSparks } from './gigachadFx.ts';
import { dayJobFx, locksmithFx } from './locksmithFx.ts';
import { goldenFx, oiiaFx } from './oiiaFx.ts';
export interface Look {
  color: number;
  sprites: string;
  portrait: string;
}
export interface Skin {
  color: number;
  hitWords: readonly string[];
  moveWords?: Partial<Record<MoveId, string>>;
  /** chiêu trúng thì nổ gió xoáy thay cho tia lửa cam */
  sparks?: Partial<Record<MoveId, Spark>>;
  winQuote: string;
  art: CharacterArt;
  fx: MoveFxTable;
  /** vẽ thêm vào chiêu lúc đang có tác dụng `power` */
  powerFx?: MoveFxTable;
  /** hình nổ riêng của chiêu khi trúng, xem effects.ts */
  bursts?: Partial<Record<MoveId, readonly Omit<EffectSpec, 'x' | 'y'>[]>>;
  /** phần của chiêu phải vẽ bằng nét */
  paint?: MovePaintTable;
  /** cảnh đại chiêu; bỏ trống thì đại chiêu diễn ra ngay trên sàn */
  cinematic?: MakeCinematic;
  /** tranh nền của cảnh đại chiêu: tên texture -> ảnh */
  scenery: Readonly<Record<string, string>>;
  looks: readonly [normal: Look, mirror: Look];
  /** dạng biến hình (J + K); bỏ trống thì dùng lại hình thường */
  form?: FormSkin;
}
/** Hình của dạng biến hình. `scale`: vẽ to hơn hình thường bao nhiêu lần. */
export interface FormSkin {
  art?: CharacterArt;
  sprites?: readonly [normal: string, mirror: string];
  /** chân dung trượt vào khi tung tuyệt chiêu lúc biến hình; bỏ trống thì dùng chân dung thường */
  portraits?: readonly [normal: string, mirror: string];
  fx?: Partial<MoveFxTable>;
  /** nét vẽ riêng của dạng này; có bảng này thì không dùng bảng của dạng thường */
  paint?: MovePaintTable;
  /** chữ bay riêng của dạng này, đè lên chữ thường; chuỗi rỗng = không có chữ */
  moveWords?: Partial<Record<MoveId, string>>;
  sparks?: Partial<Record<MoveId, Spark>>;
  scale?: number;
  /** màu hào quang quanh người */
  aura: number;
}
const moonFilm = play(dogeScene),
  bonkFilm = play(swoleScene, true),
  wakeFilm = play(cockyScene),
  fishFilm = play(cockyFormScene, true);
export const skins: Record<CharacterId, Skin> = {
  doge: {
    color: 0xe8a33d,
    hitWords: ['wow', 'such fight', 'very skill', 'much ouch', 'so rekt'],
    moveWords: {
      j4: 'leap frog',
      j5: 'very bone',
      launch: 'such hop',
      sweep: 'dig dig dig',
      airS: 'HEAD BONK!',
      airUlt: 'BONE RAIN!',
      neutralS: 'boomerbone',
      extra: 'FETCH!',
      upS: 'much toasty',
      extra2: 'bad landing',
      throwJ: 'very lick',
      forwardS: 'ZOOMIES!!!',
      downS: 'such copy, wow',
      support: 'very snack',
      transform: '', // đã có hình chữ SWOLE! trong swoleFx
    },
    winQuote: 'such win. very fighter. wow.',
    art: dogeArt,
    fx: dogeFx,
    // đòn nào có tranh riêng thì trúng cũng nổ tranh của Doge, không dùng tia lửa chung
    sparks: { neutralS: 'bone', forwardS: 'bone', extra: 'bone', upS: 'bone', extra2: 'bone', downS: 'bone', ult: 'bone', airUlt: 'bone' },
    // dạng cơ bắp có phim riêng, đóng bằng bộ hình của dạng đó
    cinematic: (...a) => (a[1].fighters[a[2]].form ? bonkFilm : moonFilm)(...a),
    scenery: {
      'scene-d3pad': d3pad,
      'scene-d3strato': d3strato,
      'scene-d3moon': d3moon,
      'scene-d3boom': d3boom,
      'scene-d3crater': d3crater,
      'scene-d3lava': d3lava,
      'scene-d3planet': d3planet,
    },
    looks: [
      { color: 0xffc46b, sprites: dogeSprites, portrait: dogePortrait },
      { color: 0xb7aac9, sprites: dogeSpritesP2, portrait: dogePortraitP2 },
    ],
    form: {
      ...formArt('doge'),
      fx: swoleFx,
      scale: 1.15,
      aura: 0xffb52e,
      sparks: { neutralS: 'burn', forwardS: 'burn', extra: 'burn', upS: 'burn', extra2: 'burn', downS: 'burn', airS: 'burn', ult: 'burn', airUlt: 'burn' },
      moveWords: {
        launch: 'PROTEIN UPPERCUT',
        sweep: 'FLOOR SLAP',
        j4: '',
        j5: '',
        neutralS: 'BONK WAVE',
        extra: 'DOUBLE BONK',
        forwardS: 'TRAIN DOGE',
        upS: 'TORNADO TAIL',
        downS: 'MOON STOMP',
        airS: 'BELLY FLOP',
        throwJ: 'SWOLE YEET',
        support: 'FAMILY SIZE',
        ult: 'SWOLE STORM',
        super: 'PLANET BONK',
        airUlt: 'ASTEROID RAIN',
      },
    },
  },
  gigachad: {
    color: 0x9aa0a6,
    hitWords: ['YES.', 'GIGA', 'SIGMA', 'CHIN', 'BUILT DIFFERENT'],
    moveWords: {
      launch: 'CURLED!',
      sweep: 'FLOOR IS WEAK!',
      dashJ: 'NICE HAIR!',
      airJ2: 'SLAM DUNK!',
      neutralS: 'PUNCH LOADED!',
      forwardS: 'DELIVERED!',
      upS: 'CAUGHT ONE!',
      extra: 'COME HERE.',
      support: 'ON MY GRIND',
      airS: 'HUMBLE DOWN!',
      airUlt: 'SIGMA METEOR!',
      throwJ: 'LIGHT WEIGHT',
      ult: 'RESPECTFULLY, NO!',
    },
    winQuote: 'I did not win. You simply lost.',
    art: chadArt,
    fx: gigachadFx,
    powerFx: gigachadPower,
    sparks: gigachadSparks,
    bursts: gigachadBursts,
    cinematic: play(gigachadScene),
    scenery: {
      'scene-g3temple': chadTemple,
      'scene-g3jaw': chadJaw,
      'scene-g3plain': chadPlain,
      'scene-g3moon': chadMoon,
      'scene-g3split': chadSplit,
      'scene-g3dawn': chadDawn,
    },
    looks: [
      { color: 0x3f86e0, sprites: chadSprites, portrait: chadPortrait },
      { color: 0xe0483f, sprites: chadSpritesP2, portrait: chadPortraitP2 },
    ],
  },
  locksmith: {
    color: 0xd13a40,
    hitWords: ['CLICK!', 'CLANK!', 'CRACKED!', 'JACKPOT!', 'UNLOCKED!'],
    moveWords: {
      j4: 'PRY HARDER!',
      launch: 'POPPED!',
      sweep: 'LOST MY KEY!',
      airJ2: 'KNOCK KNOCK!',
      neutralS: 'CHILD LOCK!',
      forwardS: 'BEHIND YOU!',
      extra: 'CLICK!',
      upS: 'GOING UP!',
      downS: '', // két tự nói bằng hình
      support: 'NOBODY HOME',
      transform: 'CLOCKING IN!!!',
      throwJ: 'IN YOU GO!',
      airS: 'KEYS!',
      ult: 'TRIPLE LOCKED!',
      airUlt: 'MAKE IT RAIN!',
    },
    winQuote: 'Forgot your password? Call me.',
    art: lockArt,
    fx: locksmithFx,
    sparks: { neutralS: 'lockWrap', forwardS: 'goldHit', upS: 'goldHit', downS: 'goldHit', extra: 'goldHit', airS: 'goldHit', airUlt: 'goldHit' },
    cinematic: play(locksmithScene),
    scenery: { 'scene-l3fall': l3fall, 'scene-l3hall': l3hall, 'scene-l3door': l3door, 'scene-l3burst': l3burst, 'scene-l3calm': l3calm },
    looks: [
      { color: 0xd13a40, sprites: lockSprites, portrait: lockPortrait },
      { color: 0x2563eb, sprites: lockSpritesP2, portrait: lockPortraitP2 },
    ],
    form: {
      ...formArt('locksmith'),
      fx: dayJobFx,
      sparks: Object.fromEntries((['j1', 'j2', 'j3', 'sweep', 'airJ', 'airJ2', 'neutralS', 'extra', 'forwardS', 'upS', 'downS', 'airS', 'ult', 'airUlt', 'super'] as const).map((m) => [m, 'inkHit'])),
      aura: 0x7fd4ff,
      moveWords: {
        neutralS: 'REVISED!',
        extra: 'REJECTED!',
        ult: 'DUE TODAY!',
        airUlt: 'PRICE DROP!',
        super: 'NOT UP TO CODE!',
        support: 'BREAK TIME',
        throwJ: 'SEE ME.',
      },
    },
  },
  oiia: {
    color: 0xe0483f,
    hitWords: ['O', 'I', 'I', 'A', 'OIIA!'],
    moveWords: {
      j4: 'ZOOM!',
      launch: 'COPY CAT!',
      sweep: 'DROPPED IN!',
      neutralS: 'SANDWICHED!',
      forwardS: 'SANDWICHED!',
      downS: 'OIIA!',
      extra: 'OIIA OIIA!!',
      extra2: 'BIG SPIN!',
      support: 'MOON SPIN!',
      throwJ: 'FREE HUGS!',
      airS: 'FIDGET!',
      ult: 'DOUBLE SPIN!',
      airUlt: 'GIANT SPINNER!',
      super: 'EVERY CAT EVER!!!',
      transform: 'OVERDRIVE!!!',
    },
    sparks: { upS: 'wind', extra2: 'wind', support: 'wind', ult: 'wind', super: 'wind' },
    winQuote: 'o i i a i o i i i a i.',
    art: catArt,
    fx: oiiaFx,
    cinematic: play(oiiaScene),
    scenery: {
      'scene-catstorm': catStorm,
      'scene-catorbit': catOrbit,
      'scene-cateyes': catEyes,
      'scene-catboom': catBoom,
      'scene-catcrater': catCrater,
    },
    looks: [
      { color: 0xe0483f, sprites: catSprites, portrait: catPortrait },
      { color: 0x2f7be8, sprites: catSpritesP2, portrait: catPortraitP2 },
    ],
    form: {
      ...formArt('oiia'),
      fx: goldenFx,
      aura: 0xffd23c,
      sparks: {
        j2: 'goldWind',
        j4: 'goldWind',
        j5: 'goldWind',
        forwardS: 'goldWind',
        airUlt: 'goldWind',
        neutralS: 'goldWind',
        upS: 'goldWind',
        extra: 'goldWind',
        extra2: 'goldWind',
        airS: 'goldWind',
        support: 'goldWind',
        ult: 'goldWind',
        super: 'goldWind',
      },
      moveWords: {
        neutralS: 'GOLDEN SPIN!',
        upS: 'BEHIND YOU!',
        extra: 'NO, BEHIND YOU!',
        extra2: 'TOLD YOU!',
        downS: 'TWO CATS!',
        airS: 'SURPRISE!',
        ult: 'GOLDEN HOUR!!!',
        j4: 'SHOOTING CAT!',
        sweep: 'HALO!',
        forwardS: 'GOOD MORNING!',
        throwJ: 'UP YOU GO!',
        airUlt: 'FALLING SUN!!!',
        super: 'TILL SUNRISE!!!',
      },
    },
  },
  cocky: {
    color: 0xd9382e,
    hitWords: ['CLUCK!', 'BAWK!', 'KICK!', 'LEG DAY!', 'PECK!'],
    moveWords: {
      launch: 'UP CLUCK!',
      sweep: 'FREE RANGE!',
      j4: 'DRUMSTICK!',
      j5: '',
      neutralS: 'BAG HEAD!',
      extra: 'EAT MY FEET!',
      forwardS: 'EXTRA CRISPY!',
      upS: 'CHICKENS CAN FLY!',
      extra2: 'BRIEFLY!',
      downS: 'DUSTED!',
      airS: 'EGG DROP!',
      throwJ: 'PECKED!',
      support: 'COCK-A-DOODLE-BOOM!',
      transform: 'GRANDPA MODE',
      ult: 'ONE TO GO!',
      airUlt: 'DRUMSTICK SOLO!',
      super: 'WAKE-UP CALL',
    },
    sparks: { j4: 'feather', launch: 'feather', sweep: 'feather', dashJ: 'feather', airJ2: 'feather', neutralS: 'feather', extra: 'feather', forwardS: 'feather', upS: 'feather', extra2: 'feather', downS: 'feather', airS: 'feather', support: 'feather', throwJ: 'feather', ult: 'feather', airUlt: 'feather' },
    bursts: {
      // cái túi trùm lên đầu người trúng, còn choáng thì còn trùm
      neutralS: [{ kind: 'bagHead', frames: 60, worn: true }],
    },
    winQuote: 'You just got outworked by dinner.',
    art: cockyArt,
    fx: cockyFx,
    cinematic: (...a) => (a[1].fighters[a[2]].form ? fishFilm : wakeFilm)(...a),
    scenery: {
      'scene-ck-alley': ckAlley,
      'scene-ck-ride': ckRide,
      'scene-ck-wires': ckWires,
      'scene-ck-horizon': ckHorizon,
      'scene-ck-roost': ckRoost,
      'scene-cf-river': cfRiver,
      'scene-cf-eye': cfEye,
      'scene-cf-split': cfSplit,
      'scene-cf-rain': cfRain,
    },
    looks: [
      { color: 0xd9382e, sprites: cockySprites, portrait: cockyPortrait },
      { color: 0x2f7be8, sprites: cockySpritesP2, portrait: cockyPortraitP2 },
    ],
    form: {
      ...formArt('cocky'),
      fx: oldMasterFx,
      aura: 0x59d6b8,
      sparks: { j1: 'river', j2: 'river', j3: 'river', neutralS: 'river', forwardS: 'river', upS: 'river', downS: 'river', airS: 'river', launch: 'river', sweep: 'river', dashJ: 'river', throwJ: 'river', ult: 'river', airUlt: 'river' },
      moveWords: {
        launch: 'RUSH HOUR',
        sweep: 'LOW TIDE',
        j4: '',
        neutralS: 'HAT TRICK',
        extra: '',
        forwardS: 'WALK IT OFF',
        upS: 'SCARF IT DOWN',
        extra2: '',
        downS: 'CHICK MAGNET',
        airS: 'HAVE A SEAT',
        throwJ: 'RESPECT YOUR ELDERS',
        support: 'ICED TEA BREAK',
        ult: 'JUST THE ONE.',
        airUlt: 'BAGGED LUNCH.',
        super: 'GONE FISHING.',
      },
    },
  },
};

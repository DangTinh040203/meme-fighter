/** Người chơi đang mặc bộ hình nào: dạng thường hay dạng biến hình. Không đụng tới Phaser. */
import { characters, defFor, findBehavior } from '@meme/sim';
import type { CharacterId, FighterState, GameState, MoveId, PlayerIndex } from '@meme/sim';
import { skins } from '../characters/skins.ts';
import type { Skin } from '../characters/skins.ts';
import { lookOf } from './animation.ts';
import type { CharacterArt } from './animation.ts';
import type { MoveFx } from './moveFx.ts';

/** Ai cũng biến hình lâu bằng số khung ghi trong chiêu J + K của mình. */
export const formLength = (char: CharacterId): number =>
  findBehavior(characters[char].moves.transform, 'transform')?.duration ?? 1;
/** Lớn lên: 0 lúc vừa biến hình, vọt quá đà một chút rồi đứng yên ở 1. */
export function growth(age: number): number {
  const t = Math.min(1, Math.max(0, age) / 16);
  return t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
}
export interface Outfit {
  /** tên texture của hình nhân vật */
  key: string;
  art: CharacterArt;
  /** to hơn hình thường bao nhiêu lần, đã tính lúc đang lớn dần */
  scale: number;
  /** màu của người chơi, và màu hào quang khi biến hình */
  color: number;
  aura: number | null;
}
/** `has`: texture này đã tải chưa. Hình của dạng biến hình chưa có thì dùng hình thường. */
export function outfitOf(s: Readonly<GameState>, i: PlayerIndex, has: (key: string) => boolean): Outfit {
  const f = s.fighters[i],
    skin = skins[f.char],
    base = lookOf(s, i),
    form = f.form ? skin.form : undefined,
    own = form?.art && has(`${base}-form`) ? form.art : null;
  return {
    key: own ? `${base}-form` : base,
    art: own ?? skin.art,
    scale: form?.scale ? 1 + (form.scale - 1) * growth(formLength(f.char) - f.formLeft) : 1,
    color: skin.looks[base.endsWith('-p2') ? 1 : 0].color,
    aura: form?.aura ?? null,
  };
}
/** Tên texture của chân dung trượt vào khi tung tuyệt chiêu: đang biến hình thì là mặt của dạng đó, nếu có. */
export function cutInOf(s: Readonly<GameState>, i: PlayerIndex, has: (key: string) => boolean): string {
  const base = lookOf(s, i),
    own = `${base}-form-portrait`;
  return s.fighters[i].form && has(own) ? own : `${base}-portrait`;
}
const LOUD: readonly MoveId[] = ['ult', 'airUlt', 'super', 'transform'];
const quieted = new WeakMap<readonly MoveFx[], readonly MoveFx[]>();
/** Chữ vẽ sẵn (wow, such...) chỉ giữ ở chiêu tốn nộ, chỗ khác bỏ hết cho đỡ rối mắt. */
function quiet(list: readonly MoveFx[], move: MoveId): readonly MoveFx[] {
  if (LOUD.includes(move)) return list;
  let out = quieted.get(list);
  if (!out) quieted.set(list, (out = list.filter((x) => !x.text)));
  return out;
}
/** Hiệu ứng của chiêu ở dạng đang dùng; chiêu nào dạng biến hình không vẽ riêng thì lấy của dạng thường. */
export function fxOf(f: Readonly<FighterState>, move: MoveId): readonly MoveFx[] {
  const skin = skins[f.char];
  const list = quiet((f.form ? skin.form?.fx?.[move] : undefined) ?? skin.fx[move] ?? [], move),
    more = f.power ? skin.powerFx?.[move] : undefined;
  return more ? [...list, ...more] : list;
}
/** Chữ bay của người chơi ở dạng đang dùng. */
export function wordsOf(f: Readonly<Pick<FighterState, 'char' | 'form'>>): Pick<Skin, 'hitWords' | 'moveWords' | 'sparks' | 'bursts'> {
  const skin = skins[f.char];
  if (!f.form || !skin.form) return skin;
  const { moveWords, sparks } = skin.form;
  return { hitWords: skin.hitWords, moveWords: { ...skin.moveWords, ...moveWords }, sparks: { ...skin.sparks, ...sparks } };
}
export const nameOf = (f: Readonly<FighterState>): string =>
  f.form ? defFor(f.char, 1).moves.transform.name : characters[f.char].name;

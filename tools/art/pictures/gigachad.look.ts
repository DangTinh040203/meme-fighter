import type { Look, Row, Take } from './look.ts';

/** px ảnh gốc cho 1 px logic: tấm 2752 px và tấm 1376 px, đo ở dáng đứng thẳng cao 92 px. */
const BIG = 7.9, SMALL = 3.95;
const at = (sheet: string, piece: number, px: number, take?: Take): Row => (take ? [`real/chad-${sheet}`, piece, px, take] : [`real/chad-${sheet}`, piece, px]);
/** `tên_0`, `tên_1`... lấy lần lượt từ các mảnh của một tấm */
const row = (name: string, sheet: string, px: number, pieces: readonly number[], take?: Take): Record<string, Row> => Object.fromEntries(pieces.map((p, i) => [`${name}_${i}`, at(sheet, p, px, take)]));
const MID: Take = { x: 0.5 }, BACK: Take = { x: 0.5, flip: true }, UP: Take = { x: 0.5, air: true };
/** tấm vẽ thêm cho bộ đô vật (`ck-`): cùng cỡ các tấm nhỏ */
const ck = (sheet: string, piece: number, px: number, take?: Take): Row => (take ? [`real/ck-${sheet}`, piece, px, take] : [`real/ck-${sheet}`, piece, px]);
/** tấm vẽ thêm khung giữa (`gf-`): lấy đà, chạm, theo đà, về thế; đánh số theo ô trên tấm */
const gf = (name: string, sheet: string, pieces: readonly number[], take: Readonly<Record<number, Take>> = {}): Record<string, Row> => Object.fromEntries(pieces.map((p) => [`${name}_${p}`, take[p] ? [`real/gf-${sheet}`, p, 3.9, take[p]] : [`real/gf-${sheet}`, p, 3.9]]));
const gfAt = (sheet: string, piece: number, px: number, take?: Take): Row => (take ? [`real/gf-${sheet}`, piece, px, take] : [`real/gf-${sheet}`, piece, px]);
export const look: Look = {
  edge: 'grey', tall: 3300,
  p1: (r) => { const v = Math.round(255 * (1 - (1 - r / 255) ** 1.6)); return [v, v, v]; }, // ảnh gốc hơi tối, sáng lên cho nổi trên nền đêm
  p2: (r) => { // tượng vàng: nâu sẫm ở chỗ tối, vàng ròng ở da, gần trắng ở chỗ loá
    const stops = [[0, 12, 6, 2], [45, 74, 40, 8], [100, 206, 138, 26], [165, 255, 212, 84], [255, 255, 250, 218]]; let i = 1; while (i < 4 && r > stops[i]![0]!) i++;
    const a = stops[i - 1]!, b = stops[i]!, t = (r - a[0]!) / (b[0]! - a[0]!), mix = (k: number) => Math.round(a[k]! + (b[k]! - a[k]!) * t); return [mix(1), mix(2), mix(3)];
  },
  portrait: { sheet: 'real/chad-face', size: 0.8, x: 0.52, y: 0 },
  poses: {
    // đứng và ăn mừng: luôn ở trang đầu
    idle: at('curl', 8, BIG), stance: at('curl', 8, BIG), win: at('win', 3, BIG), ...row('win', 'win', BIG, [0, 1, 2, 3, 4]), win_5: at('stomp', 5, BIG),
    // tên mà các cảnh đại chiêu gọi
    guard: at('guard', 1, SMALL), hurt: at('guard', 4, SMALL), fly: at('fly', 1, 3.55, BACK), lie: at('fly', 5, 3.55, MID), dizzy: at('up', 5, SMALL), fall: at('air', 7, 6.9, MID), getUp: at('up', 3, SMALL), crouch: at('jump', 0, SMALL),
    flex: at('stomp', 5, BIG), side: at('stomp', 4, BIG), back: at('pose', 2, SMALL), lift: at('grab', 4, 3.4), shades: at('sigma', 8, SMALL), sigma: at('sigma', 2, SMALL), coil: at('slash', 0, SMALL), slash: at('slash', 2, SMALL), slash_4: at('slash', 5, SMALL), slash_5: at('slash', 7, SMALL), dust: at('win', 0, BIG),
    // đi đứng
    run_0: at('run', 0, 3.85, MID), run_1: at('run', 1, 3.85, MID), run_2: at('run', 2, 3.85, MID), run_3: at('run', 3, 3.85, { x: 0.5, air: true }), run_4: at('run', 4, 3.85, MID), run_5: at('run', 5, 3.85, MID), run_6: at('run', 6, 3.85, MID), run_7: at('run', 7, 3.85, { x: 0.5, air: true }),
    jump_0: at('jump', 0, SMALL), ...Object.fromEntries([1, 2, 3, 4, 5].map((i) => [`jump_${i}`, at('jump', i, SMALL, MID)])), land_0: at('jump', 6, SMALL), land_1: at('jump', 7, SMALL),
    ...row('dash', 'charge', SMALL, [5, 6], MID), stop: at('charge', 7, SMALL),
    ...row('guard', 'guard', SMALL, [0, 1, 2, 3]), ...row('hurt', 'guard', SMALL, [4, 5, 6, 7]), ...row('dizzy', 'up', SMALL, [5, 6]),
    ...row('fly', 'fly', 3.55, [0, 1, 2, 3], BACK), fly_4: at('fly', 4, 3.55, MID), fly_5: at('fly', 5, 3.55, MID), fly_6: at('fly', 7, 3.55, BACK),
    up_0: at('up', 0, SMALL, BACK), up_1: at('up', 1, SMALL, BACK), up_2: at('up', 2, SMALL, MID), up_3: at('up', 3, SMALL), up_4: at('up', 4, SMALL), held: at('misc', 3, SMALL, MID),
    // đòn thường
    ...row('finger', 'poke', BIG, [0, 1, 2, 3]), ...row('punch', 'poke', BIG, [4, 5, 6, 7]), ...row('chest', 'chest', SMALL, [0, 1, 2, 3, 4]), ...row('hammer', 'hammer', SMALL, [0, 1, 2, 3, 4, 5, 6, 7]),
    ...row('comb', 'charge', SMALL, [0, 1, 2, 3, 4]), ...row('curl', 'curl', BIG, [0, 1, 2, 3, 4, 5, 6, 7]),
    ...row('air', 'air', 6.9, [0, 1, 2, 3, 4, 5, 6, 7], MID),
    // chiêu
    ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [`load_${i}`, ck('punch2', i, 3.9)])),
    ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [`carry_${i}`, ck('carry', i, 3.9)])),
    ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [`catch_${i}`, ck('catch', i, 3.8, i >= 1 && i <= 3 ? UP : undefined)])),
    ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [`slap_${i}`, ck('slap', i, 3.9)])),
    ...row('stomp', 'stomp', BIG, [0, 1, 2, 3, 4, 5, 6, 7]), ...row('grab', 'grab', SMALL, [0, 1, 2]), grab_3: at('grab', 3, 3.4), grab_4: at('grab', 4, 3.4), grab_5: at('grab', 5, SMALL), grab_6: at('grab', 6, SMALL), grab_7: at('grab', 7, SMALL),
    ...row('pull', 'pull', SMALL, [0, 1, 2, 3, 4, 5, 6, 7]), ...row('chin', 'chin', SMALL, [0, 1]), ...Object.fromEntries([2, 3, 4, 5].map((i) => [`chin_${i}`, at('chin', i, SMALL, MID)])), chin_6: at('chin', 6, SMALL), chin_7: at('chin', 7, SMALL),
    ...row('sigma', 'sigma', SMALL, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), burst_0: at('misc', 0, SMALL), burst_1: at('misc', 1, SMALL), ...row('pose', 'pose', SMALL, [0, 1, 2, 3, 4]), pose_5: at('pose', 5, 3.45), pose_6: at('pose', 6, SMALL), pose_7: at('pose', 7, SMALL),
    ...row('dive', 'dive', BIG, [4, 5, 6], MID), dive_3: at('dive', 7, BIG),
    // khung giữa vẽ thêm
    ...gf('stride', 'walk', [0, 1, 2, 3, 4, 5, 6, 7]), ...gf('haul', 'haul', [0, 1, 2, 3, 4, 5, 6, 7], { 0: MID, 1: MID, 2: MID, 3: UP, 4: MID, 5: MID, 6: MID, 7: UP }),
    heave_0: gfAt('curl', 0, 4.2), ...gf('heave', 'curl', [1, 2, 3]), ...gf('ouch', 'curl', [4, 5, 6, 7]), ...gf('smash', 'slam', [3, 6, 7], { 3: { x: 0.4, air: true } }), smash_4: gfAt('slam', 4, 4.9),
    win_6: gfAt('win', 0, 7.8), win_7: gfAt('win', 1, 7.8), win_8: gfAt('mix', 6, 3.9), rise_0: gfAt('win', 7, 10.5), rise_1: gfAt('win', 8, 10.5),
    ...gf('jab', 'jab', [1, 2, 3, 5, 6, 7]), ...gf('flick', 'mix', [1]), ...gf('loft', 'mix', [2, 3], { 2: UP, 3: UP }), ...gf('brace', 'mix', [5]), ...gf('ram', 'bump', [0, 1, 2, 3], { 2: { x: 0.3, air: true } }), ...gf('quake', 'bump', [4, 5, 6, 7]),
    cut_1: at('slash', 1, SMALL), // cảnh đại chiêu gọi
    // giơ tay, búng, ngoái đầu; và bốn bước đi xa dần nhìn từ sau lưng (cảnh bình minh)
    ...Object.fromEntries([0, 2, 3].map((i): [string, Row] => [`tap_${i}`, ['real/g3-flick', i, SMALL]])), ...Object.fromEntries([0, 1, 2, 3].map((i): [string, Row] => [`away_${i}`, ['real/g3-flick', 4 + i, SMALL, MID]])),
    ...row('ascend', 'ascend', SMALL, [0, 1, 3, 4, 5, 6, 7, 8]), ...row('grind', 'grind', SMALL, [0, 1, 2, 3, 4, 5]), grind_6: at('grind', 6, 4.6), grind_7: at('grind', 7, SMALL),
  },
};

/** Hiệu ứng vẽ tay: mỗi tấm trong art-input có 6 khung liên tiếp trên nền đen. [tên hình, tấm, bề ngang một ô tính bằng px logic, gốc toạ độ] */
export type Origin = 'center' | 'bottom' | 'top';
export type Sheet = readonly [name: string, sheet: string, wide: number, origin: Origin, fix?: { flip?: true; /** xanh nhạt thành xanh đậm, chỗ trắng giữ nguyên */ deep?: true; /** mờ dần ra mép ô theo hình tròn: tấm gốc vẽ tràn ô */ round?: true; /** bỏ phần dưới ô kể từ tỉ lệ này: tấm gốc có ghi chữ */ until?: number; /** số hàng của tấm gốc, thường là 2 */ rows?: number; /** số cột của tấm gốc, thường là 3 */ cols?: number; /** mờ dần ở hai mép trái phải: khói tràn tới sát mép ô */ fade?: true; /** đổi sang màu vàng kim, cho mèo vàng */ gold?: true; /** bỏ chừng này px ở mép ô (máy vẽ kẻ vạch chia ô) rồi mờ dần vào trong */ trim?: number; /** ba ô cuối: bỏ quầng sáng tối hơn mức này, chỉ giữ hình */ crisp?: number; /** mọi ô: bỏ quầng sáng tối hơn mức này */ dim?: number; /** chỉ lấy chừng này ô đầu */ take?: number; /** bỏ mảng trắng xám mà máy vẽ để sót ở mép ô (lửa thì luôn đậm màu) */ clean?: true; /** tấm gốc có vẽ vạch sàn: bỏ từ vạch đó trở xuống, gốc nằm ngay trên vạch */ line?: true; /** đá xám giữ được bóng và đục hẳn, không thành kính trắng */ solid?: true; /** tấm gốc có kẻ khung ô: bỏ viền quanh ô, dày bằng tỉ lệ này của bề ngang ô, rồi mờ dần vào trong (trừ mép trái) để quầng sáng không bị cắt ngang */ edge?: number; /** mép trên mờ dần: cột sáng cao tới sát mép ô */ tall?: true; /** lấy sáu ô nào (đếm từ 0), khi tấm gốc vẽ nhiều hơn sáu ô */ cells?: readonly number[] }];
export const FRAMES = 6;
export const painted: readonly Sheet[] = [
  ['hit', 'fx-hit', 107, 'center'], ['smash', 'fx-smash', 131, 'center'], ['ring', 'fx-ring', 110, 'center'], ['ground', 'fx-ground', 110, 'center'], ['crack', 'fx-crack', 130, 'center'],
  ['dust', 'fx-dust', 62, 'bottom', { until: 0.84 }], ['flame', 'fx-flame', 80, 'top'], ['slash', 'fx-slash', 160, 'center', { flip: true }], ['bark', 'fx-bark', 96, 'center'], ['aura', 'fx-aura', 185, 'bottom'],
  ['bass', 'fx-bass', 100, 'bottom'], ['shield', 'fx-shield', 92, 'center'], ['speed', 'fx-speed', 116, 'center', { rows: 3 }], ['water', 'fx-water', 140, 'center'],
  // Doge giả nổ, hồi máu, hào quang lặp vòng khi biến hình, khói dịch chuyển, bụi chân, vệt chạy nhanh
  ['boom', 'fx-boom', 150, 'center'], ['heal', 'fx-heal', 90, 'bottom'], ['blaze', 'fx-blaze', 120, 'bottom'], ['smoke', 'fx-smoke', 100, 'bottom'], ['step', 'fx-step', 46, 'bottom'], ['streak', 'fx-streak', 110, 'center'],
];
/** Đồ vật chụp trên nền xanh, tấm 4 x 2 ô, đứng trên gốc toạ độ. `px`: px ảnh gốc cho 1 px logic; `take`: [tên hình, ô thứ mấy]. */
export interface Prop { sheet: string; px: number; take: readonly (readonly [name: string, cell: number])[] }
export const props: readonly Prop[] = [
  { sheet: 'obj-decoy', px: 4.27, take: [['decoy1', 0], ['decoy2', 1], ['decoy3', 3], ['decoy4', 2], ['decoyLit1', 5], ['decoyLit2', 6]] },
  { sheet: 'obj-trap', px: 8.95, take: [['trapOpen1', 0], ['trapOpen2', 1], ['trapOpen3', 4], ['trapOpen4', 2], ['trapShut1', 5], ['trapShut2', 0], ['trapSpit1', 6], ['trapSpit2', 7], ['trapSpit3', 1]] },
];
/** Hiệu ứng khổng lồ, chỉ dùng trong cảnh tuyệt chiêu nên nằm ở ảnh riêng. */
export const huge: readonly Sheet[] = [
  ['nuke', 'fx-nuke', 380, 'bottom'], ['launch', 'fx-launch', 400, 'bottom', { fade: true }], ['bolt', 'fx-bolt', 300, 'bottom'], ['rays', 'fx-rays', 380, 'center', { fade: true }], ['meteor', 'fx-meteor', 280, 'bottom'], ['shatter', 'fx-shatter', 400, 'center'],
];
/** Hiệu ứng của Spin Cat, nằm ở ảnh thứ ba: quả cầu xoáy, con quay, vòm nổ, tiếng thét, cú đá lửa; bản vàng dành cho lúc biến hình. */
export const swirls: readonly Sheet[] = [
  ['orb', 'fx-rasen-a', 104, 'center', { deep: true }], ['spinner', 'fx-spinner', 76, 'center'], ['dome', 'fx-rasendome', 190, 'bottom'], ['shout', 'fx-shout', 150, 'center'], ['fire', 'fx-fire', 120, 'center'],
  ['goldOrb', 'fx-rasen-a', 104, 'center', { deep: true, gold: true }], ['goldSpinner', 'fx-spinner', 76, 'center', { gold: true }], ['goldDome', 'fx-rasendome', 230, 'bottom', { gold: true }],
  // khí xoáy tụ lại thành quả cầu, và quả cầu nổ trên người đối thủ
  ['gather', 'fx-gather', 150, 'center', { round: true }], ['goldGather', 'fx-gather', 150, 'center', { round: true, gold: true }],
  ['windHit', 'fx-rasenhit', 130, 'center', { round: true }], ['goldWindHit', 'fx-rasenhit', 130, 'center', { round: true, gold: true }],
];
/** Đồ của riêng các sân, nằm ở ảnh `arena`: cột lửa than của quán nướng, dải sương mỏng, ngỗng chở hàng chạy ngang hẻm, đèn lồng, mặt băng chuyền. */
export const arenaFx: readonly Sheet[] = [
  ['pillar', 'vn-fire', 165, 'bottom', { clean: true }],
  ['mist', 'vn-mist', 100, 'center', { round: true }],
];
export const arenaProps: readonly Prop[] = [
  { sheet: 'vn-bike', px: 5.5, take: [['bike1', 0], ['bike2', 4]] },
  { sheet: 'vn-lanterns', px: 7, take: [['lantern1', 0], ['lantern2', 1], ['lantern3', 2], ['lantern4', 3], ['lantern5', 4], ['lantern6', 5], ['lantern7', 6], ['lantern8', 7]] },
];
/** Dải nối liền hai đầu để cuộn mãi được: cắt ô `cut` (tỉ lệ trái, trên, phải, dưới) của tấm, `blend` là bề ngang chỗ hoà hai đầu, cũng tính theo tỉ lệ. */
export interface Strip { name: string; sheet: string; cut: readonly [number, number, number, number]; blend: number; wide: number; high: number }
export const arenaStrips: readonly Strip[] = [{ name: 'belt', sheet: 'vn-belt', cut: [0.012, 0.27, 0.8765, 0.728], blend: 0.1, wide: 320, high: 44 }];
/** Xanh lơ thành vàng kim: giữ độ sáng, chỗ sáng nhất vẫn gần trắng. */
export const gild = (r: number, g: number, b: number): readonly [number, number, number] => { const l = Math.min(1, (0.45 * r + 0.4 * g + 0.15 * b) / 235); return [255, Math.round(118 + 134 * l), Math.round(10 + 205 * l ** 2.4)]; };
/** Hình phẳng vẫn vẽ bằng fx.ts: chữ và đồ vật nhỏ. */
export const drawn = ['wow1', 'wow2', 'wow3', 'wave1', 'wave2', 'wave3', 'dogeWow', 'dogeFight', 'dogeSkill', 'dogeOuch', 'dogeFast', 'dogeYum', 'dogeBoop', 'dogeFake', 'dogeHehe', 'dogeNom', 'dogeNom2', 'dogeHeal', 'dogePower', 'dogeStrong', 'dogeSwole', 'dogeKaboom', 'dogeBonk', 'dogeBall', 'dogeKibble', 'dogeDirt', 'dogeHeart', 'dogeBone', 'gigachadStar1', 'gigachadStar2', 'gigachadChart1', 'gigachadChart2', 'gigachadChart3', 'gigachadZzz1', 'gigachadZzz2', 'gigachadPing', 'gigachadNote', 'coin1', 'coin2', 'coin3', 'coin4', 'chip1', 'chip2', 'chip3', 'locksmithLock1', 'locksmithLock2', 'locksmithLock3', 'locksmithPad', 'locksmithDial', 'locksmithKey', 'locksmithClick', 'locksmithTick', 'locksmithClank', 'locksmithKnock', 'locksmithWeee', 'locksmithOooo', 'blueprint1', 'blueprint2', 'blueprint3', 'paper1', 'paper2', 'paper3', 'locksmithTape', 'locksmithWhat', 'locksmithSnap', 'locksmithPoof', 'locksmithShh', 'locksmithHired', 'locksmithSwish', 'locksmithKeys1', 'locksmithKeys2', 'locksmithKeys3', 'locksmithStamp1', 'locksmithStamp2', 'locksmithStamp3', 'locksmithPlane1', 'locksmithPlane2', 'locksmithPlane3', 'locksmithFiles1', 'locksmithFiles2', 'locksmithFiles3'] as const;
/** mọi hình nằm sau các khung vẽ tay trong sheet.json */
export const flat: readonly string[] = [...drawn, ...props.flatMap((p) => p.take.map(([name]) => name))];

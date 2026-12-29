/** Hiệu ứng vẽ tay: mỗi tấm trong art-input có 6 khung liên tiếp trên nền đen. [tên hình, tấm, bề ngang một ô tính bằng px logic, gốc toạ độ] */
export type Origin = 'center' | 'bottom' | 'top';
export type Sheet = readonly [name: string, sheet: string, wide: number, origin: Origin, fix?: { flip?: true; /** bỏ phần dưới ô kể từ tỉ lệ này: tấm gốc có ghi chữ */ until?: number; /** số hàng của tấm gốc, thường là 2 */ rows?: number; /** mờ dần ở hai mép trái phải: khói tràn tới sát mép ô */ fade?: true }];
export const FRAMES = 6;
export const painted: readonly Sheet[] = [
  ['hit', 'fx-hit', 107, 'center'], ['smash', 'fx-smash', 131, 'center'], ['ring', 'fx-ring', 110, 'center'], ['ground', 'fx-ground', 110, 'center'], ['crack', 'fx-crack', 130, 'center'],
  ['dust', 'fx-dust', 62, 'bottom', { until: 0.84 }], ['flame', 'fx-flame', 80, 'top'], ['slash', 'fx-slash', 160, 'center', { flip: true }], ['bark', 'fx-bark', 96, 'center'], ['aura', 'fx-aura', 185, 'bottom'],
  ['bass', 'fx-bass', 100, 'bottom'], ['shield', 'fx-shield', 92, 'center'], ['speed', 'fx-speed', 116, 'center', { rows: 3 }], ['water', 'fx-water', 140, 'center'],
];
/** Hiệu ứng khổng lồ, chỉ dùng trong cảnh tuyệt chiêu nên nằm ở ảnh riêng. */
export const huge: readonly Sheet[] = [
  ['nuke', 'fx-nuke', 380, 'bottom'], ['launch', 'fx-launch', 400, 'bottom', { fade: true }], ['bolt', 'fx-bolt', 300, 'bottom'], ['rays', 'fx-rays', 380, 'center', { fade: true }], ['meteor', 'fx-meteor', 280, 'bottom'], ['shatter', 'fx-shatter', 400, 'center'],
];
/** Hình phẳng vẫn vẽ bằng fx.ts: chữ và đồ vật nhỏ. */
export const flat = ['wow1', 'wow2', 'wow3', 'wave1', 'wave2', 'wave3', 'dogeWow', 'dogeFight', 'dogeSkill', 'dogeOuch', 'dogeFast', 'dogeYum', 'dogeBoop', 'dogeBonk', 'dogeBall', 'dogeKibble', 'dogeDirt', 'dogeHeart', 'gigachadStar1', 'gigachadStar2', 'gigachadChart1', 'gigachadChart2', 'gigachadChart3', 'gigachadZzz1', 'gigachadZzz2', 'gigachadPing', 'gigachadNote', 'coin1', 'coin2', 'coin3', 'coin4', 'chip1', 'chip2', 'chip3', 'locksmithLock1', 'locksmithLock2', 'locksmithLock3', 'locksmithPad', 'locksmithDial', 'locksmithKey', 'locksmithClick', 'locksmithTick', 'locksmithClank', 'locksmithKnock', 'locksmithWeee', 'locksmithOooo'] as const;

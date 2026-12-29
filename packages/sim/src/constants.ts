export const PX = 100;
export const STAGE_LEFT = 2000;
export const STAGE_RIGHT = 62000;
export const START_X: readonly [number, number] = [22000, 42000];
export const ROUND_FRAMES = 5940;
export const INTRO_FRAMES = 150;
export const ROUND_END_FRAMES = 120;
/** nộ chia 4 vạch; đại chiêu và biến hình tốn 3, nên đầy thanh thì còn dư 1 cho tuyệt chiêu thường */
export const METER_BAR = 400;
export const METER_BARS = 4;
export const METER_MAX = METER_BAR * METER_BARS;
export const SUPER_COST = METER_BAR * 3;
/** Mỗi lần đỡ được nộ bằng nửa sát thương gốc cộng từng này, để đỡ đòn nhẹ cũng thấy thanh nộ nhích lên. */
export const BLOCK_METER = 10;
export const STAMINA_MAX = 1000;
export const STAMINA_REGEN = 5;
export const DASH_COST = 200;
export const APPROACH_COST = 300;
/** thoát combo bằng O: tốn một vạch nộ và chừng này thể lực */
export const BURST_COST = 300;
/** bật dậy nhanh: chỉ còn nằm thêm chừng này khung */
export const QUICK_RISE_FRAMES = 6;
export const ULT_FREEZE_FRAMES = 36;
export const AIR_SKILL_VY = 350;
/** tuyệt chiêu trên không bấm lúc còn sát đất: mỗi khung bay lên chừng này tới khi đủ cao */
export const HOVER_RISE = 900;
export const DIZZY_FRAMES = 75;
/** đỡ một đòn mất thể lực bằng sát thương nhân số này */
export const GUARD_COST = 3;
export const DASH_FRAMES = 13;
export const APPROACH_FRAMES = 28;
export const APPROACH_SPEED = 1200;
export const APPROACH_GAP = 3800;
export const RISE_VX = 420;
export const RISE_VY = 560;
export const DIVE_VY = -1500;
export const DIVE_FRAMES = 60;
/** W + J hất tung có hai loại: thấp (cỡ một thân người) và cao (cỡ hai thân người, đủ lâu để bay theo đánh cả chuỗi) */
export const LAUNCH_LOW = 860;
export const LAUNCH_HIGH = 1240;
/** nhảy theo người vừa bị hất cao: sau chừng này khung thì tới ngay dưới chân họ chừng này subpixel */
export const CHASE_FRAMES = 14;
export const CHASE_BELOW = 1500;
export const CHASE_VY_MAX = 1700;
/** bị đánh trên không thì nảy lên chừng này, để đòn sau còn với tới */
export const JUGGLE_VY = 420;
/** hất người đang bay: cứ cao chừng này subpixel thì lực hất bớt 1 */
export const LAUNCH_HEIGHT_LOSS = 40;
/** một combo dài tối đa chừng này nhịp, hoặc chừng này đòn, rồi phải ngã */
export const COMBO_MAX = 20;
export const COMBO_MOVES_MAX = 10;
/** từ đòn thứ mấy thì khựng ngắn dần và nảy thấp dần, để vòng lặp nào cũng tự đứt */
export const DECAY_FROM = 6;
export const DECAY_STUN = 2;
export const DECAY_VY = 30;
/** bị đánh văng vào tường khi đang bay thì bật ngược lên chừng này: combo góc sàn */
export const WALL_BOUNCE_VY = 800;
/** tuyệt chiêu nằm cuối combo vẫn còn ít nhất chừng này % sát thương */
export const SUPER_SCALE_MIN = 70;
/** bấm sớm chừng này khung vẫn được nhớ; đang khựng vì đỡ thì nhớ ngắn hơn, để không tự bỏ thế đỡ */
export const BUFFER_FRAMES = 10;
export const GUARD_BUFFER_FRAMES = 4;
export const LENIENCY_FRAMES = 2;
/** giữ J hay U lâu chừng này khung thì coi như bấm liên tục; bấm nhấp bình thường ngắn hơn nên không tự ra đòn thứ hai */
export const HOLD_FRAMES = 12;
/** K, L, I bấm sớm mà vẫn giữ thì nhớ lâu chừng này */
export const HOLD_BUFFER_FRAMES = 60;
/** cùng một chiêu: từ lúc xong phải chờ thêm chừng này khung mới ra lại được */
export const SAME_MOVE_GAP = 40;
export const CHAIN_FRAMES = 14;
export const PREJUMP_FRAMES = 4;
export const KNOCKDOWN_FRAMES = 40;
export const SUPER_FREEZE_FRAMES = 44;
export const PUSH_FRAMES = 10;
export const FALL_VY = 300;
export const FALL_VX = 250;
export const WINS_NEEDED = 2;
/** W + I và J + K đứng hình ngắn hơn tuyệt chiêu, vì không gây đòn */
export const SUPPORT_FREEZE_FRAMES = 16;
/** Zoomies: % tốc độ chạy và lướt */
export const HASTE_RUN = 140;
export const HASTE_DASH = 125;
/** Sigma Grindset: % sát thương, % sát thương đổi thành máu, % tốc độ chạy */
export const POWER_DAMAGE = 120;
export const POWER_STEAL = 30;
export const POWER_RUN = 85;
/** đòn đầu tiên tung ra từ lúc tàng hình */
export const AMBUSH_DAMAGE = 130;
/** đang biến hình thì nộ tích chậm lại, % */
export const FORM_METER = 50;
/** Doge giả nhấp nháy chừng này khung rồi nổ */
export const DECOY_FUSE = 6;
/** phím J và K cách nhau không quá chừng này khung thì là J + K */
export const CHORD_FRAMES = 2;
/** bắt trên không: hai người lệch cao thấp quá mức này (subpixel) thì hụt */
export const AIR_GRAB_HEIGHT = 12000;

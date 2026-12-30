import type { CharacterDef } from '../types.ts';
import { defaultChain } from './chain.ts';

/** Mỗi cú J khựng hình lâu hơn chừng này khung, cho thấy nặng tay. */
const WEIGHT = 2;
/**
 * Nhịp của chuỗi J J J. Chạm xong thì đứng lại `beat` khung cho thấy rõ cú đánh và hiệu ứng rồi mới ra cú kế.
 * Người đánh thu tay chậm hơn và người ăn đòn khựng lâu hơn đúng chừng đó, nên combo vẫn liền và không ai lợi thêm khung nào.
 * Cú cuối chuỗi không có cú kế nên giữ nguyên. Từ J sang U, I, W + J thì vẫn nối ngay lúc chạm.
 */
export function paced(c: CharacterDef, beat: number): CharacterDef {
  const chain = c.chain ?? defaultChain,
    moves = { ...c.moves };
  chain.forEach((id, k) => {
    const m = moves[id],
      wait = k < chain.length - 1 ? beat : 0;
    moves[id] = {
      ...m,
      hitstop: m.hitstop + WEIGHT,
      recovery: m.recovery + wait,
      hitstun: m.hitstun + wait,
      blockstun: m.blockstun + wait,
    };
  });
  return { ...c, beat, moves, ...(c.powered ? { powered: paced(c.powered, beat) } : {}) };
}

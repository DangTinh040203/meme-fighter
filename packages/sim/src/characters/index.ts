import type { CharacterDef, CharacterId } from '../types.ts';
import { doge } from './doge.ts';
import { dayJob } from './dayJob.ts';
import { swoleDoge } from './dogeForm.ts';
import { gigachad } from './gigachad.ts';
import { locksmith } from './locksmith.ts';
import { oiia } from './oiia.ts';
import { overdrive } from './oiiaForm.ts';
import { paced } from './paced.ts';
/** Số sau tên là nhịp giữ giữa hai cú J, xem paced.ts: người nhanh tay ra đòn sớm nên giữ lâu hơn, người nặng tay vốn đã chậm. */
export const characters: Record<CharacterId, CharacterDef> = {
  doge: paced(doge, 8),
  gigachad: paced(gigachad, 3),
  locksmith: paced(locksmith, 6),
  oiia: paced(oiia, 7),
};
export const characterIds: readonly CharacterId[] = ['doge', 'gigachad', 'locksmith', 'oiia'];
/** Dạng biến hình, J + K. Không có tên ở đây thì không biến hình được. */
export const forms: Partial<Record<CharacterId, CharacterDef>> = {
  doge: paced(swoleDoge, 3),
  locksmith: paced(dayJob, 5),
  oiia: paced(overdrive, 6),
};

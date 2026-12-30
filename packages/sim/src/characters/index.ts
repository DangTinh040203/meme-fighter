import type { CharacterDef, CharacterId } from '../types.ts';
import { cocky } from './cocky.ts';
import { oldMaster } from './cockyForm.ts';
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
  cocky: paced(cocky, 6),
};
export const characterIds: readonly CharacterId[] = ['doge', 'gigachad', 'locksmith', 'oiia', 'cocky'];
/** Dạng biến hình, J + K. Không có tên ở đây thì không biến hình được. */
export const forms: Partial<Record<CharacterId, CharacterDef>> = {
  doge: paced(swoleDoge, 3),
  locksmith: paced(dayJob, 5),
  oiia: paced(overdrive, 6),
  cocky: paced(oldMaster, 4),
};

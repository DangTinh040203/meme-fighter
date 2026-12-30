import { expect, test } from 'vitest';
import { createMatch } from '@meme/sim';
import { ai } from './bots.ts';

test('đạn ném lúc còn biến hình vẫn bay sau khi hết giờ biến hình: máy không sập', () => {
  const s = createMatch('doge', 'locksmith');
  s.phase = 'fight';
  // quả tạ chỉ Day Job mới gọi được; bộ đòn thường của chiêu 'downS' là cái két, không có đạn
  s.projectiles.push({ id: 1, owner: 1, move: 'downS', form: 1, x: 36000, y: 3000, dir: -1, traveled: 0, age: 5, hits: 0 } as never);
  const bot = ai('hard')(1, 0);
  expect(() => {
    for (let k = 0; k < 40; k++) {
      s.frame++;
      bot(s);
    }
  }).not.toThrow();
});

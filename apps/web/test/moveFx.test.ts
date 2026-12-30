import { expect, test } from 'vitest';
import { lingers, tailTime } from '../src/render/moveFx.ts';

test('đòn thường bị huỷ sang đòn khác: hiệu ứng cũ nằm lại, chiêu và lúc đang đánh dở thì không', () => {
  expect(lingers('j1', 'j2')).toBe(true);
  expect(lingers('j3', null)).toBe(true);
  expect(lingers('j1', 'j1')).toBe(false);
  expect(lingers(null, 'j1')).toBe(false);
  expect(lingers('neutralS', 'j1')).toBe(false);
});
test('hiệu ứng nằm lại diễn tiếp từ khung dở dang, hết khung thì thôi', () => {
  const tail = { fx: { frames: 14 }, t: 5, frame: 100 };
  expect(tailTime(tail, 100)).toBe(5);
  expect(tailTime(tail, 108)).toBe(13);
  expect(tailTime(tail, 109)).toBeNull();
  expect(tailTime(tail, 99)).toBeNull(); // trận quay lại từ đầu
});

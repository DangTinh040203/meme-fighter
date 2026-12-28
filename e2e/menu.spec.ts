import { expect, test } from '@playwright/test';
const meme = 'window.__meme';

test('từ màn chính tới hết trận rồi đánh lại', async ({ page }) => {
  await page.goto('/?debug=1');
  await page.getByRole('button', { name: '2 người 1 máy' }).click();
  await page.keyboard.press('KeyJ'); // P1 lấy Doge
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Comma'); // P2 lấy Gigachad
  await page.waitForFunction(`${meme}?.match`);
  expect(await page.evaluate(`${meme}.match.state.fighters.map(f => f.char)`)).toEqual(['doge', 'gigachad']);
  await page.evaluate(`${meme}.skip(20000)`); // không ai đánh: hoà
  await expect(page.getByRole('button', { name: 'Đánh lại' })).toBeVisible({ timeout: 5000 });
  await page.getByRole('button', { name: 'Đánh lại' }).dblclick(); // bấm đúp cũng chỉ mở một trận
  await page.waitForFunction(`${meme}.match.state.phase === 'intro'`);
  expect(await page.locator('canvas').count()).toBe(1);
});
test('Esc dừng trận và về được màn chính', async ({ page }) => {
  await page.goto('/?debug=1');
  await page.getByRole('button', { name: 'Luyện tập' }).click();
  await page.keyboard.press('KeyJ');
  await page.keyboard.press('KeyJ');
  await page.waitForFunction(`${meme}?.match`);
  await page.keyboard.press('Escape');
  const frame = await page.evaluate(`${meme}.match.state.frame`);
  await page.waitForTimeout(300);
  expect(await page.evaluate(`${meme}.match.state.frame`)).toBe(frame);
  await page.getByRole('button', { name: 'Về màn chính' }).click();
  await expect(page.getByRole('button', { name: '2 người 1 máy' })).toBeVisible();
});

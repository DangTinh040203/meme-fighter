import { expect, test } from '@playwright/test';

test('đổi phím Nhẹ của P1 sang U: dùng được ngay và tải lại trang vẫn còn', async ({ page }) => {
  await page.goto('/?debug=1');
  await page.getByRole('button', { name: 'Cài đặt' }).click();
  await page.getByRole('button', { name: 'Người 1, Nhẹ: J', exact: true }).click();
  await page.keyboard.press('KeyU');
  await expect(page.getByRole('button', { name: 'Người 1, Nhẹ: U', exact: true })).toBeVisible();
  await page.screenshot({ path: 'test-results/settings.png' });
  await page.reload();
  await page.getByRole('button', { name: '2 người 1 máy' }).click();
  await page.keyboard.press('KeyU');
  await page.keyboard.press('Comma'); // màn chọn nhân vật cũng theo phím mới
  await page.waitForFunction('window.__meme?.match');
  await page.evaluate('window.__meme.skip(150)');
  await page.keyboard.press('KeyU');
  await page.waitForFunction(`window.__meme.match.state.fighters[0].move === 'standL'`, null, { timeout: 3000 });
});

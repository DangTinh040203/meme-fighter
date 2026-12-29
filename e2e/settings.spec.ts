import { expect, test } from '@playwright/test';

test('đổi phím Đánh của P1 sang P: dùng được ngay và tải lại trang vẫn còn', async ({ page }) => {
  await page.goto('/?debug=1');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Player 1, Attack: J', exact: true }).click();
  await page.keyboard.press('KeyP');
  await expect(page.getByRole('button', { name: 'Player 1, Attack: P', exact: true })).toBeVisible();
  await page.screenshot({ path: 'test-results/settings.png' });
  await page.reload();
  await page.getByRole('button', { name: '2 Players' }).click();
  await page.keyboard.press('KeyP');
  await page.keyboard.press('Comma'); // màn chọn nhân vật cũng theo phím mới
  await page.keyboard.press('KeyP');
  await page.waitForFunction('window.__meme?.match');
  await page.evaluate('window.__meme.skip(150)');
  await page.keyboard.press('KeyP');
  await page.waitForFunction(`window.__meme.match.state.fighters[0].move === 'j1'`, null, { timeout: 3000 });
});

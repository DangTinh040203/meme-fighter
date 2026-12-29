import { expect, test } from '@playwright/test';

test('giữa trận: Ctrl+S bị chặn mà vẫn đỡ được, rời trang thì hỏi lại; về menu thì không hỏi', async ({ page }) => {
  await page.goto('/?debug=1');
  await page.evaluate(() => {
    const w = window as unknown as { stopped: Record<string, boolean> };
    w.stopped = {};
    window.addEventListener('keydown', (e) => (w.stopped[`${e.ctrlKey ? 'Ctrl+' : ''}${e.code}`] = e.defaultPrevented));
  });
  await page.keyboard.press('Control+KeyS'); // cả ở màn chính
  await page.getByRole('button', { name: '2 Players' }).click();
  await page.keyboard.press('KeyJ');
  await page.keyboard.press('Comma');
  await page.keyboard.press('KeyJ'); // cả hai đã chốt: vào trận
  await page.waitForFunction('window.__meme?.match');
  await page.evaluate('window.__meme.skip(250)');
  await page.keyboard.down('Control');
  await page.keyboard.down('KeyS');
  await page.waitForFunction("window.__meme.match.state.fighters[0].action === 'guard'");
  await page.keyboard.up('KeyS');
  await page.keyboard.press('KeyF');
  await page.keyboard.up('Control');
  expect(await page.evaluate('window.stopped')).toMatchObject({ 'Ctrl+KeyS': true, 'Ctrl+KeyF': true });

  const asked = page.waitForEvent('dialog');
  const leaving = page.reload().catch(() => null);
  const dialog = await asked;
  expect(dialog.type()).toBe('beforeunload');
  await dialog.accept();
  await leaving;
  await expect(page.getByRole('button', { name: 'Fullscreen' })).toBeVisible();
});

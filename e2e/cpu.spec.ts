// e2e/cpu.spec.ts
import { expect, test } from '@playwright/test';
const meme = 'window.__meme';

test('đánh với máy: chọn mức, đánh hết trận, đánh lại', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?debug=1');
  await page.getByRole('button', { name: 'Đánh với máy' }).click();
  await page.getByRole('button', { name: 'Khó' }).click();
  await page.keyboard.press('KeyJ');
  await expect(page.getByRole('heading', { name: 'Chọn nhân vật cho máy' })).toBeVisible();
  await page.keyboard.press('KeyJ');
  await page.waitForFunction(`${meme}?.match`);
  await expect(page.getByText('Máy: Khó')).toBeVisible();
  // chạy từng khung ngay lập tức, ghi vị trí của máy trong 600 khung đầu
  const trace = () =>
    page.evaluate<string>(
      `(() => { const m = ${meme}, s = m.match.state, x = []; while (s.frame < 600) { m.skip(1); if (s.frame > 160) x.push(s.fighters[1].x); } return x.join(); })()`,
    );
  const first = await trace();
  await page.evaluate(`${meme}.skip(20000)`);
  expect(await page.evaluate(`${meme}.match.state.winner`)).toBe(1); // người chơi đứng yên thì máy phải thắng
  await page.getByRole('button', { name: 'Đánh lại' }).click();
  await page.waitForFunction(`${meme}.match.state.phase === 'intro'`);
  await expect(page.getByText('Máy: Khó')).toBeVisible();
  expect(await trace()).not.toBe(first);
  expect(errors).toEqual([]);
});

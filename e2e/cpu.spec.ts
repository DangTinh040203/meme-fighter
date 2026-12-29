// e2e/cpu.spec.ts
import { expect, test } from '@playwright/test';
const meme = 'window.__meme';

test('đánh với máy: chọn mức, đánh hết trận, đánh lại', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?debug=1');
  await page.getByRole('button', { name: 'VS CPU' }).click();
  await page.getByRole('button', { name: 'Hard' }).click();
  await page.keyboard.press('KeyJ');
  await expect(page.getByRole('heading', { name: "Pick the CPU's meme" })).toBeVisible();
  await page.keyboard.press('KeyJ');
  await expect(page.getByRole('button', { name: 'Hard' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('KeyJ');
  await page.waitForFunction(`${meme}?.match`);
  await expect(page.getByText('CPU: Hard')).toBeVisible();
  // chạy từng khung ngay lập tức, ghi vị trí của máy trong 600 khung đầu
  const trace = () =>
    page.evaluate<string>(
      `(() => { const m = ${meme}, s = m.match.state, x = []; while (s.frame < 600) { m.skip(1); if (s.frame > 160) x.push(s.fighters[1].x); } return x.join(); })()`,
    );
  const first = await trace();
  await page.evaluate(`${meme}.skip(20000)`);
  expect(await page.evaluate(`${meme}.match.state.winner`)).toBe(1); // người chơi đứng yên thì máy phải thắng
  await page.getByRole('button', { name: 'Rematch' }).click();
  await page.waitForFunction(`${meme}.match.state.phase === 'intro'`);
  await expect(page.getByText('CPU: Hard')).toBeVisible();
  expect(await trace()).not.toBe(first);
  expect(errors).toEqual([]);
});

import { expect, test } from '@playwright/test';
const state = 'window.__meme.match.state';

test('mở trang, vào trận, đi được, không có lỗi console', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('/?debug=1');
  await page.getByRole('button', { name: '2 Players' }).click();
  await page.keyboard.press('KeyJ');
  await page.keyboard.press('Comma');
  await page.keyboard.press('KeyJ'); // cả hai đã chốt: vào trận
  await page.waitForFunction(`window.__meme?.match && ${state}.phase === 'fight'`, null, { timeout: 15_000 });
  const x = () => page.evaluate<number[]>(`${state}.fighters.map((f) => f.x)`);
  const [a, b] = await x();
  await page.keyboard.down('KeyD');
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(500);
  await page.keyboard.up('KeyD');
  await page.keyboard.up('ArrowLeft');
  const [a2, b2] = await x();
  expect(a2).toBeGreaterThan(a!);
  expect(b2).toBeLessThan(b!);
  await page.keyboard.press('F1');
  await page.screenshot({ path: 'test-results/fight.png' });
  expect(errors).toEqual([]);
});

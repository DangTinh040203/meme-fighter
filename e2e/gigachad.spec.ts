import { expect, test } from '@playwright/test';
const state = 'window.__meme.match.state';

test('Gigachad: mọi chiêu và cả cảnh đại chiêu chạy trọn, đủ hình, không lỗi; quay lại có màu ở ngôi đền', async ({ page }) => {
  test.slow(); // đi bộ búng tay rồi cả cảnh đại chiêu: lâu hơn 30 giây
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error' || /texture|frame/i.test(m.text())) problems.push(m.text());
  });
  await page.goto('/?debug=1');
  await page.getByRole('button', { name: '2 Players' }).click();
  await page.keyboard.press('KeyD');
  await page.keyboard.press('KeyJ');
  await page.keyboard.press('Comma');
  await page.keyboard.press('KeyJ'); // cả hai đã chốt: vào trận
  await page.waitForFunction(`window.__meme?.match && ${state}.frame > 5`);
  await page.evaluate('window.__meme.skip(250)');
  expect(await page.evaluate(`${state}.fighters[0].char`)).toBe('gigachad');
  for (const [move, keys] of [
    ['neutralS', ['KeyU']],
    ['forwardS', ['KeyD', 'KeyU']],
    ['upS', ['KeyW', 'KeyU']],
    ['downS', ['KeyS', 'KeyU']],
    ['ult', ['KeyI']],
    ['super', ['KeyS', 'KeyI']],
  ] as const) {
    await page.waitForFunction(`!${state}.cinematic && ${state}.fighters.every((f) => f.action === 'idle')`);
    await page.evaluate(
      `${state}.fighters[0].x = 26000; ${state}.fighters[1].x = 31000; for (const f of ${state}.fighters) { f.hp = 900; f.meter = 1200; f.gains = 0; }`,
    );
    for (const k of keys) await page.keyboard.down(k);
    await page.waitForFunction(`${state}.fighters[0].move === '${move}'`);
    for (const k of keys) await page.keyboard.up(k);
    if (move !== 'super') continue;
    for (const at of [50, 150, 262, 380, 470, 570]) {
      await page.waitForFunction(`${state}.cinematic?.frame >= ${at}`);
      await page.screenshot({ path: `test-results/gigachad-mode-${at}.png` });
    }
    await page.waitForFunction(`!${state}.cinematic && ${state}.fighters.every((f) => f.action === 'idle')`);
    expect(await page.evaluate(`${state}.fighters[1].hp`)).toBe(540);
  }
  expect(problems).toEqual([]);
});

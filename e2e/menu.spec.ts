import { expect, test } from '@playwright/test';
const meme = 'window.__meme';

test('từ màn chính tới hết trận rồi đánh lại', async ({ page }) => {
  await page.goto('/?debug=1');
  await page.getByRole('button', { name: '2 Players' }).click();
  await page.keyboard.press('KeyJ'); // P1 lấy Doge
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Comma'); // P2 lấy Gigachad
  await page.getByRole('button', { name: 'FIGHT!' }).click();
  await page.waitForFunction(`${meme}?.match`);
  expect(await page.evaluate(`${meme}.match.state.fighters.map(f => f.char)`)).toEqual(['doge', 'gigachad']);
  await page.evaluate(`${meme}.skip(20000)`); // không ai đánh: hoà
  await expect(page.getByRole('button', { name: 'Rematch' })).toBeVisible({ timeout: 5000 });
  await page.getByRole('button', { name: 'Rematch' }).dblclick(); // bấm đúp cũng chỉ mở một trận
  await page.waitForFunction(`${meme}.match.state.phase === 'intro'`);
  expect(await page.locator('canvas').count()).toBe(1);
});
test('Esc dừng trận và về được màn chính', async ({ page }) => {
  await page.goto('/?debug=1');
  await page.getByRole('button', { name: 'Training' }).click();
  for (let i = 0; i < 3; i++) await page.keyboard.press('KeyJ'); // mình, hình nộm, vào trận
  await page.waitForFunction(`${meme}?.match && ${meme}.match.state.frame > 5`);
  await page.evaluate(`${meme}.skip(200)`);
  await page.keyboard.press('Escape');
  const frame = await page.evaluate(`${meme}.match.state.frame`);
  await page.waitForTimeout(300);
  expect(await page.evaluate(`${meme}.match.state.frame`)).toBe(frame);
  await page.getByRole('button', { name: 'How to play' }).click();
  await page.keyboard.press('Escape'); // về lại bảng tạm dừng, chưa vào trận
  expect(await page.evaluate(`${meme}.match.state.frame`)).toBe(frame);
  await page.keyboard.press('KeyJ'); // Resume bằng phím đánh: trận chạy tiếp mà không lọt cú đấm nào
  await page.waitForFunction(`${meme}.match.state.frame > ${frame} + 3`);
  expect(await page.evaluate(`${meme}.match.state.fighters[0].move`)).toBeNull();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Main menu' }).click();
  await expect(page.getByRole('button', { name: '2 Players' })).toBeVisible();
});
test('chỉ dùng chuột: chọn nhân vật, sân, mức rồi FIGHT!, thẻ VS bấm là qua', async ({ page }) => {
  await page.goto('/?debug=1');
  await page.getByRole('button', { name: 'VS CPU' }).click();
  await page.getByRole('button', { name: 'Gigachad', exact: true }).click();
  await page.getByRole('button', { name: 'Doge', exact: true }).click();
  await page.getByRole('button', { name: 'Honk Honk Alley' }).click();
  await page.getByRole('button', { name: 'Normal' }).click();
  await page.getByRole('button', { name: 'FIGHT!' }).click();
  await page.getByText('Press anything to skip').click();
  await page.waitForFunction(`${meme}?.match`, null, { timeout: 1000 });
  expect(await page.evaluate(`${meme}.match.state.fighters.map(f => f.char)`)).toEqual(['gigachad', 'doge']);
  await expect(page.getByText('CPU: Normal')).toBeVisible();
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();
});
test('không màn nào bị cắt nội dung ở các cỡ cửa sổ hay gặp', async ({ page }) => {
  test.setTimeout(90_000); // nhiều cảnh, bình thường đã mất gần 30 giây
  const outside = () =>
    page.evaluate(() => {
      const bad: string[] = [];
      for (const el of document.querySelectorAll<HTMLElement>('.screen button, .screen p, .screen h1, .screen h2, .screen kbd')) {
        const r = el.getBoundingClientRect(),
          box = el.closest('.sheet')?.getBoundingClientRect() ?? new DOMRect(0, 0, innerWidth, innerHeight);
        if (r.width && (r.left < box.left - 1 || r.top < box.top - 1 || r.right > box.right + 1 || r.bottom > box.bottom + 1))
          bad.push(`${el.tagName} ${el.textContent}`);
      }
      return bad;
    });
  for (const [width, height] of [
    [1280, 720],
    [1366, 768],
    [1920, 1080],
    [1024, 600],
    [1024, 576],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.waitForTimeout(600);
    expect(await outside(), `title ${width}`).toEqual([]);
    for (const name of ['How to play', 'Settings', 'VS CPU', '2 Players']) {
      await page.getByRole('button', { name, exact: true }).click();
      await page.waitForTimeout(100);
      expect(await outside(), `${name} ${width}`).toEqual([]);
      if (name === 'How to play')
        for (const tab of ['Doge', 'Gigachad', 'Safecracker', 'Spin Cat', 'Cocky'])
          for (const keys of ['P1 keys', 'P2 keys']) {
            await page.getByRole('button', { name: tab }).click();
            await page.getByRole('button', { name: keys }).click();
            await page.getByRole('button', { name: 'Skills', exact: true }).click();
            await expect(page.locator('.kit')).toHaveCount(tab === 'Gigachad' ? 7 : 8); // Gigachad không có biến hình
            expect(await outside(), `${tab} chiêu, ${keys} ${width}`).toEqual([]);
            await page.getByRole('button', { name: 'Combos', exact: true }).click();
            const leaves = Number(/\/(\d+)\)/.exec(await page.locator('.leaf').innerText())?.[1]);
            expect(leaves).toBeGreaterThanOrEqual(3);
            for (let k = 0; k < leaves; k++) {
              await expect(page.locator('.combo').first()).toBeVisible();
              expect(await outside(), `${tab} combo ${k + 1}, ${keys} ${width}`).toEqual([]);
              await page.getByRole('button', { name: 'Next', exact: true }).click();
            }
          }
      await page.keyboard.press('Escape');
    }
  }
});

import { expect, test } from '@playwright/test';
const meme = 'window.__meme';
const state = `${meme}.match.state`;

test('tuyệt chiêu của cả hai, KO rồi đánh lại: đủ hình, không lỗi', async ({ page }) => {
  test.setTimeout(90_000); // nhiều cảnh, bình thường đã mất gần 30 giây
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(String(e)));
  // tên khung sai thì Phaser chỉ cảnh báo, nên bắt cả cảnh báo
  page.on('console', (m) => {
    if (m.type() === 'error' || /texture|frame/i.test(m.text())) problems.push(m.text());
  });
  const photo = (name: string) => page.screenshot({ path: `test-results/${name}.png` });
  await page.goto('/?debug=1');
  await photo('title');
  await page.getByRole('button', { name: '2 Players' }).click();
  await photo('select');
  await page.keyboard.press('KeyJ');
  await page.keyboard.press('Comma');
  await page.keyboard.press('KeyJ'); // cả hai đã chốt: vào trận
  await page.waitForFunction(`${meme}?.match && ${state}.frame > 5`);
  await page.evaluate(`${meme}.skip(250)`);
  await page.waitForTimeout(100);
  await photo('stand');
  for (const [i, keys, wait, name] of [
    [0, ['KeyS', 'KeyI'], 'cinematic?.frame > 60', 'moon'],
    [1, ['ArrowDown', 'Quote'], 'cinematic?.frame > 60', 'cinematic'],
  ] as const) {
    await page.evaluate(`${state}.fighters[${i}].meter = 1200; ${state}.fighters[0].x = 29000; ${state}.fighters[1].x = 35000`);
    for (const k of keys) await page.keyboard.down(k);
    await page.waitForFunction(`${state}.${wait}`);
    for (const k of keys) await page.keyboard.up(k);
    await photo(name);
    await page.waitForFunction(`!${state}.cinematic && ${state}.fighters.every((f) => f.action === 'idle')`);
  }
  await page.evaluate(`${meme}.skip(20000)`);
  await page.getByRole('button', { name: 'Rematch' }).click();
  await page.waitForFunction(`${state}.phase === 'intro'`);
  await page.evaluate(`${meme}.skip(250)`);
  await page.keyboard.down('KeyD');
  await page.waitForFunction(`${state}.fighters[0].action === 'run'`);
  await page.keyboard.up('KeyD');
  await photo('again');
  expect(problems).toEqual([]);
});

import { expect, test } from '@playwright/test';
const state = 'window.__meme.match.state';

test('bấm phím thật: J J J J, hất tung rồi đánh trên không, lướt, đỡ tới vỡ thủ', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?debug=1');
  await page.getByRole('button', { name: '2 Players' }).click();
  await page.keyboard.press('KeyJ');
  await page.keyboard.press('Comma');
  await page.keyboard.press('KeyJ'); // cả hai đã chốt: vào trận
  await page.waitForFunction(`window.__meme?.match && ${state}.frame > 5`);
  await page.evaluate('window.__meme.skip(250)');
  const place = (gap: number) =>
    page.evaluate(`${state}.fighters[0].x = 28000; ${state}.fighters[1].x = 28000 + ${gap}; ${state}.fighters[1].hp = 1100`);
  const calm = () => page.waitForFunction(`${state}.fighters.every((f) => f.action === 'idle')`);
  const photo = (name: string) => page.screenshot({ path: `test-results/${name}.png` });

  await place(4500);
  const seen = new Set<string>();
  for (let i = 0; i < 24 && !seen.has('j4'); i++) {
    await page.keyboard.press('KeyJ', { delay: 30 });
    await page.waitForTimeout(60);
    const move = await page.evaluate<string | null>(`${state}.fighters[0].move`);
    if (move && !seen.has(move)) {
      seen.add(move);
      await photo(`chain-${move}`);
    }
  }
  expect([...seen]).toEqual(expect.arrayContaining(['j1', 'j2', 'j3', 'j4']));
  await calm();

  await place(4200);
  await page.keyboard.down('KeyW');
  await page.keyboard.press('KeyJ', { delay: 40 });
  await page.keyboard.up('KeyW');
  await page.waitForFunction(`${state}.fighters[0].contact === 'hit'`);
  await page.keyboard.press('KeyK', { delay: 40 });
  await page.waitForFunction(`${state}.fighters[0].action === 'jump'`);
  await page.keyboard.press('KeyJ', { delay: 40 });
  await page.waitForFunction(`${state}.fighters[0].move === 'airJ' && ${state}.fighters[1].comboHits >= 2`);
  await photo('air-combo');
  await calm();

  await place(20000);
  await page.keyboard.down('KeyL');
  await page.waitForFunction(`${state}.fighters[0].action === 'dash'`);
  await photo('dash');
  await page.keyboard.up('KeyL');
  await calm();

  await place(4500);
  await page.evaluate(`${state}.fighters[0].facing = 1; ${state}.fighters[1].facing = -1; ${state}.fighters[1].stamina = 40`);
  await page.keyboard.down('ArrowDown');
  await page.waitForFunction(`${state}.fighters[1].action === 'guard'`);
  await page.keyboard.press('KeyJ', { delay: 40 });
  await page.waitForFunction(`${state}.fighters[1].action === 'dizzy'`);
  await photo('dizzy');
  await page.keyboard.up('ArrowDown');
  expect(errors).toEqual([]);
});

test('bấm phím thật: Bad Dog (J năm lần) trúng đủ dù đối thủ giữ đỡ từ sau đòn đầu', async ({ page }) => {
  await page.goto('/?debug=1');
  await page.getByRole('button', { name: '2 Players' }).click();
  await page.keyboard.press('KeyJ');
  await page.keyboard.press('Comma');
  await page.keyboard.press('KeyJ');
  await page.waitForFunction(`window.__meme?.match && ${state}.frame > 5`);
  await page.evaluate('window.__meme.skip(250)');
  await page.evaluate(`${state}.fighters[0].x = 28000; ${state}.fighters[1].x = 32000`);
  const chars = await page.evaluate<string[]>(`${state}.fighters.map((f) => f.char)`);
  expect(chars[0]).toBe('doge');
  for (const move of ['j1', 'j2', 'j3', 'j4', 'j5']) {
    await page.keyboard.press('KeyJ', { delay: 30 });
    await page.waitForFunction(`${state}.fighters[0].move === '${move}' && ${state}.fighters[0].contact === 'hit'`, null, {
      timeout: 3000,
    });
    if (move === 'j1') await page.keyboard.down('ArrowDown');
  }
  await page.waitForFunction(`${state}.fighters[1].comboHits === 6`, null, { timeout: 3000 }); // J thứ năm đánh hai nhịp
  await page.screenshot({ path: 'test-results/bad-dog.png' });
  await page.keyboard.up('ArrowDown');
});

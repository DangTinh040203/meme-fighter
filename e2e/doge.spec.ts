import { expect, test } from '@playwright/test';
const state = 'window.__meme.match.state';

/** Đi hết từng chiêu của Doge theo khung, chụp các mốc chính, không được có lỗi hay thiếu hình. */
test('Doge: mọi chiêu và cảnh cung trăng đủ hình, không lỗi', async ({ page }) => {
  test.setTimeout(110_000);
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error' || /texture|frame/i.test(m.text())) problems.push(m.text());
  });
  await page.goto('/?debug=1');
  await page.getByRole('button', { name: '2 Players' }).click();
  await page.keyboard.press('KeyJ');
  await page.keyboard.press('Comma');
  await page.keyboard.press('KeyJ'); // cả hai đã chốt: vào trận
  await page.waitForFunction(`window.__meme?.match && ${state}.frame > 5`);
  await page.evaluate('window.__meme.skip(250)');
  // đứng hình đồng hồ thật: từ đây chỉ tiến khi test gọi tick, nên khung chụp luôn đúng mốc
  await page.evaluate(`(() => {
    const m = window.__meme.match, tick = m.tick.bind(m);
    m.tick = () => {};
    window.__go = (n) => { for (let i = 0; i < n; i++) tick(); };
  })()`);
  const shots: [name: string, gap: number, at: number[], y?: number][] = [
    ['j3', 45, [9, 18]],
    ['j4', 48, [11, 16, 19, 28]],
    ['launch', 42, [9, 20]],
    ['sweep', 60, [9, 16]],
    ['j5', 55, [8, 15, 22]],
    ['dashJ', 60, [8, 16]],
    ['airJ2', 20, [5, 9], 6000],
    ['neutralS', 200, [11, 17, 26]],
    ['forwardS', 100, [3, 8]],
    ['extra', 40, [2, 5]],
    ['upS', 40, [6, 12, 20]],
    ['extra2', 40, [6, 16, 21]],
    ['downS', 52, [16, 22, 34]],
    ['airS', 60, [6, 14], 11000],
    ['burst', 50, [4, 10]],
    ['ult', 100, [6, 12, 16, 22, 34, 52, 60, 72, 84, 94]],
  ];
  for (const [move, gap, frames, y] of shots) {
    await page.evaluate(`(() => {
      const s = ${state}, [a, b] = s.fighters;
      window.__go(1);
      s.hitstop = 0; s.freeze = 0; s.projectiles.length = 0; s.timer = 5000;
      for (const f of [a, b]) Object.assign(f, { action: 'idle', actionFrame: 1, move: null, y: 0, vx: 0, vy: 0, stun: 0, pushLeft: 0, dashLeft: 0, holdLeft: 0, hitDone: false, contact: 'none', comboHits: 0, comboMoves: 0, hp: 900, chainFrom: null });
      a.x = 24000; b.x = 24000 + ${gap * 100}; a.facing = 1; b.facing = -1;
      const m = { j3: 16, j4: 22, j5: 37, launch: 15, sweep: 31, dashJ: 24, airJ2: 26, neutralS: 38, forwardS: 14, extra: 10, upS: 43, extra2: 44, downS: 24, airS: 34, burst: 24, ult: 128 };
      Object.assign(a, { action: 'move', move: '${move}', actionFrame: 1, moveEnd: m['${move}'], y: ${y ?? 0}, vy: 0 });
    })()`);
    for (const at of frames) {
      await page.evaluate(
        `(() => { const a = ${state}.fighters[0]; for (let i = 0; i < 200 && a.move === '${move}' && a.actionFrame < ${at}; i++) window.__go(1); })()`,
      );
      await page.waitForTimeout(90);
      await page.screenshot({ path: `test-results/doge/${move}-${at}.png` });
    }
    await page.evaluate('window.__go(150)');
  }
  // cảnh cung trăng, chơi thật bằng phím
  await page.evaluate(
    `Object.assign(${state}.fighters[0], { x: 28000, meter: 1200, facing: 1 }); Object.assign(${state}.fighters[1], { x: 35000, hp: 1100 });`,
  );
  await page.keyboard.down('KeyS');
  await page.keyboard.down('KeyI');
  await page.evaluate('window.__go(2)');
  await page.keyboard.up('KeyS');
  await page.keyboard.up('KeyI');
  await page.evaluate(`(() => { for (let i = 0; i < 80 && !${state}.cinematic; i++) window.__go(1); })()`);
  expect(await page.evaluate(`!!${state}.cinematic`)).toBe(true);
  for (const at of [8, 34, 60, 86, 120, 158, 180, 210, 246, 268, 296, 320, 345, 376, 408, 426, 452, 476]) {
    await page.evaluate(
      `(() => { for (let i = 0; i < 510 && ${state}.cinematic && ${state}.cinematic.frame < ${at}; i++) window.__go(1); })()`,
    );
    await page.waitForTimeout(90);
    await page.screenshot({ path: `test-results/doge/moon-${String(at).padStart(3, '0')}.png` });
  }
  await page.evaluate('window.__go(12)');
  await page.waitForTimeout(90);
  expect(await page.evaluate(`${state}.cinematic`)).toBeNull();
  expect(problems).toEqual([]);
});

import { expect, test } from '@playwright/test';
const state = 'window.__meme.match.state';

/** Doge gặp Doge, người ra đòn là người chơi 2 đứng bên phải: đủ hình, và cảnh S + I chạy đúng từ phía đó. */
test('Doge đấu gương, người 2 ra đòn', async ({ page }) => {
  test.setTimeout(110_000);
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error' || /texture|frame/i.test(m.text())) problems.push(m.text());
  });
  await page.goto('/?debug=1');
  await page.getByRole('button', { name: '2 Players' }).click();
  await page.keyboard.press('KeyJ');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Comma');
  await page.keyboard.press('KeyJ');
  await page.waitForFunction(`window.__meme?.match && ${state}.frame > 5`);
  expect(await page.evaluate(`${state}.fighters.map((f) => f.char)`)).toEqual(['doge', 'doge']);
  await page.evaluate('window.__meme.skip(250)');
  await page.evaluate(`(() => {
    const m = window.__meme.match, tick = m.tick.bind(m);
    m.tick = () => {};
    window.__go = (n) => { for (let i = 0; i < n; i++) tick(); };
  })()`);
  const shots: [move: string, end: number, gap: number, at: number[], y?: number][] = [
    ['j1', 21, 40, [3, 5, 9]],
    ['j2', 22, 42, [4, 6, 12]],
    ['airJ', 17, 34, [3, 6, 8], 3000],
    ['throwJ', 28, 36, [3]],
    ['ult', 128, 90, [8, 24, 70, 86]],
  ];
  for (const [move, end, gap, frames, y] of shots) {
    await page.evaluate(`(() => {
      const s = ${state}, [b, a] = s.fighters;
      window.__go(1);
      s.hitstop = 0; s.freeze = 0; s.projectiles.length = 0; s.timer = 5000;
      for (const f of [a, b]) Object.assign(f, { action: 'idle', actionFrame: 1, move: null, y: 0, vx: 0, vy: 0, stun: 0, pushLeft: 0, dashLeft: 0, holdLeft: 0, hitDone: false, contact: 'none', comboHits: 0, comboMoves: 0, hp: 900, chainFrom: null });
      a.x = 36000; b.x = 36000 - ${gap * 100}; a.facing = -1; b.facing = 1;
      Object.assign(a, { action: 'move', move: '${move}', actionFrame: 1, moveEnd: ${end}, y: ${y ?? 0}, vy: 0 });
    })()`);
    for (const at of frames) {
      await page.evaluate(
        `(() => { const a = ${state}.fighters[1]; for (let i = 0; i < 250 && a.move === '${move}' && a.actionFrame < ${at}; i++) window.__go(1); })()`,
      );
      await page.waitForTimeout(90);
      await page.screenshot({ path: `test-results/doge2/${move}-${at}.png` });
    }
    if (move === 'throwJ')
      for (const left of [26, 18, 10, 2]) {
        await page.evaluate(
          `(() => { const a = ${state}.fighters[1]; for (let i = 0; i < 60 && (a.holdLeft === 0 || a.holdLeft > ${left}); i++) window.__go(1); })()`,
        );
        await page.waitForTimeout(90);
        await page.screenshot({ path: `test-results/doge2/throwJ-hold${String(28 - left).padStart(2, '0')}.png` });
      }
    await page.evaluate('window.__go(150)');
  }
  await page.evaluate(
    `Object.assign(${state}.fighters[1], { x: 36000, meter: 1200, facing: -1 }); Object.assign(${state}.fighters[0], { x: 29000, hp: 900 });`,
  );
  await page.keyboard.down('ArrowDown');
  await page.keyboard.down('Quote');
  await page.evaluate('window.__go(2)');
  await page.keyboard.up('ArrowDown');
  await page.keyboard.up('Quote');
  await page.evaluate(`(() => { for (let i = 0; i < 80 && !${state}.cinematic; i++) window.__go(1); })()`);
  expect(await page.evaluate(`${state}.cinematic?.attacker`)).toBe(1);
  for (const at of [34, 120, 210, 268, 345, 452]) {
    await page.evaluate(
      `(() => { for (let i = 0; i < 510 && ${state}.cinematic && ${state}.cinematic.frame < ${at}; i++) window.__go(1); })()`,
    );
    await page.waitForTimeout(90);
    await page.screenshot({ path: `test-results/doge2/moon-${String(at).padStart(3, '0')}.png` });
  }
  expect(problems).toEqual([]);
});

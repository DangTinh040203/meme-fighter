import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const state = 'window.__meme.match.state';
const NAMES = ['Honk Honk Alley', 'Sack Race Mill', 'Banyan Moon', 'Frozen Paddy', 'Soggy Old Town', 'Totally Fine Grill'];
const IDS = ['alley', 'gym', 'launchpad', 'rink', 'flood', 'fine'];
const x = (page: Page) => page.evaluate<number[]>(`${state}.fighters.map((f) => f.x)`);
const shot = (page: Page, name: string) => page.screenshot({ path: `test-results/arena-${name}.png` });
/** Chạy nhanh tới khi đồng hồ sân tới `clock` rồi để trận chạy thật tiếp. */
const until = async (page: Page, clock: number) => {
  const now = await page.evaluate<number>(`${state}.arenaClock`);
  await page.evaluate(`window.__meme.skip(${Math.max(0, clock - now)})`);
};
const hold = async (page: Page, key: string, ms: number) => {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
};

for (const [i, id] of IDS.entries())
  test(`sân ${id}: chọn bằng phím, vào trận đúng luật, không lỗi console`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await page.goto('/?debug=1');
    await page.getByRole('button', { name: '2 Players' }).click();
    await page.keyboard.press('KeyJ');
    await page.keyboard.press('Comma');
    for (let k = 0; k < i; k++) await page.keyboard.press('ArrowRight'); // cả hai đã chốt: trái phải là đổi sân
    await expect(page.getByRole('button', { name: NAMES[i]! })).toHaveAttribute('aria-pressed', 'true');
    await shot(page, `${id}-select`);
    await page.keyboard.press('KeyJ');
    await page.waitForTimeout(500);
    await shot(page, `${id}-vs`);
    await page.waitForFunction(`window.__meme?.match && ${state}.frame > 20`, null, { timeout: 15_000 });
    expect(await page.evaluate(`${state}.rules.arena`)).toBe(id);
    await shot(page, `${id}-intro`);
    await page.waitForFunction(`${state}.phase === 'fight' && ${state}.phaseFrame > 50`, null, { timeout: 15_000 });
    const [a] = await x(page);
    if (id === 'alley') {
      const hp = () => page.evaluate<number[]>(`${state}.fighters.map((f) => f.hp)`);
      const full = await hp();
      await until(page, 480 + 25);
      await shot(page, 'alley-warn');
      await page.keyboard.down('KeyS'); // P1 đỡ, P2 đứng yên
      await page.waitForFunction(`${state}.arenaClock > 480 + 75 + 24`);
      await shot(page, 'alley-bike');
      await page.waitForFunction(`${state}.arenaClock > 480 + 75 + 90`);
      await page.keyboard.up('KeyS');
      const after = await hp();
      expect(after[0]).toBe(full[0]);
      expect(after[1]).toBeLessThan(full[1]!);
    }
    if (id === 'gym') {
      await until(page, 140);
      const before = await x(page);
      await page.waitForTimeout(400);
      await shot(page, 'gym-belt');
      expect((await x(page))[0]).not.toBe(before[0]); // đứng yên mà vẫn trôi
      await until(page, 530);
      await shot(page, 'gym-rest');
    }
    if (id === 'launchpad') {
      await page.keyboard.press('KeyK');
      await page.waitForTimeout(350);
      await shot(page, 'launchpad-jump');
      expect(await page.evaluate(`${state}.fighters[0].y`)).toBeGreaterThan(0);
    }
    if (id === 'rink') {
      await hold(page, 'KeyD', 500);
      await shot(page, 'rink-slide');
      const [at] = await x(page);
      await page.waitForTimeout(300);
      expect((await x(page))[0]).toBeGreaterThan(at!); // nhả phím vẫn còn trượt
    }
    if (id === 'flood') {
      await page.keyboard.down('KeyD');
      await page.waitForTimeout(450);
      await shot(page, 'flood-walk');
      await page.keyboard.up('KeyD');
      expect((await x(page))[0]).toBeGreaterThan(a!);
      await page.keyboard.press('KeyK');
      await page.waitForFunction(`${state}.fighters[0].y > 0`);
      await page.waitForFunction(`${state}.fighters[0].y === 0`);
      await page.waitForTimeout(80);
      await shot(page, 'flood-land');
    }
    if (id === 'fine') {
      await until(page, 360 + 40);
      await shot(page, 'fine-warn');
      await page.waitForFunction(`${state}.arenaClock > 360 + 60 + 14`);
      await shot(page, 'fine-fire');
      expect(await page.evaluate<number>(`${state}.fighters[0].hp`)).toBeLessThan(1000);
    }
    expect(errors).toEqual([]);
  });

test('sáu sân nằm gọn ở màn chọn, không đè lên tám ô nhân vật hay nút đánh; chuột chọn được', async ({ page }) => {
  for (const [width, height] of [
    [1280, 720],
    [1920, 1080],
    [1024, 576],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/?debug=1');
    await page.getByRole('button', { name: 'VS CPU' }).click();
    await page.getByRole('button', { name: 'Totally Fine Grill' }).click();
    await expect(page.locator('.rule')).toHaveText('Health drains. Pork burns. This is fine.');
    const box = async (css: string) =>
      page.locator(css).evaluateAll((l) => {
        const r = l.map((e) => e.getBoundingClientRect());
        return { top: Math.min(...r.map((x) => x.top)), bottom: Math.max(...r.map((x) => x.bottom)) };
      });
    const roster = await box('.tile'),
      stages = await box('button.stage'),
      rule = await box('.rule'),
      launch = await box('.launch');
    expect(await page.locator('.tile').count()).toBe(8);
    expect(await page.locator('button.stage').count()).toBe(6);
    expect(stages.top).toBeGreaterThanOrEqual(roster.bottom);
    expect(rule.top).toBeGreaterThanOrEqual(stages.bottom);
    expect(launch.top).toBeGreaterThanOrEqual(rule.bottom - 1);
    expect(launch.bottom).toBeLessThanOrEqual(height);
    await page.waitForTimeout(700); // đợi màn chuyển cảnh quét xong
    await page.screenshot({ path: `test-results/arena-select-${width}.png` });
  }
});

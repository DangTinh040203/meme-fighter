import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
const state = 'window.__meme.match.state';

/** Vào trận 2 người với nhân vật thứ `right` tính từ trái cho P1, Doge cho P2; trả về các thao tác hay dùng. */
async function enter(page: Page, right: number) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?debug=1');
  await page.getByRole('button', { name: '2 Players' }).click();
  for (let i = 0; i < right; i++) await page.keyboard.press('KeyD');
  await page.keyboard.press('KeyJ');
  await page.keyboard.press('Comma');
  await page.keyboard.press('KeyJ');
  await page.waitForFunction(`window.__meme?.match && ${state}.frame > 5`);
  await page.evaluate('window.__meme.skip(250)');
  const until = (what: string) => page.waitForFunction(`((s, [me, foe]) => ${what})(${state}, ${state}.fighters)`, undefined, { timeout: 8000 });
  /** Dừng đồng hồ trận ngay khung `what` xảy ra: máy chậm tới đâu cũng không lỡ một khung ngắn. Đặt TRƯỚC khi bấm phím; lần đặt sau thì trận chạy tiếp. */
  const stopAt = (what: string) =>
    page.evaluate(`{ const m = window.__meme.match; m.run ??= m.tick.bind(m); m.tick = () => { const s = m.state, [me, foe] = s.fighters; if (!(${what})) m.run(); }; }`);
  return {
    errors,
    until,
    stopAt,
    go: () => stopAt('false'),
    calm: () => until(`me.action === 'idle' && foe.action === 'idle'`),
    photo: (name: string) => page.screenshot({ path: `test-results/kit-${name}.png` }),
    /** Đặt hai người cách nhau `gap` px, quay mặt vào nhau, máu và nộ theo ý. */
    place: (gap: number, meter = 0, hp = 900) =>
      page.evaluate(`{ const [me, foe] = ${state}.fighters; me.x = 28000; foe.x = 28000 + ${gap * 100}; me.facing = 1; foe.facing = -1; me.meter = ${meter}; me.hp = ${hp}; foe.hp = 1100; }`),
    chord: async (hold: string, key: string) => {
      await page.keyboard.down(hold);
      await page.keyboard.press(key, { delay: 40 });
      await page.keyboard.up(hold);
    },
  };
}

test('vừa J + K xong bấm S + I thì ra PLANET BONK, không phải phim lên mặt trăng', async ({ page }) => {
  const g = await enter(page, 0);
  await g.place(300, 1600);
  await g.chord('KeyJ', 'KeyK');
  await g.until('me.form === 1');
  await g.calm();
  await page.evaluate(`Object.assign(${state}.fighters[0], { x: 28000, meter: 1600 })`);
  await page.evaluate(`Object.assign(${state}.fighters[1], { x: 35000, hp: 1000 })`);
  await g.chord('KeyS', 'KeyI');
  await g.until('s.cinematic && s.cinematic.frame >= 40');
  await g.photo('swole-film');
  await g.until('s.cinematic && s.cinematic.frame >= 430');
  await g.photo('swole-film-core');
  await page.waitForFunction(`!${state}.cinematic`, undefined, { timeout: 15000 });
  expect(await page.evaluate(`1000 - ${state}.fighters[1].hp`)).toBe(370); // phim lên mặt trăng là 340
  expect(g.errors).toEqual([]);
});

test('Doge bấm phím thật: Boomerbone + Fetch!, tên lửa + Bad Landing, Zoomies, Doge giả, Snack, Swole Doge', async ({ page }) => {
  const g = await enter(page, 0);
  await g.place(300);
  // chụp một tấm hình mất chừng 400 ms, lâu hơn cả phần còn lại của chiêu: trận đứng lại cho tới khi chụp xong và phím đã xuống
  const thrown = `s.projectiles.length > 0 && me.move === 'neutralS' && me.actionFrame >= 19`;
  await g.stopAt(thrown);
  await page.keyboard.press('KeyU', { delay: 40 });
  await g.until(thrown);
  await g.photo('doge-bone');
  await page.keyboard.down('KeyU');
  await g.go();
  await g.until(`me.move === 'extra'`);
  await page.keyboard.up('KeyU');
  await g.photo('doge-fetch');
  await g.calm();
  await g.place(45);
  await g.chord('KeyW', 'KeyU');
  await g.until('me.y > 0 && me.actionFrame >= 14');
  await page.keyboard.press('KeyU', { delay: 40 });
  await g.until(`me.move === 'extra2'`);
  await g.photo('doge-dive');
  await g.calm();
  await g.place(120);
  await g.chord('KeyD', 'KeyU');
  await g.until('me.haste > 0');
  await g.photo('doge-zoomies');
  await g.calm();
  await g.place(300);
  await g.chord('KeyS', 'KeyU');
  await g.until(`s.objects.some((o) => o.kind === 'decoy') && me.x < 28000`);
  await g.photo('doge-decoy');
  await g.calm();
  await g.place(300, 400, 500);
  await g.chord('KeyW', 'KeyI');
  await g.until('me.hp > 500 && me.meter < 400');
  await g.photo('doge-snack');
  await g.calm();
  await g.place(300, 1200);
  await g.chord('KeyJ', 'KeyK');
  await g.until('me.form === 1');
  await g.photo('doge-form');
  await g.calm();
  await page.evaluate(`Object.assign(${state}.fighters[0], { form: 0, formLeft: 0 })`);
  await g.place(300, 1200);
  await page.keyboard.press('KeyK', { delay: 40 });
  await g.until('me.y > 3000');
  await g.chord('KeyJ', 'KeyK'); // biến hình ngay lúc đang nhảy
  await g.until('me.form === 1 && me.y > 0');
  await g.photo('doge-form-air');
  await g.calm();
  await g.photo('doge-swole');
  // bốn chiêu của Swole Doge
  await g.place(220);
  await page.keyboard.press('KeyU', { delay: 40 });
  await g.until('s.projectiles.length > 0');
  await g.photo('swole-wave');
  await g.calm();
  await g.place(200);
  await g.chord('KeyD', 'KeyU');
  await g.until(`me.move === 'forwardS' && me.actionFrame >= 18`);
  await g.photo('swole-train');
  await g.calm();
  await g.place(70);
  await g.chord('KeyW', 'KeyU');
  await g.until(`me.move === 'upS' && me.actionFrame >= 20`);
  await g.photo('swole-tornado');
  await g.calm();
  await g.place(220);
  await g.chord('KeyS', 'KeyU');
  await g.until(`me.move === 'downS' && me.y > 8000`);
  await g.photo('swole-stomp');
  await g.until(`me.move === 'downS' && me.actionFrame >= 26`);
  await g.photo('swole-stomp-land');
  expect(g.errors).toEqual([]);
});

test('Gigachad bấm phím thật: gồng đấm, bế rồi quật, chụp trên không, dậm sàn, một ngón tay; giữ phím ra trọn combo đô vật', async ({ page }) => {
  const g = await enter(page, 1);
  await page.evaluate(`${state}.rules.arena = null`); // xe giao hàng của sân chạy ngang là hỏng nhịp
  /** bấm xong thì chờ tới đúng khung `what`, trận đứng lại ở đó cho tới lần đặt sau */
  const catchAt = async (what: string, press: () => Promise<unknown>) => {
    await g.stopAt(what);
    await press();
    await g.until(what);
  };
  await g.place(110);
  await catchAt(`me.move === 'neutralS' && me.charge > 20`, () => page.keyboard.down('KeyU'));
  await g.photo('chad-loading');
  await page.keyboard.up('KeyU');
  await g.go();
  await g.until('foe.hp < 1100');
  await g.photo('chad-punch');
  await g.calm();
  await g.place(55);
  await catchAt(`me.move === 'forwardS' && me.x > 30000 && foe.y > 0`, () => g.chord('KeyD', 'KeyU'));
  await g.photo('chad-carry');
  await g.go();
  await g.until('me.gains === 1 && foe.hp < 1100');
  await g.calm();
  // đẩy Doge bay lên rồi chụp: trận đứng yên cho tới khi phím đã xuống
  await g.stopAt('true');
  await g.place(60);
  await page.evaluate(`Object.assign(${state}.fighters[1], { y: 3000, vy: 700, action: 'jump' })`);
  await page.keyboard.down('KeyW');
  await page.keyboard.down('KeyU');
  const caught = `me.move === 'upS' && me.gains === 2`;
  await g.stopAt(caught);
  await g.until(caught);
  await g.photo('chad-catch');
  await page.keyboard.up('KeyU');
  await page.keyboard.up('KeyW');
  await g.go();
  await g.calm();
  await g.place(100);
  await catchAt(`me.move === 'sweep' && foe.hp < 1100`, () => g.chord('KeyS', 'KeyJ'));
  await g.photo('chad-stomp');
  await g.go();
  await g.calm();
  await g.place(160, 400);
  await catchAt(`me.move === 'ult' && me.actionFrame > 30`, () => page.keyboard.press('KeyI', { delay: 40 }));
  await g.photo('chad-walk');
  await g.go();
  await g.until(`foe.hp < 950`);
  await g.photo('chad-flick');
  await g.calm();
  // chỉ giữ phím: J J J, bế quật, chụp cắm đầu, hút lại. Đổi phím lúc trận đang đứng, nên máy chậm cũng ra đúng chuỗi
  await g.place(45);
  await catchAt(`me.move === 'j3' && me.contact === 'hit'`, () => page.keyboard.down('KeyJ'));
  await page.keyboard.down('KeyD');
  await page.keyboard.down('KeyU');
  await page.keyboard.up('KeyJ');
  const slam = `me.move === 'forwardS' && me.contact === 'hit' && foe.y > 0`;
  await g.stopAt(slam);
  await g.until(slam);
  await g.photo('chad-slam');
  await page.keyboard.down('KeyW');
  await page.keyboard.up('KeyD');
  const gravity = `me.move === 'extra' && foe.comboMoves >= 6`;
  await g.stopAt(gravity);
  await g.until(gravity);
  await g.photo('chad-gravity');
  await page.keyboard.up('KeyU');
  await page.keyboard.up('KeyW');
  await g.go();
  await g.calm();
  await g.place(300, 400);
  await g.chord('KeyW', 'KeyI');
  await g.until('me.power > 0');
  await g.photo('chad-power');
  await g.calm();
  await g.place(300, 1200);
  await g.chord('KeyJ', 'KeyK');
  await page.waitForTimeout(500);
  expect(await page.evaluate(`[${state}.fighters[0].form, ${state}.fighters[0].meter]`)).toEqual([0, 1200]);
  expect(g.errors).toEqual([]);
});

test('Safecracker bấm phím thật: Back Door giữ U, két khoá người, Nobody Home, móc lên trời, Child Lock, Day Job ném ba bản vẽ và thước dây', async ({
  page,
}) => {
  const g = await enter(page, 2);
  await page.evaluate(`${state}.rules.arena = null`); // bài dài: xe giao hàng của sân chạy ngang là hỏng nhịp
  await g.place(200);
  await page.keyboard.down('KeyD');
  await page.keyboard.down('KeyU'); // giữ luôn: ra sau lưng, đạp cửa, rồi núm vô hình tự nối
  await g.until('me.x > foe.x');
  await g.until(`me.move === 'extra'`);
  await page.keyboard.up('KeyU');
  await page.keyboard.up('KeyD');
  await g.until('foe.y > 0 && foe.hp < 1100');
  await g.photo('lock-extra');
  await g.calm();
  await g.place(300);
  await g.chord('KeyS', 'KeyU');
  await g.until(`s.objects.some((o) => o.kind === 'trap')`);
  await g.photo('lock-trap');
  await g.calm();
  await page.evaluate(`${state}.fighters[1].x = ${state}.objects[0].x`);
  await g.until(`s.objects.some((o) => o.kind === 'trap' && o.fuse > 0) && foe.hp < 1100`);
  await g.photo('lock-trapped');
  await g.calm();
  await g.place(300, 400);
  await g.chord('KeyW', 'KeyI');
  await g.until('me.stealth > 0');
  await g.calm();
  await g.photo('lock-stealth');
  await g.until('me.stealth === 0');
  await g.place(100);
  await g.chord('KeyW', 'KeyU');
  await g.until(`me.move === 'upS' && me.y > 4000 && foe.y > 4000`);
  await g.photo('lock-grapple');
  await g.calm();
  await g.place(200);
  await page.keyboard.press('KeyU', { delay: 40 });
  await g.until('foe.sealed > 0');
  await g.photo('lock-sealed');
  await g.calm();
  await g.place(400, 1200);
  await g.chord('KeyJ', 'KeyK');
  await g.until('me.form === 1');
  await g.photo('lock-form');
  await g.calm();
  await page.evaluate(`window.shots = new Set(); setInterval(() => ${state}.projectiles.forEach((p) => p.owner === 0 && window.shots.add(p.id)), 8)`);
  await page.keyboard.press('KeyU', { delay: 40 });
  await page.waitForFunction('window.shots.size === 3', undefined, { timeout: 8000 });
  await g.photo('lock-blueprints');
  await g.calm();
  await g.place(200);
  await g.chord('KeyD', 'KeyU');
  await g.until(`me.move === 'forwardS' && foe.hp < 1100`);
  await g.photo('lock-tape');
  expect(g.errors).toEqual([]);
});

test('Spin Cat bấm phím thật: kẹp sandwich, phân thân móc, hiện trên đầu, OIIA hai lần, mèo vàng chớp ra sau lưng', async ({ page }) => {
  const g = await enter(page, 3);
  await g.place(130);
  await page.keyboard.press('KeyU', { delay: 40 });
  await g.until(`me.move === 'neutralS' && foe.hp < 1100`);
  await g.chord('KeyW', 'KeyJ'); // trúng là nối được ngay
  await g.until(`s.projectiles.some((p) => p.move === 'launch')`);
  await g.photo('cat-copy');
  await g.calm();
  await g.place(200);
  await g.chord('KeyS', 'KeyJ');
  await g.until(`me.move === 'sweep' && me.y > 4000 && Math.abs(me.x - foe.x) < 3000`);
  await g.photo('cat-drop');
  await g.calm();
  await g.place(60);
  await g.chord('KeyS', 'KeyU');
  await g.until(`me.move === 'downS' && me.actionFrame > 8`);
  await page.keyboard.press('KeyU', { delay: 40 });
  await g.until(`me.move === 'extra'`);
  await g.photo('cat-extra');
  await g.calm();
  await g.place(90, 1200);
  await g.chord('KeyS', 'KeyI');
  await g.until('s.cinematic && s.cinematic.frame > 215');
  await g.photo('cat-super');
  await g.calm();
  await g.place(300, 1200);
  await g.chord('KeyJ', 'KeyK');
  await g.until('me.form === 1');
  await g.calm();
  await g.place(150);
  await g.chord('KeyW', 'KeyU');
  await g.until('me.x > foe.x');
  await g.photo('cat-gold');
  expect(g.errors).toEqual([]);
});

test('Cocky bấm phím thật: túi trùm đầu rồi bay tới đạp, gáy, trứng, phim xe máy; lão gà ném nón, đi xuyên qua, câu cá', async ({ page }) => {
  test.setTimeout(60_000);
  const g = await enter(page, 4);
  await page.evaluate(`${state}.rules.arena = null`); // bài dài: xe giao hàng của sân chạy ngang là hỏng nhịp
  await g.place(200);
  await page.keyboard.down('KeyU'); // giữ U: trúng rồi thì đòn hai tự ra
  await g.until(`me.move === 'extra' && foe.hp < 1100`);
  await page.keyboard.up('KeyU');
  await g.photo('cocky-bag');
  await g.calm();
  await g.place(300, 400);
  await page.keyboard.down('KeyW');
  await page.keyboard.down('KeyI');
  await g.until('me.charge > 40');
  await g.photo('cocky-crow');
  await page.keyboard.up('KeyI');
  await page.keyboard.up('KeyW');
  await g.calm();
  await g.place(100);
  await page.keyboard.press('KeyK', { delay: 40 });
  await g.until('me.y > 6000');
  await page.keyboard.press('KeyU', { delay: 40 });
  await g.until(`s.projectiles.some((p) => p.move === 'airS')`);
  await g.photo('cocky-egg');
  await g.until('s.projectiles.length === 0'); // trứng chưa nổ mà đã kéo đối thủ lại thì trúng luôn vào đầu phim
  await g.calm();
  await g.place(60, 1200);
  await g.chord('KeyS', 'KeyI');
  await g.until('s.cinematic && s.cinematic.frame > 200');
  await g.photo('cocky-super');
  await page.waitForFunction(`!${state}.cinematic`, undefined, { timeout: 15_000 });
  await g.calm();
  await g.place(300, 1200);
  await g.chord('KeyJ', 'KeyK');
  await g.until('me.form === 1');
  await g.calm();
  await g.place(220);
  await page.keyboard.press('KeyU', { delay: 40 });
  await g.until(`s.projectiles.some((p) => p.struck > 0)`);
  await g.photo('cocky-hat');
  await g.calm();
  await g.place(120);
  await g.chord('KeyD', 'KeyU');
  await g.until('me.x > foe.x && foe.hp < 1100');
  await g.photo('cocky-walk');
  await g.calm();
  await g.place(80, 1200);
  await g.chord('KeyS', 'KeyI');
  await g.until('me.form === 1 && s.cinematic && s.cinematic.frame > 300'); // còn là lão gà thì mới là phim câu cá
  await g.photo('cocky-fishing');
  expect(g.errors).toEqual([]);
});

test('giữ phím cũng là dùng chiêu, D D là lướt', async ({ page }) => {
  const g = await enter(page, 3);
  await g.place(60);
  await page.keyboard.down('KeyJ'); // giữ J: chuỗi đánh thường tự chạy tới đòn cuối
  await g.until(`me.move === 'j4'`);
  await page.keyboard.up('KeyJ');
  await g.calm();
  await g.place(60);
  await page.keyboard.down('KeyW');
  await page.keyboard.down('KeyU'); // giữ W + U: phần hai tự ra
  await g.until(`me.move === 'extra2'`);
  await page.keyboard.up('KeyU');
  await page.keyboard.up('KeyW');
  await g.calm();
  await g.place(300);
  const dashed = g.until(`me.action === 'dash'`);
  await page.keyboard.press('KeyD', { delay: 40 });
  await page.waitForTimeout(50);
  await page.keyboard.press('KeyD', { delay: 40 });
  await dashed;
  expect(await page.evaluate(`${state}.fighters[0].stamina`)).toBeLessThan(1000);
  expect(g.errors).toEqual([]);
});

import {expect, test} from '@playwright/test';
import {scene, state, completed, press, tap, action, pointAt} from './valley-flows';

test.use({hasTouch: true, viewport: {width: 1032, height: 1376}, reducedMotion: 'reduce'});

test('过桥送小熊到家后，触屏没有补发点击也能打开暂停和重玩', async ({page}) => {
  test.setTimeout(150000);
  await page.goto('/#/explore/creek?car=pickup');
  await scene(page, 'creek');
  await press(page, 'wheel');
  await state(page, {passes: 1, passing: false});
  await press(page, 'wheel');
  await state(page, {angle: 0});
  await tap(page, 'car');
  await completed(page);
  await press(page, 'bear');
  await state(page, {aboard: true});
  await press(page, 'car');
  await state(page, {returned: true});

  const pause = page.getByRole('button', {name: '暂停', exact: true});
  const rect = (await pause.boundingBox())!;
  const pointer = {
    pointerType: 'touch', pointerId: 11, isPrimary: true, button: 0,
    clientX: rect.x + rect.width / 2, clientY: rect.y + rect.height / 2,
  };
  const dialogue = page.getByRole('dialog');
  await pause.dispatchEvent('pointerdown', pointer);
  await pause.dispatchEvent('pointercancel', pointer);
  await pause.dispatchEvent('pointerup', pointer);
  await expect(dialogue).not.toBeVisible();
  await pause.dispatchEvent('pointerdown', pointer);
  await pause.dispatchEvent('pointerup', {...pointer, clientX: rect.x + rect.width + 16});
  await expect(dialogue).not.toBeVisible();

  // Send only the events that a touch can deliver under load in a WKWebView.
  await pause.dispatchEvent('pointerdown', pointer);
  await pause.dispatchEvent('pointerup', pointer);
  await expect(dialogue.getByRole('button', {name: '重新玩'})).toBeVisible();
  await dialogue.getByRole('button', {name: '继续玩'}).tap();
  await expect(dialogue).not.toBeVisible();
  await pause.press('Enter');
  await dialogue.getByRole('button', {name: '重新玩'}).tap();
  await completed(page, false);
  await scene(page, 'creek');
  await state(page, {returned: false, aboard: false, passes: 0});
});

test('转动镜头和横竖屏切换后能触摸开桥、合桥和推车', async ({page}) => {
  test.setTimeout(150000);
  await page.goto('/#/explore/creek?car=pickup');
  const canvas = await scene(page, 'creek');
  const wheel = action(page, 'wheel');
  const diameter = (await wheel.boundingBox())!.width;
  const touch = async (id: string) => {
    const point = await pointAt(page, id);
    await page.touchscreen.tap(point.x, point.y);
  };
  await page.getByRole('button', {name: '换个角度看'}).tap();
  await expect(canvas).toHaveAttribute('data-view', 'orbit');
  await page.setViewportSize({width: 1376, height: 1032});
  await expect(canvas).toHaveAttribute('data-viewport', '1376x1032');
  await expect(wheel).toHaveCSS('width', diameter + 'px');
  await touch('wheel');
  await state(page, {passes: 1, passing: false});

  await page.setViewportSize({width: 1032, height: 1376});
  await expect(canvas).toHaveAttribute('data-viewport', '1032x1376');
  await page.getByRole('button', {name: '还原游戏视角'}).tap();
  await expect(canvas).toHaveAttribute('data-view', 'play');
  await expect(wheel).toHaveCSS('height', diameter + 'px');
  await touch('wheel');
  await state(page, {angle: 0});
  await touch('car');
  await completed(page);
});

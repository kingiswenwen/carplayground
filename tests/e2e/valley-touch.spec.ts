import {expect, test} from '@playwright/test';
import {paintColor} from '../../src/domain/showroom-paint';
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

test('升级后保留旧车的自选漆色，等待新展车时也使用新车身', async ({page}) => {
  test.setTimeout(120000);
  await page.addInitScript((coat) => {
    const key = 'cartown-valley-v1/';
    localStorage.setItem(key + 'trip', JSON.stringify({model: 'CAR230'}));
    localStorage.setItem(key + 'coat/CAR230', JSON.stringify(coat));
    localStorage.setItem(key + 'badge/v1/CAR230', JSON.stringify({
      tag: '#f08b2c/gloss', model: 'previous-mesh', image: 'data:image/webp;base64,UklGRjIAAAA=',
    }));
  }, {...paintColor('#f08b2c'), finish: 'gloss'});

  let release!: () => void;
  const loading = new Promise<void>((resolve) => { release = resolve; });
  await page.route(/\/models\/car230\.glb[^/?]*(?:\?|$)/, async (route) => {
    await loading;
    await route.continue();
  });
  try {
    await page.goto('/#/explore');
    const welcome = await scene(page, 'welcome');
    await expect(welcome).toHaveAttribute('data-model', 'CAR230');
    await page.evaluate(() => {
      const observer = new MutationObserver(() => {
        const car = document.querySelector<HTMLCanvasElement>('.vehicle-webgl[data-ready=true]');
        if (!car) return;
        observer.disconnect();
        document.documentElement.dataset.firstPaint = car.dataset.paint;
      });
      observer.observe(document.body, {subtree: true, attributes: true, attributeFilter: ['data-ready']});
    });
    await page.getByRole('button', {name: '挑一辆车', exact: true}).tap();
    const poster = page.locator('.vehicle-poster[data-model=CAR230]');
    await expect(poster).toHaveAttribute('src', /^data:image[/](webp|png);base64,/);
    const inspect = async (element: HTMLElement | SVGElement) => {
      const image = element as HTMLImageElement;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 140;
      canvas.height = 84;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(image, 0, 0, 140, 84);
      const data = ctx.getImageData(0, 0, 140, 84).data;
      let orange = 0;
      for (let i = 0; i < data.length; i += 4) {
        const [r, g, b, a] = data.subarray(i, i + 4);
        if (a > 150 && r > g + 26 && g > b + 19) orange++;
      }
      return {orange, corner: data[3], width: image.naturalWidth};
    };
    const large = await poster.evaluate(inspect);
    expect(large.corner).toBe(0);
    expect(large.orange).toBeGreaterThan(450);
    expect(large.width).toBeGreaterThanOrEqual(720);
    const badge = await page.locator('.roller[data-step="0"] img').evaluate(inspect);
    expect(badge.orange).toBeGreaterThan(450);
    expect(badge.width).toBeLessThan(large.width);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cartown-valley-v1/badge/v1/CAR230')!).image.length))
      .toBeLessThanOrEqual(16128);
    release();
    await expect(page.locator('html')).toHaveAttribute('data-first-paint', '#f08b2c', {timeout: 60000});
    await expect(page.locator('.vehicle-webgl[data-ready=true]')).toHaveAttribute('data-car', 'CAR230');
  } finally {
    release();
  }
});

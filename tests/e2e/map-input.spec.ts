import {expect, test} from '@playwright/test';

test.use({reducedMotion: 'reduce'});

for (const touch of [false, true]) {
  test.describe(touch ? '触屏' : '鼠标', () => {
    test.use({hasTouch: touch, viewport: touch ? {width: 402, height: 874} : {width: 1440, height: 900}});
    test('地图岛屿和名牌命中对应按钮，点击洗车只进入一次', async ({page}) => {
      test.setTimeout(240000);
      const models: string[] = [];
      page.on('request', request => {
        const file = new URL(request.url()).pathname.split('/').pop()!;
        if (/\.glb/.test(file)) models.push(file);
      });
      await page.goto('/#/explore/atlas?car=CAR201');
      const map = page.locator('.valley[data-valley=atlas][data-ready=true]');
      await expect(map).toBeVisible({timeout: 75000});
      expect(models.some(file => file.startsWith('island-cars-'))).toBe(true);
      expect(models.filter(file => /^(pickup|transit)-/.test(file))).toEqual([]);
      const markers = map.locator('.valley-access button[data-caption]');
      await expect(markers).toHaveCount(12);
      for (const size of touch ? [[402,874],[874,402],[820,1180],[320,568]] : [[1440,900]]) {
        const [width,height] = size;
        await page.setViewportSize({width,height});
        await expect(map.locator('canvas')).toHaveAttribute('data-viewport', width+'x'+height,{timeout:30000});
        const misses = await markers.evaluateAll(buttons => {
          const errors: string[] = [];
          for (const button of buttons) {
            for (const el of [button, button.querySelector('.entry-label')!]) {
              const rect = el.getBoundingClientRect();
              if (el === button && Math.min(rect.width, rect.height) < 48) errors.push('small: '+el.textContent);
              for (const [dx,dy] of [[.5,.5],[.2,.5],[.8,.5],[.5,.2],[.5,.8]]) {
                const hit = document.elementFromPoint(rect.left+rect.width*dx, rect.top+rect.height*dy);
                if (!button.contains(hit)) errors.push(el.textContent+' / '+dx+','+dy+' → '+hit?.tagName);
              }
            }
          }
          return errors;
        });
        expect(misses).toEqual([]);
      }
      const wash = map.locator('[data-action="visit-H03"]');
      const previous = await page.evaluate(() => history.length);
      if (touch) await wash.locator('.entry-label').tap();
      else await wash.click({position: {x: 48, y: 55}});
      await expect(page.locator('.valley[data-valley=H03][data-ready=true]')).toBeVisible({timeout:75000});
      await expect(page.locator('canvas.valley-play')).toHaveAttribute('data-model','CAR201');
      expect(await page.evaluate(() => history.length)).toBe(previous+1);
      await page.goBack();
      await expect(map).toBeVisible({timeout:75000});
      await expect(markers).toHaveCount(12);
      await map.locator('[data-action="visit-books"]').click();
      await expect(page.locator('[data-action="visit-ST01"]')).toBeVisible({timeout:75000});
    });
  });
}

test('路口按住车身推车时位置随指针改变，松开后仍能点地图牌', async ({page}) => {
  test.setTimeout(150000);
  await page.setViewportSize({width: 402, height: 874});
  await page.goto('/#/explore/fork');
  const canvas = page.locator('.valley[data-ready=true] canvas.valley-play');
  await expect(canvas).toBeVisible({timeout:75000});
  const driver = page.locator('[data-action="driver"]');
  const box = (await driver.boundingBox())!;
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const position = () => canvas.evaluate(el => JSON.parse(el.dataset.sceneState!).z as number);
  const start = await position();
  await page.mouse.move(x,y);
  await page.mouse.down();
  try {
    await expect(canvas).toHaveAttribute('data-holding','driver');
    await page.mouse.move(x-14,y-23);
    await expect.poll(position,{timeout:30000}).toBeLessThan(start-0.1);
  } finally {
    await page.mouse.up();
  }
  await expect(canvas).not.toHaveAttribute('data-holding','driver');
  const sign = (await page.locator('[data-action="map"]').boundingBox())!;
  await page.mouse.click(sign.x+sign.width/2,sign.y+sign.height/2);
  await expect(page.locator('.valley[data-valley=atlas][data-ready=true]')).toBeVisible({timeout:60000});
});

test('路口无需聚焦车身，方向键可前进、倒车和开到溪边', async ({page}) => {
  test.setTimeout(150000);
  await page.goto('/#/explore/fork?car=pickup');
  const car = page.locator('.valley[data-ready=true] canvas[data-place=fork]');
  await expect(car).toBeVisible({timeout:60000});
  // Read the live canvas directly. Re-resolving a locator for every
  // sample can queue behind several complete software renders.
  const z = () => page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('canvas[data-place=fork]');
    return JSON.parse(canvas!.dataset.sceneState!).z as number;
  });
  const start = await z();
  await page.keyboard.press('ArrowUp');
  await expect.poll(z, {timeout:30000}).toBeLessThan(start - 1);
  await page.keyboard.press('ArrowDown');
  await expect.poll(z, {timeout:30000}).toBeGreaterThan(start);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.valley[data-ready=true] canvas[data-place=creek]')).toBeVisible({timeout:60000});
});

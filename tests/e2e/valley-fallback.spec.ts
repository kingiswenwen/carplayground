import {expect, test} from '@playwright/test';

test('选用兼容模式后能继续进站，重新从常规地址进入仍会尝试三维', async ({page}) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    Reflect.set(
      HTMLCanvasElement.prototype,
      'getContext',
      function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        return type.startsWith('webgl') ? null : Reflect.apply(get, this, [type, ...args]);
      },
    );
  });
  await page.goto('/#/explore');
  const fallback = page.getByRole('button', {name: '使用兼容模式', exact: true});
  await expect(fallback).toBeVisible({timeout: 20000});
  await fallback.click();
  await page.getByRole('link', {name: '停车广场', exact: true}).click();
  await page.getByRole('link', {name: '小车换个家', exact: true}).click();
  await expect(page.locator('.motor-room')).toHaveAttribute('data-toy', 'M01');
  await expect(fallback).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.motor-room')).toHaveAttribute('data-toy', 'M01');
  for (const label of ['星星','叶子']) {
    await page.getByLabel('送' + label + '车回家').click();
    await page.getByLabel(label + '车棚').click();
  }
  await expect(page.locator('.motor-room')).toHaveAttribute('data-complete','true');
  await page.goto('/#/explore');
  await expect(fallback).toBeVisible({timeout: 20000});
});

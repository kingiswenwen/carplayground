import {expect, test, type Page} from '@playwright/test';
import {localRows} from './storage-helpers';
import {solveMission} from './workshop-helpers';

async function failWrites(page: Page, store: string) {
  await page.addInitScript(name => {
    Reflect.set(window, '__blockedStore', name);
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args: Parameters<typeof put>) {
      if (this.name === Reflect.get(window, '__blockedStore')) throw new DOMException('Simulated quota', 'QuotaExceededError');
      return put.apply(this, args);
    };
  }, store);
}

test('初次建档失败可恢复，下一站保留同一辆车和上一站结果 @smoke', async ({page}) => {
  await failWrites(page, 'sessions');
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/#/play/A01?car=CAR03');
  await solveMission(page, 'A01');
  const retry = page.getByRole('button', {name: '重试保存记录', exact: true});
  await expect(retry).toBeVisible();
  await page.reload();
  await expect(page.locator('.workshop-finish')).toBeVisible();
  await expect(retry).toBeVisible();
  await page.evaluate(() => Reflect.deleteProperty(window, '__blockedStore'));
  await retry.click();
  await expect.poll(async () => (await localRows(page, 'sessions')).filter(row => row.activityId === 'A01' && row.state === 'participated')).toHaveLength(1);
  const next = page.locator('.workshop-finish a').first();
  await next.click();
  await expect(page).toHaveURL(/car=CAR03/);
  await expect.poll(async () => (await localRows(page, 'sessions')).filter(row => row.activityId === 'A01' && row.state === 'participated')).toHaveLength(1);
});

test('家长观察写入失败保留文字，保存后可以继续原题 @smoke', async ({page}) => {
  await failWrites(page, 'observations');
  await page.goto('/#/play/C01');
  await page.getByText('家长观察', {exact: true}).click();
  const input = page.getByRole('textbox', {name: '记录孩子刚才的想法'});
  await input.fill('转弯时需要多一点地方');
  const save = page.getByRole('button', {name: '保存观察', exact: true});
  await save.click();
  await expect(page.getByText('没能保存。可以重试。')).toBeVisible();
  await expect(input).toHaveValue('转弯时需要多一点地方');
  await expect(page.locator('.workshop-finish')).toHaveCount(0);
  await page.evaluate(() => Reflect.deleteProperty(window, '__blockedStore'));
  await save.click();
  await expect.poll(async () => (await localRows(page, 'observations'))[0]?.text).toBe('转弯时需要多一点地方');
});

test('作品写入失败、重试、打开车库并导出原来的海报 @smoke', async ({page}) => {
  await failWrites(page, 'creations');
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/#/play/A01?car=CAR03');
  await solveMission(page, 'A01');
  const caption = page.getByRole('textbox', {name: '海报名称（可留空）'});
  await caption.fill('转弯的海报');
  await page.getByRole('button', {name: '保存海报', exact: true}).click();
  const retry = page.getByRole('button', {name: '重试保存', exact: true});
  await expect(retry).toBeVisible();
  await expect(caption).toHaveValue('转弯的海报');
  await page.evaluate(() => Reflect.deleteProperty(window, '__blockedStore'));
  await retry.click();
  await expect(page.getByRole('button', {name: '已存到车库', exact: true})).toBeDisabled();
  await page.reload();
  await expect(caption).toHaveValue('转弯的海报');
  await expect(page.getByRole('button', {name: '已存到车库', exact: true})).toBeDisabled();
  expect((await localRows(page, 'creations')).filter(row => row.caption === '转弯的海报')).toHaveLength(1);
  await page.goto('/#/garage');
  await expect(page.locator('.creation-card')).toContainText('转弯的海报');
  const download = page.waitForEvent('download');
  await page.getByRole('button', {name: '下载图片', exact: true}).click();
  expect((await download).suggestedFilename()).toMatch(/carplayground-poster.*[.]png/);
});

test('儿童从故事完成试玩回到下一幕，刷新后继续故事 @smoke', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/#/stories/ST01?step=0&origin=studio');
  await page.getByRole('link', {name: /一起玩/}).click();
  const id = await page.locator('.town-workshop').getAttribute('data-mission');
  await solveMission(page, id!);
  const next = page.getByRole('link', {name: '继续故事', exact: true});
  await expect(next).toHaveAttribute('href', /step=1&origin=studio/);
  await next.click();
  await expect(page.locator('.picture-story')).toHaveAttribute('data-frame', '1');
  await page.reload();
  await expect(page.locator('.picture-story')).toHaveAttribute('data-frame', '1');
  await expect(page.getByRole('link', {name: '回到故事画室', exact: true})).toBeVisible();
});

test('转动设备保留停靠和草稿，回到竖屏可以撤回 @smoke', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('/#/play/dispatch');
  const scene = page.locator('.town-workshop');
  await expect(scene).toHaveAttribute('data-mission', 'D01');
  const vehicle = page.locator('[data-unit=car]');
  const initial = await vehicle.getAttribute('data-stop');
  const site = page.locator('.workshop-stop').filter({hasText:'出发点'}).first();
  const destinations = page.locator('.workshop-stop');
  for (const item of await destinations.all()) {
    if (await item.getAttribute('aria-label') !== await site.getAttribute('aria-label')) {
      await item.click();
      if (await vehicle.getAttribute('data-stop') !== initial) break;
      const route = page.locator('[data-route]').first();
      if (await route.count()) await route.click();
      if (await vehicle.getAttribute('data-stop') !== initial) break;
    }
  }
  await expect(vehicle).not.toHaveAttribute('data-stop', initial!);
  const stopped = await vehicle.getAttribute('data-stop');
  for (const viewport of [{width:844,height:390},{width:390,height:844}]) {
    await page.setViewportSize(viewport);
    await expect(vehicle).toHaveAttribute('data-stop', stopped!);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
  }
  await page.reload();
  await expect(vehicle).toHaveAttribute('data-stop', stopped!);
  await page.getByRole('button', {name: '撤回一步', exact: true}).click();
  await expect(vehicle).toHaveAttribute('data-stop', initial!);
});

test.describe('手机拖动', () => {
  test.use({viewport: {width: 320, height: 760}, hasTouch: true, reducedMotion: 'reduce'});

  test('真实触控拖车跟手，取消后停在原处，再拖可以继续 @smoke', async ({page, browserName}) => {
    test.skip(browserName !== 'chromium', 'Uses Chromium native touch events');
    await page.goto('/#/play/M01');
    const board = page.locator('.workshop-board');
    const vehicle = board.locator('[data-unit=car]');
    const car = await vehicle.getByRole('button').boundingBox();
    const field = await board.boundingBox();
    if (!car || !field) throw new Error('车和棋盘需要可见');
    const start = {x: car.x + car.width / 2, y: car.y + car.height / 2};
    const destination = {x: field.x + field.width / 2, y: field.y + field.height / 2};
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchCancel' | 'touchEnd', point?: {x: number; y: number}) =>
      cdp.send('Input.dispatchTouchEvent', {type, touchPoints: point ? [{...point, id: 1}] : []});
    const initial = await vehicle.evaluate(element => element.getAttribute('style'));
    try {
      await touch('touchStart', start);
      await touch('touchMove', destination);
      await expect(vehicle).not.toHaveAttribute('style', initial!);
      await touch('touchCancel');
      await expect(vehicle).toHaveAttribute('style', initial!);
      await expect(vehicle).toHaveAttribute('data-stop','start');
      await touch('touchStart', start);
      await touch('touchMove', destination);
      await touch('touchEnd');
      await expect(vehicle).toHaveAttribute('data-stop','center');
      await page.getByRole('button', {name: '撤回一步', exact: true}).click();
      await expect(vehicle).toHaveAttribute('data-stop','start');
    } finally {
      await cdp.detach();
    }
  });
});

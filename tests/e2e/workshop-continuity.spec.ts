import {expect, test, type Page} from '@playwright/test';
import {localRows} from './storage-helpers';
import {finishToy, toyButton} from './workshop-helpers';
import {getStoryBook, getStoryChoice} from '../../src/domain/story-books';
import type {Mark} from '../../src/services/storage';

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
  await page.goto('/?classic=1#/play/A01?car=CAR03');
  await finishToy(page, 'A01');
  const retry = page.getByRole('button', {name: '重试保存本次记录', exact: true});
  await expect(retry).toBeVisible();
  await page.reload();
  await expect(page.locator('.motor-room')).toHaveAttribute('data-toy', 'A01');
  await expect(retry).toBeVisible();
  await page.evaluate(() => Reflect.deleteProperty(window, '__blockedStore'));
  await retry.click();
  await expect.poll(async () => (await localRows(page, 'sessions')).filter(row => row.activityId === 'A01' && row.state === 'participated')).toHaveLength(1);
  // Reload starts a fresh toy while the previous completed record stays queued.
  const [prior] = await localRows(page, 'sessions');
  await finishToy(page, 'A01');
  const next = page.locator('.motor-exits a.primary').first();
  await expect(next).toContainText('下一站 · 彩色轮印画');
  await next.click();
  await expect(page).toHaveURL(/play\/A02\?car=CAR03/);
  await expect(page.locator('.motor-room')).toHaveAttribute('data-toy', 'A02');
  await expect.poll(async () => (await localRows(page, 'sessions')).filter(row => row.activityId === 'A01' && row.state === 'participated')).toHaveLength(2);
  expect(await localRows(page, 'sessions')).toContainEqual(prior);
});

test('家长观察写入失败保留文字，保存后可以继续原题 @smoke', async ({page}) => {
  await failWrites(page, 'observations');
  await page.goto('/?classic=1#/play/C01');
  await page.getByText('家长陪玩笔记', {exact: true}).click();
  const input = page.getByRole('textbox', {name: '记下孩子的发现'});
  await input.fill('转弯时需要多一点地方');
  const save = page.getByRole('button', {name: '保存', exact: true});
  await save.click();
  await expect(page.getByText('未保存，请重试。')).toBeVisible();
  await expect(input).toHaveValue('转弯时需要多一点地方');
  await expect(page.locator('.motor-room[data-complete=true]')).toHaveCount(0);
  await page.evaluate(() => Reflect.deleteProperty(window, '__blockedStore'));
  await save.click();
  await expect.poll(async () => (await localRows(page, 'observations'))[0]?.text).toBe('转弯时需要多一点地方');
});

test('作品写入失败、重试、打开车库并导出原来的海报 @smoke', async ({page}) => {
  await failWrites(page, 'creations');
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/?classic=1#/play/A01?car=CAR03');
  await toyButton(page,'在纸上印图案').click();
  await toyButton(page,'拍照存进车库').click();
  const retry = toyButton(page, '重试保存作品');
  await expect(retry).toBeVisible();
  await page.evaluate(() => Reflect.deleteProperty(window, '__blockedStore'));
  await retry.click();
  await page.getByRole('link',{name:/已存到车库/}).click();
  await expect(page.locator('.creation-card')).toContainText('咔嚓小车照');
  await page.reload();
  await expect(page.locator('.creation-card')).toHaveCount(1);
  const [saved] = await localRows(page,'creations');
  expect(saved.carId).toBe('CAR03');
  expect(saved.marks).toHaveLength(1);
  const download = page.waitForEvent('download');
  await page.getByRole('button', {name: '下载图片', exact: true}).click();
  expect((await download).suggestedFilename()).toMatch(/carplayground-poster.*[.]png/);
});

test('儿童从故事完成试玩回到下一幕，刷新后继续故事 @smoke', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/?classic=1#/stories/ST01?step=1&origin=studio');
  await page.getByRole('link', {name: '跟着红飘带', exact: true}).click();
  const book = getStoryBook('ST01')!;
  const choice = getStoryChoice(book, 'ribbon')!;
  await finishToy(page,'T03');
  const next = page.getByRole('link', {name: '继续故事', exact: true});
  await expect(next).toHaveAttribute('href', /step=3&origin=studio/);
  await next.click();
  await expect(page.locator('.picture-story')).toHaveAttribute('data-frame', '3');
  await expect(page.locator('.storybook-narrative')).toHaveText(choice.ending);
  await page.reload();
  await expect(page.locator('.picture-story')).toHaveAttribute('data-frame', '3');
  await expect(page.locator('.storybook-narrative')).toHaveText(choice.ending);
  await expect(page.getByRole('link', {name: '回到故事画室', exact: true})).toBeVisible();
});

test('转动设备保留停靠位置，鸭子过街后再推车 @smoke', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:320,height:720});
  await page.goto('/?classic=1#/play/dispatch');
  const car = toyButton(page,'推小车过路口');
  await car.click();
  for (const viewport of [{width:720,height:320},{width:320,height:720}]) {
    await page.setViewportSize(viewport);
    await expect(car).toHaveAttribute('transform',/translate\(185 /);
    await expect(page.locator('.motor-room')).toHaveAttribute('data-complete','false');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
  }
  await finishToy(page,'D01');
  await page.locator('.motor-exits a.primary').click();
  await expect(page.locator('.motor-room')).toHaveAttribute('data-toy','D02');
});

test('两个轮胎都装好才能试跑，重玩可以换顺序 @smoke', async ({page}) => {
  await page.goto('/?classic=1#/play/T04?car=CAR03');
  const run = toyButton(page,'让小车试跑');
  await toyButton(page,'装上第1个轮胎').click();
  await expect(run).toHaveCount(0);
  await toyButton(page,'装上第2个轮胎').click();
  await run.click();
  await toyButton(page,'再玩一次').click();
  await finishToy(page,'T04');
});

test('轮印画室保留离开前的手绘曲线，再保存只更新同一张画', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/?classic=1#/play/A02?car=CAR03');
  const track = page.locator('.motor-stage');
  const paper = await track.boundingBox();
  if (!paper) throw new Error('画纸需要可见');
  await page.mouse.move(paper.x + paper.width * .2, paper.y + paper.height * .4);
  await page.mouse.down();
  await page.mouse.move(paper.x + paper.width * .38, paper.y + paper.height * .29, {steps: 6});
  await page.mouse.move(paper.x + paper.width * .72, paper.y + paper.height * .64, {steps: 8});
  await page.mouse.up();
  await expect(page.locator('.motor-room[data-complete=true]')).toBeVisible();
  await toyButton(page,'再玩一次').click();
  await expect(page.getByRole('dialog',{name:'这张画还没拍照'})).toBeVisible();
  await toyButton(page,'回到画纸').click();
  await toyButton(page,'拍照存进车库').click();
  const saved = page.getByRole('link',{name:/已存到车库/});
  await expect(saved).toBeVisible();
  const [drawing] = await localRows(page, 'creations');
  const marks = drawing.marks as Mark[];
  expect(marks.length).toBeGreaterThan(8);
  expect(marks.some(mark => mark.x > .32 && mark.x < .48 && mark.y < .36)).toBe(true);
  expect(marks.at(-1)?.y).toBeGreaterThan(.58);
  await toyButton(page,'推车画轮印').click();
  await expect(saved).toHaveCount(0);
  await toyButton(page,'拍照存进车库').click();
  await expect(saved).toBeVisible();
  await page.reload();
  const rows = await localRows(page,'creations');
  expect(rows).toHaveLength(1);
  expect(rows[0].id).toBe(drawing.id);
  expect((rows[0].marks as Mark[]).length).toBeGreaterThan(marks.length);
});

test.describe('手机拖动', () => {
  test.use({viewport: {width: 320, height: 760}, hasTouch: true, reducedMotion: 'reduce'});

  test('真实触控拖车跟手，取消后停在原处，再拖可以继续 @smoke', async ({page, browserName}) => {
    test.skip(browserName !== 'chromium', 'Uses Chromium native touch events');
    await page.goto('/?classic=1#/play/M01');
    const board = page.locator('.motor-stage');
    const vehicle = toyButton(page,'送星星车回家').locator('..');
    const car = await vehicle.locator('.toy-focus').boundingBox();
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

      await touch('touchStart', start);
      await touch('touchMove', destination);
      await touch('touchEnd');
      await expect(vehicle).not.toHaveAttribute('style', initial!);
      await toyButton(page,'星星车棚').click();
      await expect(toyButton(page,'送星星车回家')).toHaveCount(0);
    } finally {
      await cdp.detach();
    }
  });
});

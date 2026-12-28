import {expect, test} from '@playwright/test';
import {tickets, toyHref, type ToyId} from '../../src/game/playroom/shelf';
import {bridgeJourney} from './valley-flows';
import {finishToy} from './workshop-helpers';

test('默认三维开合桥放船、短推自动过桥到洗车房并重玩 @smoke', async ({page}) => {
  test.setTimeout(300000);
  await page.setViewportSize({width:640,height:390});
  await page.emulateMedia({reducedMotion:'reduce'});
  await bridgeJourney(page);
});

for (const id of Object.keys(tickets) as ToyId[]) {
  test(`兼容版 ${id} ${tickets[id].title} 直接操作和再玩一次 @smoke`, async ({page}) => {
    await page.setViewportSize({width: 320, height: 720});
    await page.emulateMedia({reducedMotion: 'reduce', colorScheme: 'light'});
    await page.goto('/?classic=1'+toyHref(id,'CAR01'));
    const scene = page.locator('.motor-room');
    await expect(scene).toHaveAttribute('data-station', tickets[id].station);
    for (const colorScheme of ['light','dark'] as const) {
      if (colorScheme === 'dark') {
        await page.getByRole('button', {name: '再玩一次', exact: true}).click();
        await page.emulateMedia({colorScheme});
      }
      await expect(scene).toHaveAttribute('data-complete','false');
      await expect(page.locator('.motor-stage')).toBeInViewport({ratio:.95});
      await finishToy(page,id);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    }
  });
}
test('切回前台仍记录完成，并保留先前的一个试验停点', async ({page}) => {
  await page.goto('/?classic=1#/play/P01');
  await page.getByRole('button', {name: '拉小车，松手起跳', exact: true}).click();
  await page.evaluate(async () => {
    let hidden = true;
    Object.defineProperty(document, 'hidden', {get: () => hidden, configurable: true});
    document.dispatchEvent(new Event('visibilitychange'));
    await new Promise(resolve => setTimeout(resolve, 40));
    hidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.getByRole('button', {name: '换成光滑路面', exact: true}).click();
  await page.getByRole('button', {name: '拉小车，松手起跳', exact: true}).click();
  await expect(page.locator('.motor-room[data-complete="true"]')).toBeVisible();
  await expect.poll(() => page.evaluate(() => new Promise(resolve => {
    const req = indexedDB.open('carplayground-local-v1');
    req.onsuccess = () => {
      const read = req.result.transaction('sessions').objectStore('sessions').getAll();
      read.onsuccess = () => resolve(read.result.find(row => row.activityId === 'P01')?.state);
    };
  }))).toBe('participated');
});

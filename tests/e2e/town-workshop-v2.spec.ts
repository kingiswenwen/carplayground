import {expect, test} from '@playwright/test';
import {missions} from '../../src/game/v2/missions';
import {applyCommand, startScenario} from '../../src/game/v2/rules';
import {findSolution} from '../town-workshop-solver';

import {playCommand} from './workshop-helpers';

for (const mission of missions) {
  test(`${mission.id} ${mission.name} 两个题面可通过实际操作完成 @smoke`, async ({page}) => {
    await page.setViewportSize({width: 320, height: 760});
    await page.emulateMedia({reducedMotion: 'reduce', colorScheme: mission.family === 'science' ? 'dark' : 'light'});
    await page.goto(`/#/play/${mission.id}`);
    const scene = page.locator('.town-workshop');
    await expect(scene).toHaveAttribute('data-mission', mission.id);
    for (const scenario of mission.scenarios) {
      const solution = findSolution(scenario)!;
      await expect(scene).toHaveAttribute('data-variant', scenario.id);
      let state = startScenario(scenario);
      for (const command of solution.commands) {
        await playCommand(page, scenario, state, command);
        state = applyCommand(scenario, state, command).state;
      }
      await expect(page.locator('.workshop-finish')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      if (scenario.id === 'base') await page.getByRole('button', {name: '换个题面', exact: true}).click();
    }
  });
}

test('切回前台仍记录完成，并保留先前的一个试验停点', async ({page}) => {
  await page.goto('/#/play/P01');
  await page.getByRole('button', {name: '放开小车', exact: true}).click();
  await page.evaluate(async () => {
    let hidden = true;
    Object.defineProperty(document, 'hidden', {get: () => hidden, configurable: true});
    document.dispatchEvent(new Event('visibilitychange'));
    await new Promise(resolve => setTimeout(resolve, 40));
    hidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.getByRole('button', {name: '粗糙路面', exact: true}).click();
  await page.getByRole('button', {name: '放开小车', exact: true}).click();
  await expect(page.locator('.workshop-finish')).toBeVisible();
  await expect.poll(() => page.evaluate(() => new Promise(resolve => {
    const req = indexedDB.open('carplayground-local-v1');
    req.onsuccess = () => {
      const read = req.result.transaction('sessions').objectStore('sessions').getAll();
      read.onsuccess = () => resolve(read.result.find(row => row.activityId === 'P01')?.state);
    };
  }))).toBe('participated');
});

import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {chromium, expect} from '@playwright/test';
import {verifyPackage} from './release-lib.mjs';

const [directory, address, output] = process.argv.slice(2);
if (!directory || !address || !output) throw Error('Usage: node scripts/audit-runtime.mjs <release-directory> <preview-origin> <new-report.json>');
const manifest = await verifyPackage(directory);
const origin = new URL(address).origin;
const browser = await chromium.launch();
const results = [];
try {
  assert(!manifest.files.some(file => /\/(?:TouchPlay|TouchWorld|ParkingDispatch|phaser)[^/]*\.js$/i.test(file.path)));
  for (const [width, height] of [[320, 760], [390, 844], [1440, 1000]]) {
    const page = await browser.newPage({viewport:{width,height}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const session = await page.context().newCDPSession(page);
    await session.send('Performance.enable');
    await page.goto(origin + '/#/play/M01');
    const board = page.locator('.workshop-board');
    const car = board.locator('[data-unit=car]');
    const stop = page.getByRole('button', {name:'会车路口', exact:true});
    await expect(car).toHaveAttribute('data-stop','start');
    assert.equal(await page.locator('html').getAttribute('data-app-release-id'), manifest.appReleaseId);
    await stop.click();
    await expect(board).toHaveAttribute('aria-busy','true');
    await page.keyboard.press('Escape');
    await expect(board).toHaveAttribute('aria-busy','false');
    await expect(car).toHaveAttribute('data-stop','start');
    await expect(page.getByRole('status')).toContainText('已停止试跑');

    const metrics = async () => Object.fromEntries((await session.send('Performance.getMetrics')).metrics.map(({name,value}) => [name,value]));
    await stop.click();
    const before = await metrics();
    const intervals = await board.evaluate(async element => {
      const gaps = [];
      let prior;
      while (element.getAttribute('aria-busy') === 'true') {
        const stamp = await new Promise(requestAnimationFrame);
        if (prior !== undefined) gaps.push(stamp - prior);
        prior = stamp;
      }
      return gaps;
    });
    const after = await metrics();
    await expect(car).toHaveAttribute('data-stop','center');
    await page.getByRole('button',{name:'撤回一步',exact:true}).click();
    await expect(car).toHaveAttribute('data-stop','start');

    await page.emulateMedia({reducedMotion:'reduce',colorScheme:'dark'});
    await stop.click();
    await expect(car).toHaveAttribute('data-stop','center');
    assert.equal(await car.evaluate(actor => actor.getAnimations().length),0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true);
    await page.getByRole('link',{name:'汽车小镇首页',exact:true}).click();
    await expect(board).toHaveCount(0);
    assert.deepEqual(errors,[]);
    const ordered = [...intervals].sort((a,b) => a-b);
    results.push({width,height,frames:ordered.length,medianFrameMs:ordered[Math.floor(ordered.length/2)] ?? null,
      worstFrameMs:ordered.at(-1) ?? null, layoutUpdates: after.LayoutCount - before.LayoutCount,
      escapeStoppedWithoutMoving:true, undoRestoredStop:true, reducedMotionNoVehicleAnimation:true});
    await page.close();
  }
  const report = {appReleaseId:manifest.appReleaseId, browser:browser.version(), measuredAt:new Date().toISOString(),
    environment:'Local Chromium using software rendering and CSS viewport sizing', results};
  await fs.writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify(report,null,2));
} finally { await browser.close(); }

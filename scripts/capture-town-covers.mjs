// Capture the current playable boards against a local build.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {chromium} from '@playwright/test';

const baseURL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:5173';
const content = JSON.parse(await fs.readFile('content/r3.json', 'utf8'));
const viewport = {width: 1280, height: 1000};
const browser = await chromium.launch({executablePath: process.env.CARPLAYGROUND_COVER_CHROMIUM});
const page = await browser.newPage({viewport, colorScheme: 'light', reducedMotion: 'reduce'});
const records = [];
const covers = [];

try {
  for (const activity of content.activities) {
    await page.goto(`${baseURL}/#/play/${activity.id}?car=CAR01`);
    const workshop = page.locator(`.town-workshop[data-mission="${activity.id}"]`);
    const board = workshop.locator('.workshop-board');
    await board.waitFor();
    const title = await workshop.getByRole('heading', {level: 1}).innerText();
    const prompt = await workshop.locator('.workshop-header p').innerText();
    await board.locator('img').evaluateAll(images =>
      Promise.all(images.map(image => image.decode().catch(() => {}))));
    const gestures = [];
    if (['P01', 'S01', 'S02'].includes(activity.id)) {
      await workshop.getByRole('button', {name: activity.id === 'S02' ? '打开车灯试一试' : '放开小车', exact: true}).click();
      gestures.push({action: 'real pointer tap', control: 'experiment'});
    }
    if (activity.id === 'T02') {
      await workshop.getByRole('button', {name: '四格桥板', exact: true}).click();
      await workshop.getByRole('button', {name: '加中撑', exact: true}).click();
      gestures.push({action: 'real pointer tap', control: 'bridge supports'});
    }
    if (activity.id === 'A02') {
      await board.getByRole('button', {name: '上方画纸', exact: true}).click();
      gestures.push({action: 'real pointer tap', control: 'draw tracks'});
    }
    await page.evaluate(() => document.fonts.ready);
    const pixels = await board.screenshot({animations: 'disabled'});
    const file = `media/town/activity-${activity.id}.webp`;
    const output = await sharp(pixels).resize(720, 490, {fit: 'contain', background: '#d5dfb6'}).webp({quality: 86}).toBuffer();
    covers.push({file, output});
    const sha256 = createHash('sha256').update(output).digest('hex');
    const asset = {
      id: `town-activity-${activity.id}`, kind: 'image', path: file, sha256, status: 'approved', width: 720, height: 490,
      source: 'Origin: the playable town workshop board; scripts/capture-town-covers.mjs; content/town-cover-renders.json',
    };
    const prior = content.assets.findIndex(item => item.id === asset.id);
    if (prior >= 0) content.assets[prior] = asset;
    else content.assets.push(asset);
    Object.assign(activity, {
      title, subtitle: prompt, instruction: prompt, goal: prompt,
      hint: '先看看小车、目的地和刚才停下的地方。一处一处改，再试一遍。',
      extension: '重玩时换一个题面，对比车辆、路线或摆放变化带来的结果。',
    });
    records.push({
      activityId: activity.id, path: file, sha256, carId: 'CAR01', presentation: 'flat', captureProfile: 'workshop v2',
      gestures, goal: activity.goal, mode: activity.mode, source: 'Original town workshop rules and vehicle artwork',
      viewport, captureScript: 'scripts/capture-town-covers.mjs',
    });
    console.log(activity.id, title);
  }
  await Promise.all(covers.map(({file, output}) => fs.writeFile(`public/${file}`, output)));
  await fs.writeFile('content/r3.json', JSON.stringify(content, null, 2) + '\n');
  await fs.writeFile('content/town-cover-renders.json', JSON.stringify(records, null, 2) + '\n');
} finally {
  await browser.close();
}

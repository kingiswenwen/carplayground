import {test,expect} from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs/promises';
import {createServer} from 'node:http';
import type {AddressInfo} from 'node:net';
import {finishToy} from './workshop-helpers';

test('图标失效仍显示内置画面，地点和玩法可用', async ({page}) => {
  const errors:string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/town/diorama-*.webp',route=>route.fulfill({status:503}));
  await page.route('**/play-icons/*.webp', route => route.fulfill({status:503}));
  await page.goto('/?classic=1#/explore');
  await expect(page.locator('.motor-districts .play-symbol img').first()).toHaveAttribute('src', /^data:image[/]webp;base64,/);
  await expect(page.locator('.motor-districts a')).toHaveCount(6);
  await page.goto('/?classic=1#/play/A02');
  await page.emulateMedia({reducedMotion:'reduce'});
  await finishToy(page, 'A02');
  expect(errors).toEqual([]);
});

test('跨域图标加载后，旧作品仍可从车库导出', async ({page}) => {
  let anonymousLoads = 0;
  const server = createServer(async (request, response) => {
    if (request.headers.origin) anonymousLoads++;
    try {
      const bytes = await fs.readFile(path.resolve('public/media/play-scenes/poster', path.basename(request.url || '')));
      response.writeHead(200, {'content-type':'image/webp','access-control-allow-origin':'*'});
      response.end(bytes);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = (server.address() as AddressInfo).port;
  try {
    await page.route('**/play-scenes/poster/star.webp', route => route.fulfill({status:302,headers:{location:'http://127.0.0.1:' + port + '/' + new URL(route.request().url()).pathname.split('/').at(-1)}}));
    await page.goto('/#/garage');
    await expect(page.locator('.picture-garage')).toBeVisible();
    await page.evaluate(() => new Promise<void>((resolve, reject) => {
      const open = indexedDB.open('carplayground-local-v1');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const write = db.transaction('creations', 'readwrite');
        write.objectStore('creations').put({id:'old-tracks', carId:'CAR01', kind:'poster', caption:'以前的海报', background:'#f3e9d7', marks:[{x:.5,y:.5,color:'#457234',shape:'star',art:'paper-sticker'}], createdAt:new Date().toISOString(), version:1});
        write.oncomplete = () => { db.close(); resolve(); };
        write.onerror = () => { db.close(); reject(write.error); };
      };
    }));
    await page.reload();
    await expect(page.locator('.creation-card')).toContainText('以前的海报');
    const pending = page.waitForEvent('download');
    await page.getByRole('button', {name:'下载图片',exact:true}).click();
    expect((await pending).suggestedFilename()).toMatch(/carplayground-poster.*[.]png/);
    expect(anonymousLoads).toBeGreaterThan(0);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

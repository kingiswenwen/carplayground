import {test, expect, type Route} from '@playwright/test';

test('故事进度读取失败时仍可看，原记录等到读取恢复才更新', async ({page}) => {
  await page.addInitScript(() => {
    const get = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get = function (...args: Parameters<typeof get>) {
      if (this.name === 'storyProgress' && localStorage.getItem('test-fail-story-read')) {
        throw new DOMException('Temporary read failure', 'NotReadableError');
      }
      return get.apply(this, args);
    };
  });
  const storedFrame = () => page.evaluate(() => new Promise<number>((resolve, reject) => {
    const request = indexedDB.open('carplayground-local-v1');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      const transaction = database.transaction('storyProgress', 'readonly');
      transaction.oncomplete = () => database.close();
      const query = transaction.objectStore('storyProgress').getAll();
      query.onerror = () => reject(query.error);
      query.onsuccess = () => resolve(query.result.find(row => row.storyId === 'ST01')?.frame);
    };
  }));
  await page.goto('/#/stories/ST01?step=2');
  const story = page.locator('.picture-story');
  await expect(story).toHaveAttribute('data-save', 'saved');
  expect(await storedFrame()).toBe(2);
  await page.evaluate(() => localStorage.setItem('test-fail-story-read', 'yes'));
  await page.reload();
  await expect(page.getByRole('status')).toContainText('故事进度暂时没读到');
  expect(await storedFrame()).toBe(2);
  await page.getByRole('button', {name: '下一幕', exact: true}).click();
  await expect(story).toHaveAttribute('data-frame', '1');
  expect(await storedFrame()).toBe(2);
  await page.evaluate(() => localStorage.removeItem('test-fail-story-read'));
  await page.getByRole('button', {name: '重新读取进度', exact: true}).click();
  await expect(story).toHaveAttribute('data-save', 'saved');
  await expect(story).toHaveAttribute('data-frame', '1');
  expect(await storedFrame()).toBe(1);
});

test('故事保存失败不会声称已经保存，可重试并在刷新后恢复 @smoke', async ({page}) => {
  await page.addInitScript(() => {
    Reflect.set(window, '__failStoryWrite', true);
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args: Parameters<typeof put>) {
      if (this.name === 'storyProgress' && Reflect.get(window, '__failStoryWrite')) {
        throw new DOMException('Simulated quota failure', 'QuotaExceededError');
      }
      return put.apply(this, args);
    };
  });
  await page.goto('/#/stories/ST01?step=3');
  await page.getByRole('button', {name: '故事看完啦', exact: true}).click();
  await expect(page.getByRole('status')).toContainText('故事进度暂时没能保存');
  await expect(page.getByText('这段故事已经记在这台设备。', {exact: false})).toHaveCount(0);
  await expect(page.getByRole('button', {name: '故事的小脚印已记下'})).toHaveCount(0);
  await page.evaluate(() => Reflect.set(window, '__failStoryWrite', false));
  await page.getByRole('button', {name: '重试保存进度', exact: true}).click();
  await expect(page.getByRole('status')).toContainText('这段故事已经记在这台设备');
  await expect(page.getByRole('button', {name: '故事的小脚印已记下'})).toBeVisible();
  await page.evaluate(() => {location.hash='/parent';});
  await expect(page.getByRole('heading', {name:'体验设置'})).toBeVisible();
  await expect(page.locator('.storage-warning')).toHaveCount(0);
  // A real reload must recover the committed final frame. Read succeeds even
  // though the injected write failure is enabled again by the init script.
  await page.goto('/#/stories/ST01');
  await page.reload();
  await expect(page.locator('.picture-story')).toHaveAttribute('data-frame','3');
});

test('故事恢复后仍保留其他未成功保存的设置警告，重试设置才解除', async ({page}) => {
  await page.addInitScript(() => {
    Reflect.set(window,'__failStoryWrite',true);Reflect.set(window,'__failSettingsWrite',true);
    const put=IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put=function(...args:Parameters<typeof put>){
      if(this.name==='storyProgress'&&Reflect.get(window,'__failStoryWrite')||this.name==='settings'&&Reflect.get(window,'__failSettingsWrite'))throw new DOMException('Temporary failure','QuotaExceededError');
      return put.apply(this,args);
    };
  });
  await page.goto('/#/stories/ST01');
  await expect(page.getByRole('button',{name:'重试保存进度',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'开启声音',exact:true}).click();
  await page.evaluate(() => Reflect.set(window,'__failStoryWrite',false));
  await page.getByRole('button',{name:'重试保存进度',exact:true}).click();
  await expect(page.getByRole('button',{name:'重试保存进度',exact:true})).toHaveCount(0);
  await page.evaluate(() => {location.hash='/parent';});
  await expect(page.locator('.storage-warning')).toBeVisible();
  await page.evaluate(() => Reflect.set(window,'__failSettingsWrite',false));
  await page.getByRole('checkbox',{name:/声音引导/}).uncheck();
  await expect(page.locator('.storage-warning')).toHaveCount(0);
});

test('加载中的语音关闭后不恢复旧请求，重新开启仍可播放', async ({page}) => {
  const pending: Route[] = [];
  const errors: string[] = [];
  let hold = true;
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/reader-ST01-0*.mp3', route => {if (hold) pending.push(route); else void route.continue();});
  await page.goto('/#/stories/ST01');
  await expect(page.locator('.picture-story')).toHaveAttribute('data-save', 'saved');
  await page.getByRole('button', {name: '开启声音', exact: true}).click();
  await page.getByRole('button', {name: '听这一幕', exact: true}).click();
  await expect.poll(() => pending.length).toBeGreaterThan(0);
  const sounds = () => page.evaluate(() => (Reflect.get(window, 'Howler') as unknown as {_howls: unknown[]})._howls.length);
  await page.getByRole('button', {name: '关闭声音', exact: true}).click();
  await expect.poll(sounds).toBe(0);
  hold = false;
  await Promise.all(pending.map(route => route.continue().catch(() => {})));
  await page.waitForLoadState('networkidle');
  await expect.poll(sounds).toBe(0);
  await page.getByRole('button', {name: '开启声音', exact: true}).click();
  await page.getByRole('button', {name: '听这一幕', exact: true}).click();
  await expect.poll(() => page.evaluate(() => (Reflect.get(window, 'Howler') as unknown as {_howls: {playing: () => boolean}[]})._howls.filter(howl => howl.playing()).length)).toBe(1);
  await page.getByRole('link', {name: '回到探索', exact: true}).click();
  await expect.poll(sounds).toBe(0);
  expect(errors).toEqual([]);
});

test('故事进度写入等待时仍能连续换幕，立刻刷新也保留最后一幕 @smoke',async({page})=>{
 await page.goto('/#/stories/ST01');
 await expect(page.locator('.picture-story')).toHaveAttribute('data-frame','0');
 await page.evaluate(()=>new Promise<void>(resolve=>{
  Reflect.set(window,'__holdStoryTransaction',true);
  const request=indexedDB.open('carplayground-local-v1');
  request.onsuccess=()=>{
   const database=request.result;
   const transaction=database.transaction('storyProgress','readwrite');
   transaction.oncomplete=()=>database.close();
   const keep=()=>{
    const query=transaction.objectStore('storyProgress').get('ST01');
    query.onsuccess=()=>{resolve();if(Reflect.get(window,'__holdStoryTransaction'))keep();};
   };
   keep();
  };
 }));
 await page.getByRole('button',{name:'下一幕',exact:true}).click();
 await expect(page.getByRole('status')).toContainText('正在记下这一幕');
 await expect(page.locator('.picture-story')).toHaveAttribute('data-frame','1');
 await page.getByRole('button',{name:'先往下看',exact:true}).click();
 await expect(page.locator('.picture-story')).toHaveAttribute('data-frame','2');
 await page.reload({waitUntil:'domcontentloaded'});
 await expect(page.locator('.picture-story')).toHaveAttribute('data-frame','2');
});

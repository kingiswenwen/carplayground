import {expect, test} from '@playwright/test';

test('静音时不请求绘本音频，试听开启声音并优先播放所选讲述人', async ({page}) => {
  const clips: string[] = [];
  page.on('request', request => {
    if (request.url().includes('.mp3')) clips.push(request.url());
  });
  await page.goto('/#/stories/ST01');
  await page.getByRole('button', {name:'听这一幕'}).click();
  await expect(page.locator('.audio-notice')).toContainText('声音已关');
  expect(clips).toEqual([]);
  await page.getByRole('button', {name:'薇薇'}).click();
  await expect(page.locator('.voices-sound')).toHaveText('声音开');
  await expect.poll(() => clips[0]).toContain('preview-Vivian');
  await page.locator('.voices-sound').click();
  await expect(page.locator('.voices-sound')).toHaveText('声音关');
  await expect(page.locator('.storybook-spread')).toBeVisible();
  expect(await page.locator('.storybook-spread').evaluate(el => el.clientWidth)).toBeGreaterThan(950);
});

test('缺少径向渐变时仍能点竖屏地图牌打开十二个岛', async ({page}) => {
  await page.setViewportSize({width:402, height:874});
  test.setTimeout(150000);
  await page.addInitScript(() => Reflect.deleteProperty(CanvasRenderingContext2D.prototype, 'createRadialGradient'));
  await page.goto('/#/explore/fork');
  const sign = page.locator('[data-action="map"]');
  await expect(page.locator('.valley')).toHaveAttribute('data-ready','true',{timeout:60000});
  const box = await sign.boundingBox();
  if (!box) throw Error('地图牌不可见');
  await page.mouse.click(box.x + box.width/2, box.y + box.height/2);
  await expect(page.locator('.valley[data-valley=atlas]')).toHaveAttribute('data-ready','true',{timeout:60000});
  await expect(page.locator('.valley-access [data-caption]')).toHaveCount(12);
});

test('选车可听车名，滚动到底后仍可筛选', async ({page}) => {
  await page.goto('/#/explore/motors');
  await page.getByRole('button',{name:'换辆车',exact:true}).click();
  const cards = page.locator('.fleet-item');
  await expect(cards).toHaveCount(200);
  await expect(cards.first()).toContainText('宏光');
  await cards.first().locator('.fleet-listen').click();
  await expect(page.locator('.audio-notice')).toContainText('开启声音');
  await cards.last().scrollIntoViewIfNeeded();
  await expect(cards.last()).toBeInViewport();
  await page.getByRole('searchbox').fill('凯美瑞');
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText('丰田 凯美瑞');
});

test('开合桥先提示红轮，点空白给出原因', async ({page}) => {
  test.setTimeout(90000);
  await page.setViewportSize({width:402,height:874});
  await page.goto('/#/explore/creek');
  const hint = page.locator('.town-phrase');
  await expect(hint).toContainText('先转红轮',{timeout:60000});
  await page.mouse.click(380,410);
  await expect(hint).toContainText('没点到红轮');
});

test('竖屏开场图标有文字，试听后的声音状态跨入口保留', async ({page}) => {
  test.setTimeout(150000);
  await page.setViewportSize({width:402, height:874});
  await page.goto('/#/explore');
  await expect(page.getByRole('heading',{name:'主菜单'})).toBeVisible({timeout:45000});
  const captions = page.locator('.departure > :is(a,button) > span');
  await expect(captions).toHaveText(['出发去小镇', '车库选车', '地图选关', '讲故事', '声音与设置']);
  for (const label of await captions.all()) await expect(label).toBeInViewport();
  await page.getByRole('link', {name:'故事绘本和故事接龙'}).click();
  await page.getByRole('button', {name:'薇薇'}).click();
  await page.getByRole('link', {name:'回到小镇'}).click();
  await expect(page.locator('.valley[data-ready=true]')).toBeVisible({timeout:45000});
  await expect(page.locator('.harbour-end')).toHaveAttribute('aria-pressed','true');
  await page.reload();
  await expect(page.locator('.valley[data-ready=true]')).toBeVisible({timeout:45000});
  await expect(page.locator('.harbour-end')).toHaveAttribute('aria-pressed','true');
  await page.locator('.harbour-end').click();
  await page.getByRole('link', {name:'故事绘本和故事接龙'}).click();
  await expect(page.locator('.voices-sound')).toHaveText('声音关');
});

test('小镇、地图、展厅和车卡都显示当前声音状态', async ({page}) => {
  test.setTimeout(150000);
  await page.setViewportSize({width:402, height:874});
  await page.goto('/#/explore/fork');
  await expect(page.locator('.valley-question .lucide-volume-x')).toBeVisible({timeout:45000});
  await page.locator('[data-action="map"]').evaluate((button: HTMLButtonElement) => button.click());
  await expect(page.locator('.map-listen .lucide-volume-x')).toBeVisible({timeout:45000});
  const signs = page.locator('.valley-access button .entry-label');
  await expect(signs).toHaveCount(12);
  for (const sign of await signs.all()) await expect(sign).toBeInViewport();
  await page.goto('/#/explore/motors');
  await expect(page.locator('.vehicle-audio .lucide-volume-x').first()).toBeVisible();
  await expect(page.locator('.control-rail > [data-caption] > b')).toHaveText(['选车','惊喜','调色','出发']);
  await expect(page.locator('.studio-lens button').first()).toContainText('缩小',{timeout:45000});
  await page.getByRole('button',{name:'换辆车',exact:true}).click();
  const names = await page.locator('.fleet-item .garage-car-name').allTextContents();
  expect(names).toHaveLength(200);
  expect(names.every(name => /[\u4e00-\u9fff]/.test(name))).toBe(true);
  await expect(page.locator('.fleet-listen .lucide-volume-x')).toHaveCount(200);
  await page.goto('/#/stories');
  await page.getByRole('button',{name:'薇薇'}).click();
  await page.getByRole('link',{name:'回到小镇'}).click();
  await page.getByRole('button',{name:'出发去小镇'}).click({timeout:45000});
  await expect(page.locator('.valley-question .lucide-volume-2')).toBeVisible({timeout:45000});
  await page.locator('[data-action="map"]').evaluate((button: HTMLButtonElement) => button.click());
  await expect(page.locator('.map-listen .lucide-volume-2')).toBeVisible({timeout:45000});
});

test('主页五个功能入口在手机横竖屏和小屏上都能看清，设置不进入游戏', async ({page}) => {
  test.setTimeout(90000);
  await page.goto('/#/explore');
  await expect(page.getByRole('heading',{name:'主菜单'})).toBeVisible({timeout:45000});
  for (const [width,height] of [[320,568],[402,874],[852,393],[1180,820]]) {
    await page.setViewportSize({width,height});
    const choices=page.locator('.departure > :is(button,a)');
    await expect(choices).toHaveCount(5);
    for (const choice of await choices.all()) {
      await expect(choice).toBeInViewport({ratio:1});
      expect(await choice.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
    }
    await expect(page.getByText('玩游戏',{exact:true})).toBeVisible();
  }
  await page.getByRole('button',{name:'声音与设置'}).click();
  await expect(page.getByRole('button',{name:'关上菜单'})).toBeVisible();
  await expect(page.getByRole('button',{name:'薇薇'})).toBeVisible();
  await page.getByRole('button',{name:'关上菜单'}).click();
  await expect(page.locator('.valley')).toHaveAttribute('data-valley','welcome');
});

test.describe('横屏暂停菜单', () => {
  test.use({hasTouch: true, viewport: {width: 1376, height: 1032}});
  test('在洗车房点返回文字也能回到主菜单', async ({page}) => {
    test.setTimeout(180000);
    await page.goto('/#/play/H03');
    await page.getByRole('button', {name: '暂停', exact: true}).click({timeout: 75000});
    const back = page.getByRole('dialog').getByRole('link', {name: '回到小镇'});
    await expect(back).toBeVisible();
    const point = await back.evaluate(el => {
      const box = el.getBoundingClientRect();
      const caption = getComputedStyle(el, '::after');
      return {
        x: box.left + box.width / 2,
        y: box.top + el.clientTop + parseFloat(caption.top) + parseFloat(caption.lineHeight) / 2,
      };
    });
    await page.touchscreen.tap(point.x, point.y);
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.getByRole('heading', {name: '主菜单'})).toBeVisible({timeout: 75000});
  });
});

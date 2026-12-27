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
  await page.addInitScript(() => Reflect.deleteProperty(CanvasRenderingContext2D.prototype, 'createRadialGradient'));
  await page.goto('/#/explore/fork');
  const sign = page.locator('[data-action="map"]');
  await expect(page.locator('.valley')).toHaveAttribute('data-ready','true',{timeout:45000});
  const box = await sign.boundingBox();
  if (!box) throw Error('地图牌不可见');
  await page.mouse.click(box.x + box.width/2, box.y + box.height/2);
  await expect(page.locator('.valley[data-valley=atlas]')).toHaveAttribute('data-ready','true',{timeout:45000});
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
  await page.setViewportSize({width:402,height:874});
  await page.goto('/#/explore/creek');
  const hint = page.locator('.town-phrase');
  await expect(hint).toContainText('先转红轮',{timeout:45000});
  await page.mouse.click(380,410);
  await expect(hint).toContainText('没点到红轮');
});

test('竖屏开场图标有文字，试听后的声音设置跨入口保留', async ({page}) => {
  test.setTimeout(150000);
  await page.setViewportSize({width:402, height:874});
  await page.goto('/#/explore');
  const captions = page.locator('.departure [data-caption]');
  await expect(captions).toHaveCount(3, {timeout:45000});
  expect(await captions.evaluateAll(buttons => buttons.map(button =>
    getComputedStyle(button, '::after').content.replaceAll('"', '')
  ))).toEqual(['选车', '出发', '地图']);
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

import {expect, test, type Page} from '@playwright/test';

test.use({viewport:{width:402,height:874}, hasTouch:true, reducedMotion:'reduce'});
test.setTimeout(300000);

async function garden(page: Page) {
  await page.goto('/#/stories');
  await page.locator('a[href="#/stories/ST09"]').click();
  await expect(page.locator('.chapter-progress')).toContainText('第 1 / 4 幕');
  await page.getByRole('button',{name:'下一幕'}).click();
  await expect(page.locator('.chapter-progress')).toContainText('第 2 / 4 幕');
  await page.locator('a[href*="choice=backpack"]').tap();
  await expect(page.locator('.story-game-step')).toContainText('第 3 / 4 幕',{timeout:75000});
  const step = page.locator('.story-garden-action');
  for (const text of ['把背包装上车','开到花圃','放下背包','播下种子','给种子浇水']) {
    await expect(page.locator('.story-game-next')).toHaveCount(0);
    await expect(step).toContainText(text,{timeout:45000});
    await expect(step).toBeInViewport({ratio:1});
    await step.tap();
  }
  const next = page.locator('.story-game-next');
  await expect(page.locator(".activity-next")).toHaveCount(0);
  await expect(next).toContainText('看第 4 幕',{timeout:45000});
  await expect(next).toBeInViewport({ratio:1});
  return next;
}

async function ending(page: Page) {
  await expect(page.locator('.picture-story')).toHaveAttribute('data-frame','3');
  await expect(page.locator('.picture-story')).toHaveAttribute('data-choice','backpack');
  await expect(page.locator('.storybook-narrative')).toContainText('花开了');
  await expect(page.locator('.chapter-progress')).toContainText('第 4 / 4 幕');
}

async function play(page: Page, name: string) {
  const target = page.locator('.valley-access').getByRole('button',{name,exact:true});
  await target.press('Enter',{timeout:60000});
}

test('花圃完成后刷新仍能一键进入对应结局，接龙中途恢复并走完三站',async({page})=>{
  const next=await garden(page);
  await page.reload();
  await expect(next).toBeVisible({timeout:75000});
  await next.tap();
  await ending(page);
  await page.reload();
  await ending(page);
  await page.locator('.extend-trip').tap();
  await expect(page.locator('.ride-progress')).toContainText('第 2 / 3 站');
  const ducks=page.locator('.ride-option a[href*="choice=crossing"]');
  if (await ducks.count()===0) await page.getByRole('button',{name:'换一组'}).click();
  await ducks.locator('.ride-lead').tap();
  const step=page.locator('.story-game-step');
  await expect(step).toContainText('第 2 / 3 站',{timeout:75000});
  await page.getByRole('button',{name:'暂停',exact:true}).tap();
  await page.getByRole('link',{name:'回到故事接龙'}).tap();
  await expect(page.locator('.ride-resume')).toContainText('等小鸭过街');
  await page.reload();
  await page.locator('.ride-resume').tap();
  await expect(step).toContainText('第 2 / 3 站',{timeout:75000});
  for (const i of [1,2,3]) await play(page,'让第'+i+'只小鸭过街');
  await expect(page.locator('.town-phrase')).toContainText('Go！',{timeout:30000});
  await play(page,'让第1辆车过街');
  await expect(next).toContainText('去第 3 站',{timeout:45000});
  await next.tap();
  await expect(page.locator('.ride-progress')).toContainText('第 3 / 3 站');
  await page.locator('.ride-option a[href*="choice=guests"]').tap();
  await expect(step).toContainText('第 3 / 3 站',{timeout:75000});
  await play(page,'拿起或放下玩具恐龙');
  await play(page,'推车到对岸的野餐垫');
  await expect(page.locator('.town-phrase')).toContainText('垫子',{timeout:30000});
  await play(page,'把乘客或货物放下');
  await expect(next).toContainText('看完整故事',{timeout:45000});
  await next.tap();
  await expect(page.locator('.ride-recap li')).toHaveCount(3);
  await expect(page.locator('.ride-recap li').last()).toContainText('小恐龙');
  await page.reload();
  await expect(page.locator('.ride-recap li')).toHaveCount(3);
  await expect(page.locator('.save-ride')).toBeInViewport({ratio:1});
  await page.getByRole('button',{name:'收藏这本'}).tap({timeout:10000});
  await expect(page.locator('.save-ride')).toHaveText('已放上绘本架');
});

test('花开后从暂停菜单回故事，不再返回重复任务',async({page})=>{
  await garden(page);
  await page.getByRole('button',{name:'暂停',exact:true}).tap();
  await page.getByRole('link',{name:'回到故事',exact:true}).tap();
  await ending(page);
});

test('游戏完成后浏览器返回也能看到结局',async({page})=>{
  await garden(page);
  await page.goBack();
  await ending(page);
});

test('花圃中途回书中不算完成，重新进入可以接着播种',async({page})=>{
  await page.goto('/#/stories/ST09?step=1');
  await page.locator('a[href*="choice=backpack"]').tap();
  const guide=page.locator('.story-garden-action');
  await guide.tap({timeout:75000});
  await guide.tap();
  await expect(guide).toContainText('放下背包',{timeout:30000});
  await guide.tap();
  await expect(guide).toContainText('播下种子');
  await page.getByRole('button',{name:'暂停',exact:true}).tap();
  await page.getByRole('link',{name:'回到故事',exact:true}).tap();
  await expect(page.locator('.picture-story')).toHaveAttribute('data-frame','2');
  await page.locator('.story-activity-link').tap();
  await expect(guide).toContainText('播下种子',{timeout:75000});
  await expect(page.locator('.story-game-next')).toHaveCount(0);
});

test('小屏可以从插图一键找到下一幕，滚动后仍显示进度', async ({page}) => {
  await page.setViewportSize({width:320,height:568});
  await page.goto('/#/stories/ST09');
  await page.getByRole('button',{name:'往下看故事'}).tap({timeout:10000});
  const next = page.getByRole('button',{name:'下一幕',exact:true});
  await expect(next).toBeInViewport({ratio:1});
  await next.tap();
  await expect(page.locator('.chapter-progress')).toContainText('第 2 / 4 幕');
  await expect(page.locator('.chapter-progress')).toBeInViewport({ratio:1});
  await expect(page.locator('.storybook-choice').last()).toBeInViewport();
});

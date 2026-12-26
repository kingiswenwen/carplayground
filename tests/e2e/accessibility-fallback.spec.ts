import {test, expect, type Page} from '@playwright/test';

// Start-up and network recovery run on a phone-sized software WebGL surface.
// Keep the retry assertions fast and allow the first rendered frame its own budget.
test.use({viewport: {width: 390, height: 700}, reducedMotion: 'reduce'});
test.setTimeout(90000);

async function expectTownReady(page: Page) {
  const entrance = page.locator('.valley[data-ready=true] canvas[data-place=welcome][data-ready=true]');
  await expect(entrance).toBeVisible({timeout: 60000});
  await expect(entrance).toBeInViewport({ratio: 0.98});
  await expect(page.getByRole('button', {name:'出发去小镇',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'挑一辆车',exact:true})).toBeVisible();
  await expect(page.locator('[data-action=driver]')).toHaveCount(0);
}

test('@smoke 首次加载只显示小车，不闪出浏览器说明或重试提示', async ({page}) => {
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/*', async route => {
    if (route.request().resourceType() === 'script') await held;
    await route.continue();
  });
  try {
    await page.goto('/#/explore', {waitUntil: 'commit'});
    await expect(page.getByRole('status', {name: '正在准备小车'})).toBeVisible();
    await expect(page.locator('#entry-retry')).toBeHidden();
    await expect.poll(() => page.locator('body').innerText()).toBe('');
  } finally { release(); }
  await expectTownReady(page);
  await expect(page.locator('#entry-loading')).toHaveCount(0);
});

test('进入车库时模块还没到，始终有带图案的加载标记',async({page})=>{
  let release!:()=>void;
  const held=new Promise<void>(done=>{release=done;});
  await page.route(/\/(?:assets\/Browse-[^/]+\.js|src\/pages\/Browse\.tsx)(?:\?.*)?$/,async route=>{
    await held;
    await route.continue();
  });
  try {
    await page.goto('/#/explore',{waitUntil:'domcontentloaded'});
    await expectTownReady(page);
    await page.getByRole('button',{name:'挑一辆车',exact:true}).click();
    const mark=page.locator('.town-loading .entry-mark');
    await expect(mark).toBeVisible();
    await expect(mark).toBeInViewport();
    expect((await mark.boundingBox())!.height).toBeGreaterThanOrEqual(70);
    await expect(mark).toHaveCSS('background-image',/data:image\/webp/);
  } finally {release()}
  await expect(page.locator('.vehicle-webgl[data-ready=true]')).toHaveAttribute('data-car','pickup',{timeout:45000});
  await expect(page.locator('.town-loading')).toHaveCount(0);
});

test('@smoke 禁用脚本时开启脚本说明与重新打开入口仍可见', async ({browser, baseURL}) => {
  const context = await browser.newContext({javaScriptEnabled: false});
  try {
    const page = await context.newPage();
    await page.goto(`${baseURL}/#/explore`);
    // Playwright's text matcher omits noscript even when scripting is disabled.
    // Read the DOM text directly, then independently require a visible box.
    await expect(page.locator('noscript p')).toHaveText('请开启 JavaScript，才能看车和玩游戏。');
    await expect(page.locator('noscript')).toBeVisible();
    await expect(page.locator('#entry-loading')).toBeHidden();
    await page.getByRole('link', {name: '重新打开汽车小镇', exact: true}).click();
    await expect(page).toHaveURL(/\/index\.html#\/explore$/);
    await expect(page.locator('noscript')).toBeVisible();
  } finally {await context.close();}
});

for (const entry of ['/#/explore', '/index.html#/explore']) {
test(`@smoke 入口脚本网络失败后可在原地址重试 ${entry}`, async ({page}) => {
  let unavailable = true;
  await page.route('**/*', route => unavailable && route.request().resourceType() === 'script' ? route.abort() : route.continue());
  const failed = page.waitForEvent('requestfailed', request => request.resourceType() === 'script');
  await page.goto(entry);
  await failed;
  await expect(page.getByText('连接暂时中断，请再试一次。', {exact: true})).toBeVisible();
  await expect(page.locator('#entry-loading')).toBeHidden();
  unavailable = false;
  await page.getByRole('link', {name: '重新打开汽车小镇', exact: true}).click();
  await expectTownReady(page);
});
}

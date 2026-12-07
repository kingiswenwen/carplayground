import {expect, test, type CDPSession, type Locator} from '@playwright/test';

async function centre(locator: Locator) {
  const rect = await locator.boundingBox();
  if (!rect) throw new Error('溪谷物件不在现场');
  return {x: rect.x + rect.width / 2, y: rect.y + rect.height / 2};
}

async function drag(touch: CDPSession, from: {x: number; y: number}, to: {x: number; y: number}, cancel = false) {
  await touch.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [from]});
  for (let step = 1; step <= 8; step++) {
    await touch.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{
      x: from.x + (to.x - from.x) * step / 8,
      y: from.y + (to.y - from.y) * step / 8,
    }]});
  }
  await touch.send('Input.dispatchTouchEvent', {type: cancel ? 'touchCancel' : 'touchEnd', touchPoints: []});
}

test('孩子可拖车压住临时桥，请伙伴过河，离开和刷新后仍是同一处 @smoke', async ({browser, browserName}) => {
  test.skip(browserName !== 'chromium', 'Uses Chromium touch dispatch');
  const context = await browser.newContext({viewport: {width: 320, height: 720}, hasTouch: true, isMobile: true, reducedMotion: 'reduce'});
  try {
    const page = await context.newPage();
    const touch = await context.newCDPSession(page);
    await page.goto('/#/explore');
    await page.getByRole('link', {name: '去溪谷帮小蓝车', exact: true}).tap();
    const creek = page.getByRole('region', {name: '溪谷', exact: true});
    const car = creek.locator('.creek-driver');
    const pad = creek.getByRole('button', {name: '把车开上压板', exact: true});
    const partner = creek.locator('.creek-partner');
    await expect(creek).toHaveAttribute('data-bridge', 'raised');
    await expect(pad).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await drag(touch, await centre(car), await centre(pad), true);
    await expect(creek).toHaveAttribute('data-car-stop', 'yard');
    await expect(creek).not.toHaveAttribute('data-grabbing');
    await drag(touch, await centre(car), await centre(pad));
    await expect(creek).toHaveAttribute('data-bridge', 'temporary');
    await partner.tap();
    await expect(creek).toHaveAttribute('data-partner', 'home');
    const tracks = creek.locator('.creek-tracks i');
    await expect(tracks.first()).toBeVisible();
    await page.getByRole('link', {name: '回到小镇', exact: true}).tap();
    await page.getByRole('link', {name: '去溪谷帮小蓝车', exact: true}).tap();
    await expect(creek).toHaveAttribute('data-bridge', 'temporary');
    await page.reload();
    await expect(creek).toHaveAttribute('data-partner', 'home');
    await expect(tracks.first()).toBeVisible();
    await car.tap();
    await expect(car).toHaveAttribute('aria-pressed', 'true');
    await creek.getByRole('button', {name: '开回出发处'}).tap();
    await expect(creek).toHaveAttribute('data-bridge', 'raised');
    await expect(creek).toHaveAttribute('data-partner', 'home');
    await page.getByRole('button', {name: '撤回一步', exact: true}).tap();
    await expect(creek).toHaveAttribute('data-bridge', 'temporary');
  } finally {
    await context.close();
  }
});

test('试跳不足可重试，从另一岸锁桥后小车可以继续在两岸往返 @smoke', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/#/explore/creek');
  const creek = page.getByRole('region', {name: '溪谷', exact: true});
  const ramp = creek.getByRole('button', {name: '从弹力坡试跳', exact: true});
  const crank = creek.getByRole('button', {name: '转动桥柄，把木桥放下来'});
  await expect(crank).toBeDisabled();
  await ramp.press('Enter');
  await expect(creek).toHaveAttribute('data-car-stop', 'bank');
  await expect(crank).toBeDisabled();
  await ramp.press('Enter');
  await expect(creek).toHaveAttribute('data-car-stop', 'meadow');
  await crank.press('Enter');
  await expect(creek).toHaveAttribute('data-bridge', 'fixed');
  await creek.getByRole('button', {name: '请小蓝车过溪回家'}).press('Enter');
  await expect(creek).toHaveAttribute('data-partner', 'home');
  await creek.getByRole('button', {name: '开到近岸桥口'}).press('Enter');
  await expect(creek).toHaveAttribute('data-car-stop', 'bank');
  await expect(creek).toHaveAttribute('data-bridge', 'fixed');
  await page.reload();
  await expect(creek).toHaveAttribute('data-bridge', 'fixed');
  await expect(creek).toHaveAttribute('data-partner', 'home');
});

test('伙伴过桥可以停住继续，也可以撤回回到上一块安全地面', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'no-preference'});
  await page.goto('/#/explore/creek');
  const creek = page.getByRole('region', {name: '溪谷', exact: true});
  await creek.getByRole('button', {name: '把车开上压板'}).click();
  await expect(creek).toHaveAttribute('data-bridge', 'temporary');
  const partner = creek.locator('.creek-partner');
  await partner.press('Enter');
  await expect(creek).toHaveAttribute('data-motion', 'partner');
  await partner.press('Enter');
  await expect(creek).toHaveAttribute('data-paused', 'true');
  await expect(creek).toHaveAttribute('data-partner', 'far');
  await partner.press('Enter');
  await expect(creek).toHaveAttribute('data-partner', 'home');
  await partner.press('Enter');
  await expect(creek).toHaveAttribute('data-motion', 'partner');
  await page.getByRole('button', {name: '撤回一步'}).click();
  await expect(creek).not.toHaveAttribute('data-motion');
  await expect(creek).toHaveAttribute('data-partner', 'home');
  await expect(creek).toHaveAttribute('data-bridge', 'temporary');
});

test('相同拉程会让短车越溪，大型车停在近岸继续尝试', async ({page, context, browserName}) => {
  test.skip(browserName !== 'chromium', 'Uses Chromium touch dispatch');
  await page.setViewportSize({width: 390, height: 844});
  await page.emulateMedia({reducedMotion: 'reduce'});
  const touch = await context.newCDPSession(page);
  for (const [carId, stop] of [['CAR01', 'meadow'], ['CAR172', 'bank']]) {
    await page.goto(`/#/explore/creek?car=${carId}`);
    await page.evaluate(() => localStorage.removeItem('carplayground-town-creek-v1'));
    await page.reload();
    const creek = page.getByRole('region', {name: '溪谷', exact: true});
    await expect(creek).toHaveAttribute('data-car-stop', 'yard');
    const box = await creek.boundingBox();
    const start = await centre(creek.locator('.creek-driver'));
    await drag(touch, start, {x: start.x - box!.width * 47 / 540, y: start.y});
    await expect(creek).toHaveAttribute('data-car-stop', stop);
  }
});

test('溪谷使用家长选择的全站男声，旁白与蓝车的位置一致', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/#/parent');
  await page.getByRole('combobox', {name: '全站音色'}).selectOption('male');
  await page.goto('/#/explore/creek');
  const creek = page.getByRole('region', {name: '溪谷', exact: true});
  const clip = page.waitForResponse(response => /creek-intro-male(?:-[\w-]+)?\.mp3$/.test(new URL(response.url()).pathname));
  await page.getByRole('button', {name: '听这一段', exact: true}).click();
  expect((await clip).ok()).toBe(true);
  const caption = page.locator('.creek-caption');
  await creek.getByRole('button', {name: '把车开上压板', exact: true}).click();
  await creek.locator('.creek-partner').click();
  await expect(caption).toContainText('小蓝车到家啦');
  await creek.locator('.creek-partner').click();
  await expect(creek).toHaveAttribute('data-partner', 'far');
  await expect(caption).toContainText('木板压下去了');
  await creek.getByRole('button', {name: '开回出发处'}).click();
  await expect(caption).toContainText('桥还抬着');
});

test('实际触控蓄力、起跳和落地有不同画面，暂停会一起停住车和影子', async ({browser, browserName}) => {
  test.skip(browserName !== 'chromium', 'Uses Chromium touch dispatch');
  const context = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, reducedMotion: 'no-preference'});
  try {
    const page = await context.newPage();
    await page.goto('/#/explore/creek');
    const creek = page.getByRole('region', {name: '溪谷', exact: true});
    const car = creek.locator('.creek-driver');
    const start = await centre(car);
    const touch = await context.newCDPSession(page);
    await touch.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [start]});
    await touch.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: start.x - 13, y: start.y}]});
    await expect(creek).toHaveAttribute('data-pulling', '');
    await expect(creek).not.toHaveAttribute('data-charged');
    await touch.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: start.x - 42, y: start.y}]});
    await expect(creek).toHaveAttribute('data-charged', '');
    await creek.evaluate(element => {
      const body = element.querySelector('.creek-driver .creek-car-body')!;
      const shadow = element.querySelector('.creek-driver .creek-car-shadow')!;
      let lift = 0;
      const sample = () => {
        if (element.getAttribute('data-car-stop') === 'meadow') return;
        lift = Math.max(lift, shadow.getBoundingClientRect().top - body.getBoundingClientRect().top);
        element.setAttribute('data-test-lift', String(lift));
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    await touch.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    await expect(creek).toHaveAttribute('data-motion-kind', 'jump');
    await car.press('Enter');
    await expect(creek).toHaveAttribute('data-paused', 'true');
    await expect.poll(() => car.evaluate(el => el.getAnimations({subtree: true}).map(animation => animation.playState))).toEqual(['paused','paused','paused']);
    await car.press('Enter');
    await expect(creek).toHaveAttribute('data-car-stop', 'meadow');
    expect(Number(await creek.getAttribute('data-test-lift'))).toBeGreaterThan(45);
    await creek.getByRole('button', {name: '转动桥柄，把木桥放下来'}).tap();
    await expect(creek.locator('.creek-feedback-bridge')).toHaveCount(1);
    await creek.getByRole('button', {name: '请小蓝车过溪回家'}).tap();
    await expect(creek).toHaveAttribute('data-partner', 'home');
    await expect(creek.locator('.creek-garage-light')).toHaveCSS('opacity', '0.96');
    await expect(creek.locator('.creek-feedback-home')).toHaveCount(1);
  } finally {
    await context.close();
  }
});

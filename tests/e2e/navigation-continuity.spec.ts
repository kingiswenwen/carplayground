import { expect, test } from '@playwright/test';

test('手机返回小镇后保持原街区的位置和键盘焦点', async ({page}) => {
  await page.setViewportSize({width: 390, height: 470});
  await page.goto('/?classic=1#/explore');
  await page.evaluate(() => document.fonts.ready);
  const place = page.getByRole('navigation', { name: '选择小镇地点' })
    .getByRole('link', { name: '故事画室' });
  await place.focus();
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(50);
  await place.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('故事画室');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.getByRole('link', { name: '回到小镇' }).click();
  await expect(place).toBeFocused();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(before);
  await page.goForward();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('故事画室');
});

test('从洗车返回看车时保留筛选', async ({page}) => {
  await page.goto('/?classic=1#/cars');
  const search = page.getByRole('searchbox', { name: '查找车型或品牌' });
  await search.fill('保时捷');
  await page.getByRole('link', { name: '带它去洗车' }).click();
  await expect(page.locator('.motor-room')).toHaveAttribute('data-toy', 'H03');
  await page.getByRole('link', { name: '回到选车' }).click();
  await expect(search).toHaveValue('保时捷');
});

test('故事返回到原来的活动入口，等异步故事完成后恢复焦点', async ({page}) => {
  await page.setViewportSize({width: 390, height: 650});
  await page.goto('/?classic=1#/stories/ST01?step=2');
  const invitation = page.getByRole('link', { name: /一起玩/ });
  await invitation.focus();
  await invitation.press('Enter');
  await expect(page.locator('.motor-room')).toBeVisible();
  await expect(page.getByRole('link', {name: '回到故事', exact: true})).toHaveCount(1);
  await page.goBack();
  await expect(invitation).toBeFocused();
});

test('从故事画室进入玩法，沿途返回仍停在原来的书上', async ({page}) => {
  await page.goto('/?classic=1#/explore/studio');
  const book = page.getByRole('link', {name: '追上那只风筝', exact: true});
  await book.click();
  await page.getByRole('button', {name: '下一幕', exact: true}).click();
  await page.getByRole('link', {name: '去问小绿车', exact: true}).click();
  const invitation = page.getByRole('link', {name: /一起玩/});
  await expect(page.locator('.motor-room')).toBeVisible();
  await page.getByRole('link', {name: '回到故事', exact: true}).click();
  await expect(invitation).toBeFocused();
  await page.getByRole('link', {name: '回到故事画室', exact: true}).click();
  await expect(page).toHaveURL(/#\/explore\/studio$/);
  await expect(book).toBeFocused();
});

test('玩法刷新后回到出发时的故事幕，保留故事画室入口', async ({page}) => {
  await page.goto('/?classic=1#/stories/ST01?step=1&origin=studio');
  await expect(page.locator('.picture-story')).toHaveAttribute('data-save', 'saved');
  await page.getByRole('button', {name: '先往下看', exact: true}).click();
  await expect(page.locator('.picture-story')).toHaveAttribute('data-frame', '2');
  await page.getByRole('link', {name: /一起玩/}).click();
  await expect(page.locator('.motor-room')).toBeVisible();
  await page.reload();
  await page.getByRole('link', {name: '回到故事', exact: true}).click();
  await expect(page.locator('.picture-story')).toHaveAttribute('data-frame', '2');
  await expect(page.getByRole('link', {name: '回到故事画室', exact: true})).toBeVisible();
});

test('三个故事的两种选择都带到不同试玩，刷新后仍记得选了什么', async ({page}) => {
  const branches = [
    ['ST01', '跟着红飘带', 'T03', '去问小绿车', 'H02'],
    ['ST02', '搭好木桥再走', 'T02', '沿河绕到宽桥', 'H01'],
    ['ST03', '用车灯照弯道', 'S02', '用轮印画记号', 'A02'],
  ];
  for (const [story, left, leftMission, right, rightMission] of branches) {
    await page.goto(`/?classic=1#/stories/${story}?step=1`);
    await page.getByRole('link', {name: left, exact: true}).click();
    await expect(page.locator('.motor-room')).toHaveAttribute('data-toy', leftMission);
    await page.getByRole('link', {name: '回到故事', exact: true}).click();
    const title = page.locator('.storybook-page h2');
    const scene = page.locator('.storybook-picture img');
    await expect(page.locator('.picture-story')).toHaveAttribute('data-frame', '2');
    const leftTitle = await title.innerText();
    const leftPicture = await scene.getAttribute('src');
    await expect(page.getByRole('link', {name: /^一起玩/})).toHaveAttribute('href', new RegExp(`play/${leftMission}\\?`));
    await page.reload();
    await expect(title).toHaveText(leftTitle);
    await page.getByRole('button', {name: '上一幕', exact: true}).click();
    await expect(page.getByRole('link', {name: left, exact: true})).toHaveAttribute('aria-current', 'true');
    await page.getByRole('link', {name: right, exact: true}).click();
    await expect(page.locator('.motor-room')).toHaveAttribute('data-toy', rightMission);
    await page.getByRole('link', {name: '回到故事', exact: true}).click();
    await expect(title).not.toHaveText(leftTitle);
    if (leftPicture) await expect(scene).not.toHaveAttribute('src', leftPicture);
    await expect(page.getByRole('link', {name: /^一起玩/})).toHaveAttribute('href', new RegExp(`play/${rightMission}\\?`));
  }
});

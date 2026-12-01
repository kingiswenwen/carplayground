import { expect, test } from '@playwright/test';

test('手机返回小镇后保持原街区的位置和键盘焦点', async ({page}) => {
  await page.setViewportSize({width: 390, height: 470});
  await page.goto('/#/explore');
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
  await page.goto('/#/cars');
  const search = page.getByRole('searchbox', { name: '查找车型或品牌' });
  await search.fill('保时捷');
  await page.getByRole('link', { name: '带它去洗车' }).click();
  await expect(page.locator('.town-workshop')).toHaveAttribute('data-mission', 'H03');
  await page.getByRole('link', { name: '回到选车' }).click();
  await expect(search).toHaveValue('保时捷');
});

test('故事返回到原来的活动入口，等异步故事完成后恢复焦点', async ({page}) => {
  await page.setViewportSize({width: 390, height: 650});
  await page.goto('/#/stories/ST01');
  const invitation = page.getByRole('link', { name: /一起玩/ });
  await invitation.focus();
  await invitation.press('Enter');
  await expect(page.locator('.town-workshop')).toBeVisible();
  await expect(page.getByRole('link', {name: '回到故事', exact: true})).toHaveCount(1);
  await page.goBack();
  await expect(invitation).toBeFocused();
});

test('从故事画室进入玩法，沿途返回仍停在原来的书上', async ({page}) => {
  await page.goto('/#/explore/studio');
  const book = page.locator('.town-story-book').first();
  await book.click();
  const invitation = page.getByRole('link', {name: /一起玩/});
  await invitation.click();
  await expect(page.locator('.town-workshop')).toBeVisible();
  await page.getByRole('link', {name: '回到故事', exact: true}).click();
  await expect(invitation).toBeFocused();
  await page.getByRole('link', {name: '回到故事画室', exact: true}).click();
  await expect(page).toHaveURL(/#\/explore\/studio$/);
  await expect(book).toBeFocused();
});

test('玩法刷新后回到出发时的故事幕，保留故事画室入口', async ({page}) => {
  await page.goto('/#/stories/ST01?step=1&origin=studio');
  await expect(page.locator('.picture-story')).toHaveAttribute('data-save', 'saved');
  await page.getByRole('button', {name: '跳过玩法，继续故事', exact: true}).click();
  await expect(page.locator('.picture-story')).toHaveAttribute('data-frame', '2');
  await page.getByRole('link', {name: /一起玩/}).click();
  await expect(page.locator('.town-workshop')).toBeVisible();
  await page.reload();
  await page.getByRole('link', {name: '回到故事', exact: true}).click();
  await expect(page.locator('.picture-story')).toHaveAttribute('data-frame', '2');
  await expect(page.getByRole('link', {name: '回到故事画室', exact: true})).toBeVisible();
});

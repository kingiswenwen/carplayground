import {lines} from '../../src/domain/discovery';
import {expect, test} from '@playwright/test';
import {storyBooks} from '../../src/domain/story-books';
import {finishToy, toyButton} from './workshop-helpers';

for (const book of storyBooks) {
  for (const choice of book.choices) {
    if (choice.toy) continue;
    test(`${book.id} ${choice.label} 的旁白跟着玩具推进，回到分支结尾`, async ({page}) => {
      await page.setViewportSize({width: 320, height: 720});
      await page.emulateMedia({reducedMotion: 'reduce'});
      await page.goto(`/?classic=1#/stories/${book.id}?step=1&origin=studio`);
      await page.getByRole('link', {name: choice.label, exact: true}).click();
      const caption = page.locator('.motor-caption');
      await expect(caption).toHaveAttribute('data-story-stage', 'intro');
      await expect(caption.locator('strong')).toHaveText(choice.play.intro);
      await expect(page.locator('.motor-stage')).toBeInViewport({ratio: .98});
      await expect(page.locator('.motor-stage [role=button]').first()).toBeInViewport({ratio: .9});
      const next = page.getByRole('link', {name: '继续故事', exact: true});
      await expect(next).toHaveCount(0);
      // A child may finish quickly. Record real state transitions without pausing play.
      const progress = await caption.evaluateHandle(el => {
        const lines: string[] = [];
        const observer = new MutationObserver(() => {
          const stage = el.getAttribute('data-story-stage');
          if (stage === 'progress') lines.push(el.querySelector('strong')?.textContent ?? '');
          if (stage === 'success') observer.disconnect();
        });
        observer.observe(el, {attributeFilter: ['data-story-stage'], subtree: true, characterData: true});
        return lines;
      });
      await finishToy(page, choice.activity);
      expect(await progress.jsonValue()).toContain(choice.play.progress);
      await progress.dispose();
      await expect(caption).toHaveAttribute('data-story-stage', 'success');
      await expect(caption.locator('strong')).toHaveText(choice.play.success);
      await expect(next).toBeInViewport();
      await next.click();
      await expect(page.locator('.storybook-narrative')).toHaveText(choice.ending);
      await expect(page.locator('.picture-story')).toHaveAttribute('data-save', 'saved');
      await page.reload();
      await expect(page.locator('.storybook-narrative')).toHaveText(choice.ending);
      if (choice.id === 'chalk') {
        await page.getByRole('button', {name: '上一幕', exact: true}).click();
        await page.getByRole('link', {name: /一起玩/}).click();
        await finishToy(page, choice.activity);
        await page.getByRole('button', {name: '再玩一次', exact: true}).click();
        await expect(caption).toHaveAttribute('data-story-stage', 'intro');
        await expect(next).toHaveCount(0);
        await page.getByRole('link', {name: '回到故事', exact: true}).click();
        await page.getByRole('button', {name: '先看结尾', exact: true}).click();
        await expect(page.locator('.storybook-narrative')).toHaveText(book.frames[3].text);
      }
    });
  }
}

test('只打开带结尾参数的链接，故事不会把未做的事情算作已完成', async ({page}) => {
  const book = storyBooks[2];
  await page.goto(`/#/stories/${book.id}?step=3&played=chalk`);
  await expect(page.locator('.storybook-narrative')).toHaveText(lines['did-chalk']);
  await expect(page.locator('.extend-trip')).toHaveCount(0);
  await expect(page.locator('.picture-story')).toHaveAttribute('data-save', 'saved');
  await page.reload();
  await expect(page.locator('.storybook-narrative')).toHaveText(lines['did-chalk']);
  await expect(page.locator('.extend-trip')).toHaveCount(0);
});

test('从共享的非默认试玩返回后，仍然打开对应故事分支', async ({page}) => {
  const book = storyBooks[2];
  const choice = book.choices[0];
  await page.goto(`/?classic=1#/play/${choice.activity}?story=${book.id}&step=2&choice=${choice.id}`);
  await page.getByRole('link', {name: '回到故事', exact: true}).click();
  await expect(page.locator('.storybook-page h2')).toHaveText(choice.result.title);
  await expect(page.getByRole('link', {name: /一起玩/})).toHaveAttribute('href', new RegExp(`/play/${choice.activity}\\?`));
});

test('地图预览最近的故事，画室完整书架自动列出新增绘本', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('/?classic=1#/explore');
  const shelf = page.getByRole('region', {name: '小镇故事'});
  await expect(shelf.locator('.town-story-book')).toHaveCount(Math.min(3, storyBooks.length));
  await shelf.getByRole('link', {name: '全部故事', exact: true}).click();
  await expect(shelf.locator('.town-story-book')).toHaveCount(storyBooks.length);
  const latest = storyBooks.at(-1)!;
  const cover = shelf.getByRole('link', {name: latest.title, exact: true});
  await expect(shelf.locator('.town-story-book').first()).toHaveAttribute('data-book', latest.id);
  await expect.poll(() => cover.locator('.storybook-art img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await cover.click();
  await expect(page.getByRole('heading', {name: latest.title, exact: true})).toBeVisible();
  await page.getByRole('link', {name: '回到故事画室', exact: true}).click();
  await expect(cover).toBeFocused();
});

test('先装彩纸时小车停在雨棚下，撑伞后才继续，卸下彩纸才算送到', async ({page}) => {
  await page.setViewportSize({width: 320, height: 720});
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/?classic=1#/stories/ST04?step=1');
  const branch = storyBooks[3].choices[0];
  await page.getByRole('link', {name: branch.label, exact: true}).click();
  const caption = page.locator('.motor-caption');
  const next = page.getByRole('link', {name: '继续故事', exact: true});
  await expect(page.locator('.toy-rain')).toBeVisible();
  await toyButton(page, '让彩纸上车').click();
  await toyButton(page, '推车去画室').click();
  await expect(caption).toHaveAttribute('data-story-stage', 'intro');
  await expect(caption).toContainText('撑把伞');
  await expect(next).toHaveCount(0);
  await toyButton(page, '撑起雨伞').click();
  await expect(caption).toHaveAttribute('data-story-stage', 'progress');
  await expect(caption.locator('strong')).toHaveText(branch.play.progress);
  await toyButton(page, '推车去画室').click();
  await expect(next).toHaveCount(0);
  await toyButton(page, '让伙伴下车或卸货').click();
  await expect(next).toBeVisible();
  await next.click();
  await expect(page.locator('.storybook-narrative')).toHaveText(branch.ending);
});

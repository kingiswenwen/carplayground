import {expect, test} from '@playwright/test';
import {storyBooks} from '../../src/domain/story-books';
import {getMission} from '../../src/game/v2/missions';
import {applyCommand, isMet, startScenario} from '../../src/game/v2/rules';
import {storyWorkshopScenario} from '../../src/game/v2/story-workshop';
import {findSolution} from '../town-workshop-solver';
import {playCommand} from './workshop-helpers';

for (const book of storyBooks) {
  for (const choice of book.choices) {
    test(`${book.id} ${choice.label} 的旁白跟着实际棋盘推进，回到分支结尾`, async ({page}) => {
      await page.setViewportSize({width: 390, height: 844});
      await page.emulateMedia({reducedMotion: 'reduce'});
      await page.goto(`/#/stories/${book.id}?step=1&origin=studio`);
      await page.getByRole('button', {name: choice.label, exact: true}).click();
      await page.getByRole('link', {name: /一起玩/}).click();
      const storyScene = page.getByRole('complementary', {name: '故事旁白'});
      await expect(storyScene).toHaveAttribute('data-story-stage', 'intro');
      await expect(storyScene.locator('p')).toHaveText(choice.play.intro);
      const scene = storyWorkshopScenario(getMission(choice.activity)!.scenarios[0], {book, choice});
      const solution = findSolution(scene)!;
      let state = startScenario(scene);
      let sawProgress = false;
      const next = page.getByRole('link', {name: '继续故事', exact: true});
      for (const step of solution.commands) {
        await playCommand(page, scene, state, step);
        state = applyCommand(scene, state, step).state;
        if (!isMet(scene.goal, state, scene)) {
          await expect(next).toHaveCount(0);
          if (await storyScene.getAttribute('data-story-stage') === 'progress') {
            await expect(storyScene.locator('p')).toHaveText(choice.play.progress);
            sawProgress = true;
          }
        }
      }
      expect(sawProgress).toBe(true);
      await expect(storyScene.locator('p')).toHaveText(choice.play.success);
      await next.click();
      await expect(page.locator('.storybook-narrative')).toHaveText(choice.ending);
      await expect(page.locator('.picture-story')).toHaveAttribute('data-save', 'saved');
      await page.reload();
      await expect(page.locator('.storybook-narrative')).toHaveText(choice.ending);
      if (choice.id === 'chalk') {
        await page.getByRole('button', {name: '上一幕', exact: true}).click();
        await page.getByRole('link', {name: /一起玩/}).click();
        await expect(storyScene).toHaveAttribute('data-story-stage', 'success');
        await page.getByRole('button', {name: '撤回一步', exact: true}).click();
        await expect(storyScene).toHaveAttribute('data-story-stage', 'progress');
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
  await expect(page.locator('.storybook-narrative')).toHaveText(book.frames[3].text);
  await expect(page.locator('.picture-story')).toHaveAttribute('data-save', 'saved');
  await page.reload();
  await expect(page.locator('.storybook-narrative')).toHaveText(book.frames[3].text);
});

test('从共享的非默认棋盘返回后，仍然打开对应故事分支', async ({page}) => {
  const book = storyBooks[2];
  const choice = book.choices[0];
  await page.goto(`/#/play/${choice.activity}?story=${book.id}&step=2&choice=${choice.id}`);
  await page.getByRole('link', {name: '回到故事', exact: true}).click();
  await expect(page.locator('.storybook-page h2')).toHaveText(choice.result.title);
  await expect(page.getByRole('link', {name: /一起玩/})).toHaveAttribute('href', new RegExp(`/play/${choice.activity}\\?`));
});

test('地图预览最近的故事，画室完整书架自动列出新增绘本', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('/#/explore');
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

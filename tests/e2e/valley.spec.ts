import {expect, test} from '@playwright/test';
import {getStoryBook, getStoryChoice} from '../../src/domain/story-books';
import {action, completed, parkPair, pause, press, scene, state, tap, washJourney} from './valley-flows';

test.use({reducedMotion: 'reduce', viewport: {width: 390, height: 680}});
test('路口直达双车库，换顺序停车，回到真实三维地图', async ({page}) => {
  test.setTimeout(300000);
  await page.goto('/#/explore');
  await scene(page, 'fork');
  await tap(page, 'garage');
  await scene(page, 'M01');
  await completed(page, false);
  await parkPair(page);
  await pause(page, '小镇地图');
  await scene(page, 'atlas');
  await expect(page.locator('.valley-access [data-action^="visit-"]:not([hidden])')).toHaveCount(12);
  await tap(page, 'visit-M01');
  await state(page, {area: 'garage'});
  await tap(page, 'visit-back');
  await state(page, {area: 'town'});
});

test('图鉴选 CAR10，带漆进洗车房，十二处都要擦完再冲净', async ({page}) => {
  test.setTimeout(300000);
  await page.goto('/#/cars');
  const search = page.getByRole('searchbox', {name: '查找车型或品牌'});
  await search.fill('AMG GT');
  await page.getByRole('button', {name: /选择 梅赛德斯-AMG GT Coupé/}).click();
  await expect(page.locator('.vehicle-views[data-ready=true]')).toHaveAttribute('data-car', 'CAR10', {
    timeout: 45000,
  });
  await page.getByRole('button', {name: '立体车试蓝色', exact: true}).click();
  await page.getByRole('link', {name: '带它去洗车', exact: true}).click();
  const car = await scene(page, 'H03');
  await expect(car).toHaveAttribute('data-model', 'CAR10');
  await state(page, {foam: 0, clean: 0});
  await washJourney(page);
  await pause(page, '回到选车');
  await expect(page).toHaveURL(/#\/cars$/);
  await expect(search).toHaveValue('AMG GT');
  await expect(page.locator('.vehicle-views[data-ready=true]')).toHaveAttribute('data-car', 'CAR10', {
    timeout: 45000,
  });
  await expect(page.getByRole('button', {name: '立体车试蓝色', exact: true})).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('从绘本进入画室，暂停可回原故事，两种轮印和拍照后能读到所选结局', async ({page}) => {
  test.setTimeout(240000);
  const choice = getStoryChoice(getStoryBook('ST11')!, 'ink')!;
  await page.goto('/#/stories/ST11?step=1');
  await page.getByRole('link', {name: choice.label, exact: true}).click();
  await scene(page, 'A02');
  await pause(page, '回到故事');
  await expect(page.locator('.picture-story')).toHaveAttribute('data-frame', '2');
  await expect(page.locator('.picture-story')).toHaveAttribute('data-choice', 'ink');
  await page.getByRole('link', {name: /一起玩/}).click();
  await scene(page, 'A02');
  const next = page.getByRole('link', {name: '继续故事', exact: true});
  await expect(next).toHaveCount(0);
  // Running across a paint well changes ink, only a mark outside it counts.
  for (const [i, key] of ['ArrowRight', 'ArrowLeft'].entries()) {
    await press(page, 'ink' + i);
    await state(page, {ink: i});
    const pen = action(page, 'pen');
    if (i === 0) {
      for (let n = 0; n < 4; n++) await pen.press(key);
    } else {
      // Reproduce a burst on a slow display before the next animation frame.
      await pen.focus();
      await pen.evaluate((button, direction) => {
        for (let n = 0; n < 4; n++) {
          button.dispatchEvent(new KeyboardEvent('keydown', {key: direction, repeat: n > 0, bubbles: true}));
        }
      }, key);
    }
    await state(page, {printed: i === 0 ? 1 : 3});
    if (i === 0) await expect(next).toHaveCount(0);
  }
  await tap(page, 'camera');
  await state(page, {dirty: false});
  await next.click();
  await expect(page.locator('.storybook-narrative')).toHaveText(choice.ending);
  await expect(page.locator('.picture-story')).toHaveAttribute('data-save', 'saved');
  await page.reload();
  await expect(page.locator('.storybook-narrative')).toHaveText(choice.ending);
});

import {expect, test} from '@playwright/test';
import {getStoryBook, getStoryChoice} from '../../src/domain/story-books';
import {action, completed, parkPair, pause, press, scene, state, tap, washJourney} from './valley-flows';

test.use({reducedMotion: 'reduce', viewport: {width: 390, height: 680}});
test('路口直达双车库，换顺序停车，回到真实三维地图', async ({page}) => {
  test.setTimeout(300000);
  await page.goto('/#/explore');
  await scene(page, 'welcome');
  await expect(action(page, 'driver')).toHaveCount(0);
  await page.getByRole('button', {name: '出发去小镇'}).click();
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
  await page.getByRole('button', {name: '打开车漆盒'}).click();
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
  await page.getByRole('button', {name: '打开车漆盒'}).click();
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

test('从静止开场选车、换漆、拍照，全程使用同一展台和作品架', async ({page}) => {
  test.setTimeout(240000);
  await page.goto('/index.html#/explore');
  await scene(page, 'welcome');
  await tap(page, 'greeting');
  await state(page, {mode: 'parked'});
  await expect(page.locator('.child-dock,.motor-world,[data-action=driver]')).toHaveCount(0);
  await page.getByRole('button', {name: '挑一辆车', exact: true}).click();
  const exhibit = page.locator('.vehicle-views[data-ready=true]');
  await expect(exhibit).toHaveAttribute('data-car', 'pickup', {timeout: 60000});
  const surface = page.locator('canvas.vehicle-webgl');
  const before = await surface.elementHandle();
  await page.getByRole('button', {name: '下一辆车', exact: true}).click();
  await expect(exhibit).toHaveAttribute('data-car', 'CAR01', {timeout: 60000});
  expect(await surface.evaluate((c, first) => c === first, before)).toBe(true);
  await page.getByRole('button', {name: '抽一辆惊喜车'}).click();
  await expect(exhibit).toHaveAttribute('data-car', /^CAR(?!01$)\d+$/, {timeout: 60000});
  const choice = await exhibit.getAttribute('data-car');
  await page.getByRole('button', {name: '打开车漆盒'}).click();
  await page.getByRole('button', {name: '立体车试红色', exact: true}).click();
  await expect(surface).toHaveAttribute('data-paint', '#df4145');
  await page.getByRole('button', {name: '进入摄影棚'}).click();
  await page.getByRole('button', {name: '拍下这辆车'}).click();
  await page.getByRole('link', {name: '查看刚保存的作品'}).click({timeout: 30000});
  await expect(page.locator('.boat-house .creation-card img')).toHaveAttribute('src', /^data:image\/jpeg/);
  await page.getByRole('link', {name: '看车', exact: true}).click();
  await expect(exhibit).toHaveAttribute('data-car', choice!, {timeout: 60000});
  await expect(surface).toHaveAttribute('data-paint', '#df4145');
});

test('自由兜风仅在选择跟车驾驶后响应踏板，换回原镜头松开油门', async ({page}) => {
  test.setTimeout(180000);
  await page.goto('/#/explore/trail?car=pickup');
  const c = await scene(page, 'trail');
  const pedal = page.getByRole('button', {name: '按住前进'});
  await expect(pedal).toHaveCount(0);
  await page.getByRole('button', {name: '进入跟车驾驶'}).click();
  await expect(c).toHaveAttribute('data-view', 'orbit');
  const p = await pedal.boundingBox();
  expect(p).toBeTruthy();
  await page.mouse.move(p!.x + p!.width / 2, p!.y + p!.height / 2);
  await page.mouse.down();
  try {
    await state(page, {manual: true, moving: true});
  } finally {
    await page.mouse.up();
  }
  await state(page, {manual: false, speed: 0});
  const x = await c.evaluate((el) => JSON.parse(el.dataset.sceneState!).x);
  expect(x).toBeGreaterThan(0);
  await page.getByRole('button', {name: '还原游戏视角'}).click();
  await expect(pedal).toHaveCount(0);
  await expect(c).toHaveAttribute('data-view', 'play');
  await state(page, {x, speed: 0});
});

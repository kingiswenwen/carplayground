import {expect, test} from '@playwright/test';
import {completed, parkPair, scene, state, tap, washJourney} from './valley-flows';

test.use({viewport:{width:402,height:874}, hasTouch:true, isMobile:true, reducedMotion:'reduce'});
test.setTimeout(180000);

test('过桥后刷新仍可一路洗车、停车，保留小车', async ({page}) => {
  // Software WebGL renders multiple scenes here. Keep each interaction deadline unchanged.
  test.slow(!!process.env.CI, 'Multi-scene WebGL on the CI software renderer');
  await page.goto('/#/explore/creek?car=pickup');
  await scene(page, 'creek');
  const next = page.locator('.activity-next');
  await expect(next).toHaveCount(0);
  await tap(page, 'wheel');
  await state(page, {passes:1, passing:false});
  await tap(page, 'wheel');
  await state(page, {angle:0});
  await page.getByRole('button',{name:'推车过桥',exact:true}).tap();
  await completed(page);
  await expect(next).toHaveText('下一站泡泡洗车房');
  await page.reload();
  await scene(page, 'creek');
  await expect(next).toBeInViewport({ratio:1});
  await next.tap();
  await scene(page, 'H03');
  await expect(next).toHaveCount(0);
  await washJourney(page);
  await expect(next).toHaveText('下一站彩旗小车库');
  await next.tap();
  await scene(page, 'E01');
  await expect(page).toHaveURL(/play\/E01\?car=pickup$/);
  await parkPair(page);
  await expect(next).toHaveText('下一站小车换个家');
});

test('双指只缩放游戏镜头，松手不触发点击', async ({page, context}) => {
  await page.goto('/#/explore/creek?car=pickup');
  const canvas = await scene(page, 'creek');
  const input = await context.newCDPSession(page);
  const fingers = (type:'touchStart'|'touchMove'|'touchEnd', gap?:number) =>
    input.send('Input.dispatchTouchEvent',{type,touchPoints:gap ? [-1,1].map((side,id)=>({id,x:201+side*gap,y:412})) : []});
  await fingers('touchStart',45);
  for (const gap of [55,65,75,85]) await fingers('touchMove',gap);
  await fingers('touchEnd');
  await expect(canvas).toHaveAttribute('data-zoom','154');
  expect(await page.evaluate(()=>[visualViewport!.scale,scrollX,scrollY])).toEqual([1,0,0]);
  await state(page, {passes:0, angle:0});
  await page.getByLabel('换个角度看').tap();
  await expect(canvas).toHaveAttribute('data-zoom','100');
});

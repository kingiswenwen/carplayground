import {expect, test} from '@playwright/test';
import {parkPair, scene, state, tap, washJourney} from './valley-flows';

test.use({viewport:{width:402,height:874}, hasTouch:true, isMobile:true, reducedMotion:'reduce'});
test.setTimeout(180000);

test('推车按钮过桥后自动进入洗车房，刷新仍可一路洗车、停车，保留小车', async ({page}) => {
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
  await scene(page, 'H03');
  await expect(page).toHaveURL(/play\/H03\?car=pickup$/);
  await page.reload();
  await scene(page, 'H03');
  await expect(next).toHaveCount(0);
  await washJourney(page);
  await scene(page, 'E01');
  await expect(page).toHaveURL(/play\/E01\?car=pickup$/);
  await parkPair(page);
  await scene(page, 'M01');
  await expect(page).toHaveURL(/play\/M01\?car=pickup$/);
  await state(page, {parked:[false, false]});
});

test('最后一站救援松手后立刻中断，回来能结算并回地图，再进可从头玩', async ({page}) => {
  await page.addInitScript(() => {
    localStorage.setItem('cartown-valley-v1/places/D03/town/pickup',
      JSON.stringify({connected:true, amount:1, solved:false}));
  });
  await page.goto('/#/play/D03?car=pickup');
  await scene(page, 'atlas');
  await expect(page).toHaveURL(/explore\/atlas\?car=pickup$/);
  await page.goto('/#/play/D03?car=pickup');
  await scene(page,'D03');
  await state(page,{connected:false, progress:0, out:false});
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

test('过桥后能重玩上一站，直接重进旧洗车存档能重置本局', async ({page}) => {
  await page.goto('/#/explore/creek?car=pickup');
  await scene(page, 'creek');
  await page.getByRole('button', {name:'推车过桥'}).tap();
  await scene(page, 'H03');
  await page.reload();
  await scene(page, 'H03');
  await page.getByRole('button', {name:/再玩一次.*开合桥/}).tap();
  await scene(page, 'creek');
  await state(page, {passes:0, angle:0, x:-5.58});
  await tap(page, 'wheel');
  await state(page, {passes:1, passing:false});
  const restart = page.getByRole('button', {name:'再玩一次', exact:true});
  await restart.tap();
  await scene(page, 'creek');
  await state(page, {passes:0, angle:0, x:-5.58});

  await page.goto('/#/stories');
  await expect(page.locator('.town-voices')).toBeVisible();
  await page.evaluate(() => localStorage.setItem('cartown-valley-v1/places/H03/town/pickup',
    JSON.stringify({solved:true, rinsed:true, dirt:Array(12).fill(3)})));
  await page.goto('/#/play/H03?car=pickup');
  await scene(page, 'H03');
  await state(page, {clean:0, foam:0});
  await tap(page, 'sponge');
  await state(page, {foam:3});
  await restart.tap();
  await scene(page, 'H03');
  await state(page, {clean:0, foam:0});
});

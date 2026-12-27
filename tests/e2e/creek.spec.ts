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

import {finishToy, toyButton} from './workshop-helpers';

async function point(stage: Locator, x: number, y: number) {
  return stage.evaluate((svg, [x,y]) => {
    const p = new DOMPoint(x,y).matrixTransform((svg as SVGSVGElement).getScreenCTM()!);
    return {x:p.x,y:p.y};
  }, [x,y]);
}

test.describe('溪谷触摸', () => {
  test.use({viewport:{width:320,height:720}, hasTouch:true, reducedMotion:'reduce'});
  test('新车第一次点泥坑只走一趟，停在手指下不会触发第二次点击',async({page})=>{
    await page.addInitScript(() => localStorage.setItem('carplayground-active-car-v1', 'CAR217'));
    await page.goto('/?classic=1#/explore');
    const mat = page.locator('.mat-field');
    await expect(mat.locator('.mat-car image')).toHaveAttribute('href',/car217/i);
    await toyButton(page,'开进泥坑').tap();
    await expect(mat).toHaveAttribute('data-muddy','true');
    await toyButton(page,'开去冲水').tap();
    await expect(mat).toHaveAttribute('data-muddy','false');
    await expect(toyButton(page,'推小车自由兜风')).toHaveAttribute('transform','translate(124 180)');
  });

  test('兜风、踩泥、冲水，再去溪谷带小熊回家 @smoke',async({page,browserName})=>{
    test.skip(browserName !== 'chromium', 'Uses Chromium touch dispatch');
    const touch = await page.context().newCDPSession(page);
    const button = (name:string) => toyButton(page,name);
    const move = async (name:string,to:{x:number;y:number}, cancel=false) =>
      drag(touch,await centre(button(name).locator('.toy-focus')),to,cancel);
    await page.goto('/?classic=1#/explore');
    const mat=page.locator('.mat-field');
    const car=button('推小车自由兜风');
    const original=await car.getAttribute('transform');
    await move('推小车自由兜风',await point(mat,420,272));
    await expect(car).not.toHaveAttribute('transform',original!);
    await button('开进泥坑').tap();
    await expect(mat).toHaveAttribute('data-muddy','true');
    await button('开去冲水').tap();
    await expect(mat).toHaveAttribute('data-muddy','false');
    await page.getByRole('link',{name:'出发去溪谷彩虹桥'}).tap();
    const stage = page.locator('.motor-stage');
    const driver = button('推车过桥');
    const end = await point(stage,536,238);
    await move('推车过桥',end);
    await expect(driver).toHaveAttribute('transform','translate(145 238)');
    const slot = await point(stage,236,260);
    await move('铺上星星木板',slot,true);
    await expect(button('敲响星星桥板')).toHaveCount(0);
    await move('铺上星星木板',slot);
    await expect(button('敲响星星桥板')).toBeVisible();
    await move('推车过桥',end);
    await expect(driver).toHaveAttribute('transform','translate(229 238)');
    await button('铺上太阳木板').tap();
    await button('铺上叶子木板').tap();
    await move('推车过桥',end);
    await expect(driver).toHaveAttribute('transform','translate(536 238)');
    await button('请小熊搭便车').tap();
    await expect(button('请小熊搭便车')).toHaveCount(0);
    await move('推车过桥',await point(stage,88,238));
    await expect(button('请小熊搭便车')).toHaveAttribute('transform','translate(76 174)');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
    await touch.detach();
  });
});

test('用键盘任意顺序铺板，轮子在第一处缺口前停下，完成后可以来回开 @smoke',async({page})=>{
  await page.goto('/?classic=1#/explore/creek');
  const key = (label:string) => toyButton(page,label).press('Enter');
  const car = toyButton(page,'推车过桥');
  await key('铺上叶子木板');
  await key('推车过桥');
  await expect(car).toHaveAttribute('transform','translate(229 238)');
  await expect(page.locator('.motor-caption')).toContainText('缺口');
  await key('铺上星星木板');
  await key('铺上太阳木板');
  await key('推车过桥');
  await expect(car).toHaveAttribute('transform','translate(536 238)');
  await key('推车过桥');
  await expect(car).toHaveAttribute('transform','translate(88 238)');
  await key('再玩一次');
  await expect(toyButton(page,'和小熊打招呼')).toBeVisible();
});

test('桥板拖偏后回到手边，落在中间时不会越过尚未铺好的第一块', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/?classic=1#/explore/creek');
  const plank = toyButton(page,'铺上叶子木板');
  const stage = page.locator('.motor-stage');
  for(const y of [90,260]){
    const p=await centre(plank.locator('.toy-focus'));
    const q=await point(stage,320,y);
    await page.mouse.move(p.x,p.y);
    await page.mouse.down();
    await page.mouse.move(q.x,q.y,{steps:6});
    await page.mouse.up();
    if(y===90) await expect(plank).toBeVisible();
  }
  await expect(toyButton(page,'敲响叶子桥板')).toBeVisible();
  await toyButton(page,'推车过桥').click();
  await expect(toyButton(page,'推车过桥')).toHaveAttribute('transform','translate(145 238)');
});

test('溪谷沿用家长选择的全站男声，第一句介绍搭桥和接小熊',async({page})=>{
  await page.goto('/#/parent');
  await page.getByRole('combobox', {name: '车名和兼容版音色'}).selectOption('male');
  await page.goto('/?classic=1#/explore/creek');
  await expect(page.locator('.motor-caption')).toContainText('搭桥，开车去接小熊');
  const clip = page.waitForResponse(response => /toy-creek-male(?:-[\w-]+)?\.mp3$/.test(new URL(response.url()).pathname));
  await page.getByRole('banner').getByRole('button',{name:'开启声音'}).click();
  expect((await clip).ok()).toBe(true);
  await toyButton(page,'停止朗读').click();
  await finishToy(page,'creek');
});

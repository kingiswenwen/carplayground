import {expect,test} from '@playwright/test';
import {scene, state, press, parkPair, tap} from './valley-flows';

test.use({viewport:{width:402,height:874},hasTouch:true,reducedMotion:'reduce'});
test.setTimeout(150000);

test('首次开声，点岛和子关报名字，停车庆祝后回地图插旗',async({page})=>{
  // Software WebGL renders multiple scenes here. Keep each interaction deadline unchanged.
  test.slow(!!process.env.CI, 'Multi-scene WebGL on the CI software renderer');
  await page.addInitScript(()=>{
    const spoken:string[]=[];
    Reflect.set(window,'kidLabels',spoken);
    Object.defineProperty(window,'speechSynthesis',{value:{
      getVoices:()=>[], cancel:()=>{},
      speak:(msg:SpeechSynthesisUtterance)=>{spoken.push(msg.text); msg.dispatchEvent(new Event('end'));},
    }});
  });
  await page.goto('/#/explore?car=CAR10');
  await scene(page,'welcome');
  const speaker=page.locator('.harbour-end');
  await expect(speaker).toContainText('点我开声音');
  await speaker.tap();
  await expect(speaker).toHaveAttribute('aria-pressed','true');
  await page.locator('.home-map').tap();
  await scene(page,'atlas');
  const names:string[]=[];
  page.on('request',r=>{
    const key = r.url().match(/\/(island-M01|pickPlace)-Serena/);
    if (key) names.push(key[1]);
  });
  await page.locator('[data-action=visit-M01]').tap();
  await expect.poll(()=>names.slice(0,2), {timeout:20000}).toEqual(['island-M01','pickPlace']);
  await state(page,{area:'garage'});
  const icons=page.locator('.map-picture');
  await expect(icons).toHaveCount(6);
  expect(await icons.evaluateAll(items=>new Set(items.map(el=>el.getAttribute('src'))).size)).toBe(6);
  await page.locator('[data-action=visit-E01]').tap();
  const surface=await scene(page,'E01');
  await expect(surface).toHaveAttribute('data-model','CAR10');
  await expect(surface).toHaveAttribute('data-player','pickup');
  await expect(page.locator('.play-map')).toBeInViewport({ratio:1});
  await parkPair(page);
  await expect(page.locator('.finish-badge')).toBeInViewport({ratio:1});
  await expect(page.locator('.activity-next')).toContainText('下一站');
  expect(await page.evaluate(()=>Reflect.get(window,'kidLabels'))).toEqual(['彩旗小车库','太棒了！下一站，小车换个家']);
  await page.locator('.finish-map').tap();
  await scene(page,'atlas');
  await expect(page.locator('[data-action=visit-M01] .map-flag')).toBeVisible();
  await page.locator('[data-action=visit-M01]').tap();
  await state(page,{area:'garage'});
  await expect(page.locator('[data-action=visit-E01] .map-flag')).toBeVisible();
  await page.goto('/#/explore');
  await scene(page,'welcome');
  await speaker.tap();
  await page.reload();
  await scene(page,'welcome');
  await expect(speaker).toHaveText('声音关');
});

test('桥放平才给车绿灯，小鸭全部走完才切换语音和灯光',async({page})=>{
  // Software WebGL renders multiple scenes here. Keep each interaction deadline unchanged.
  test.slow(!!process.env.CI, 'Multi-scene WebGL on the CI software renderer');
  await page.goto('/#/explore/creek');
  await scene(page,'creek');
  await state(page,{green:true,angle:0});
  await tap(page,'wheel');
  await state(page,{green:false,passes:1});
  await tap(page,'wheel');
  await state(page,{green:true,angle:0});
  await expect(page.locator('.valley')).toHaveAttribute('data-voice','bridgeReady');
  await page.goto('/#/play/E03');
  await scene(page,'E03');
  await state(page,{green:false});
  await expect(page.locator('.valley')).toHaveAttribute('data-voice','wordStop');
  await press(page,'duck0','duck1','duck2');
  await state(page,{green:true});
  await expect(page.locator('.valley')).toHaveAttribute('data-voice','wordGo');
});

test('从书架重新打开读过的绘本从第一幕开始，刷新保留本次进度',async({page})=>{
  await page.goto('/#/stories/ST09?step=3');
  const story=page.locator('.picture-story[data-save=saved]');
  await expect(story).toHaveAttribute('data-frame','3');
  await page.getByRole('link',{name:'回到绘本架',exact:true}).tap();
  await page.locator('a[href*="ST09"]').tap();
  await expect(story).toHaveAttribute('data-frame','0');
  await page.getByRole('button',{name:'下一幕',exact:true}).tap();
  await expect(story).toHaveAttribute('data-frame','1');
  await page.reload();
  await expect(story).toHaveAttribute('data-frame','1');
  const pictures=page.locator('.storybook-choice img');
  await expect(pictures).toHaveCount(2);
  for(const img of await pictures.all()) expect((await img.boundingBox())!.width).toBeGreaterThan(74);
});

test('九种颜色可筛选，清除后恢复 在展车型',async({page})=>{
  await page.goto('/#/cars');
  const chips=page.locator('.colour-hunt button');
  await expect(chips).toHaveCount(9);
  let count=0;
  for (const chip of await chips.all()){
    await chip.tap();
    await expect(chip).toHaveAttribute('aria-pressed','true');
    const n=await page.locator('.car-gallery-card').count();
    expect(n).toBeGreaterThan(0);
    count+=n;
  }
  expect(count).toBe(68);
  await page.getByRole('button',{name:'清除筛选'}).tap();
  await expect(page.locator('.car-gallery-card')).toHaveCount(68);
});

test('声音写入中断时，刷新还原最后一次选择并补写',async({page})=>{
  await page.goto('/#/explore');
  await scene(page,'welcome');
  const speaker=page.locator('.harbour-end');
  await speaker.tap();
  await expect(speaker).toHaveAttribute('aria-pressed','true');
  const pending=()=>page.evaluate(()=>localStorage.getItem('cartown-valley-v1/pending-sound'));
  await expect.poll(pending).toBeNull();
  await page.evaluate(()=>{
    const put=IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put=function(...args:Parameters<typeof put>){
      if(this.name==='settings')throw new DOMException('Interrupted write','AbortError');
      return put.apply(this,args);
    };
  });
  await speaker.tap();
  await expect(speaker).toHaveAttribute('aria-pressed','false');
  expect(JSON.parse((await pending())!).sound).toBe(false);
  await page.reload();
  await scene(page,'welcome');
  await expect(speaker).toHaveText('声音关');
  await expect.poll(pending).toBeNull();
  await page.reload();
  await scene(page,'welcome');
  await expect(speaker).toHaveText('声音关');
});

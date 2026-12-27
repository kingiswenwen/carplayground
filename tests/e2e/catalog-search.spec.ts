import {test,expect} from '@playwright/test';
import fs from 'node:fs';
const vehicleModels=JSON.parse(fs.readFileSync('content/vehicle-models.json','utf8')) as {id:string}[];

for(const width of [320,768,1440])test(`世界车库在 ${width}px 可搜索、筛选、打开新增车型和恢复空结果`,async({page})=>{
 test.setTimeout(90000);await page.setViewportSize({width,height:1000});await page.goto('/#/cars');
 const query=page.getByRole('searchbox',{name:'查找车型或品牌'}),cards=page.locator('.garage-paged .car-gallery-card');
 await expect(page.locator('.garage-count')).toContainText(`${vehicleModels.length} 款立体车`);
 expect(await query.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
 await page.getByRole('combobox',{name:'按品牌发源地筛选'}).click();await page.getByRole('option',{name:'中国',exact:true}).click();
 expect(await cards.count()).toBeGreaterThan(8);await expect(page.locator('.garage-pager')).toHaveCount(0);await query.fill('seal');await expect(cards).toHaveCount(1);
 await expect(cards.getByRole('img',{name:/同车型独立立体模型渲染图/})).toHaveAttribute('src',/rendered-cars\/car160-front-left\.webp/);
 await cards.first().click();await expect(page.locator('.vehicle-webgl[data-car=CAR160]')).toHaveAttribute('data-ready','true',{timeout:45000});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:test.info().outputPath(`catalog-expansion/world-catalog-${width}.png`),fullPage:true});
 await query.fill('不存在的车型');await expect(cards).toHaveCount(0);await expect(page.locator('.garage-empty')).toBeVisible();
 await expect(page.getByRole('button',{name:'下一组小车'})).toHaveCount(0);
 await page.getByRole('button',{name:'清除筛选',exact:true}).click();await expect(cards).toHaveCount(vehicleModels.length);
 await expect(query).toHaveValue('');await expect(page.getByRole('combobox',{name:'按品牌发源地筛选'})).toHaveText('世界各地');
 await query.fill('audi r8 coupe');await expect(cards).toHaveCount(1);await expect(cards.first()).toContainText('R8 Coupé');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('任意选中的车可以直接收藏，在车库打开并取消 @smoke',async({page})=>{
 test.setTimeout(90000);
 await page.goto('/#/cars');
 await page.getByRole('searchbox',{name:'查找车型或品牌'}).fill('seal');
 await page.locator('.garage-paged .car-gallery-card').click();
 await page.getByRole('button',{name:'收藏这辆车',exact:true}).click();
 await expect(page.getByRole('button',{name:'取消收藏',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('link',{name:'我的车库',exact:true}).click();
 const saved=page.getByRole('link',{name:/看看 .*Seal/i});
 await expect(saved).toHaveAttribute('href','#/cars/CAR160');
 await saved.click();
 await page.getByRole('button',{name:'取消收藏',exact:true}).click();
 await expect(page.getByRole('button',{name:'收藏这辆车',exact:true})).toHaveAttribute('aria-pressed','false');
 await page.getByRole('link',{name:'回车库',exact:true}).click();
 await expect(page).toHaveURL(/#\/garage$/);
 await expect(saved).toHaveCount(0);
 await page.getByRole('link',{name:'看车',exact:true}).click();
 await expect(page.locator('.vehicle-views')).toHaveAttribute('data-car','CAR160');
 await expect(page.getByRole('button',{name:'收藏这辆车',exact:true})).toHaveAttribute('aria-pressed','false');
});

test('窄屏一键找新车，组合搜索后可恢复整个车库',async({page})=>{
 await page.setViewportSize({width:320,height:720});
 await page.goto('/#/cars');
 const toggle=page.getByRole('button',{name:'只看新车',exact:true});
 const results=page.locator('.garage-results');
 const cards=page.locator('.garage-paged .car-gallery-card');
 await toggle.click();
 await expect(toggle).toHaveAttribute('aria-pressed','true');
 await expect(results).toContainText('71 款可选车型');
 await expect(cards.first()).toContainText('SU7');
 await cards.last().scrollIntoViewIfNeeded();
 await page.getByRole('searchbox',{name:'查找车型或品牌'}).fill('小米SU7');
 await expect(cards).toHaveCount(1);
 await expect(page.locator('.garage-pager')).toHaveCount(0);
 await cards.filter({hasText:'SU7'}).click();
 await expect(page.locator('.vehicle-views')).toHaveAttribute('data-car','CAR282');
 await expect(page.getByRole('button',{name:'听车身类型：四门电动轿车'})).toBeVisible();
 await expect(page.getByRole('link',{name:'带它去洗车',exact:true})).toHaveAttribute('href','#/play/H03?car=CAR282');
 await page.getByRole('button',{name:'清除筛选',exact:true}).click();
 await expect(toggle).toHaveAttribute('aria-pressed','false');
 await expect(results).toContainText('200 款可选车型');
 await expect(cards).toHaveCount(vehicleModels.length);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test.describe('平板选车', () => {
 test.use({hasTouch:true, reducedMotion:'reduce'});
 test('横竖屏都能滚到最后一辆车，新增车可以直接开去洗车', async({page})=>{
  test.setTimeout(120000);
  await page.setViewportSize({width:1180,height:820});
  await page.goto('/#/cars');
  const open = page.getByRole('button',{name:'换辆车',exact:true});
  await open.tap();
  await page.getByRole('button',{name:'只看新车',exact:true}).tap();
  const deck = page.locator('.collection-deck');
  const first = deck.getByRole('button',{name:'选择 小米 SU7，有独立立体模型'});
  for(const [width,height] of [[1180,820],[820,1180],[1024,768],[768,1024]]){
   await page.setViewportSize({width,height});
   await deck.evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
   await first.scrollIntoViewIfNeeded();
   await expect(first).toBeInViewport({ratio:1});
   await deck.locator('.car-gallery-card').last().scrollIntoViewIfNeeded();
   await expect(deck.locator('.car-gallery-card').last()).toBeInViewport({ratio:1});
   await deck.locator('.trip-choices').scrollIntoViewIfNeeded();
   await expect(deck.locator('.trip-choices')).toBeInViewport({ratio:1});
  }
  await first.tap();
  await expect(page.locator('canvas.vehicle-webgl[data-ready=true]')).toHaveAttribute('data-car','CAR282',{timeout:45000});
  await page.getByRole('link',{name:'带它去洗车'}).tap();
  await expect(page.locator('canvas.valley-play[data-ready=true]')).toHaveAttribute('data-model','CAR282',{timeout:60000});
 });
});

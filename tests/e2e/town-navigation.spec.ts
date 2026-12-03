import {test,expect} from '@playwright/test';
import fs from 'node:fs';
const inventory=JSON.parse(fs.readFileSync('docs/TOWN_ACTIVITY_INVENTORY.json','utf8')) as {proposedAreas:[string,string[]][]};
const places=['showroom','parking','workshop','wash','park','studio'];
for(const width of [320,768,1440])test(`六地点通向全部26项活动，保留选车与可触碰入口 ${width}px @smoke`,async({page})=>{
 test.setTimeout(60000);await page.setViewportSize({width,height:1000});
 await page.goto('/#/explore');
 const destinations=page.getByRole('navigation',{name:'选择小镇地点'}).getByRole('link');
 await expect(destinations).toHaveCount(6);
 for(let index=0;index<6;index++){
  const route=places[index],ids=inventory.proposedAreas[index][1] as string[];
  await page.goto(`/#/explore/${route}`);
  const links=page.locator('.picture-activities a');await expect(links).toHaveCount(ids.length);
  const hrefs=await links.evaluateAll(elements=>elements.map(a=>a.getAttribute('href')));
  expect(hrefs.map(href=>href!.match(/play\/([^?]+)/)![1])).toEqual(ids);
  for(const link of await links.all()){
   // Object/hand artwork may also be raster images. Verify the actual activity
   // cover rather than treating every decorative image as a second cover.
   const cover=link.locator('img.town-cover');await expect(cover).toHaveCount(1);
   await expect(cover).toHaveAttribute('src',/town\/activity-[A-Z]\d{2}\.webp$/);
   await link.scrollIntoViewIfNeeded();
   await expect.poll(()=>cover.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
   const box=(await link.boundingBox())!;expect(box.width).toBeGreaterThanOrEqual(100);expect(box.height).toBeGreaterThanOrEqual(100);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 }
});
test('场景图失败仍可进入活动，选搭桥会进入对应玩法 @smoke',async({page})=>{
 await page.route('**/media/town/wash.webp*',route=>route.abort());
 await page.goto('/#/explore/wash');await expect(page.getByRole('link',{name:'开车做一次养护',exact:true})).toBeVisible();
 await page.getByRole('link',{name:'开车做一次养护',exact:true}).click();await expect(page.locator('.town-workshop')).toHaveAttribute('data-mission','H03');
 await page.goto('/#/stories/ST02?step=1');
 await expect(page.getByRole('heading',{name:'桥中间空了一块'})).toBeVisible();
 await expect(page.locator('.storybook-picture img')).toHaveAttribute('src',/gift-gap(?:-[\w-]+)?\.webp$/);
 await page.getByRole('button',{name:'搭好木桥再走',exact:true}).click();
 await page.getByRole('link',{name:/一起玩/}).click();
 await expect(page).toHaveURL(/play\/T02\?story=ST02&step=2&car=/);
 await page.getByRole('link',{name:'回到故事',exact:true}).click();
 await expect(page.locator('.picture-story')).toHaveAttribute('data-frame','2');
});

test('小镇字体与场景共用版本化媒体路径，并能实际加载 @smoke',async({page})=>{
 const fonts:string[]=[];page.on('request',request=>{if(/town-sans-(regular|bold)\.woff$/.test(request.url()))fonts.push(request.url());});
 await page.goto('/#/explore');await expect(page.locator('.town-map-art img')).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>[...document.fonts].filter(font=>font.family.replaceAll('"','')==='Town Sans'&&font.status==='loaded').length)).toBe(2);
 const scene=await page.locator('.town-map-art img').getAttribute('src');
 const base=new URL(scene!,page.url()).href.replace(/town\.webp$/,'');
 expect(fonts).toHaveLength(2);for(const font of fonts)expect(font.startsWith(base)).toBe(true);
});

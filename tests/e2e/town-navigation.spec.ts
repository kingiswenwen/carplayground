import {test,expect} from '@playwright/test';
import fs from 'node:fs';
const inventory=JSON.parse(fs.readFileSync('docs/TOWN_ACTIVITY_INVENTORY.json','utf8')) as {proposedAreas:[string,string[]][]};
const places=['showroom','parking','workshop','wash','park','studio'];
for(const width of [320,768,1440])test(`六地点通向全部26项活动，保留选车与可触碰入口 ${width}px @smoke`,async({page})=>{
 test.setTimeout(60000);await page.setViewportSize({width,height:1000});
 await page.goto('/?classic=1#/explore');
 const destinations=page.getByRole('navigation',{name:'选择小镇地点'}).getByRole('link');
 await expect(destinations).toHaveCount(6);
 for(let index=0;index<6;index++){
  const route=places[index],ids=inventory.proposedAreas[index][1] as string[];
  await page.goto(`/?classic=1#/explore/${route}`);
  const links=page.locator('.motor-cards').first().getByRole('link');await expect(links).toHaveCount(ids.length);
  const hrefs=await links.evaluateAll(elements=>elements.map(a=>a.getAttribute('href')));
  expect(hrefs.map(href=>href!.match(/play\/([^?]+)/)![1])).toEqual(ids);
  for(const link of await links.all()){
   const cover=link.locator('.motor-card-art svg');
   await expect(cover).toBeVisible();
   await expect(link).toHaveAccessibleName(/.+/);
   await link.scrollIntoViewIfNeeded();
   const box=(await link.boundingBox())!;expect(box.width).toBeGreaterThanOrEqual(100);expect(box.height).toBeGreaterThanOrEqual(100);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 }
});
test('外部图标失效仍可进入活动，选搭桥会进入对应玩法 @smoke',async({page})=>{
 await page.route('**/play-icons/*.webp',route=>route.abort());
 await page.goto('/?classic=1#/explore/wash');await expect(page.getByRole('link',{name:'泡泡洗车房',exact:true})).toBeVisible();
 await page.getByRole('link',{name:'泡泡洗车房',exact:true}).click();await expect(page.locator('.motor-room')).toHaveAttribute('data-toy','H03');
 await page.goto('/?classic=1#/stories/ST02?step=1');
 await expect(page.getByRole('heading',{name:'桥中间空了一块'})).toBeVisible();
 await expect(page.locator('.storybook-picture img')).toHaveAttribute('src',/gift-gap(?:-[\w-]+)?\.webp$/);
 await page.getByRole('link',{name:'搭好木桥再走',exact:true}).click();
 await expect(page).toHaveURL(/play\/T02\?story=ST02&step=2&car=/);
 await page.getByRole('link',{name:'回到故事',exact:true}).click();
 await expect(page.locator('.picture-story')).toHaveAttribute('data-frame','2');
});

test('小镇字体与场景共用版本化媒体路径，并能实际加载 @smoke',async({page})=>{
 const fonts:string[]=[];page.on('request',request=>{if(/town-sans-(regular|bold)\.woff$/.test(request.url()))fonts.push(request.url());});
 await page.goto('/?classic=1#/explore');await expect(page.locator('.mat-field')).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>[...document.fonts].filter(font=>font.family.replaceAll('"','')==='Town Sans'&&font.status==='loaded').length)).toBe(2);
 const scene=await page.locator('.mat-field image').first().getAttribute('href');
 const base=new URL(scene!,page.url()).href.split('/media/')[0]+'/media/';
 expect(fonts).toHaveLength(2);for(const font of fonts)expect(font.startsWith(base)).toBe(true);
});

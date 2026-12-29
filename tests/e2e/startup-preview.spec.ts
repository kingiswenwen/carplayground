import {approvedIds} from '../../content/showroom.mjs';
import {expect,test} from '@playwright/test';
test('立体引擎仍在下载时已显示同车型预览，准备完成才允许立体观察 @smoke',async({page})=>{
 test.setTimeout(60000);
 let release!:()=>void;
 const waiting=new Promise<void>(resolve=>{release=resolve;});
 let intercepted=false;
 await page.route(/\/(?:assets\/VehicleStage-[^/]+\.js|src\/three\/VehicleStage\.tsx)(?:\?.*)?$/,async route=>{intercepted=true;await waiting;await route.continue();});
 try{
  await page.goto('/#/cars/CAR03',{waitUntil:'domcontentloaded'});
  const poster=page.locator('.vehicle-poster');
  await expect(poster).toBeVisible();
  await expect(poster).toHaveAttribute('src',/car03-front-left\.webp/);
  await expect.poll(()=>poster.evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect.poll(()=>intercepted).toBe(true);
  await expect(page.locator('.vehicle-webgl[data-ready=true]')).toHaveCount(0);
  release();
  await expect(page.locator('.vehicle-webgl[data-ready=true]')).toHaveAttribute('data-car','CAR03',{timeout:45000});
  await expect(poster).toHaveCount(0);
 }finally{release();}
});

test('大图延迟时全部展台仍有各自的预览，只预取当前大车',async({page})=>{
  let release!:()=>void;
  const waiting=new Promise<void>(resolve=>{release=resolve;});
  const requests:string[]=[];
  page.on('request',r=>{
    if (/\/models\/car03\.glb(?:\.parts\.json)?$/i.test(r.url())) requests.push(r.url());
  });
  await page.route(/\/rendered-cars\/car\d+-front-left\.webp$/,async route=>{
    await waiting;
    await route.continue();
  });
  try {
    await page.goto('/#/cars/CAR03',{waitUntil:'domcontentloaded'});
    const cards=page.locator('.car-gallery-card img');
    await expect(cards).toHaveCount(approvedIds.size);
    const thumbs = await cards.evaluateAll(imgs=>imgs.map(i=>getComputedStyle(i).backgroundImage));
    expect(new Set(thumbs).size).toBe(approvedIds.size);
    expect(thumbs.every(t=>t.includes('data:image/webp;base64,'))).toBe(true);
    await expect(page.locator('.vehicle-webgl[data-ready=true]')).toHaveAttribute('data-car','CAR03',{timeout:45000});
    expect(requests).toHaveLength(1);
    release();
    await expect.poll(()=>cards.first().evaluate(i=>(i as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await expect(cards.first()).toHaveCSS('background-image','none');
  } finally {release();}
});

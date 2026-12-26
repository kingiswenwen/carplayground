import {test,expect,type Page} from '@playwright/test';

async function listenerCounter(page:Page){
 const cdp=await page.context().newCDPSession(page);
 const documentId=(await cdp.send('Runtime.evaluate',{expression:'document',objectGroup:'lifecycle-regression'})).result.objectId!;
 const windowId=(await cdp.send('Runtime.evaluate',{expression:'window',objectGroup:'lifecycle-regression'})).result.objectId!;
 return {
  counts:async()=>({document:(await cdp.send('DOMDebugger.getEventListeners',{objectId:documentId})).listeners.length,window:(await cdp.send('DOMDebugger.getEventListeners',{objectId:windowId})).listeners.length}),
  dispose:()=>cdp.send('Runtime.releaseObjectGroup',{objectGroup:'lifecycle-regression'}),
 };
}

// CDP is Chromium-only. The standard Firefox/WebKit smoke filters intentionally
// do not collect this diagnostic; their interaction regressions run separately.
for(const [kind,rounds] of [['play',20],['viewer',10]] as const)test(`${kind} 反复进入退出不残留文档或窗口监听器 @lifecycle-chromium`,async({page})=>{
 // Keep every round and the first-frame checks, but bound the render surface
 // when the browser is running on a software WebGL device.
 test.setTimeout(60000 + rounds * 45000);
 await page.setViewportSize({width:390,height:700});
 await page.emulateMedia({reducedMotion:'reduce'});
 const valley = (place: 'welcome' | 'M01') =>
  page.locator(`.valley[data-ready="true"] canvas.valley-play[data-place="${place}"][data-ready="true"]`);
 await page.goto('/#/explore');
 await expect(valley('welcome')).toBeVisible({timeout:45000});
 const counter=await listenerCounter(page);let baseline:Awaited<ReturnType<typeof counter.counts>>|undefined;
 try{
  for(let round=1;round<=rounds;round++){
   await page.evaluate(route=>{location.hash=route;},kind==='play'?'/play/M01?car=CAR01&view=3d':'/cars/CAR01');
   if (kind==='play') {
    await expect(valley('M01')).toBeVisible({timeout:45000});
    await page.getByRole('button',{name:'暂停',exact:true}).click();
    await page.getByRole('link',{name:'回到小镇',exact:true}).click();
   } else {
    await expect(page.locator('canvas.vehicle-webgl')).toHaveAttribute('data-ready','true',{timeout:45000});
    await page.getByRole('link',{name:'汽车小镇首页',exact:true}).click();
   }
   await expect(valley('welcome')).toBeVisible({timeout:45000});
   await expect(page.locator('canvas')).toHaveCount(1);
   await expect(page.locator('canvas.vehicle-webgl')).toHaveCount(0);
   // Warm once: app-global handlers may be installed on the first real gesture.
   if(!baseline)baseline=await counter.counts();
   else await expect.poll(()=>counter.counts(),{message:`${kind} round ${round} must release its own handlers`}).toEqual(baseline);
  }
  console.log(`${kind} listener cleanup`,JSON.stringify({rounds,baseline,final:await counter.counts()}));
 }finally{await counter.dispose();}
});

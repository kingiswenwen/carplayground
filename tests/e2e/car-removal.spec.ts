import {test,expect} from '@playwright/test';

const removed=['CAR05','CAR118','CAR216','CAR171','CAR02','CAR04','CAR16','CAR17','CAR20','CAR25','CAR19','CAR162','CAR190','CAR193','CAR42','CAR166','CAR176','CAR78','CAR279','CAR282','CAR230','CAR11','CAR06'];
test('选车目录保留24款，下架车型不再出现在搜索结果',async({page})=>{
 await page.goto('/#/cars');
 await expect(page.locator('.garage-count')).toContainText('24 款立体车');
 await expect(page.locator('.garage-reference-switch')).toHaveCount(0);
 const search=page.getByRole('searchbox',{name:'查找车型或品牌'});
 for(const name of ['普锐斯','Tesla Model 3','奥迪 RS5','Chiron Profilée','296 GTB','750S','MX-5 RF','F8 Tributo','Alpine A110','Nissan Z','Huracán','Karmann Ghia','Macan','Levante','Portofino','Peugeot 205','RS3 Sportback','Skyline GT-R','SU7','宏光','好猫','Cybertruck','宝马 i8','R8 Coupé']){
  await search.fill(name);await expect(page.locator('.garage-paged .car-gallery-card')).toHaveCount(0);
 }
});

test('取消车型的旧详情链接不显示车辆，旧玩法链接回退到保留车型',async({page})=>{
 for(const id of removed){
  await page.goto('/#/cars/'+id);
  await expect(page.getByRole('link',{name:'回到乐园',exact:true})).toBeVisible();
  await expect(page.locator('.vehicle-views')).toHaveCount(0);
 }
 await page.goto('/?classic=1#/play/H03?car=CAR166&view=2d');
 await expect(page.locator('.motor-room')).toHaveAttribute('data-toy','H03');
 await expect(page.locator('.motor-stage image').first()).toHaveAttribute('href', /car01/i);
});

test('换漆只给在展车型增加筛选颜色，旧选车和旧漆色不恢复下架车',async({page})=>{
 await page.addInitScript(()=>{
  localStorage.setItem('carplayground-active-car-v1','CAR216');
  const coat=(brightness:number)=>JSON.stringify({hue:280,saturation:80,brightness,finish:'gloss'});
  localStorage.setItem('cartown-valley-v1/coat/CAR216',coat(10));
  localStorage.setItem('cartown-valley-v1/coat/CAR213',coat(90));
 });
 await page.goto('/#/cars');
 await expect(page.locator('.vehicle-views')).toHaveAttribute('data-car','CAR01');
 const colors=page.getByRole('group',{name:'按颜色找车'});
 await expect(colors.getByRole('button',{name:'黑色'})).toHaveCount(0);
 await colors.getByRole('button',{name:'紫色'}).click();
 await expect(page.locator('.car-gallery-card')).toHaveCount(1);
 await expect(page.locator('.car-gallery-card')).toContainText('日产 奇骏');
});

test('旧收藏被过滤，旧海报保留文字图案并可导出，不重新显示下架车或替换为其他车',async({page})=>{
 await page.goto('/#/cars');
 await expect(page.getByRole('button',{name:'开启声音',exact:true})).toBeEnabled();
 await page.evaluate(()=>new Promise<void>((resolve,reject)=>{
  const open=indexedDB.open('carplayground-local-v1');open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{const db=open.result,tx=db.transaction(['favorites','creations'],'readwrite');
   for(const carId of ['CAR216','CAR171','CAR118','CAR02','CAR16','CAR83','CAR190','CAR42','CAR78','CAR282','CAR279','CAR230'])tx.objectStore('favorites').put({carId,at:new Date().toISOString()});
   tx.objectStore('creations').put({id:'removed-vehicle-art',kind:'poster',carId:'CAR216',background:'#eef1d6',caption:'我的小星星',marks:[{x:.5,y:.5,color:'#367cc1',shape:'star'}],createdAt:new Date().toISOString(),version:1});
   tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>{db.close();reject(tx.error);};};
 }));
 await page.goto('/#/garage');await page.reload();
 const card=page.locator('.creation-card');await expect(card).toHaveCount(1);
 await expect(card).toContainText('我的小星星');await expect(card).toContainText('这辆车已下架');
 await expect(card.locator('.artwork').locator('.car-picture,img:not(.art-mark)')).toHaveCount(0);
 const star=card.locator('img.art-mark.mark-star');
 await expect(star).toHaveAttribute('src',/^data:image\/png;base64,/);
 await expect.poll(()=>star.evaluate((image:HTMLImageElement)=>image.naturalWidth)).toBe(64);
 await expect(page.locator('.garage-car')).toHaveCount(0);
 const download=page.waitForEvent('download');await card.getByRole('button',{name:'下载图片',exact:true}).click();
 expect((await download).suggestedFilename()).toMatch(/^carplayground-poster-.*\.png$/);
 await expect(card.getByRole('status')).toContainText('图片已准备好下载');
});

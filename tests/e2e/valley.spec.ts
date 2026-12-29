import {expect, test} from '@playwright/test';
import {lines} from '../../src/domain/discovery';
import {paintColor} from '../../src/domain/showroom-paint';
import {action, completed, parkPair, pause, pointAt, press, scene, state, tap, washJourney} from './valley-flows';

test.use({reducedMotion: 'reduce', viewport: {width: 390, height: 680}});
test('路口直达双车库，换顺序停车，回到真实三维地图', async ({page}) => {
  test.setTimeout(300000);
  await page.goto('/#/explore');
  await scene(page, 'welcome');
  await expect(action(page, 'driver')).toHaveCount(0);
  await page.getByRole('button', {name: '出发去小镇'}).click();
  await scene(page, 'fork');
  await tap(page, 'garage');
  await scene(page, 'M01');
  await completed(page, false);
  await parkPair(page);
  await scene(page, 'M02');
  await pause(page, '小镇地图');
  await scene(page, 'atlas');
  await expect(page.locator('.valley-access [data-action^="visit-"]:not([hidden])')).toHaveCount(12);
  await tap(page, 'visit-M01');
  await expect(page.locator('.town-again .bonus')).toContainText('车库排队');
  await page.getByRole('button', {name: '关闭', exact: true}).click();
  await state(page, {area: 'town', region: 'bay'});
  await expect(action(page, 'visit-M01').locator('.map-flag')).toBeVisible();
});

test('图鉴选 CAR10，带漆进洗车房，十二处都要擦完再冲净', async ({page}) => {
  test.setTimeout(300000);
  await page.goto('/#/cars');
  const search = page.getByRole('searchbox', {name: '查找车型或品牌'});
  await search.fill('AMG GT');
  await page.getByRole('button', {name: /选择 梅赛德斯-AMG GT Coupé/}).click();
  await expect(page.locator('.vehicle-views[data-ready=true]')).toHaveAttribute('data-car', 'CAR10', {
    timeout: 45000,
  });
  await page.getByRole('button', {name: '打开车漆盒'}).click();
  await page.getByRole('button', {name: '立体车试蓝色', exact: true}).click();
  await page.getByRole('link', {name: '带它去洗车', exact: true}).click();
  const car = await scene(page, 'H03');
  await expect(car).toHaveAttribute('data-model', 'CAR10');
  await state(page, {foam: 0, clean: 0});
  await washJourney(page);
  await scene(page, 'E01');
  await page.goBack();
  await expect(page).toHaveURL(/#\/cars$/);
  await expect(search).toHaveValue('AMG GT');
  await expect(page.locator('.vehicle-views[data-ready=true]')).toHaveAttribute('data-car', 'CAR10', {
    timeout: 45000,
  });
  await page.getByRole('button', {name: '打开车漆盒'}).click();
  await expect(page.getByRole('button', {name: '立体车试蓝色', exact: true})).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('从绘本进入画室，暂停可回原故事，两种轮印和拍照后能读到所选结局', async ({page}) => {
  test.setTimeout(240000);
  const ending = lines.firstRed+lines['ST11-3'];
  await page.goto('/#/stories/ST11?step=1');
  await page.getByRole('link', {name:'用两色轮印回信', exact: true}).click();
  await scene(page, 'A02');
  await pause(page, '回到故事');
  await expect(page.locator('.picture-story')).toHaveAttribute('data-frame', '2');
  await expect(page.locator('.picture-story')).toHaveAttribute('data-choice', 'ink');
  await page.getByRole('link', {name: /一起玩/}).click();
  await scene(page, 'A02');
  const next = page.getByRole('link', {name: '继续故事', exact: true});
  await expect(next).toHaveCount(0);
  // Running across a paint well changes ink, only a mark outside it counts.
  for (const [i, key] of ['ArrowRight', 'ArrowLeft'].entries()) {
    await press(page, 'ink' + i);
    await state(page, {ink: i});
    const pen = action(page, 'pen');
    if (i === 0) {
      for (let n = 0; n < 4; n++) await pen.press(key);
    } else {
      // Reproduce a burst on a slow display before the next animation frame.
      await pen.focus();
      await pen.evaluate((button, direction) => {
        for (let n = 0; n < 4; n++) {
          button.dispatchEvent(new KeyboardEvent('keydown', {key: direction, repeat: n > 0, bubbles: true}));
        }
      }, key);
    }
    await state(page, {printed: i === 0 ? 1 : 3});
    if (i === 0) await expect(next).toHaveCount(0);
  }
  await tap(page, 'camera');
  await state(page, {dirty: false});
  await next.click();
  await expect(page.locator('.storybook-narrative')).toHaveText(ending);
  await expect(page.locator('.picture-story')).toHaveAttribute('data-save', 'saved');
  await page.reload();
  await expect(page.locator('.storybook-narrative')).toHaveText(ending);
});

test('从静止开场选车、换漆、拍照，全程使用同一展台和作品架', async ({page}) => {
  test.setTimeout(240000);
  await page.goto('/index.html#/explore');
  await scene(page, 'welcome');
  await tap(page, 'greeting');
  await state(page, {mode: 'parked'});
  await expect(page.locator('.child-dock,.motor-world,[data-action=driver]')).toHaveCount(0);
  await page.getByRole('button', {name: '挑一辆车', exact: true}).click();
  const exhibit = page.locator('.vehicle-views[data-ready=true]');
  await expect(exhibit).toHaveAttribute('data-car', 'pickup', {timeout: 60000});
  const surface = page.locator('canvas.vehicle-webgl');
  const before = await surface.elementHandle();
  await page.getByRole('button', {name: '下一辆车', exact: true}).click();
  await expect(exhibit).toHaveAttribute('data-car', 'CAR213', {timeout: 60000});
  expect(await surface.evaluate((c, first) => c === first, before)).toBe(true);
  await page.getByRole('button', {name: '抽一辆惊喜车'}).click();
  await expect(exhibit).toHaveAttribute('data-car', /^CAR(?!213$)\d+$/, {timeout: 60000});
  const choice = await exhibit.getAttribute('data-car');
  await page.getByRole('button', {name: '打开车漆盒'}).click();
  await page.getByRole('button', {name: '立体车试红色', exact: true}).click();
  await expect(surface).toHaveAttribute('data-paint', '#df4145');
  await page.getByRole('button', {name: '进入摄影棚'}).click();
  await page.getByRole('button', {name: '拍下这辆车'}).click();
  await page.getByRole('link', {name: '查看刚保存的作品'}).click({timeout: 30000});
  await expect(page.locator('.boat-house .creation-card img')).toHaveAttribute('src', /^data:image\/jpeg/);
  await page.getByRole('link', {name: '看车', exact: true}).click();
  await expect(exhibit).toHaveAttribute('data-car', choice!, {timeout: 60000});
  await expect(surface).toHaveAttribute('data-paint', '#df4145');
});

test('自由兜风仅在选择跟车驾驶后响应踏板，换回原镜头松开油门', async ({page}) => {
  test.setTimeout(180000);
  await page.goto('/#/explore/trail?car=pickup');
  const c = await scene(page, 'trail');
  const pedal = page.getByRole('button', {name: '按住前进'});
  await expect(pedal).toHaveCount(0);
  await page.getByRole('button', {name: '进入跟车驾驶'}).click();
  await expect(c).toHaveAttribute('data-view', 'orbit');
  const p = await pedal.boundingBox();
  expect(p).toBeTruthy();
  await page.mouse.move(p!.x + p!.width / 2, p!.y + p!.height / 2);
  await page.mouse.down();
  try {
    await state(page, {manual: true, moving: true});
    // Speed can be nonzero one frame before the rounded position changes.
    await expect.poll(() => c.evaluate((el) => JSON.parse(el.dataset.sceneState!).x), {timeout: 45000}).toBeGreaterThan(0);
  } finally {
    await page.mouse.up();
  }
  await state(page, {manual: false, speed: 0});
  const x = await c.evaluate((el) => JSON.parse(el.dataset.sceneState!).x);
  expect(x).toBeGreaterThan(0);
  await page.getByRole('button', {name: '还原游戏视角'}).click();
  await expect(pedal).toHaveCount(0);
  await expect(c).toHaveAttribute('data-view', 'play');
  await state(page, {x, speed: 0});
});

test.describe('触屏车库', () => {
  test.use({hasTouch: true, viewport: {width: 820, height: 1180}});
  test('大屏地图丢失绘图上下文后自动重建，保留选车并用完整模型进入洗车房', async ({page}) => {
    test.setTimeout(150000);
    await page.setViewportSize({width: 1032, height: 1376});
    await page.goto('/#/explore/atlas?car=CAR201');
    const map = await scene(page, 'atlas');
    await expect(map).toHaveAttribute('data-render-mode', 'miniature');
    const first = await map.elementHandle();
    const lost = await map.evaluate((node) => {
      const gl = (node as HTMLCanvasElement).getContext('webgl2');
      const extension = gl?.getExtension('WEBGL_lose_context');
      extension?.loseContext();
      return !!extension;
    });
    expect(lost).toBe(true);
    await expect(page.locator('canvas.valley-play[data-ready=true]')).toHaveAttribute(
      'data-render-mode',
      'recovery',
      {timeout: 35000},
    );
    const current = await scene(page, 'atlas');
    expect(await current.evaluate((node, old) => node !== old, first)).toBe(true);
    await expect(page.locator('.valley-access [data-action^="visit-"]:not([hidden])')).toHaveCount(12);
    await expect(page.locator('.valley-error')).toHaveCount(0);
    await tap(page, 'visit-H03');
    const wash = await scene(page, 'H03');
    await expect(wash).toHaveAttribute('data-render-mode', 'standard');
    await expect(wash).toHaveAttribute('data-model', 'CAR201');
    await expect(action(page, 'sponge')).toBeEnabled();
  });
  test('同一张地图连续两次失败会停下来供手动重试', async ({page}) => {
    test.setTimeout(120000);
    await page.goto('/#/explore/atlas?car=pickup&area=garage');
    const map = await scene(page, 'atlas');
    await map.dispatchEvent('webglcontextlost');
    const recovered = page.locator('canvas.valley-play[data-render-mode=recovery][data-ready=true]');
    await expect(recovered).toBeVisible({timeout: 30000});
    await expect(action(page, 'visit-D02')).toHaveCount(1);
    await recovered.dispatchEvent('webglcontextlost');
    await expect(page.locator('.valley-error')).toBeVisible();
    await expect(page.locator('.valley-play')).toHaveCount(0);
    await page.getByRole('button', {name: '再试一次', exact: true}).click();
    await scene(page, 'atlas');
    await expect(action(page, 'visit-D02')).toHaveCount(1);
  });
  test('从开场挑车时首次分配画布失败，自动重建同一辆小镇皮卡', async ({page}) => {
    test.setTimeout(180000);
    await page.goto('/#/explore');
    await scene(page, 'welcome');
    await page.evaluate(() => {
      const proto = HTMLCanvasElement.prototype;
      const get = proto.getContext;
      let refused: HTMLCanvasElement | undefined;
      Reflect.set(proto, 'getContext', function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        if (type.startsWith('webgl') && location.hash.startsWith('#/explore/motors')) {
          refused ??= this;
          if (this === refused) return null;
          document.documentElement.dataset.newCanvas = 'true';
          proto.getContext = get;
        }
        return Reflect.apply(get, this, [type, ...args]);
      });
    });
    await page.getByRole('button', {name: '挑一辆车', exact: true}).tap();
    const stage = page.locator('canvas.vehicle-webgl[data-ready=true]');
    await expect(stage).toHaveAttribute('data-car', 'pickup', {timeout: 60000});
    await expect(page.locator('html')).toHaveAttribute('data-new-canvas', 'true');
    await expect(page.getByRole('button', {name: '放大车模'})).toBeEnabled();
    await expect(page.getByRole('button', {name: '重试立体模型'})).toHaveCount(0);
    await expect(page.locator('canvas.vehicle-webgl')).toHaveCount(1);
  });

  test('开场进入车库先释放旧画布，选车和路口中断后只自动恢复一次', async ({page}) => {
    test.setTimeout(300000);
    await page.addInitScript((coat) => {
      localStorage.setItem('cartown-valley-v1/coat/CAR228', JSON.stringify(coat));
    }, {...paintColor('#f08b2c'), finish: 'gloss'});
    await page.goto('/#/explore?car=CAR228');
    const home = await scene(page, 'welcome');
    await expect(home).toHaveAttribute('data-model', 'CAR228');
    await home.evaluate((node) => {
      const previous = (node as HTMLCanvasElement).getContext('webgl2')!;
      const proto = HTMLCanvasElement.prototype;
      const get = proto.getContext;
      Reflect.set(proto, 'getContext', function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        if (type === 'webgl2' && this !== node) {
          document.documentElement.dataset.oldReleased = String(previous.isContextLost());
          proto.getContext = get;
        }
        return Reflect.apply(get, this, [type, ...args]);
      });
    });
    await page.getByRole('button', {name: '挑一辆车', exact: true}).tap();
    const studio = page.locator('canvas.vehicle-webgl[data-ready=true]');
    const checkCar = async () => {
      await expect(studio).toHaveAttribute('data-car', 'CAR228', {timeout: 60000});
      await expect(studio).toHaveAttribute('data-paint', '#f08b2c');
      await expect(page.locator('canvas.vehicle-webgl')).toHaveCount(1);
    };
    await checkCar();
    await expect(page.locator('html')).toHaveAttribute('data-old-released', 'true');
    const first = await studio.elementHandle();
    await studio.dispatchEvent('webglcontextlost');
    await expect.poll(() => first!.evaluate((el) => el.isConnected)).toBe(false);
    await checkCar();
    await expect(studio).toHaveAttribute('data-quality', 'simple');
    await studio.dispatchEvent('webglcontextlost');
    const retry = page.getByRole('button', {name: '重试立体模型'});
    await expect(retry).toBeVisible({timeout: 15000});
    await expect(studio).toHaveCount(0);
    await retry.tap();
    await checkCar();
    await page.getByRole('link', {name: '开这辆车出发'}).tap();
    const fork = await scene(page, 'fork');
    await fork.dispatchEvent('webglcontextlost');
    const rebuilt = page.locator('canvas.valley-play[data-render-mode=recovery][data-ready=true]');
    await expect(rebuilt).toHaveAttribute('data-model', 'CAR228', {timeout: 60000});
    await expect(action(page, 'river')).toBeInViewport({timeout: 20000});
    await expect(page.locator('canvas')).toHaveCount(1);
  });

  test('iPad 尺寸的换车箭头轻触一次只走一格，滑出取消，键盘仍可用', async ({page}) => {
    test.setTimeout(120000);
    await page.setViewportSize({width: 1032, height: 1376});
    await page.goto('/#/explore/motors?car=pickup');
    const next = page.getByRole('button', {name: '下一辆车', exact: true});
    const prev = page.getByRole('button', {name: '上一辆车', exact: true});
    const current = page.locator('.vehicle-views[data-ready=true]');
    const shown = (id: string) => expect(current).toHaveAttribute('data-car', id, {timeout: 45000});
    await shown('pickup');
    await next.tap();
    await shown('CAR213');
    await next.tap();
    await shown('CAR163');
    await prev.tap();
    await shown('CAR213');
    const point = (await next.boundingBox())!;
    const touch = {
      pointerType: 'touch',
      pointerId: 27,
      isPrimary: true,
      button: 0,
      clientX: point.x + point.width / 2,
      clientY: point.y + point.height / 2,
    };
    await next.dispatchEvent('pointerdown', touch);
    await next.dispatchEvent('pointerup', {...touch, clientX: point.x - 84});
    await shown('CAR213');
    await next.press('Enter');
    await shown('CAR163');
    // A touch can deliver just the pointer pair, with no mouse event.
    await next.dispatchEvent('pointerdown', touch);
    await next.dispatchEvent('pointerup', touch);
    await shown('CAR181');
  });
  test('车架和车带预览随真实漆面切换，重新打开和还原原色也一致', async ({page}) => {
    test.setTimeout(170000);
    await page.goto('/#/cars/CAR01');
    const turntable = page.locator('.vehicle-webgl[data-car="CAR01"][data-ready=true]');
    const sample = page.locator('.roller[data-step="0"] img');
    const bay = page.locator('.garage-paged .selected .model-bay');
    const tile = bay.locator('img');
    const tapButton = (name: string) => page.getByRole('button', {name, exact: true}).click();
    await expect(turntable).toHaveCount(1, {timeout: 60000});
    const colours = async () =>
      sample.evaluate(async (element) => {
        const img = element as HTMLImageElement;
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 77;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, 128, 77);
        const pixels = ctx.getImageData(0, 0, 128, 77).data;
        let gold = 0,
          blue = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          const [r, g, b, a] = pixels.subarray(i, i + 4);
          if (a < 160) continue;
          if (r > b + 75 && g > b + 42) gold++;
          if (b > r + 66 && g > r + 17) blue++;
        }
        return {gold, blue};
      });
    await expect(sample).toHaveAttribute('src', /car01-front-left\.webp/);
    expect((await colours()).gold).toBeGreaterThan(400);
    await tapButton('打开车漆盒');
    await tapButton('立体车试蓝色');
    await tapButton('回到选车带');
    await expect(sample).toHaveAttribute('src', /^data:image\/(webp|png);base64,/, {timeout: 20000});
    const mixed = await sample.getAttribute('src');
    expect((await colours()).blue).toBeGreaterThan(400);
    await expect(tile).toHaveAttribute('src', mixed!);
    await page.reload();
    await expect(turntable).toHaveAttribute('data-paint', '#3798e8', {timeout: 60000});
    await expect(sample).toHaveAttribute('src', mixed!);
    await tapButton('换辆车');
    await expect(tile).toBeInViewport();
    await expect(tile).toHaveAttribute('src', mixed!);
    await expect(page.locator('.model-bay canvas[data-car]')).toHaveCount(0);
    const b = (await bay.boundingBox())!;
    await page.mouse.move(b.x + b.width * 0.73, b.y + b.height * 0.55);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width * 0.31, b.y + b.height * 0.55, {steps: 7});
    await page.mouse.up();
    await expect(bay.locator('canvas')).toHaveAttribute('data-car', 'CAR01', {timeout: 25000});
    await expect(bay).toBeInViewport();
    await tapButton('回到展台');
    await tapButton('打开车漆盒');
    await tapButton('精细调色');
    await tapButton('还原原色');
    await tapButton('回到选车带');
    await expect(turntable).toHaveAttribute('data-paint', 'original');
    await expect(sample).toHaveAttribute('src', /car01-front-left\.webp/);
    await expect(tile).toHaveAttribute('src', /car01-front-left\.webp/);
    expect((await colours()).gold).toBeGreaterThan(400);
    await expect(bay.locator('canvas[data-car]')).toHaveCount(0);
  });
});

// Playwright schedules files concurrently. Keep the two full-size bridge
// runs with parking and washing so they don't compete for the same software
// renderer on CI. Each test keeps a fresh context and independent retries.
test.describe('平板触摸与车漆升级', () => {
  test.use({hasTouch: true, viewport: {width: 1032, height: 1376}});

  test('旧版接熊存档可重新过桥，触屏没有补发点击也能打开暂停和重玩', async ({page}) => {
    test.setTimeout(300000);
    await page.addInitScript(() => {
      localStorage.setItem('cartown-valley-v1/places/creek/town/pickup',
        JSON.stringify({solved:true, arrived:true, x:5.69, bear:true, passes:1}));
      localStorage.setItem('cartown-valley-v1/trip', JSON.stringify({model:'pickup', guest:true}));
    });
    await page.goto('/#/explore/creek?car=pickup');
    await scene(page, 'creek');
    await state(page, {x:-5.58, aboard:false, passes:0});
    await press(page, 'wheel');
    await state(page, {passes: 1, passing: false});
    await press(page, 'wheel');
    await state(page, {angle: 0, green:true});

    const pause = page.getByRole('button', {name: '暂停', exact: true});
    const rect = (await pause.boundingBox())!;
    const pointer = {
      pointerType: 'touch', pointerId: 11, isPrimary: true, button: 0,
      clientX: rect.x + rect.width / 2, clientY: rect.y + rect.height / 2,
    };
    const dialogue = page.getByRole('dialog');
    await pause.dispatchEvent('pointerdown', pointer);
    await pause.dispatchEvent('pointercancel', pointer);
    await pause.dispatchEvent('pointerup', pointer);
    await expect(dialogue).not.toBeVisible();
    await pause.dispatchEvent('pointerdown', pointer);
    await pause.dispatchEvent('pointerup', {...pointer, clientX: rect.x + rect.width + 16});
    await expect(dialogue).not.toBeVisible();

    // Send only the events that a touch can deliver under load in a WKWebView.
    await pause.dispatchEvent('pointerdown', pointer);
    await pause.dispatchEvent('pointerup', pointer);
    await expect(dialogue.getByRole('button', {name: '重新玩'})).toBeVisible();
    await dialogue.getByRole('button', {name: '继续玩'}).tap();
    await expect(dialogue).not.toBeVisible();
    await pause.press('Enter');
    await dialogue.getByRole('button', {name: '重新玩'}).tap();
    await completed(page, false);
    await scene(page, 'creek');
    await state(page, {returned: false, aboard: false, passes: 0});
    await tap(page, 'car');
    await scene(page, 'H03');
  });

  test('转动镜头和横竖屏切换后能触摸开桥、合桥和推车', async ({page}) => {
    test.setTimeout(300000);
    await page.goto('/#/explore/creek?car=pickup');
    const canvas = await scene(page, 'creek');
    const wheel = action(page, 'wheel');
    const diameter = (await wheel.boundingBox())!.width;
    const touch = async (id: string) => {
      const point = await pointAt(page, id);
      await page.touchscreen.tap(point.x, point.y);
    };
    await page.getByRole('button', {name: '换个角度看'}).tap();
    await expect(canvas).toHaveAttribute('data-view', 'orbit', {timeout: 60000});
    await page.setViewportSize({width: 1376, height: 1032});
    await expect(canvas).toHaveAttribute('data-viewport', '1376x1032', {timeout: 60000});
    await expect(wheel).toHaveCSS('width', diameter + 'px');
    await touch('wheel');
    await state(page, {passes: 1, passing: false});

    await page.setViewportSize({width: 1032, height: 1376});
    await expect(canvas).toHaveAttribute('data-viewport', '1032x1376', {timeout: 60000});
    await page.getByRole('button', {name: '还原游戏视角'}).tap();
    await expect(canvas).toHaveAttribute('data-view', 'play', {timeout: 60000});
    await expect(wheel).toHaveCSS('height', diameter + 'px');
    await touch('wheel');
    await state(page, {angle: 0});
    await touch('car');
    await scene(page, 'H03');
  });

  test('升级后保留旧车的自选漆色，等待新展车时也使用新车身', async ({page}) => {
    test.setTimeout(120000);
    await page.addInitScript((coat) => {
      const key = 'cartown-valley-v1/';
      localStorage.setItem(key + 'trip', JSON.stringify({model: 'CAR201'}));
      localStorage.setItem(key + 'coat/CAR201', JSON.stringify(coat));
      localStorage.setItem(key + 'badge/v1/CAR201', JSON.stringify({
        tag: '#f08b2c/gloss', model: 'previous-mesh', image: 'data:image/webp;base64,UklGRjIAAAA=',
      }));
    }, {...paintColor('#f08b2c'), finish: 'gloss'});

    let release!: () => void;
    const loading = new Promise<void>((resolve) => { release = resolve; });
    await page.route(/\/models\/car201\.glb[^/?]*(?:\?|$)/, async (route) => {
      await loading;
      await route.continue();
    });
    try {
      await page.goto('/#/explore');
      const welcome = await scene(page, 'welcome');
      await expect(welcome).toHaveAttribute('data-model', 'CAR201');
      await page.evaluate(() => {
        const observer = new MutationObserver(() => {
          const car = document.querySelector<HTMLCanvasElement>('.vehicle-webgl[data-ready=true]');
          if (!car) return;
          observer.disconnect();
          document.documentElement.dataset.firstPaint = car.dataset.paint;
        });
        observer.observe(document.body, {subtree: true, attributes: true, attributeFilter: ['data-ready']});
      });
      await page.getByRole('button', {name: '挑一辆车', exact: true}).tap();
      const poster = page.locator('.vehicle-poster[data-model=CAR201]');
      await expect(poster).toHaveAttribute('src', /^data:image[/](webp|png);base64,/);
      const inspect = async (element: HTMLElement | SVGElement) => {
        const image = element as HTMLImageElement;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = 140;
        canvas.height = 84;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(image, 0, 0, 140, 84);
        const data = ctx.getImageData(0, 0, 140, 84).data;
        let orange = 0;
        for (let i = 0; i < data.length; i += 4) {
          const [r, g, b, a] = data.subarray(i, i + 4);
          if (a > 150 && r > g + 26 && g > b + 19) orange++;
        }
        return {orange, corner: data[3], width: image.naturalWidth};
      };
      const large = await poster.evaluate(inspect);
      expect(large.corner).toBe(0);
      expect(large.orange).toBeGreaterThan(450);
      expect(large.width).toBeGreaterThanOrEqual(720);
      const badge = await page.locator('.roller[data-step="0"] img').evaluate(inspect);
      expect(badge.orange).toBeGreaterThan(450);
      expect(badge.width).toBeLessThan(large.width);
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cartown-valley-v1/badge/v1/CAR201')!).image.length))
        .toBeLessThanOrEqual(16128);
      release();
      await expect(page.locator('html')).toHaveAttribute('data-first-paint', '#f08b2c', {timeout: 60000});
      await expect(page.locator('.vehicle-webgl[data-ready=true]')).toHaveAttribute('data-car', 'CAR201');
    } finally {
      release();
    }
  });
});

test('开场三枚按钮只收到触摸按下、松开，也能各进入一次并带上选车', async ({page}) => {
  test.setTimeout(300000);
  const entry = '/#/explore?car=CAR228';
  await page.goto(entry);
  for (const [title, destination] of [
    ['出发去小镇', 'fork'],
    ['挑一辆车', 'motors'],
    ['小镇地图', 'atlas'],
  ]) {
    const button = page.getByRole('button', {name: title, exact: true});
    await expect(button).toBeVisible({timeout: 60000});
    const rect = (await button.boundingBox())!;
    const finger = {
      pointerType: 'touch', pointerId: 9, isPrimary: true, button: 0,
      clientX: rect.x + rect.width / 2, clientY: rect.y + rect.height / 2,
    };
    await button.dispatchEvent('pointerdown', finger);
    await button.dispatchEvent('pointercancel', finger);
    await button.dispatchEvent('pointerup', finger);
    await expect(page).toHaveURL(/#\/explore\?car=CAR228$/);
    await button.dispatchEvent('pointerdown', finger);
    await button.dispatchEvent('pointerup', finger);
    await expect(page).toHaveURL(new RegExp('#/explore/' + destination + '[?]car=CAR228$'), {timeout: 15000});
    if (destination === 'motors') {
      await expect(page.locator('.vehicle-webgl[data-ready=true]')).toHaveAttribute('data-car', 'CAR228', {timeout: 60000});
    } else {
      const car = page.locator('canvas.valley-play[data-ready=true]');
      await expect(car).toHaveAttribute('data-place', destination, {timeout: 60000});
      await expect(car).toHaveAttribute('data-model', 'CAR228');
    }
    await page.goBack();
    await expect(page).toHaveURL(/#\/explore\?car=CAR228$/);
  }
});

test('在工具架上连续轻触四次，海绵和花洒都按顺序处理四块车身', async ({page}) => {
  test.setTimeout(300000);
  await page.goto('/#/play/H03?car=CAR201');
  await scene(page, 'H03');
  // Keep tapping the same physical hook while the tool travels over the car.
  const fourTaps = async (id: string) => {
    const at = await pointAt(page, id);
    for (let n = 0; n < 4; n++) await page.mouse.click(at.x, at.y);
  };
  await fourTaps('sponge');
  await state(page, {foam: 12, clean: 0});
  await page.setViewportSize({width: 760, height: 400});
  await expect(page.locator('.valley-play')).toHaveAttribute('data-viewport', '760x400', {timeout: 60000});
  await tap(page, 'turn');
  await fourTaps('shower');
  await state(page, {foam: 0, clean: 12, dry:false});
  await page.getByRole('button',{name:'毛巾擦干',exact:true}).click();
  await scene(page, 'E01');
  await expect(page).toHaveURL(/play\/E01\?car=CAR201$/);
});

import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium, expect} from '@playwright/test';
import {verifyPackage, sha256} from './release-lib.mjs';

const [directory, address, output] = process.argv.slice(2);
if (!directory || !address || !output) throw Error('Usage: node scripts/audit-delivery.mjs <release-directory> <local-preview-origin> <new-report.json>');
const origin = new URL(address).origin;
if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname)) throw Error('Use an isolated local preview for synthetic-record auditing');
try {await fs.access(output); throw Error('Refusing to replace an existing audit report');} catch (error) {if (error.code !== 'ENOENT') throw error;}
const manifest = await verifyPackage(directory);
const report = {generatedAt: new Date().toISOString(), appReleaseId: manifest.appReleaseId, contentReleaseId: manifest.contentReleaseId,
  sourceCommit: manifest.sourceCommit, packageManifestSha256: sha256(await fs.readFile(path.join(directory, 'manifest.json'))),
  scope: 'Local immutable package, desktop Chromium with 390x844 CSS viewport; no physical device, CDN or family acceptance',
  network: {downloadMbps: 10, uploadMbps: 10, latencyMs: 100, cacheDisabled: true, compression: false, cpuThrottling: false}, performance: [], failures: []};
const browser = await chromium.launch({headless: true});
report.browserVersion = browser.version();
async function checkVersion(page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.appReleaseId)).toBe(manifest.appReleaseId);
  assert.equal(await page.evaluate(() => document.documentElement.dataset.contentReleaseId), manifest.contentReleaseId);
}
async function coldStart(route, selector) {
  const context = await browser.newContext({viewport: {width: 390, height: 844}});
  try {
    const page = await context.newPage(), errors = [], externalRequests = [];
    page.on('pageerror', error => errors.push(error.message));
    context.on('request', request => {const url = new URL(request.url()); if (['http:', 'https:'].includes(url.protocol) && url.origin !== origin) externalRequests.push({origin: url.origin, path: url.pathname});});
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', {cacheDisabled: true});
    await cdp.send('Network.emulateNetworkConditions', {offline: false, latency: 100, downloadThroughput: 1250000, uploadThroughput: 1250000});
    let releaseStage = () => {};
    if (route === '/cars') {
      const held = new Promise(resolve => { releaseStage = resolve; });
      await page.route('**/assets/VehicleStage-*.js', async request => {
        await held;
        await request.continue();
      });
    }
    await page.goto(`${origin}/#${route}`, {waitUntil: 'domcontentloaded'});
    await checkVersion(page);
    const elapsedMs = await page.locator(selector).first().evaluate(async image => {
      await image.decode();
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return Math.round(performance.now());
    }).finally(releaseStage);
    await page.waitForLoadState('networkidle');
    const snapshot = await page.evaluate(() => ({overflow: document.documentElement.scrollWidth > innerWidth,
      resources: performance.getEntriesByType('resource').map(entry => ({path: new URL(entry.name).pathname, initiator: entry.initiatorType,
        encodedBytes: entry.encodedBodySize, transferredBytes: entry.transferSize, durationMs: Math.round(entry.duration)}))}));
    const imageBytes = snapshot.resources.filter(resource => resource.initiator === 'img').reduce((sum, resource) => sum + resource.encodedBytes, 0);
    return {elapsedMs, imageBytes, workshopLoaded: snapshot.resources.some(resource => /\/TownWorkshop[^/]*\.js$/.test(resource.path)), ...snapshot, errors, externalRequests};
  } finally {await context.close();}
}
async function privacy() {
  const context = await browser.newContext({viewport: {width: 390, height: 844}});
  const requests = [], blockedExternalRequests = [], dataLeaks = [], sockets = [], errors = [];
  const markers = {nickname: 'audit-only-nickname-7f062', observation: 'audit-only-observation-5ef03', caption: 'audit-only-artwork-9e32c'};
  context.on('request', request => {
    const url = new URL(request.url()), body = request.postData() || '';
    requests.push({origin: url.origin, path: url.pathname, method: request.method(), kind: request.resourceType()});
    for (const [field, marker] of Object.entries(markers)) if ((request.url() + body).includes(marker)) dataLeaks.push({field, origin: url.origin, path: url.pathname, method: request.method()});
  });
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (['http:', 'https:'].includes(url.protocol) && url.origin !== origin) {
      blockedExternalRequests.push({origin: url.origin, path: url.pathname});
      return route.abort();
    }
    return route.continue();
  });
  try {
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('websocket', socket => {const url = new URL(socket.url()); sockets.push({origin: url.origin, path: url.pathname});});
    await page.goto(`${origin}/#/parent`); await checkVersion(page);
    await page.getByRole('textbox', {name: '档案昵称（可留空）'}).fill(markers.nickname);
    await page.getByRole('button', {name: '保存昵称', exact: true}).click();
    await expect(page.getByRole('region', {name: '本机档案与观察'}).getByRole('status')).toContainText('档案已保存在这台设备');
    await page.goto(`${origin}/#/cars/CAR03`);
    await page.getByRole('button', {name: '我喜欢这辆车', exact: true}).click();
    await expect(page.getByRole('button', {name: '已放进车库', exact: true})).toBeVisible();
    await page.emulateMedia({reducedMotion: 'reduce'});
    const press = (name) => page.getByRole('button', {name, exact: true}).click();
    const complete = () => expect(page.locator('.workshop-finish')).toBeVisible();

    await page.goto(`${origin}/#/play/P01`);
    await press('放开小车');
    await press('粗糙路面');
    await press('放开小车');
    await complete();
    await page.goto(`${origin}/#/play/A02`);
    await press('上方画纸');
    const upper = page.locator('[data-route="start-north"]');
    if (await upper.isVisible()) await upper.click();
    await complete();
    await page.getByText('家长观察', {exact: true}).click();
    await page.getByRole('textbox', {name: '记录孩子刚才的想法'}).fill(markers.observation);
    await press('保存观察');
    await expect(page.getByText('观察已保存在这台设备。')).toBeVisible();

    await page.goto(`${origin}/#/play/A01?car=CAR03`);
    await press('岔路口');
    const turn = page.locator('[data-route="entry-junction"]');
    if (await turn.isVisible()) await turn.click();
    await press('拍摄位');
    const route = page.locator('[data-route="junction-finish"]');
    if (await route.isVisible()) await route.click();
    await press('拍下这辆车');
    await complete();
    await page.getByRole('textbox', {name: '海报名称（可留空）'}).fill(markers.caption);
    await press('保存海报');
    await expect(page.getByRole('button', {name: '已存到车库', exact: true})).toBeDisabled();
    await page.goto(`${origin}/#/stories/ST01?step=3`);
    await page.getByRole('button', {name: '故事看完啦', exact: true}).click();
    await expect(page.getByRole('status')).toContainText('已经记在这台设备');
    await page.goto(`${origin}/#/parent`); await page.reload();
    await expect(page.getByRole('textbox', {name: '档案昵称（可留空）'})).toHaveValue(markers.nickname);
    await expect(page.locator('.observations')).toContainText(markers.observation);
    const event = page.waitForEvent('download');
    await page.getByRole('button', {name: '导出本机备份', exact: true}).click();
    const download = await event, backup = JSON.parse(await fs.readFile(await download.path(), 'utf8'));
    assert.equal(backup.profile.nickname, markers.nickname);
    assert.equal(backup.observations[0].text, markers.observation);
    assert.equal(backup.creations[0].caption, markers.caption);
    assert.deepEqual(backup.favorites.map(row => row.carId), ['CAR03']);
    assert.equal(backup.sessions.filter(row => row.state === 'completed' || row.state === 'participated').length, 3);
    assert.equal(backup.storyProgress[0].finished, true);
    await page.waitForLoadState('networkidle');
    const mutations = requests.filter(request => !['GET', 'HEAD'].includes(request.method));
    return {scope: 'Synthetic records in a fresh isolated browser profile; external attempts are intercepted and still counted',
      actions: ['save profile', 'favorite car', 'complete core activity', 'save observation', 'save artwork', 'finish story', 'reload', 'export backup'],
      requests: requests.length, methods: [...new Set(requests.map(request => request.method))], origins: [...new Set(requests.map(request => request.origin))],
      blockedExternalRequests, mutationRequests: mutations, canaryLeaks: dataLeaks, webSockets: sockets, serviceWorkers: context.serviceWorkers().length,
      syntheticRecordsConfirmedInExport: true, errors,
      passed: !blockedExternalRequests.length && !mutations.length && !dataLeaks.length && !sockets.length && !context.serviceWorkers().length && !errors.length};
  } finally {await context.close();}
}
try {
  for (const [route, selector] of [['/explore', '.town-mobile-building img'], ['/cars', '.vehicle-poster']]) {
    const samples = [];
    for (let attempt = 0; attempt < 3; attempt++) samples.push(await coldStart(route, selector));
    const medianElapsedMs = samples.map(sample => sample.elapsedMs).sort((a, b) => a - b)[1];
    const budgetPassed = medianElapsedMs <= 3000 && samples.every(sample => sample.imageBytes <= 1500000 && !sample.workshopLoaded && !sample.overflow && !sample.errors.length && !sample.externalRequests.length);
    report.performance.push({route, medianElapsedMs, samples, budgetPassed});
    if (!budgetPassed) report.failures.push(`Desktop first-screen budget: ${route}`);
  }
  report.privacy = await privacy();
  if (!report.privacy.passed) report.failures.push('Private-record network boundary');
} catch (error) {report.failures.push(error.message);}
finally {
  await browser.close();
  report.passed = report.failures.length === 0;
  await fs.mkdir(path.dirname(path.resolve(output)), {recursive: true});
  await fs.writeFile(output, JSON.stringify(report, null, 2) + '\n', {flag: 'wx'});
  console.log(JSON.stringify({appReleaseId: report.appReleaseId, performance: report.performance.map(({route, medianElapsedMs, samples, budgetPassed}) => ({route, medianElapsedMs, imageBytes: samples.map(sample => sample.imageBytes), budgetPassed})), privacyPassed: report.privacy?.passed, failures: report.failures}));
}
assert(report.passed, 'Audit failed; inspect the preserved report');

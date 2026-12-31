import pw from '/opt/node-tools/node_modules/playwright/index.js';
const { chromium } = pw; const [, , out, q, zip] = process.argv;
const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'], proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined });
const c = await b.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true, locale: 'en-US' }); const p = await c.newPage();
p.on('pageerror', e => console.log('ERR', String(e).slice(0, 200))); p.on('requestfailed', r => console.log('FAIL', r.url().slice(0, 120), r.failure()?.errorText));
const t0 = Date.now(); const s = () => ((Date.now() - t0) / 1000).toFixed(0) + 's';
try {
  await p.goto('https://freetreegenerator.com/?' + q, { waitUntil: 'domcontentloaded', timeout: 60000 }); console.log('strona', s());
  await p.waitForFunction(() => ['ready', 'failed'].includes(window.floraState), null, { timeout: 90000 }); console.log('stan', await p.evaluate(() => window.floraState), s());
  await p.waitForFunction(() => ['ready', 'failed'].includes(window.floraTextures), null, { timeout: 60000 }).catch(() => console.log('tekstury: brak'));
  await p.screenshot({ path: out + '.png', timeout: 60000 }).catch(e => console.log('zrzut', String(e).slice(0, 100)));
  await p.waitForFunction(() => { const d = document.querySelector('#download'); return d && !d.disabled; }, null, { timeout: 60000 });
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 90000 }), p.click('#download', { timeout: 30000 })]);
  await d.saveAs(out + '.glb'); console.log('glb', d.suggestedFilename(), s());
  if (zip) { await p.click('#download-more', { timeout: 30000 }); await p.waitForTimeout(1500); console.log((await p.evaluate(() => [...document.querySelectorAll('button,a,[role=menuitem]')].filter(e => e.offsetParent && /LOD|kit|zip|three|blender/i.test(e.textContent)).map(e => (e.id || '') + ':' + e.textContent.trim().slice(0, 80)))).join('\n')); }
} catch (e) { console.log('BŁĄD', String(e).slice(0, 400), s()); await p.screenshot({ path: out + '-blad.png' }).catch(() => {}); }
await b.close();

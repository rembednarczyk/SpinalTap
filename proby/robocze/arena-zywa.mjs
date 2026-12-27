import { createRequire } from 'node:module'
const { chromium } = createRequire('/home/user/SpinalTap/package.json')(process.env.PW || 'playwright')
const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {})
const p = await (await b.newContext({ viewport: { width: 806, height: 347 }, hasTouch: true, ignoreHTTPSErrors: false })).newPage()
p.on('pageerror', e => console.log('blad', e.message.slice(0, 200)))
await p.goto('https://seki-senshi.onrender.com/?arena=oslona&godzina=13', { timeout: 60000 }).catch(e => console.log(e.message.slice(0, 200)))
for (let i = 0; i < 5; i++) { await p.waitForTimeout(15000); const t = await p.evaluate(() => document.body.innerText.slice(0, 300)); if (true) console.log(i, JSON.stringify(t)) }
await p.screenshot({ path: process.argv[2], timeout: 60000 }).catch(e => console.log(e.message.slice(0, 100)))
await b.close()

import re
t=open('v-petla-obraz.mjs').read()
a=t.index("let r0 = 12345"); b=t.index("await b.close()")
t=t[:a]+'''
writeFileSync(`${process.argv[1].replace(/[^/]*$/, '')}v-petla-k-wzor.png`, await page.screenshot());
for (const k of [0.875,0.88,0.883,0.883,0.886,0.89,0.9,0.86,0.93,0.96,0.99]) {
  const h = await page.evaluate((k) => { const d = window.__d; d.at = Math.floor(d.frame * k); return d.hits; }, k);
  await page.waitForFunction((h) => window.__d.hits > h, h, { timeout: 20000 }).catch(() => 0);
  const o = []; for (const ms of [300, 1200, 4000]) { await page.waitForTimeout(ms); o.push(rozn(w, await zdj()).toFixed(2)); }
  console.log(k, await page.evaluate(() => window.__d.co), 'po 0,3 / 1,5 / 5,5 s:', o.join(' / '));
  if (+o[2] > 1.5) writeFileSync(`${process.argv[1].replace(/[^/]*$/, '')}v-petla-k-${k}.png`, await page.screenshot());
}
'''+t[b:]
open('v-petla-obraz2.mjs','w').write(t)

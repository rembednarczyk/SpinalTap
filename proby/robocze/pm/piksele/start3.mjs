const { serve, chromium, LAUNCH_ARGS } = await import(process.env.ZDJECIA_LIB);
const site = await serve(process.env.DIST_PO);
const b = await chromium.launch({ args: LAUNCH_ARGS });
const p = await (await b.newContext({ viewport: { width: 900, height: 405 }, deviceScaleFactor: 2400 / 900 })).newPage();
p.on("pageerror", (e) => console.log("[błąd strony]", e.stack?.slice(0, 800)));
p.on("console", (m) => { if (!/skins/.test(m.text())) console.log("[k]", m.text().slice(0, 500)); });
await p.goto(`${site.url}?seed=3&touch&quality=high&weather=rain&look=full&traffic=off&piksele=0.7,ostro`);
for (let i = 0; i < 9; i++) {
  await new Promise((r) => setTimeout(r, 5000));
  console.log(i, await Promise.race([p.evaluate(() => { const c = document.querySelector("canvas"), s = window.__seki; if (i_click()) {} function i_click(){ for (const n of ["New Game","Start"]) { const b=[...document.querySelectorAll('[data-testid="title-screen"] button')].find((x)=>x.textContent?.trim()===n&&!x.disabled); if(b) b.click(); } } const P = window.__kamera?._postProcesses.filter(Boolean).filter((q) => !q.isReady()).map((q) => q.name + "|" + (q.getEffect()?.getCompilationError() ?? "") + "|" + q.getEffect()?._isReady) ?? null; return JSON.stringify([P, document.body.innerText.slice(0,120), c.width, c.height, s?.ready, s?.state?.().screen, s?.frames?.()]); }), new Promise((r) => setTimeout(() => r("strona stoi"), 4000))]));
}
await b.close(); site.stop();

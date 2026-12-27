import { chromium } from "/tmp/claude-0/s/999399459739/scratchpad/v-arena3r2/tools/zdjecia/src/game.ts";
import { serve, LAUNCH_ARGS } from "/tmp/claude-0/s/999399459739/scratchpad/v-arena3r2/tools/zdjecia/src/game.ts";
import { writeFileSync } from "node:fs";
const out = "/tmp/claude-0/s/999399459739/scratchpad/v-a3r2";
const site = await serve("/tmp/claude-0/s/999399459739/scratchpad/v-arena3r2/packages/app/dist");
const start = async (ctx, q) => { const p = await ctx.newPage(); const req = [], err = []; p.on("request", (r) => req.push(r.url())); p.on("pageerror", (e) => err.push(e.message)); const t = Date.now(); await p.goto(site.url + q); await p.waitForFunction(() => window.__arena?.ready === true, null, { timeout: 90000 }); return { p, req, err, s: ((Date.now() - t) / 1000).toFixed(1) }; };
for (const sit of ["stop", "oslona", "auto"]) {
  const b = await chromium.launch({ args: LAUNCH_ARGS }); const ctx = await b.newContext({ viewport: { width: 800, height: 360 } });
  const cold = await start(ctx, "?arena=" + sit + "&godzina=13"); await cold.p.close(); const warm = await start(ctx, "?arena=" + sit + "&godzina=13");
  console.log(sit, "zimny", cold.s, "ciepły", warm.s, "żądań", cold.req.length, warm.req.length, cold.err, warm.err); await b.close();
}
const b = await chromium.launch({ args: LAUNCH_ARGS });
{ // gra zwykła
  const p = await b.newPage(); const req = []; p.on("request", (r) => req.push(r.url())); await p.goto(site.url); await p.waitForTimeout(15000); console.log("gra: żądań", req.length, "arena:", req.filter((u) => /arena/i.test(u))); await p.close(); }
for (const [w, h] of [[800, 360], [360, 800]]) { // panel PL dotykiem
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const { p, err } = await start(ctx, "?arena=oslona&godzina=13&quality=low");
  const part = (id) => p.locator('[data-arena="' + id + '"]');
  await part("tempo").selectOption("0.5"); await part("play").tap(); await p.waitForTimeout(1500); await part("play").tap(); const t1 = await part("time").textContent(); await part("step").tap(); const t2 = await part("time").textContent(); await part("view").tap(); await p.waitForTimeout(300);
  await p.screenshot({ path: out + "/panel-" + w + ".png" }); await part("hour").selectOption("22"); await p.waitForFunction(() => /^0/.test(document.querySelector('[data-arena="time"]').textContent)); console.log(w, h, t1, t2, p.url().split("?")[1], err); await ctx.close();
}
for (const [sit, from] of [["stop", 60], ["cios", 70]]) { // wahanie przy 0,1
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); let held = []; window.__man = false; window.requestAnimationFrame = (f) => window.__man ? held.push(f) : raf((n) => window.__man ? held.push(f) : f(n)); window.__pump = (ms) => { const h = held; held = []; window.__t = (window.__t ?? performance.now()) + ms; for (const f of h) f(window.__t); }; });
  await p.goto(site.url + "?arena=" + sit + "&godzina=13"); await p.waitForFunction(() => window.__arena?.ready === true, null, { timeout: 90000 }); await p.evaluate(() => { window.__man = true; }); await p.waitForTimeout(400);
  for (let i = 0; i < from; i++) await p.evaluate(() => document.querySelector('[data-arena="step"]').click());
  await p.evaluate(() => { const s = document.querySelector('[data-arena="tempo"]'); s.value = "0.1"; s.dispatchEvent(new Event("change")); window.__pump(1); document.querySelector('[data-arena="play"]').click(); });
  for (let i = 0; i < 24; i++) { const u = await p.evaluate(() => { window.__pump(1000 / 60); return document.getElementById("game-canvas").toDataURL("image/png"); }); writeFileSync(out + "/slow-" + sit + "-" + String(i).padStart(2, "0") + ".png", Buffer.from(u.split(",")[1], "base64")); }
  await p.close();
}
await b.close(); site.stop();

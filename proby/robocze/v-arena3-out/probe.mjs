import { chromium } from "/tmp/claude-0/s/999399459739/scratchpad/v-arena3/node_modules/@playwright/test/index.mjs";
import { serve, LAUNCH_ARGS } from "/tmp/claude-0/s/999399459739/scratchpad/v-arena3/tools/zdjecia/src/game.ts";
import { statSync } from "node:fs";
const [mode, dist, out] = process.argv.slice(2);
const site = await serve(dist); const b = await chromium.launch({ args: LAUNCH_ARGS });
const open = async (c, url) => { const p = await c.newPage(); const js = new Set(), bad = [], errs = [];
  p.on("request", (r) => { const u = new URL(r.url()); if (/\.(js|css)$/.test(u.pathname)) js.add(u.pathname.slice(1)); });
  p.on("response", (r) => r.status() >= 400 && bad.push(r.url())); p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  const t = Date.now(); await p.goto(site.url + url); return { p, js, bad, errs, t }; };
if (mode === "game") {
  const c = await b.newContext({ viewport: { width: 800, height: 450 } }); const g = await open(c, "?quality=low&weather=clear");
  await g.p.waitForFunction(() => [...document.querySelectorAll("button")].some((e) => e.offsetParent && e.textContent.trim().length > 2), null, { timeout: 200000 });
  const s = (Date.now() - g.t) / 1000; await g.p.waitForTimeout(8000); await g.p.screenshot({ path: `${out}/game-${dist.includes("main") ? "przed" : "po"}.png`, timeout: 90000 }).catch((e) => console.log("bez zrzutu"));
  const f = [...g.js]; console.log(JSON.stringify({ dist, start: s, pliki: f.length, bajty: f.reduce((n, x) => n + statSync(`${dist}/${x}`).size, 0), arena: f.filter((x) => /arena/.test(x)), arenaGlobal: await g.p.evaluate(() => typeof window.__arena), przyciski: await g.p.evaluate(() => [...document.querySelectorAll("button")].map((e) => e.textContent.trim()).slice(0, 8)), bledy: g.errs.slice(0, 5), zle: g.bad.slice(0, 5) }));
}
if (mode === "arena") for (const sit of ["stop", "oslona", "auto"]) {
  const c = await b.newContext({ viewport: { width: 800, height: 360 }, hasTouch: true });
  for (const kind of ["zimny", "cieply"]) { const g = await open(c, `?arena=${sit}&godzina=13`); await g.p.waitForFunction(() => window.__arena?.ready === true, null, { timeout: 90000 });
    console.log(sit, kind, (Date.now() - g.t) / 1000, "bledy", g.errs.length, g.errs[0] ?? "", "404", g.bad.length); await g.p.close(); }
  await c.close();
}
if (mode === "panel") for (const [w, h, sit] of [[800, 360, "cios"], [360, 800, "oslona"], [800, 360, "auto"]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const g = await open(c, `?arena=${sit}&godzina=22`); const { p } = g; await p.waitForFunction(() => window.__arena?.ready === true, null, { timeout: 90000 });
  const part = (id) => p.locator(`[data-arena="${id}"]`); const time = () => part("time").textContent();
  await part("tempo").selectOption("0.1"); await part("play").tap(); await p.waitForTimeout(1500); const slow = await time(); await part("play").tap(); const stopped = await time();
  await part("view").tap(); await part("tempo").selectOption("1"); await part("play").tap(); await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/tel-${w}x${h}-${sit}.png`, timeout: 60000 });
  await p.waitForFunction(() => { const [a, z] = document.querySelector('[data-arena="time"]').textContent.replace(" s", "").split(" / "); return a === z; }, null, { timeout: 90000 }); const end = await time();
  await p.setViewportSize({ width: h, height: w }); await p.waitForTimeout(800); await p.screenshot({ path: `${out}/tel-${w}x${h}-${sit}-obrot.png`, timeout: 60000 });
  await part("play").tap(); await p.waitForTimeout(4000); const again = await time(); await part("hour").selectOption("5"); await p.waitForFunction(() => /^0[.,]00/.test(document.querySelector('[data-arena="time"]').textContent), null, { timeout: 60000 });
  const boxes = await p.evaluate(() => [...document.querySelectorAll("[data-arena]")].filter((e) => e.tagName !== "DIV").map((e) => { const r = e.getBoundingClientRect(); return [e.dataset.arena, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }));
  console.log(JSON.stringify({ w, h, sit, slow, stopped, end, again, url: p.url().split("?")[1], scroll: await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]), boxes, bledy: g.errs.slice(0, 3) })); await c.close();
}
await b.close(); site.stop();

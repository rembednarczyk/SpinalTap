// node b1.mjs <params> <w> <h> <dpr> <prefix>
import { writeFileSync } from "node:fs";
const { chromium, serve, LAUNCH_ARGS } = await import("/tmp/claude-0/s/999399459739/scratchpad/v-piksele/tools/zdjecia/src/game.ts");
const [params, w, h, dpr, pre] = process.argv.slice(2);
const O = "/tmp/claude-0/s/999399459739/scratchpad/v-piksele-out/";
const site = await serve(O + "dist");
const b = await chromium.launch({ args: LAUNCH_ARGS });
const t0 = Date.now(); const say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + "s", ...a);
process.on("SIGTERM", () => b.close());
try {
  const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => say("BŁĄD STRONY", e.message.slice(0, 300)));
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) say("konsola", m.type(), m.text().slice(0, 250)); });
  await page.addInitScript(() => {
    const g = WebGL2RenderingContext.prototype; window.__v = { at: "", draws: [], target: null };
    const vp = g.viewport, bf = g.bindFramebuffer, de = g.drawElements, da = g.drawArrays, di = g.drawElementsInstanced;
    g.viewport = function (...a) { window.__v.at = a.join(); return vp.apply(this, a); };
    g.bindFramebuffer = function (t, f) { if (t !== this.READ_FRAMEBUFFER) window.__v.target = f; return bf.call(this, t, f); };
    const note = () => { if (!window.__v.target) { const d = window.__v.draws; d.push(window.__v.at); if (d.length > 400) d.shift(); } };
    g.drawElements = function (...a) { note(); return de.apply(this, a); };
    g.drawArrays = function (...a) { note(); return da.apply(this, a); };
    g.drawElementsInstanced = function (...a) { note(); return di.apply(this, a); };
  });
  await page.goto(`${site.url}?seed=3&${params}`);
  for (const n of ["New Game", "Start"]) await page.evaluate(async (name) => { const end = performance.now() + 200000; for (;;) { const x = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((e) => e.textContent?.trim() === name && !e.disabled); if (x) return x.click(); if (performance.now() > end) throw new Error("brak " + name); await new Promise((r) => setTimeout(r, 50)); } }, n);
  await page.waitForFunction(() => window.__seki?.state().screen === "playing", null, { timeout: 200000 });
  const info = async (name) => {
    const r = await page.evaluate(async () => { const s = window.__seki, n = s.frames(); window.__v.draws.length = 0; const end = performance.now() + 40000; while (s.frames() < n + 2 && performance.now() < end) await new Promise((r) => requestAnimationFrame(r)); const c = document.querySelector("canvas"); const gl = c.getContext("webgl2"); return { canvas: c.width + "x" + c.height, css: c.clientWidth + "x" + c.clientHeight, naPlotno: [...new Set(window.__v.draws)], ile: window.__v.draws.length, klatek: s.frames() - n, lost: gl.isContextLost(), gl: gl.getError(), ekran: s.state().screen }; });
    say(name, JSON.stringify(r));
  };
  const snap = async (name) => { const d = await page.evaluate(() => document.querySelector("canvas").toDataURL("image/png")); writeFileSync(`${O}${pre}-${name}.png`, Buffer.from(d.slice(d.indexOf(",") + 1), "base64")); };
  const scr = async (name) => writeFileSync(`${O}${pre}-${name}.png`, await page.screenshot({ timeout: 90000 }));
  const settle = () => page.waitForFunction(() => window.__seki.citySettled() && window.__seki.modelsLoading() === 0, null, { timeout: 120000 });
  await page.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1, { toggleCamera: true }); });
  await settle(); await info("start"); await snap("start");
  for (const step of (process.env.KROKI ?? "").split(",").filter(Boolean)) {
    try {
      if (step === "fpp") { await page.evaluate(() => window.__seki.step(1, { toggleCamera: true })); await info("fpp"); await snap("fpp"); await page.evaluate(() => window.__seki.step(1, { toggleCamera: true })); }
      if (step === "skaner") { await page.evaluate(() => window.__seki.setPaused(false)); await page.keyboard.down("KeyZ"); await page.waitForTimeout(6000); await info("skaner"); await scr("skaner"); await page.keyboard.up("KeyZ"); await page.waitForTimeout(3000); await info("po skanerze"); await page.evaluate(() => window.__seki.setPaused(true)); }
      if (step === "menu") { await page.evaluate(() => window.__seki.setPaused(false)); await page.keyboard.press("KeyI"); await page.waitForTimeout(12000); say("menu", JSON.stringify(await page.evaluate(async () => { window.__v.draws.length = 0; await new Promise((r) => setTimeout(r, 2500)); const c = document.querySelector("canvas"); return { canvas: c.width + "x" + c.height, naPlotno: [...new Set(window.__v.draws)], lalka: window.__seki.preview() }; })).slice(0, 500)); await scr("menu"); await page.keyboard.press("Escape"); await page.waitForTimeout(2500); await info("po menu"); await snap("po-menu"); }
      if (step === "mapa") { await page.keyboard.press("KeyM"); await page.waitForTimeout(3000); say("mapa", await page.evaluate(() => !!document.querySelector('[data-testid="city-map"]'))); await scr("mapa"); await page.keyboard.press("Escape"); await page.waitForTimeout(1500); await info("po mapie"); }
      if (step === "obrot") { await page.setViewportSize({ width: +h, height: +w }); await page.waitForTimeout(1500); await info("obrót"); await snap("obrot"); await page.setViewportSize({ width: 733, height: 401 }); await page.waitForTimeout(1500); await info("okno 733x401"); await page.setViewportSize({ width: +w, height: +h }); await page.waitForTimeout(1500); await info("z powrotem"); }
      if (step.startsWith("suwak")) { await page.evaluate((v) => window.__seki.session.intents?.setRenderResolution?.(v), +step.slice(5)); let now = await page.evaluate(() => document.querySelector("canvas").width); await page.evaluate(() => window.__seki.session.pause()); const m = page.getByTestId("pause-menu"); await m.getByRole("button", { name: "Settings" }).click({ timeout: 30000 }); const s = page.getByRole("slider", { name: /^Render resolution/ }); say("suwak był", await s.inputValue()); await s.fill(step.slice(5)); await page.waitForTimeout(1500); await info("suwak " + step.slice(5)); await page.evaluate(() => window.__seki.session.resume()); await page.waitForTimeout(1000); await snap(step); }
      if (step === "kontekst") { await page.evaluate(async () => { const gl = document.querySelector("canvas").getContext("webgl2"); const x = gl.getExtension("WEBGL_lose_context"); x.loseContext(); await new Promise((r) => setTimeout(r, 1000)); x.restoreContext(); await new Promise((r) => setTimeout(r, 8000)); }); await info("po utracie kontekstu"); await snap("kontekst"); }
    } catch (e) { say("KROK PADŁ", step, String(e.message).slice(0, 300)); }
  }
} catch (e) { say("PADŁO", String(e.message).slice(0, 400)); } finally { await b.close(); site.stop(); }

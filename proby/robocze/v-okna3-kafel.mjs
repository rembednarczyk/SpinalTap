import { createRequire } from "node:module";
const W = "/tmp/claude-0/s/999399459739/scratchpad/v-okna3-wt", OUT = "/tmp/claude-0/s/999399459739/scratchpad/v-okna3-shots";
const { chromium } = createRequire(W + "/package.json")("@playwright/test");
const [port, tag, ...drogi] = process.argv.slice(2);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0) + "s", tag, ...a);
for (const droga of drogi) {
  const p = await b.newPage({ viewport: { width: 806, height: 453 } }); p.setDefaultTimeout(150000);
  let errs = 0, off = false;
  p.on("pageerror", (e) => { if (errs++ < 1) log(droga, "PAGEERR", String(e.stack).slice(0, 2600)); });
  await p.route("**/map/9_0.*", (r) => (off ? r.abort() : r.continue()));
  await p.goto(`http://localhost:${port}/?seed=7&audio=off&models=off`);
  await p.waitForFunction(() => window.__seki?.ready === true);
  await p.evaluate(async () => { for (const n of ["New Game", "Start"]) { let x; while (!(x = [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === n && !b.disabled))) await new Promise((r) => setTimeout(r, 50)); x.click(); await new Promise((r) => setTimeout(r, 100)); } });
  await p.waitForFunction(() => window.__seki.state().screen === "playing", null, { timeout: 200000 });
  off = true;
  await p.evaluate(() => { window.__seki.session.intents.changeSettings({ quality: "low" }); window.__seki.teleport(1700, 0); });
  const info = () => p.evaluate(() => { const s = window.__seki; return [s.state().screen, "sloty", s.session.loop.deps.renderSync.scenerySlots().length, "kafle", s.tiles().content.length, "toasty", s.session.loop.deps.ui.getState().toasts.map((t) => t.text).filter((t) => /chunk/.test(t ?? "")).length, "failed", s.session.loop.deps.ui.getState().loading?.failed]; });
  if (droga === "ladowanie") await p.evaluate(async () => { for (let i = 0; i < 700 && window.__seki.state().screen === "playing"; i++) { try { window.__seki.session.render(0); } catch (e) { window.E1 ??= String(e); } await new Promise((r) => setTimeout(r, 0)); } });
  else await p.waitForTimeout(4000);
  log(droga, "przed wyjściem", JSON.stringify(await info()), "wyjątek", await p.evaluate(() => window.E1 ?? null), "błędy", errs);
  await p.evaluate(() => window.__seki.session.intents.quitToTitle());
  for (const [n, t] of [["a", 4000], ["b", 20000]]) { await p.waitForTimeout(t); await p.screenshot({ path: `${OUT}/kafel-${tag}-${droga}-${n}.png` }); log(droga, "tytuł", n, JSON.stringify(await info()), "błędy", errs); }
  // kafel wraca
  off = false; await p.evaluate(() => window.__seki.tilesAt(1700, 0)).catch((e) => log("bring", String(e).slice(0, 200))); await p.waitForTimeout(15000); await p.screenshot({ path: `${OUT}/kafel-${tag}-${droga}-c.png` }); log(droga, "kafel wrócił", JSON.stringify(await info()), "błędy", errs);
  await p.close();
}
await b.close(); log("koniec");

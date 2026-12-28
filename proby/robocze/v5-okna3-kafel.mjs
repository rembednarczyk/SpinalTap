import { createRequire } from "node:module";
const S = "/tmp/claude-0/s/999399459739/scratchpad", W = S + "/v5-okna3-wt", OUT = S + "/v5-okna3-shots";
const { chromium } = createRequire(W + "/package.json")("@playwright/test");
const [mode, ...drogi] = process.argv.slice(2);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0) + "s", mode, ...a);
for (const droga of drogi) {
  const p = await b.newPage({ viewport: { width: 806, height: 453 } }); p.setDefaultTimeout(150000);
  let errs = 0, off = false; const cerr = new Map();
  p.on("pageerror", (e) => { if (errs++ < 1) log(droga, "PAGEERR", String(e.stack).slice(0, 1800)); });
  p.on("console", (m) => { if (m.type() === "error") { const t = m.text().slice(0, 160); cerr.set(t, (cerr.get(t) ?? 0) + 1); } });
  await p.route(/\/map\/.*json/, (r) => (off ? r.abort() : r.continue()));
  await p.goto(`http://localhost:5397/?seed=11&models=off`);
  await p.waitForFunction(() => window.__seki?.ready === true);
  await p.evaluate(async () => { for (const n of ["New Game", "Start"]) { let x; while (!(x = [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === n && !b.disabled))) await new Promise((r) => setTimeout(r, 50)); x.click(); await new Promise((r) => setTimeout(r, 100)); } });
  await p.waitForFunction(() => window.__seki.state().screen === "playing", null, { timeout: 200000 });
  off = true;
  await p.evaluate(() => window.__seki.session.intents.changeSettings({ quality: "low" }));
  const [X, Z, Y = 2] = droga.split(",").map(Number); await p.mouse.click(400, 220);
  // gracz stawiany wprost (bez teleportu debugowania, który sam czyta teren)
  await p.evaluate(([x, y, z]) => { const q = window.__seki.session.sim.player(); q.position = { x, y, z }; q.prevPosition = { x, y, z }; }, [X, Y, Z]);
  const info = () => p.evaluate(() => { const s = window.__seki; return [s.state().screen, "sloty", s.session.loop.deps.renderSync.scenerySlots().length, "kafle", s.tiles().content.length, "failed", s.session.loop.deps.ui.getState().loading?.failed]; });
  if (mode === "ladowanie") { await p.waitForFunction(() => window.__seki.state().screen === "loading", null, { timeout: 120000 }).catch(() => log("brak ekranu ładowania")); }
  else await p.waitForTimeout(3000);
  log(droga, "przed wyjściem", JSON.stringify(await info()), "błędy", errs);
  await p.evaluate(() => { Error.stackTraceLimit = 60; window.__seki.session.intents.quitToTitle(); });
  const fr = () => p.evaluate(() => [window.__seki.frames?.() ?? -1, window.__seki.perf().drawCalls]);
  await p.waitForTimeout(5000); const f1 = await fr(); await p.waitForTimeout(8000); const f2 = await fr(); log(droga, "klatki na tytule", JSON.stringify([f1, f2]), "błędy", errs, JSON.stringify(await info()));
  await p.screenshot({ path: `${OUT}/${mode}-${droga.replaceAll(",", "_")}-t.png` });
  off = false; await p.evaluate(() => window.__seki.session.intents.quitToTitle?.toString() && 0);
  await p.evaluate(async () => { for (const n of ["New Game", "Start"]) { const x = [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === n && !b.disabled); x?.click(); await new Promise((r) => setTimeout(r, 400)); } });
  const ok = await p.waitForFunction(() => window.__seki.state().screen === "playing", null, { timeout: 90000 }).then(() => true, () => false);
  const g1 = await p.evaluate(() => window.__seki.state().tick); await p.waitForTimeout(6000); const g2 = await p.evaluate(() => window.__seki.state().tick);
  log(droga, "nowa gra od razu po tym", ok, "tick", g1, g2, JSON.stringify([await info(), await fr()]), "błędy", errs, JSON.stringify([...cerr].slice(0, 4))); await p.screenshot({ path: `${OUT}/${mode}-${droga.replaceAll(",", "_")}-n.png` });
  await p.close();
}
await b.close(); log("koniec");

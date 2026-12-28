import { createRequire } from "node:module";
const W = "/tmp/claude-0/s/999399459739/scratchpad/v-okna3-wt", OUT = "/tmp/claude-0/s/999399459739/scratchpad/v-okna3-shots";
const { chromium } = createRequire(W + "/package.json")("@playwright/test");
const [port, tag, ...drogi] = process.argv.slice(2);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0) + "s", tag, ...a);
for (const droga of drogi) {
  const p = await b.newPage({ viewport: { width: 806, height: 453 } }); p.setDefaultTimeout(150000);
  let errs = 0, off = false;
  p.on("pageerror", (e) => { if (errs++ < 1) log(droga, "PAGEERR", String(e.stack).slice(0, 6500)); });
  await p.route("**/map/9_0.*", (r) => (off ? r.abort() : r.continue()));
  await p.goto(`http://localhost:${port}/?seed=7&audio=off&models=off`);
  await p.waitForFunction(() => window.__seki?.ready === true);
  await p.evaluate(async () => { for (const n of ["New Game", "Start"]) { let x; while (!(x = [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === n && !b.disabled))) await new Promise((r) => setTimeout(r, 50)); x.click(); await new Promise((r) => setTimeout(r, 100)); } });
  await p.waitForFunction(() => window.__seki.state().screen === "playing", null, { timeout: 200000 });
  off = true;
  await p.evaluate(() => { window.__seki.session.intents.changeSettings({ quality: "low" }); });
  // Jak w grze: idzie ku kaflowi, którego nie ma; staje w pierwszym miejscu, gdzie obraz czeka.
  const Z = Number(process.env.Z ?? 0);
  const x0 = await p.evaluate(async (Z) => { const s = window.__seki, T = s.session.tiles; let x = 1100; for (; x < 2600; x += 10) { await T.bring({ x, z: Z }).catch(() => {}); if (!T.ready({ x, z: Z })) break; } if (x >= 2600) return null; s.setPaused(true); s.teleport(x - 10, Z); s.session.render(0); await new Promise((r) => setTimeout(r, 3000)); x -= 10; while (T.ready({ x, z: Z })) x += 0.05; s.teleport(x, Z); s.setPaused(false); return x; }, Z);
  log(droga, "pierwsze miejsce bez kafla", x0);
  const info = () => p.evaluate(() => { const s = window.__seki; return [s.state().screen, "sloty", s.session.loop.deps.renderSync.scenerySlots().length, "kafle", s.tiles().content.length, "toasty", s.session.loop.deps.ui.getState().toasts.map((t) => t.text).filter((t) => /chunk/.test(t ?? "")).length, "failed", s.session.loop.deps.ui.getState().loading?.failed]; });
  if (droga === "ladowanie") await p.evaluate(async () => { for (let i = 0; i < 700 && window.__seki.state().screen === "playing"; i++) { try { window.__seki.session.render(0); } catch (e) { window.E1 ??= String(e); } await new Promise((r) => setTimeout(r, 0)); } });
  else await p.waitForTimeout(4000);
  log(droga, "przed wyjściem", JSON.stringify(await info()), "wyjątek", await p.evaluate(() => window.E1 ?? null), "błędy", errs);
  await p.evaluate(() => { Error.stackTraceLimit = 60; window.__seki.session.intents.quitToTitle(); });
  const fr = () => p.evaluate(() => [window.__seki.frames?.() ?? -1, window.__seki.perf().drawCalls]);
  await p.waitForTimeout(6000); const f1 = await fr(); await p.waitForTimeout(10000); const f2 = await fr(); log(droga, "klatki na tytule", JSON.stringify([f1, f2]), "błędy", errs);
  await p.screenshot({ path: `${OUT}/kafel-${tag}-${droga}-t.png` });
  off = false; await p.evaluate(() => window.__seki.tilesAt(1700, 0)); await p.waitForTimeout(8000); log(droga, "kafel wrócił", JSON.stringify([await info(), await fr()]));
  await p.evaluate(async () => { for (const n of ["New Game", "Start"]) { const x = [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === n && !b.disabled); x?.click(); await new Promise((r) => setTimeout(r, 400)); } });
  const ok = await p.waitForFunction(() => window.__seki.state().screen === "playing", null, { timeout: 90000 }).then(() => true, () => false);
  const g1 = [await fr(), await p.evaluate(() => window.__seki.state().tick)]; await p.waitForTimeout(8000); const g2 = [await fr(), await p.evaluate(() => window.__seki.state().tick)];
  log(droga, "nowa gra po tym", ok, JSON.stringify([await info(), g1, g2]), "błędy", errs); await p.screenshot({ path: `${OUT}/kafel-${tag}-${droga}-n.png` });
  await p.close();
}
await b.close(); log("koniec");

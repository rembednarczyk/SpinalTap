import { chromium } from "@playwright/test";
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const S = "/tmp/claude-0/s/999399459739/scratchpad";
const which = process.argv[2], only = (process.argv[3] ?? "").split(",").filter(Boolean);
const dist = `${S}/v-kafle-dist-${which}`, out = `${S}/v-kafle-shots`;
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const p = path.join(dist, decodeURIComponent(new URL(q.url, "http://x").pathname)); const f = p.endsWith("/") ? p + "index.html" : p;
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { "content-type": mime[path.extname(f)] ?? "application/octet-stream" }); r.end(b); } }); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const url = `http://127.0.0.1:${srv.address().port}/?audio=off&models=off&quality=low&crowd=off`;
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1), `[${which}]`, ...a); let T0 = Date.now();
const names = { en: { neu: "New Game", start: "Start", load: "Load" }, pl: { neu: "Nowa gra", start: "Start", load: "Wczytaj" } };
const fresh = async (locale = "en", ctx) => {
  const c = ctx ?? await browser.newContext({ viewport: { width: 960, height: 540 }, locale: locale === "pl" ? "pl-PL" : "en-US" });
  const page = await c.newPage();
  const net = { mode: "ok", ms: 0, asked: 0 }, errs = [];
  page.on("pageerror", (e) => errs.push(e.message)); page.on("console", (m) => m.type() === "error" && errs.push("console: " + m.text().slice(0, 160)));
  await page.route("**/map/*.json*", async (r) => { net.asked++; if (net.mode === "abort") return r.abort("failed"); if (net.mode === "hang") return; if (net.ms) await new Promise((o) => setTimeout(o, net.ms)); await r.continue().catch(() => {}); });
  await page.goto(url);
  await page.waitForFunction(() => window.__seki?.ready === true, null, { timeout: 120_000 });
  net.asked = 0;
  return { page, net, errs, c };
};
const st = (page) => page.evaluate(() => { const k = window.__seki, s = k.state(); return { screen: s.screen, tick: s.tick, player: s.player && Object.values(s.player).map((v) => +v.toFixed(2)), loading: document.querySelector('[data-testid="loading-screen"]')?.innerText.replace(/\n+/g, " | ") ?? null, toasts: [...document.querySelectorAll('[class*="toast"]')].map((e) => e.innerText.replace(/\n+/g, " / ")).filter(Boolean).slice(0, 4), held: k.tiles()?.heldFrames }; });
const click = (page, sel) => page.evaluate((s) => { const b = s.startsWith("text=") ? [...document.querySelectorAll("button")].find((e) => e.textContent.trim().startsWith(s.slice(5)) && !e.disabled) : document.querySelector(s); if (!b) throw new Error("brak przycisku " + s + ": " + [...document.querySelectorAll("button")].map((e) => e.textContent).join(";")); b.click(); }, sel);
const until = (page, fn, arg, ms = 180_000) => page.waitForFunction(fn, arg, { timeout: ms, polling: 200 });
const playing = async (page) => { await until(page, () => window.__seki.state().screen === "playing"); const t = (await st(page)).tick; await until(page, (n) => window.__seki.state().tick > n + 20, t); };
const shot = (page, n) => page.screenshot({ path: `${out}/${which}-${n}.png`, timeout: 120_000 }).catch((e) => log("zrzut", n, e.message.slice(0, 80)));
const w3 = async (page, locale = "en", preset) => { await click(page, `text=${names[locale].neu}`); await page.waitForSelector('[data-testid="start-w3-slice"]'); if (preset !== undefined) await page.evaluate((i) => { const r = [...document.querySelectorAll('[data-testid="new-game-setup"] input[type=radio], [data-testid="new-game-setup"] [role=radio]')]; (r[i] ?? r.at(-1))?.click(); }, preset); await click(page, '[data-testid="start-w3-slice"]'); };
const tests = {
  async w3() { const { page, errs, c } = await fresh(); await w3(page); if (which === "przed") { await page.waitForTimeout(3000); log("w3", JSON.stringify(await st(page)), errs); await shot(page, "w3"); } else { await playing(page); log("w3", JSON.stringify(await st(page)), errs); await shot(page, "w3"); } await c.close(); },
  async w3pl() { const { page, errs, c } = await fresh("pl"); await w3(page, "pl", 3); await page.waitForTimeout(1500); if (which === "po") await playing(page); log("w3pl trudność", JSON.stringify(await page.evaluate(() => window.__seki.session.sim.domain.difficulty)), JSON.stringify(await st(page)), errs); await c.close(); },
  async wolno() { const { page, net, errs, c } = await fresh(); net.ms = 5000; await w3(page); for (const t of [1500, 3000]) { await page.waitForTimeout(t); log("wolno", JSON.stringify(await st(page)), "zapytań", net.asked); } await shot(page, "wolno"); await playing(page); log("wolno koniec", JSON.stringify(await st(page)), errs); await c.close(); },
  async przerwane() { const { page, net, errs, c } = await fresh(); net.mode = "abort"; await w3(page); await page.waitForSelector('[data-testid="loading-failed"]', { timeout: 60_000 }); log("przerwane", JSON.stringify(await st(page)), "zapytań", net.asked); await shot(page, "przerwane"); await click(page, '[data-testid="loading-failed"] button'); await page.waitForTimeout(1500); log("ponowienie bez sieci", JSON.stringify(await st(page))); net.mode = "ok"; await click(page, '[data-testid="loading-failed"] button'); await playing(page); log("ponowienie z siecią", JSON.stringify(await st(page)), errs.slice(0, 3)); await c.close(); },
  async metro() { const { page, net, errs, c } = await fresh(); await click(page, "text=New Game"); await page.waitForTimeout(300); await click(page, "text=Start"); await playing(page); log("nowa gra", JSON.stringify(await st(page)), errs);
    const buy = async () => { await page.evaluate(() => { window.__seki.metro("shinsekai"); }); await page.waitForSelector('[data-testid="metro-map"]'); await page.evaluate(() => { const i = window.__seki.session.intents; i.selectMetroStop("doki"); }); await page.waitForTimeout(400); await click(page, '[data-testid="metro-buy"]'); };
    net.mode = "abort"; await buy(); await page.waitForTimeout(2500); log("metro bez mapy", JSON.stringify(await st(page)), "zapytań", net.asked); await shot(page, "metro-bez-mapy");
    const t = (await st(page)).tick; await page.waitForTimeout(3000); log("gra idzie dalej", (await st(page)).tick - t, "kroków");
    net.mode = "ok"; net.ms = 3000; await buy(); await page.waitForTimeout(1500); log("metro wolno", JSON.stringify(await st(page)), JSON.stringify(await page.evaluate(() => window.__seki.session.sim.domain.metro.ride)));
    await until(page, () => window.__seki.session.sim.domain.metro.ride, null, 120_000); log("jedzie", JSON.stringify(await page.evaluate(() => window.__seki.session.sim.domain.metro.ride))); net.ms = 0;
    await page.evaluate(() => { for (let i = 0; i < 60 && window.__seki.session.sim.domain.metro.ride; i++) window.__seki.step(60); }); await page.waitForTimeout(3000); log("po jeździe", JSON.stringify(await st(page)), errs.slice(0, 4)); await shot(page, "metro-po"); await c.close(); },
  async zapis() { const a = await fresh(); const { page, c } = a; await click(page, "text=New Game"); await page.waitForTimeout(300); await click(page, "text=Start"); await playing(page);
    await page.evaluate(async () => { await window.__seki.tilesAt(2450, 180); window.__seki.teleport(2450, 180); window.__seki.step(5); }); const t = (await st(page)).tick; await until(page, (n) => window.__seki.state().tick > n + 20, t);
    log("zapis", await page.evaluate(() => window.__seki.session.saves.saveAsync("slot-1")), JSON.stringify(await st(page))); await page.close();
    const b = await fresh("en", c); b.net.mode = "abort"; const load = async () => { await click(b.page, "text=Load"); await b.page.waitForSelector(".slots__slot"); await b.page.evaluate(() => [...document.querySelectorAll(".slots__slot")].find((e) => !e.disabled && /Slot 1/i.test(e.textContent)).click()); };
    await load(); await b.page.waitForSelector('[data-testid="loading-failed"]', { timeout: 60_000 }); log("wczytanie bez sieci", JSON.stringify(await st(b.page))); b.net.mode = "ok"; b.net.ms = 3000; await click(b.page, '[data-testid="loading-failed"] button'); await b.page.waitForTimeout(1000); log("wczytanie wolne", JSON.stringify(await st(b.page))); await playing(b.page); log("wczytane", JSON.stringify(await st(b.page)), b.errs.slice(0, 3)); await shot(b.page, "zapis-wczytany");
    b.net.ms = 0; await b.page.evaluate(() => window.__seki.session.intents.quitToTitle()); await b.page.waitForTimeout(1500); await w3(b.page); await b.page.waitForTimeout(1500); if (which === "po") await playing(b.page); log("W-3 po grze na nabrzeżu", JSON.stringify(await st(b.page))); await c.close(); },
  async teleport() { const { page, net, errs, c } = await fresh(); await click(page, "text=New Game"); await page.waitForTimeout(300); await click(page, "text=Start"); await playing(page); net.ms = 3000; const e = await page.evaluate(() => { try { window.__seki.teleport(2395, 190); return "bez wyjątku"; } catch (x) { return x.message; } }); await page.waitForTimeout(1500); log("teleport", e, JSON.stringify(await st(page))); await page.waitForTimeout(9000); if (which === "po") { const t = (await st(page)).tick; await until(page, (n) => window.__seki.state().tick > n + 20, t); } log("teleport po", JSON.stringify(await st(page)), errs.slice(0, 3)); await c.close(); },
};
for (const [n, f] of Object.entries(tests)) { if (only.length && !only.includes(n)) continue; T0 = Date.now(); try { await f(); } catch (e) { log("BŁĄD", n, e.message.slice(0, 500)); for (const p of browser.contexts().flatMap((c) => c.pages())) { log(JSON.stringify(await st(p).catch(() => null))); await shot(p, `blad-${n}`); } for (const c of browser.contexts()) await c.close(); } }
await browser.close(); srv.close();

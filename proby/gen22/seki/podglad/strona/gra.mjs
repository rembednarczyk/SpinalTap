// Gotowa droga: pelna gra (dist z repo) z ?models=<manifest z podmienionym cast.mori>; zdjecie Moriego w klinice i czas.
import { createServer } from "node:http"; import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs"; import { extname, join, resolve } from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/SpinalTap/package.json")("@playwright/test");
const model = resolve(process.argv[2]), entry = JSON.parse(process.argv[3] ?? "{}"), out = resolve(process.argv[4]); mkdirSync(out, { recursive: true });
const dist = "/home/user/SpinalTap/packages/app/dist/"; const mime = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".woff2": "font/woff2" };
const man = JSON.parse(readFileSync(dist + "models/manifest.json", "utf8")); man.cast.mori = { url: "badany" + extname(model), ...entry };
const srv = createServer((q, s) => { const p = decodeURIComponent(new URL(q.url, "http://x").pathname); const f = p.startsWith("/models/badany") ? model : join(dist, p === "/" ? "index.html" : p);
  if (p === "/models/proba.json") { s.writeHead(200, { "content-type": "application/json" }); return s.end(JSON.stringify(man)); }
  if (!existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": mime[extname(f)] ?? "application/octet-stream" }); s.end(readFileSync(f)); }).listen(0, "127.0.0.1");
await new Promise((r) => srv.once("listening", r)); const T = performance.now(), t = {}; const at = (n) => { t[n] = +((performance.now() - T) / 1000).toFixed(1); console.log(n, t[n]); };
const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try { const page = await br.newPage({ viewport: { width: 960, height: 540 } }); page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
  await page.goto(`http://127.0.0.1:${srv.address().port}/?seed=11&models=/models/proba.json&crowd=off&traffic=off&audio=off`);
  await page.waitForFunction(() => document.querySelectorAll('[data-testid="title-screen"] button').length > 0, null, { timeout: 90000 }); at("tytul");
  await page.evaluate(async () => { const press = async (n) => { for (let i = 0; i < 1200; i++) { const b = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((b) => b.textContent?.trim() === n && !b.disabled); if (b) return b.click(); await new Promise((r) => setTimeout(r, 50)); } throw new Error(n); }; await press("New Game"); await press("Start"); });
  await page.waitForFunction(() => window.__seki?.state().screen === "playing", null, { timeout: 200000 }); at("w grze");
  await page.evaluate(() => window.__seki.setPaused(true));
  await page.waitForFunction(() => window.__seki.modelsLoading() === 0, null, { timeout: 90000 }); at("modele");
  const m = await page.evaluate(() => { const e = [...window.__seki.session.sim.world].find((e) => e.view?.cast === "mori"); const p = e.position, d = [Math.sin(e.yaw), Math.cos(e.yaw)]; window.__seki.view({ x: p.x + d[0] * 1.6, y: p.y + 1.5, z: p.z + d[1] * 1.6 }, { x: p.x, y: p.y + 1.4, z: p.z }); window.__seki.step(1); return { p, yaw: e.yaw, act: e.activity }; });
  const n = await page.evaluate(() => window.__seki.frames()); await page.waitForFunction((n) => window.__seki.frames() > n + 2, n, { timeout: 60000 });
  const url = await page.evaluate(() => window.__seki.capture()); writeFileSync(join(out, "mori-w-grze.png"), Buffer.from(url.split(",")[1], "base64")); at("obraz"); console.log(JSON.stringify(m));
} catch (e) { console.log("BLAD", e.message); } finally { await br.close(); srv.close(); }

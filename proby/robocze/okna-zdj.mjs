import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname, join } from "node:path";
const W = "/home/user/SpinalTap/.claude/worktrees/okna", OUT = "/tmp/claude-0/s/999399459739/scratchpad/okna";
const { chromium } = createRequire(W + "/package.json")("@playwright/test");
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".webmanifest": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const srv = createServer(async (q, r) => {
  const p = decodeURIComponent(new URL(q.url, "http://x").pathname);
  try { const b = await readFile(join(W, "packages/app/dist", p === "/" ? "index.html" : p)); r.writeHead(200, { "content-type": T[extname(p === "/" ? "x.html" : p)] ?? "application/octet-stream" }); r.end(b); } catch { r.writeHead(404); r.end(); }
}).listen(0, "127.0.0.1");
await new Promise((r) => srv.on("listening", r));
const url = `http://127.0.0.1:${srv.address().port}/?seed=3&models=off&city=off`;
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const box = (page, sel) => page.evaluate((s) => { const b = document.querySelector(s)?.getBoundingClientRect(); return b ? [b.x, b.y, b.right, b.bottom].map(Math.round) : null; }, sel);
try {
  for (const [name, w, h, touch] of [["667x375", 667, 375, true], ["1280x720", 1280, 720, false]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, locale: "pl-PL" });
    const page = await ctx.newPage();
    page.setDefaultTimeout(120000);
    page.on("pageerror", (e) => console.log("ERR", e.message));
    await page.goto(url);
    await page.waitForFunction(() => window.__seki?.ready === true, null, { timeout: 120000 });
    const s = await page.evaluate(() => window.__seki.ui?.getState?.().settings.locale ?? "?");
    const press = (re) => page.evaluate((src) => { const b = [...document.querySelectorAll("button")].find((x) => new RegExp(src).test(x.textContent.trim())); b?.click(); return !!b; }, re);
    const shot = (n) => page.screenshot({ path: `${OUT}/${n}-${name}.png`, animations: "disabled", timeout: 120000 });
    // 5: settings on the title
    console.log(name, s, "settings", await press("^(Settings|Ustawienia)$"));
    await page.waitForSelector("[data-testid=settings]");
    await page.evaluate(() => { const r = [...document.querySelectorAll('[role=radiogroup]')].find((x) => /quality|akość/.test(x.getAttribute("aria-label"))); r.scrollIntoView({ block: "end" }); [...r.querySelectorAll("[role=radio]")].at(-1).click(); });
    await page.waitForSelector("[data-testid=settings-reload]");
    console.log("note", await box(page, "[data-testid=settings-reload]"), "quality", await box(page, '[aria-label="Graphics quality"],[aria-label="Jakość grafiki"]'), "textures", await box(page, '[aria-label="Character textures"],[aria-label="Tekstury postaci"]'));
    await shot("pkt5-ustawienia");
    await press("^(Back|Wróć|Powrót|Wstecz)$");
    // 1: a bad file on the title, toast held by a real import
    await page.evaluate(() => { const real = window.setTimeout; window.setTimeout = (f, ms, ...a) => real(f, ms === 4500 ? 40000 : ms, ...a); });
    await page.evaluate(() => window.__seki.session.saves.importAsync("{}"));
    await page.waitForSelector(".toast");
    console.log("toast title", await box(page, ".toast"));
    await shot("pkt1-tytul");
    await page.evaluate(() => { window.__seki.session.newGame(); const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; });
    await page.waitForFunction(() => ["loading", "playing"].includes(window.__seki.state().screen));
    await page.evaluate(() => window.__seki.session.saves.importAsync("{}"));
    console.log("screen", await page.evaluate(() => window.__seki.state().screen), "toast", await box(page, ".toast"), "n", await page.evaluate(() => document.querySelectorAll(".toast").length));
    await shot("pkt1-ladowanie");
    await ctx.close();
  }
} finally { await browser.close(); srv.close(); }

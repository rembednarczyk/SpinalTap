import { createServer } from "node:http"; import { readFileSync } from "node:fs"; import { extname, join } from "node:path";
const [root, ...dists] = process.argv.slice(2);
const { chromium } = await import(join(root, "node_modules/@playwright/test/index.mjs"));
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const browser = await chromium.launch();
const W = { wait: [{ screen: "playing", wait: true, menusBlocked: true }, ".screen--wait"], koniec: [{ screen: "playing", menusBlocked: true, endScreen: { acts: [], choices: [], level: 5, contracts: 1, memories: 0 } }, ".screen--end"], pauza: [{ screen: "paused" }, ".screen--pause"], smierc: [{ screen: "dead" }, ".screen--dead"], sklep: [{ screen: "playing", menusBlocked: true, shopOpen: true, shopId: "oyaji", eddies: 1000, trade: true }, ".shop"], lup: [{ screen: "playing", menusBlocked: true, loot: true }, ".loot"], breach: [{ screen: "playing", menusBlocked: true, breach: { terminalKey: "c", daemons: ["icepick"] } }, ".breach"], telefon: [{ screen: "playing", menusBlocked: true, phoneOpen: true }, ".phone"] };
for (const dist of dists) {
  const srv = createServer((q, r) => { try { const p = q.url === "/" ? "index.html" : q.url; r.setHeader("content-type", types[extname(p)] ?? "application/octet-stream"); r.end(readFileSync(join(dist, p))); } catch { r.statusCode = 404; r.end(); } }).listen(0); await new Promise((r) => srv.on("listening", r));
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForFunction(() => window.H);
  for (const [name, [state, sel]] of Object.entries(W)) {
    await page.evaluate(async (state) => { if (state.wait) { const NOW = 50700; state.wait = { clockSeconds: NOW, forecast: { spells: [{ weather: "clear", from: NOW, to: NOW + 86400 }], cover: [], hours: Array.from({ length: 24 }, () => ({ weather: "clear", until: NOW + 86400, open: true, sight: 100, hearing: 100 })) } }; } H.mount({ clock: "14:05", objective: "x", questTitle: "y", ...state }, "pl", false); await new Promise((r) => setTimeout(r, 80)); }, state);
    const out = [];
    for (const key of ["Tab", "Shift+Tab"]) for (let i = 0; i < 20; i++) { await page.keyboard.press(key); out.push(await page.evaluate((sel) => { const a = document.activeElement; return a?.closest(sel) ? "." : a === document.body ? "b" : "X"; }, sel)); }
    console.log(dist.split("/").pop(), name, out.join(""));
  }
  await page.close(); srv.close();
}
await browser.close();

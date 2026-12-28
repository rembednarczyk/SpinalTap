import { createRequire } from "node:module";
const W = "/tmp/claude-0/s/999399459739/scratchpad/v-okna3-wt", OUT = "/tmp/claude-0/s/999399459739/scratchpad/v-okna3-shots";
const { chromium } = createRequire(W + "/package.json")("@playwright/test");
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.setDefaultTimeout(120000);
p.on("pageerror", (e) => console.log("PAGEERR", String(e.stack).slice(0, 400)));
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0) + "s", ...a);
let tileOff = false; await p.route("**/map/9_0.*", (r) => (tileOff ? r.abort() : r.continue()));
await p.goto("http://localhost:5377/?seed=7&audio=off&models=off");
await p.waitForFunction(() => window.__seki?.ready === true);
log("gotowe");
await p.evaluate(() => {
  const nm = (e) => !e || e === document.body ? "-" : e.matches("[data-pad-scroll]") ? "TEKST." + e.className.split(" ")[0] : (e.dataset.testid || e.getAttribute("aria-label") || e.textContent || e.id || e.tagName).slice(0, 26);
  const press = (k) => { const e = new KeyboardEvent("keydown", { key: k, code: k, bubbles: true, cancelable: true }); window.dispatchEvent(e); };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  window.V = { nm, press, wait, ui: () => window.__seki.session.loop.deps.ui, patch: (o) => V.ui().setState(o),
    scr: (reg) => [...document.querySelectorAll(reg + " [data-pad-scroll]," + reg + "[data-pad-scroll]," + reg + " .metro__scroll")].map((s) => Math.round(s.scrollTop) + "/" + (s.scrollHeight - s.clientHeight)).join(" "),
    // pad: BFS po wszystkich przystankach
    async walk(reg) {
      const root = document.querySelector(reg); if (!root) return { brak: reg };
      const all = [...root.querySelectorAll("button:not([disabled]), input:not([disabled]), select")].filter((e) => e.checkVisibility());
      document.activeElement?.blur?.(); press("ArrowDown"); const first = nm(document.activeElement);
      const seen = new Set(), q = []; const add = (e) => { if (e && e !== document.body && !seen.has(e)) { seen.add(e); q.push(e); } }; add(document.activeElement); let lost = 0;
      while (q.length && seen.size < 200) { const el = q.shift(); for (const k of ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"]) { if (el.type === "range" && /Left|Right/.test(k)) continue; el.focus(); let n = 0; do { press(k); n++; } while (document.activeElement === el && n < 30 && /Up|Down/.test(k)); if (document.activeElement === document.body) lost++; add(document.activeElement); } }
      return { first, all: all.length, seen: seen.size, lost, nie: all.filter((e) => e.isConnected && !seen.has(e)).map(nm).join(" | ") || "brak" };
    } };
});
const trusted = async (reg, n = 14) => { await p.evaluate(() => document.activeElement?.blur?.()); const o = []; for (let i = 0; i < n; i++) { await p.keyboard.press("ArrowDown"); await p.waitForTimeout(160); o.push(await p.evaluate((r) => V.nm(document.activeElement) + "[" + V.scr(r) + "]", reg)); } return o.filter((x, i) => x !== o[i - 1]).join(" > "); };
const st = (k) => p.evaluate((k) => JSON.stringify(V.ui().getState()[k]), k);
log("tytuł", JSON.stringify(await p.evaluate(() => V.walk('[data-testid="title-screen"]'))));
await p.evaluate(async () => { for (const n of ["New Game", "Start"]) { let x; while (!(x = [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === n && !b.disabled))) await V.wait(50); if (n === "Start") console.log(JSON.stringify(await V.walk(".screen"))); x.click(); await V.wait(100); } });
await p.waitForFunction(() => window.__seki.state().screen === "playing", null, { timeout: 200000 });
await p.evaluate(() => { window.__seki.session.intents.changeSettings({ quality: "low", locale: "pl" }); });
log("gra");

await p.setViewportSize({ width: 806, height: 347 });
const C = (f) => p.evaluate(f);
const show = async (name, reg, open) => { await p.evaluate(open); await p.waitForTimeout(400); log(name, JSON.stringify(await p.evaluate((r) => V.walk(r), reg)));
  await p.evaluate(() => document.activeElement?.blur?.()); await p.keyboard.press("Escape"); await p.waitForTimeout(300); const s = await C(() => { const s = V.ui().getState(); return [s.screen, s.shopOpen, !!s.loot, !!s.breach, !!s.wait, s.characterTab]; }); log("   po Esc", JSON.stringify(s)); };
await show("sklep", "[data-pad-nav]", () => window.__seki.session.c.shop.open("clinic", "mori"));
await show("breach", "[data-pad-nav]", () => window.__seki.breach("t1"));
await show("czekanie", '[data-testid="wait"], .wait', () => window.__seki.session.c.wait.openWait());
// kółko mapy
await p.keyboard.press("KeyM"); await p.waitForTimeout(500);
const vb = () => C(() => document.querySelector(".citymap__svg").getAttribute("viewBox"));
const bx = await p.locator(".citymap__svg").boundingBox(); await p.mouse.move(bx.x + 150, bx.y + 90); const w0 = await vb(); await p.mouse.wheel(0, -200); await p.waitForTimeout(1500); log("koło", w0, "->", await vb());
// klik w kartę nagłówka, potem strzałki; klik w tło karty
await p.locator('.cscreen__tab').nth(3).click(); await p.waitForTimeout(300);
const f = () => C(() => V.nm(document.activeElement));
const a0 = await f(); await p.keyboard.press("ArrowDown"); const a1 = await f(); await p.keyboard.press("ArrowDown"); const a2 = await f();
await p.keyboard.press("Enter"); await p.waitForTimeout(600); const a3 = await f(); await p.keyboard.press("ArrowUp"); const a4 = await f(); log("dziennik klik w kartę", a0, a1, a2, "Enter", a3, "góra", a4);
await p.keyboard.press("Escape"); await p.waitForTimeout(300);
// prawdziwy odczyt pada (podstawiony Gamepad)
await C(() => { const pad = { mapping: "standard", id: "v", index: 0, connected: true, timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) }; window.PAD = pad; navigator.getGamepads = () => [pad]; });
const btn = async (i) => { await C(`PAD.buttons[${i}]={pressed:true,touched:true,value:1};PAD.timestamp++`); await p.waitForTimeout(900); await C(`PAD.buttons[${i}]={pressed:false,touched:false,value:0};PAD.timestamp++`); await p.waitForTimeout(900); };
await p.keyboard.press("KeyJ"); await p.waitForTimeout(400); const g = []; for (const i of [13, 13, 15, 5, 13, 0, 1]) { await btn(i); g.push(i + ":" + (await f()) + "/" + (await C(() => V.ui().getState().characterTab))); } log("pad (przyciski)", g.join(" > "));
// zapis nie do odtworzenia
for (const locale of ["pl", "en"]) log("błąd zapisu", locale, JSON.stringify(await p.evaluate(async (locale) => { const s = window.__seki.session; s.intents.changeSettings({ locale }); const pers = s.saves.deps.persistence; const old = pers.load; pers.load = async () => ({ ...s.saves.snapshot(), narrative: "{}" }); const r = await s.saves.loadAsync("quick"); pers.load = old; return [r, V.ui().getState().toasts.map((t) => [t.title, t.text]), [...document.querySelectorAll(".toast")].map((e) => e.textContent)]; }, locale)));
await C(() => window.__seki.session.intents.changeSettings({ locale: "pl" }));
// dotyk: odmowa
// kafel
tileOff = true;
await C(() => window.__seki.teleport(1700, 0));
try { await p.waitForFunction(() => window.__seki.state().screen === "loading", null, { timeout: 150000 }); } catch { log("brak ekranu ładowania", await C(() => window.__seki.state().screen)); }
await p.waitForTimeout(500); await p.screenshot({ path: OUT + "/kafel-ladowanie.png" }); log("ładowanie", JSON.stringify(await p.evaluate(() => V.walk(".screen"))), await C(() => JSON.stringify(V.ui().getState().loading)));
await C(() => window.__seki.session.intents.quitToTitle()); 
for (const t of [1, 15, 25]) { await p.waitForTimeout(t * 1000); await p.screenshot({ path: `${OUT}/tytul-${t}.png` }); }
log("tytuł bez kafla", JSON.stringify(await C(() => [window.__seki.state().screen, window.__seki.session.loop.deps.renderSync.scenerySlots().length, window.__seki.perf().drawCalls ?? null])), JSON.stringify(await p.evaluate(() => V.walk('[data-testid="title-screen"]'))));
await b.close(); log("koniec");

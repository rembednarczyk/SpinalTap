import { createRequire } from "node:module";
const S = "/tmp/claude-0/s/999399459739/scratchpad", W = S + "/v5-okna3-wt", OUT = S + "/v5-okna3-shots";
const { chromium } = createRequire(W + "/package.json")("@playwright/test");
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage({ viewport: { width: 806, height: 347 } }); p.setDefaultTimeout(150000);
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0) + "s", ...a);
p.on("pageerror", (e) => log("PAGEERR", String(e.stack).slice(0, 500)));
await p.goto("http://localhost:5397/?seed=11&audio=off&models=off");
await p.waitForFunction(() => window.__seki?.ready === true);
await p.evaluate(async () => { for (const n of ["New Game", "Start"]) { let x; while (!(x = [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === n && !b.disabled))) await new Promise((r) => setTimeout(r, 50)); x.click(); await new Promise((r) => setTimeout(r, 100)); } });
await p.waitForFunction(() => window.__seki.state().screen === "playing", null, { timeout: 200000 });
await p.evaluate(() => {
  const nm = (e) => !e || e === document.body ? "-" : e.matches("[data-pad-scroll]") ? "TEKST." + e.className.split(" ")[0] : (e.dataset.testid || e.getAttribute("aria-label") || e.textContent || e.tagName).slice(0, 24);
  const press = (k) => window.dispatchEvent(new KeyboardEvent("keydown", { key: k, code: k, bubbles: true, cancelable: true }));
  const vis = (e) => e.checkVisibility() && e.getBoundingClientRect().width > 0;
  const scr = () => [...document.querySelectorAll("[data-pad-scroll],[data-pad-list],.metro__scroll")].map((s) => Math.round(s.scrollTop) + "/" + (s.scrollHeight - s.clientHeight)).join(" ");
  window.V = { nm, press, scr, ui: () => window.__seki.session.loop.deps.ui, top: () => { const q = document.querySelectorAll(".screen"), r = document.querySelectorAll("[data-pad-nav]"); return q[q.length - 1] ?? r[r.length - 1]; },
    async walk() {
      const root = V.top(); if (!root) return "BRAK REGIONU";
      const all = [...root.querySelectorAll("button:not([disabled]), input:not([disabled]), select, [role=tab]")].filter(vis);
      document.activeElement?.blur?.(); press("ArrowDown"); const first = nm(document.activeElement);
      const seen = new Set(), q = []; let lost = 0; const add = (e) => { if (!e || e === document.body) { lost++; return; } if (!seen.has(e)) { seen.add(e); q.push(e); } }; add(document.activeElement);
      while (q.length && seen.size < 250) { const el = q.shift(); for (const k of ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"]) { if (el.type === "range" && /Left|Right/.test(k)) continue; if (!el.isConnected) continue; el.focus(); let n = 0; do { press(k); n++; } while (document.activeElement === el && n < 30 && /Up|Down/.test(k)); add(document.activeElement); } }
      return JSON.stringify({ first, all: all.length, seen: seen.size, zgubiony: lost, nieosiagalne: all.filter((e) => e.isConnected && !seen.has(e)).map(nm) });
    } };
  window.__seki.session.intents.changeSettings({ quality: "low", locale: "pl" });
});
const C = (f, a) => p.evaluate(f, a), wait = (ms) => p.waitForTimeout(ms);
const st = () => C(() => { const s = V.ui().getState(); return JSON.stringify([s.screen, s.characterTab, !!s.phoneOpen, s.shopOpen, !!s.metroMap, !!s.wait]); });
log("gra", await st());
await C(() => { const pad = { mapping: "standard", id: "v", index: 0, connected: true, timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) }; window.PAD = pad; navigator.getGamepads = () => [pad]; });
const btn = async (i) => { await C((i) => { PAD.buttons[i] = { pressed: true, touched: true, value: 1 }; PAD.timestamp++; }, i); await wait(700); await C((i) => { PAD.buttons[i] = { pressed: false, touched: false, value: 0 }; PAD.timestamp++; }, i); await wait(500); };
const foc = () => C(() => V.nm(document.activeElement));

await C(() => window.__seki.session.pause()); await wait(500); log("pauza", await st(), await C(() => V.walk()));
const names = await C(() => [...V.top().querySelectorAll("button")].map((b) => b.textContent)); log(JSON.stringify(names));
for (const n of names.filter((n) => /Ustaw|Zapi|Wczyt/.test(n))) { await C((n) => [...V.top().querySelectorAll("button")].find((b) => b.textContent === n)?.click(), n); await wait(500); log("pauza >", n, await C(() => V.walk()));
  const sl = await C(() => { const r = V.top().querySelector("input[type=range]"); if (!r) return null; r.focus(); return r.value; }); if (sl !== null) { await p.keyboard.press("ArrowRight"); await wait(150); const v1 = await C(() => document.activeElement.value); await C(() => V.press("ArrowRight")); await wait(150); const v2 = await C(() => document.activeElement.value); await p.keyboard.press("ArrowDown"); await wait(150); log("   suwak", sl, "klawiatura", v1, "pad", v2, "w dół", await foc()); }
  await p.keyboard.press("Escape"); await wait(400); log("   Esc", await st(), await C(() => V.top()?.dataset.testid ?? V.top()?.className ?? null)); if (!/paused/.test(await st())) { await C(() => window.__seki.session.pause()); await wait(300); } }
await C(() => window.__seki.session.resume()); await wait(300);
await C(() => V.ui().setState({ loading: { ...V.ui().getState().loading, failed: ["9_0"] }, screen: "loading" })); await wait(300); log("ekran błędu", await C(() => V.walk())); await C(() => V.ui().setState({ screen: "playing" }));
await b.close();
// dotyk
const c2 = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }); const q = await (await c2.newContext({ viewport: { width: 806, height: 347 }, hasTouch: true, isMobile: true })).newPage(); q.setDefaultTimeout(150000);
await q.goto("http://localhost:5397/?seed=11&audio=off&models=off&touch=on"); await q.waitForFunction(() => window.__seki?.ready === true);
await q.evaluate(async () => { for (const n of ["New Game", "Start"]) { let x; while (!(x = [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === n && !b.disabled))) await new Promise((r) => setTimeout(r, 50)); x.click(); await new Promise((r) => setTimeout(r, 100)); } });
await q.waitForFunction(() => window.__seki.state().screen === "playing", null, { timeout: 200000 });
for (const [locale, t, ref] of [["pl", "Brak miejsca, by wysiąść", true], ["pl", "Wysiądź", false], ["pl", "Brak miejsca, by wysiąść", true]]) { const r = await q.evaluate(async ([locale, t, ref]) => { const s = window.__seki.session; const ui = s.loop.deps.ui; s.intents.changeSettings({ locale, quality: "low" }); s.pauseTest = 1; ui.setState({ prompt: t, promptRefused: ref }); await new Promise((r) => setTimeout(r, 60)); const e = document.querySelector('[data-testid="prompt"]'); const u = document.querySelector(".touch__use-what"); return [document.documentElement.classList.contains("touch-mode"), e?.textContent, "widać HUD", e?.checkVisibility(), "kbd", e?.querySelectorAll("kbd").length, "Użyj", u?.textContent ?? null, JSON.stringify(e?.getBoundingClientRect())]; }, [locale, t, ref]); log("dotyk", ref, JSON.stringify(r)); if (ref) await q.screenshot({ path: OUT + "/dotyk-odmowa.png" }); }
await c2.close(); log("koniec");

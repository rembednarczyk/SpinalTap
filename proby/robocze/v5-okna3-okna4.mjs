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

log("dodaj punkty", await C(() => { const d = window.__seki.session.sim.domain; const pr = d.progression ?? d.progress; const o = Object.keys(d).filter((k) => /prog|attr|perk|char/i.test(k)); const q = d.progression ?? d.character ?? d.progress ?? d; return JSON.stringify([o, q && Object.keys(q).slice(0, 20)]); }));
log(await C(() => { const d = window.__seki.session.sim.domain; const u = d.progression.unspent; const v = typeof u === "number" ? 1 : Object.fromEntries(Object.keys(u).map((k) => [k, 1])); d.progression = { ...d.progression, level: 5, attributes: { ...d.progression.attributes }, unspent: v }; return JSON.stringify([u, d.progression.unspent]); }));
await p.keyboard.press("KeyK"); await wait(800);
log("punkty", await C(() => JSON.stringify([V.ui().getState().attributePoints, V.ui().getState().perkPoints, V.scr()])), await C(() => V.walk()));
await C(() => document.querySelector(".progress__raise:not([disabled])")?.focus()); log("na plusie", await foc()); await p.keyboard.press("Enter"); await wait(900); log("po Enter klawiatury", await foc(), await C(() => JSON.stringify([V.ui().getState().attributePoints]))); await p.keyboard.press("ArrowDown"); await wait(200); log("strzałka dalej", await foc()); await p.keyboard.press("KeyK"); await wait(300); await C(() => { const d = window.__seki.session.sim.domain; const u = d.progression.unspent; d.progression = { ...d.progression, unspent: typeof u === "number" ? 1 : Object.fromEntries(Object.keys(u).map((k) => [k, 1])) }; }); await p.keyboard.press("KeyK"); await wait(700);
await p.screenshot({ path: OUT + "/punkt.png" });
await C(() => document.querySelector('.progress__tree').focus()); const o = []; for (let i = 0; i < 8; i++) { await C(() => V.press("ArrowDown")); await wait(60); o.push(await foc() + "[" + (await C(() => V.scr())) + "]"); } log("drzewo atutów padem", o.join(" > "));
await C(() => [...document.querySelectorAll(".progress__tree button:not([disabled])")][0]?.focus()); log("atut", await foc()); await btn(0); await wait(600); log("po A pada", await foc(), await C(() => JSON.stringify([V.ui().getState().perkPoints])));
await p.keyboard.press("Escape"); await wait(300);
// mapa: znacznik kasowany, karetka/przeciąganie, koło
await p.keyboard.press("KeyM"); await wait(500); const vb = () => C(() => document.querySelector(".citymap__svg").getAttribute("viewBox")); const bx = await p.locator(".citymap__svg").boundingBox(); const v0 = await vb();
await p.mouse.move(bx.x + 200, bx.y + 90); await p.mouse.down(); await p.mouse.move(bx.x + 120, bx.y + 60, { steps: 4 }); await p.mouse.up(); const v1 = await vb(); await wait(1000); await p.mouse.wheel(0, -200); await wait(2500); log("mapa", v0, "| przeciągnięcie", v1, "| koło", await vb());
await p.mouse.wheel(0, 200); await wait(2500); log("koło w tył", await vb()); await p.mouse.click(bx.x + 150, bx.y + 80); await wait(1500); const mk = await C(() => [...V.top().querySelectorAll("button")].map((b) => b.dataset.testid || b.textContent).join()); log("po kliknięciu mapy", mk, await foc());
const wp = await C(() => { const b = [...V.top().querySelectorAll("button")].find((b) => /znacz|waypoint/i.test((b.dataset.testid ?? "") + b.textContent + b.getAttribute("aria-label"))); b?.focus(); return b ? V.nm(b) : null; }); if (wp) { await p.keyboard.press("Enter"); await wait(600); log("znacznik zdjęty", wp, "->", await foc()); }
await b.close(); log("koniec");

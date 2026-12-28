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

await p.keyboard.press("KeyM"); await wait(700); const vb = () => C(() => document.querySelector(".citymap__svg").getAttribute("viewBox")); const bx = await p.locator(".citymap__svg").boundingBox(); log(JSON.stringify(bx));
await C(() => { window.EV = []; for (const t of ["pointerdown", "pointerup", "wheel", "pointercancel"]) window.addEventListener(t, (e) => EV.push(t + "@" + (e.target.className?.baseVal ?? e.target.className ?? e.target.tagName) + "/" + document.elementFromPoint(e.clientX, e.clientY)?.tagName), true); });
const at = (x, y) => p.mouse.move(bx.x + x, bx.y + y); const ev = () => C(() => EV.splice(0).join(" "));
for (const [x, y] of [[150, 90], [120, 60], [200, 90]]) { await at(x, y); await wait(300); const a = await vb(); await p.mouse.wheel(0, -200); await wait(1500); const b1 = await vb(); await p.mouse.wheel(0, 200); await wait(1500); log("koło", x, y, a, "->", b1, "->", await vb(), await ev()); }
await at(200, 90); await p.mouse.down(); await at(180, 80); await at(120, 60); await p.mouse.up(); await wait(500); log("przeciągnięto", await vb(), await ev());
await p.mouse.wheel(0, -200); await wait(2000); log("koło po", await vb(), await ev());
await p.mouse.click(bx.x + 200, bx.y + 120); await wait(1500); log("klik", await C(() => JSON.stringify([V.ui().getState().mapWaypoint, [...V.top().querySelectorAll("button")].slice(-3).map((b) => b.textContent)])), await ev());
const wp = await C(() => { const b = [...document.querySelectorAll(".citymap button")].find((b) => /znacz|waypoint/i.test((b.dataset.testid ?? "") + b.textContent + b.getAttribute("aria-label"))); b?.focus(); return b ? V.nm(b) : null; }); if (wp) { await p.keyboard.press("Enter"); await wait(900); log("znacznik zdjęty", wp, "->", await foc()); }
await b.close(); log("koniec");

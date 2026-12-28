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
const OPEN = { telefon: "KeyT", ekwipunek: "KeyI", dziennik: "KeyJ", postępy: "KeyK", mapa: "KeyM" };
for (const [w, h] of [[806, 347], [1280, 720]]) {
  await p.setViewportSize({ width: w, height: h });
  for (const [name, key] of Object.entries(OPEN)) {
    await p.keyboard.press(key); await wait(500); const o = await st();
    log(w, name, o, await C(() => V.walk()));
    await C(() => document.activeElement?.blur?.()); const tr = [];
    for (const k of ["ArrowDown", "ArrowDown", "ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"]) { await p.keyboard.press(k); await wait(120); tr.push(await foc()); }
    await p.screenshot({ path: `${OUT}/${name}-${w}.png` });
    await p.keyboard.press("Escape"); await wait(400); log("   klawiatura", tr.join(" > "), "| Esc:", await st());
    if ((await st()) !== '["playing",null,false,false,false,false]') { await p.keyboard.press("Escape"); await wait(400); log("   drugi Esc", await st()); }
  }
  // pauza
  await p.keyboard.press("Escape"); await wait(600); log(w, "pauza", await st(), await C(() => V.walk())); await p.keyboard.press("Escape"); await wait(500); log("   Esc", await st());
}
await p.setViewportSize({ width: 806, height: 347 });
for (const [name, open] of [["sklep", () => window.__seki.session.c.shop.open("clinic", "mori")], ["kiosk", () => window.__seki.metro("shinsekai")]]) { await C(open); await wait(500); log(name, await st(), await C(() => V.walk())); const t = []; for (const i of [13, 13, 12]) { await btn(i); t.push(await foc() + "/" + (await C(() => document.querySelector(".metro--map [aria-pressed=true], .metro--map .is-on, .metro--map [aria-selected=true]")?.textContent?.slice(0, 20) ?? ""))); } await btn(1); log("   pad", t.join(" > "), "| B:", await st()); if (/true/.test(await st())) { await p.keyboard.press("Escape"); await wait(300); log("   Esc", await st()); } }
// postępy: lewa kolumna przewinięta do noty, w prawo i z powrotem w lewo
for (const pts of [0, 2]) {
  await C((n) => V.ui().setState({ attributePoints: n, perkPoints: n }), pts); await p.keyboard.press("KeyK"); await wait(400);
  const t = await C(() => { document.activeElement?.blur?.(); const o = []; for (const k of ["ArrowDown", ..."DDDDDDDDDDDD", "R", "L", "L", "U", "R", "D", "D", "D", "D", "D", "D", "D", "D", "L", "L", "U"]) { V.press({ D: "ArrowDown", U: "ArrowUp", L: "ArrowLeft", R: "ArrowRight" }[k] ?? k); const e = document.querySelector(".progress__left"); o.push(k[0] + ":" + V.nm(document.activeElement) + "[" + Math.round(e.scrollTop) + "/" + (e.scrollHeight - e.clientHeight) + "]"); } return o.join(" > "); });
  log("postępy, lewa kolumna, punkty", pts, t); await p.keyboard.press("Escape"); await wait(300);
}
// ostatni punkt i wykupiony atut klawiszem Enter: gdzie zostaje fokus
await C(() => V.ui().setState({ attributePoints: 1, perkPoints: 1 })); await p.keyboard.press("KeyK"); await wait(400);
log("ostatni punkt", await C(async () => { const o = []; const w = () => new Promise((r) => setTimeout(r, 120)); const B = [...document.querySelectorAll(".progress__raise:not([disabled])")][0]; if (B) { B.focus(); o.push("+ " + V.nm(document.activeElement)); V.ui().setState({ attributePoints: 0 }); await w(); o.push("po " + V.nm(document.activeElement)); } const L = [...document.querySelectorAll('.progress__tree button:not([disabled])')][0]; if (L) { L.focus(); o.push("atut " + V.nm(document.activeElement)); V.ui().setState({ perkPoints: 0 }); await w(); o.push("po " + V.nm(document.activeElement) + " odlaczony=" + !L.isConnected + " wylaczony=" + L.disabled); } return o.join(" > "); })); await p.keyboard.press("Escape"); await wait(300);
// pad: B zamyka
for (const [name, key] of Object.entries(OPEN)) { await p.keyboard.press(key); await wait(300); await btn(13); const f = await foc(); await btn(1); log("pad B", name, "fokus", f, "|", await st()); }
// odmowa i akcja: klawiatura, pad, dotyk
for (const [t, ref] of [["Brak miejsca, by wysiąść", true], ["Wysiądź", false]]) { await C(([t, ref]) => V.ui().setState({ prompt: t, promptRefused: ref }), [t, ref]); await wait(80); log("podpowiedź", ref, await C(() => document.querySelector('[data-testid="prompt"]')?.textContent), "kbd", await C(() => document.querySelectorAll('[data-testid="prompt"] kbd').length)); }
for (const locale of ["pl", "en"]) log("błąd zapisu", locale, JSON.stringify(await C(async (locale) => { const s = window.__seki.session; s.intents.changeSettings({ locale }); const pers = s.saves.deps.persistence; const old = pers.load; pers.load = async () => ({ ...s.saves.snapshot(), narrative: "{}" }); const r = await s.saves.loadAsync("quick"); pers.load = old; return [r, V.ui().getState().toasts.map((t) => t.title + " / " + t.text)]; }, locale)));
await b.close(); log("koniec");

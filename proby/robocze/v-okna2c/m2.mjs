// measure.mjs <root> <dist> <out.json> [filter]
import { createServer } from "node:http"; import { readFileSync, writeFileSync } from "node:fs"; import { extname, join } from "node:path";
const [root, dist, out, filter = ""] = process.argv.slice(2);
const { chromium } = await import(join(root, "node_modules/playwright/index.mjs")).catch(() => import(join(root, "node_modules/@playwright/test/index.mjs")));
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const srv = createServer((q, r) => { try { const p = q.url.split("?")[0]; const b = readFileSync(join(dist, p === "/" ? "index.html" : p)); r.setHeader("content-type", types[extname(p === "/" ? "a.html" : p)] ?? "application/octet-stream"); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(0);
await new Promise((r) => srv.on("listening", r));
const T = { screen: "title" }, P = { screen: "paused" }, G = { screen: "playing" };
const click = (sel, i = 0) => ({ sel, i });
const settings = (base, open, name) => [false, true].flatMap((reload) => [0, 1, 2, 3, 4].map((k) => ({ name: `${name} ustawienia ${k + 1}${reload ? " +przeładuj" : ""}`, state: { ...base, reloadNeeded: reload }, steps: [open, click("[role=tab]", k)] })));
const menu = (i) => click(".menu > .menu__item, .menu > * > .menu__item", i);
const W = [
  { name: "tytuł", state: T, steps: [] },
  { name: "tytuł nowa gra", state: T, steps: [menu(0)] },
  { name: "tytuł wczytaj", state: { ...T, slots: true }, steps: [menu(1)] },
  { name: "tytuł wczytaj, bez odczytu", state: { ...T, slots: true, slotsUnread: true }, steps: [menu(1)] },
  ...settings(T, menu(2), "tytuł"),
  { name: "tytuł autorzy", state: T, steps: [menu(-1)] },
  { name: "pauza", state: P, steps: [] },
  { name: "pauza zapis", state: { ...P, slots: true }, steps: [menu(2)] },
  { name: "pauza wczytaj", state: { ...P, slots: true }, steps: [menu(3)] },
  ...settings(P, menu(4), "pauza"),
  { name: "pauza trudność", state: P, steps: [menu(5)] },
  { name: "śmierć", state: { screen: "dead", hasSaves: true }, steps: [] },
  { name: "ładowanie, błąd", state: { screen: "loading", loading: { progress: 0, stage: "tiles", failed: ["9_0"] } }, steps: [] },
  ...["oyaji", "clinic", "yatai"].flatMap((shopId) => (shopId === "yatai" ? [0] : [0, 1]).map((k) => ({ name: `sklep ${shopId} ${k ? "sprzedaż" : "kupno"}`, state: { ...G, shopOpen: true, shopId, eddies: 100000, trade: true, bag: true }, steps: [click("[role=tab]", k)] }))),
  { name: "łup", state: { ...G, loot: true }, steps: [] },
  { name: "ekwipunek", state: { ...G, characterTab: "inventory", bag: true }, steps: [] },
  { name: "ekwipunek, wybrany SMG", state: { ...G, characterTab: "inventory", bag: true }, steps: [click("[data-def=hebi_smg]")] },
  { name: "ekwipunek, mody", state: { ...G, characterTab: "inventory", bag: true }, steps: [click("[data-def=hebi_smg]"), click(".inv__action--mods, .inv__action--mod")] },
  { name: "ekwipunek, ilość", state: { ...G, characterTab: "inventory", bag: true }, steps: [click("[data-def=scrap]"), click(".inv__action--drop")] },
  { name: "ekwipunek, potwierdź", state: { ...G, characterTab: "inventory", bag: true }, steps: [click("[data-def=hebi_smg]"), click(".inv__action--drop")] },
  { name: "breach start", state: { ...G, controlBlocked: true, breach: { terminalKey: "crane", daemons: ["icepick", "datamine", "mass_vulnerability"] } }, steps: [] },
  { name: "breach po 1", state: { ...G, controlBlocked: true, breach: { terminalKey: "crane", daemons: ["icepick", "datamine", "mass_vulnerability"] } }, steps: [click(".breach__cell--legal", 0)] },
  { name: "breach po 2", state: { ...G, controlBlocked: true, breach: { terminalKey: "crane", daemons: ["icepick", "datamine", "mass_vulnerability"] } }, steps: [click(".breach__cell--legal", 0), click(".breach__cell--legal", -1)] },
].filter((w) => new RegExp(filter).test(w.name));
const browser = await chromium.launch({ executablePath: process.env.CHROME });
const page = await browser.newPage(); page.on("pageerror", (e) => console.log("BŁĄD", e.message.slice(0, 200)));
await page.addInitScript(() => { window.requestAnimationFrame = () => 0; window.nap = () => new Promise((r) => setTimeout(r, 25)); });
await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForFunction(() => window.H);
const res = [];
for (const [w, h] of JSON.parse(process.env.SIZES)) {
  await page.setViewportSize({ width: w, height: h });
  for (const locale of ["pl", "en"]) for (const win of W) {
    const t0 = Date.now(); const r = await page.evaluate(async ({ win, locale, touch }) => {
      H.mount(win.state, locale, touch); await nap(); await nap(); await document.fonts.ready;
      for (const s of win.steps) { const all = [...document.querySelectorAll(s.sel)]; const el = all.at(s.i); if (!el) return { error: `brak ${s.sel} ${s.i}` }; el.click(); await nap(); }
      await nap();
      const FOC = 'button:not([disabled]), [role="tab"], select, input:not([type="hidden"]):not([disabled]), a[href]';
      const reg = () => { const s = [...document.querySelectorAll(".screen")].at(-1); if (s) return s; return [...document.querySelectorAll("[data-pad-nav]")].at(-1); };
      const vis = (el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && true; };
      const items = () => [...reg().querySelectorAll(FOC)].filter(vis);
      const names = new WeakMap(); const label = (el) => { if (names.has(el)) return names.get(el); const v = label0(el); names.set(el, v); return v; }; const label0 = (el) => { const all = [...reg().querySelectorAll(FOC)]; const n = (el.closest("[role=radiogroup]")?.getAttribute("aria-label") ? el.closest("[role=radiogroup]").getAttribute("aria-label") + "/" : "") + (el.getAttribute("aria-label") || el.id || el.textContent || el.tagName).slice(0, 40); return `${all.indexOf(el)}:${n}`; };
      const press = (dir) => (document.activeElement && document.activeElement !== document.body ? document.activeElement : window).dispatchEvent(new KeyboardEvent("keydown", { key: dir, code: dir, bubbles: true, cancelable: true }));
      if (!reg()) return { error: "brak okna" };
      document.activeElement?.blur(); press("ArrowDown"); await nap();
      items().forEach(label); const at0 = document.activeElement; if (!reg().contains(at0)) return { error: "strzałka nic nie zaznacza", items: items().map(label) };
      const seen = new Map([[label(at0), at0]]); const queue = [at0]; const edges = [], skips = [];
      while (queue.length) {
        const from = queue.shift(); if (!from.isConnected) continue;
        for (const dir of ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"]) {
          from.focus(); const A = from.getBoundingClientRect(); const la = label(from); const its = items();
          const rects = its.filter((e) => e !== from).map((e) => [label(e), e.getBoundingClientRect(), e]);
          const list = from.closest("[data-pad-list]");
          press(dir); const to = document.activeElement; const lb = to && reg()?.contains(to) ? label(to) : "-";
          if (to === from) { edges.push([la, dir, null]); }
          else {
            edges.push([la, dir, lb]);
            const B = rects.find((r) => r[2] === to)?.[1];
            if (B && dir === "ArrowDown") { const s = rects.filter(([, r, e]) => e !== to && r.top >= A.bottom - 2 && r.bottom <= B.top + 2 && !(e.closest("[data-pad-list]") && !list)); if (s.length) skips.push(`${la} v ${lb} mija ${s.map((x) => x[0]).join(", ")}`); }
            if (B && dir === "ArrowUp") { const s = rects.filter(([, r, e]) => e !== to && r.bottom <= A.top + 2 && r.top >= B.bottom - 2 && !(e.closest("[data-pad-list]") && !list)); if (s.length) skips.push(`${la} ^ ${lb} mija ${s.map((x) => x[0]).join(", ")}`); }
            if (!seen.has(lb) && lb !== "-") { seen.set(lb, to); queue.push(to); }
          }
        }
        await 0;
      }
      const dead = edges.filter(([a, d, b]) => d === "ArrowDown" && b === null).map((e) => e[0]);
      return { boxes: items().map((e) => { const b = e.getBoundingClientRect(); return [label(e), Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; }), n: items().length, missing: items().map(label).filter((l) => !seen.has(l)), skips, dead, edges };
    }, { win, locale, touch: process.env.TOUCH ? process.env.TOUCH==='1' : w < 1000 });
    if (process.env.T) console.log(w, locale, win.name, Date.now() - t0, r.n, r.error ?? ""); res.push({ size: `${w}x${h}`, locale, name: win.name, ...r });
  }
}
await browser.close(); srv.close(); writeFileSync(out, JSON.stringify(res));

import { createRequire } from "node:module";
const W = "/tmp/claude-0/s/999399459739/scratchpad/v-okna3-wt", OUT = "/tmp/claude-0/s/999399459739/scratchpad/v-okna3-shots";
const { chromium } = createRequire(W + "/package.json")("@playwright/test");
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.setDefaultTimeout(120000);
p.on("pageerror", (e) => console.log("PAGEERR", String(e.stack).slice(0, 400)));
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0) + "s", ...a);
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
const msg = (from, n) => Array.from({ length: n }, (_, i) => ({ id: from + i, from, contact: from, kind: "sms", priority: "normal", time: "21:00", lines: [{ text: "Wiadomość numer " + i + ", dość długa, by zająć więcej niż jeden wiersz w telefonie Seki, także na szerszym ekranie." }] }));
const WIN = [["KeyT", ".phone", "phoneOpen"], ["Tab", ".cscreen__body", "characterTab"], ["KeyK", ".cscreen__body", "characterTab"], ["KeyJ", ".cscreen__body", "characterTab"], ["KeyM", ".cscreen__body", "characterTab"], ["KeyI", ".cscreen__body", "characterTab"]];
for (const [w, h] of [[806, 347], [1280, 720]]) {
  await p.setViewportSize({ width: w, height: h });
  for (const [key, reg, prop] of WIN) {
    await p.evaluate(() => document.activeElement?.blur?.());
    await p.keyboard.press(key); await p.waitForTimeout(400);
    if (key === "KeyT") await p.evaluate(([a, b]) => V.patch({ phone: { threads: [{ from: "Kaito", contact: "Kaito", unread: 0, messages: a }, { from: "Ren", contact: "Ren", unread: 0, messages: b }], unread: 0 } }), [msg("Kaito", 14), msg("Ren", 3)]);
    if (key === "KeyK") await p.evaluate(() => V.patch({ attributePoints: 1, perkPoints: 1 }));
    await p.waitForTimeout(200);
    log(`== ${w} ${key} stan ${await st(prop)}`);
    log("  klawiatura:", await trusted(reg));
    if (w === 806) await p.screenshot({ path: `${OUT}/${key}-${w}.png` });
    log("  pad:", JSON.stringify(await p.evaluate((r) => V.walk(r), reg)));
    await p.keyboard.press("Escape"); await p.waitForTimeout(300);
    log("  po Escape:", await st(prop), "ekran", await st("screen"));
  }
}
// kiosk
await p.setViewportSize({ width: 806, height: 347 });
await p.evaluate(() => window.__seki.metro("shinsekai")); await p.waitForTimeout(500);
log("kiosk", JSON.stringify(await p.evaluate(async () => { const o = []; for (let i = 0; i < 6; i++) { V.press("ArrowDown"); await V.wait(120); o.push(V.ui().getState().metroMap?.selected + "[" + V.scr(".metro") + "]"); } for (let i = 0; i < 6; i++) { V.press("ArrowUp"); await V.wait(120); o.push(V.ui().getState().metroMap?.selected + "[" + V.scr(".metro") + "]"); } return o; })));
await p.keyboard.press("Escape"); await p.waitForTimeout(300); log("kiosk po Escape", await st("metroMap"));
// pauza, ustawienia, pole, suwak
await p.evaluate(() => window.__seki.session.intents.pause?.()); await p.waitForTimeout(400);
log("pauza", await st("screen"), JSON.stringify(await p.evaluate(() => V.walk(".screen"))));
// mapa: przeciąganie, koło, przyciski
await p.evaluate(() => window.__seki.session.intents.resume?.()); await p.waitForTimeout(300);
await p.keyboard.press("KeyM"); await p.waitForTimeout(400);
const vb = () => p.evaluate(() => document.querySelector(".citymap__svg").getAttribute("viewBox"));
const v0 = await vb(); const bx = await p.locator(".citymap__svg").boundingBox();
await p.mouse.move(bx.x + 200, bx.y + 100); await p.mouse.down(); await p.mouse.move(bx.x + 120, bx.y + 60, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(150); const v1 = await vb();
await p.mouse.wheel(0, -200); await p.waitForTimeout(150); const v2 = await vb(); await p.keyboard.press("ArrowDown"); await p.keyboard.press("Enter"); await p.waitForTimeout(150); const v3 = await vb();
log("mapa", v0, "| ciągnięcie", v1, "| koło", v2, "| strzałka+Enter", v3);
await b.close(); log("koniec");

import { chromium } from "@playwright/test"; import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const D = process.argv[2], O = process.argv[3];
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(D, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html")); fs.readFile(f, (e, b) => e ? (r.writeHead(404), r.end()) : (r.writeHead(200, { "content-type": T[path.extname(f)] ?? "application/octet-stream" }), r.end(b))); }).listen(0);
const port = srv.address().port; const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
for (const [w, h, touch] of [[667, 375, true], [667, 375, false], [1280, 720, false]]) {
  const cx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }); const p = await cx.newPage(); const n = `${w}x${h}${touch ? "t" : ""}`;
  p.on("pageerror", (e) => console.log(n, "PAGEERROR", e.message));
  await p.goto(`http://localhost:${port}/?seed=7&models=off${touch ? "&touch=1" : ""}`); await p.waitForFunction(() => window.__seki?.ready === true, null, { timeout: 90000 });
  const out = await p.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms)); const btn = (t) => [...document.querySelectorAll("button")].find((x) => x.textContent.trim() === t);
    btn("Settings").click(); await wait(300);
    const name = (e) => e?.closest(".settings__note") ? "RELOAD:" + e.textContent : (e?.closest("[role=radiogroup]")?.getAttribute("aria-label") ?? "") + "/" + (e?.id || e?.textContent?.trim() || e?.tagName); const key = (c) => { (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { code: c, key: c, bubbles: true, cancelable: true })); };
    const res = {};
    for (const [label, opt] of [["Graphics quality", "Low"], ["Character textures", "Lighter"]]) {
      const group = document.querySelector(`[role=radiogroup][aria-label="${label}"]`); const o = [...group.querySelectorAll("button")].find((x) => x.textContent.trim() === opt); o.focus(); o.click(); await wait(400);
      const r = document.querySelector("[data-testid=settings-reload]").getBoundingClientRect(), q = o.getBoundingClientRect(); res[label] = { note: [r.top | 0, r.bottom | 0], row: [q.top | 0, q.bottom | 0], h: innerHeight, focus: name(document.activeElement) };
    }
    const box = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; };
    const reach = []; const opts = [...document.querySelectorAll(".screen button, .screen input")].filter((e) => !e.disabled);
    const rel = document.querySelector("[data-testid=settings-reload] button");
    for (const e of opts) for (const d of ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]) { if (e === rel || (e.type === "range" && /Left|Right/.test(d))) continue; e.focus({ preventScroll: true }); if (document.activeElement !== e) continue; key(d); if (document.activeElement === rel) reach.push(name(e) + " " + d); }
    const path = []; const q0 = [...document.querySelector('[role=radiogroup][aria-label="Graphics quality"]').querySelectorAll("button")]; q0.at(-1).focus(); for (let i = 0; i < 6; i++) { key("ArrowDown"); path.push(name(document.activeElement)); }
    rel.focus(); const from = []; for (const d of ["ArrowUp", "ArrowDown"]) { rel.focus(); key(d); from.push(name(document.activeElement)); }
    return { res, reach, path, from, relbox: box(rel), boxes: opts.slice(0, 26).map((e) => name(e) + box(e)) };
  });
  console.log(n, JSON.stringify(out)); await p.screenshot({ path: `${O}/set-${n}.png` }); await cx.close();
}
await b.close(); srv.close();

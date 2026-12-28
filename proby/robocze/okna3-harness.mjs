import { createRequire } from "node:module";
const require = createRequire("/home/user/SpinalTap/.claude/worktrees/okna3/package.json");
const { chromium } = require("@playwright/test");
const out = process.argv[2];
const b = await chromium.launch();
const p = await b.newPage();
p.on("pageerror", (e) => console.log("PAGEERR", e.stack.slice(0, 500)));
await p.goto("http://localhost:5199/"); await p.waitForFunction(() => window.h, null, { timeout: 60000 });
const WIN = {
  phone: () => ({ characterTab: null, metroMap: null, phoneOpen: true, phone: { threads: h.threads, unread: 0 } }),
  phoneEmpty: () => ({ phoneOpen: true, phone: { threads: [], unread: 0 } }),
  sheet: () => ({ phoneOpen: false, characterTab: "sheet", attributePoints: 2, perkPoints: 1 }),
  progress: () => ({ characterTab: "progress", attributePoints: 2, perkPoints: 1 }),
  progressNoPoints: () => ({ characterTab: "progress", attributePoints: 0, perkPoints: 0 }),
  journal: () => ({ characterTab: "journal", journal: h.journal }),
  map: () => ({ characterTab: "map", map: h.map, mapPlayer: { x: 0, z: 0, yaw: 0 }, mapWaypoint: { x: 50, z: 50 } }),
  kiosk: () => ({ characterTab: null, map: null, eddies: 500, metroMap: h.kioskVm("shinsekai") }),
};
for (const [w, hgt] of [[806, 347], [1280, 720]]) for (const [name, st] of Object.entries(WIN)) {
  await p.setViewportSize({ width: w, height: hgt });
  await p.evaluate(() => h.patch({ phoneOpen: false, characterTab: null, metroMap: null, map: null }));
  await p.waitForTimeout(80);
  await p.evaluate(`h.patch((${st.toString()})())`);
  await p.waitForTimeout(150);
  const r = await p.evaluate(async () => {
    const region = document.querySelector(".phone, .cscreen__body, .metro--map");
    const nm = (el) => !el || el === document.body ? "-" : (el.matches("[data-pad-scroll]") ? "TEXT " + el.className : (el.getAttribute("aria-label") || el.textContent || "").slice(0, 28));
    const press = async (k) => { window.dispatchEvent(new KeyboardEvent("keydown", { key: k, code: k, bubbles: true, cancelable: true })); await new Promise((r) => setTimeout(r, 5)); };
    const all = [...region.querySelectorAll("button:not([disabled])")];
    document.activeElement?.blur?.();
    const down = []; let bad = [];
    const scrollers = () => [...region.querySelectorAll("[data-pad-scroll], .metro__scroll")].map((s) => Math.round(s.scrollTop) + "/" + (s.scrollHeight - s.clientHeight)).join(" ");
    for (let i = 0; i < 60; i++) { const was = nm(document.activeElement) + scrollers(); await press("ArrowDown"); const a = document.activeElement; down.push(nm(a)); if (nm(a) + scrollers() === was) break; }
    const end = scrollers();
    // full reach: BFS from start, buttons by focus()
    const seen = new Set(), queue = [];
    const add = (e) => { if (e && e !== document.body && !seen.has(e)) { seen.add(e); queue.push(e); } };
    document.activeElement?.blur?.(); await press("ArrowDown"); add(document.activeElement);
    while (queue.length) { const el = queue.shift(); for (const k of ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"]) { el.focus(); let n = 0; do { await press(k); n++; } while (document.activeElement === el && n < 25 && (k === "ArrowDown" || k === "ArrowUp")); add(document.activeElement); } }
    return { first: down[0], down: down.join(" > "), end, unreached: all.filter((e) => e.isConnected && !seen.has(e)).map(nm) };
  });
  console.log(`== ${w}x${hgt} ${name}\n first: ${r.first}\n down: ${r.down}\n scroll: ${r.end}\n unreached: ${r.unreached.join(" | ") || "none"}`);
  await p.evaluate(async () => { document.activeElement?.blur?.(); });
  await p.keyboard.press("ArrowDown"); await p.keyboard.press("ArrowDown");
  await p.screenshot({ path: `${out}/okna3-${name}-${w}.png` });
}
await b.close();

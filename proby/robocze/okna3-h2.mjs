import { createRequire } from "node:module";
const require = createRequire("/home/user/SpinalTap/.claude/worktrees/okna3/package.json");
const { chromium } = require("@playwright/test");
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 806, height: 347 } });
p.on("pageerror", (e) => console.log("PAGEERR", e.stack.slice(0, 300)));
await p.goto("http://localhost:5199/"); await p.waitForFunction(() => window.h);
const at = () => p.evaluate(() => { const a = document.activeElement; const m = document.querySelector("[data-pad-scroll]:focus, .phone__messages, .progress__tree, .sheet, .metro__scroll"); return [(a.getAttribute("data-testid") || a.className || a.tagName) + ":" + (a.textContent || "").slice(0, 14), m && Math.round(m.scrollTop), a !== document.body && a.matches(":focus-visible")].join(" "); });
const pad = (k) => p.evaluate((k) => new Promise((r) => { window.dispatchEvent(new KeyboardEvent("keydown", { key: k, code: k, bubbles: true, cancelable: true })); setTimeout(r, 40); }), k);
const run = async (name, keys, real = false) => { const o = []; for (const k of keys) { if (real) { await p.keyboard.press(k); await p.waitForTimeout(250); } else await pad(k); o.push(k.replace("Arrow", "") + "=" + (await at())); } console.log(name, "\n  " + o.join("\n  ")); };
const D = "ArrowDown", U = "ArrowUp", L = "ArrowLeft", R = "ArrowRight";
const set = async (f) => { await p.evaluate(() => { document.activeElement?.blur?.(); h.patch({ phoneOpen: false, characterTab: null, metroMap: null, map: null }); }); await p.waitForTimeout(80); await p.evaluate(f); await p.waitForTimeout(120); };
for (const real of [false, true]) {
  await set(() => h.patch({ phoneOpen: true, phone: { threads: h.threads, unread: 0 } }));
  await run("phone real=" + real, [D, R, D, D, U, U, U, L, U, U], real);
  await set(() => h.patch({ characterTab: "progress", attributePoints: 0, perkPoints: 0 }));
  await run("progress real=" + real, [D, R, D, D, U, L], real);
  await set(() => h.patch({ characterTab: "journal", journal: h.journal }));
  await run("journal real=" + real, [D, D, D, D, U, U, U, U, R, R, "Enter", D, D, U, U], real);
  await set(() => h.patch({ characterTab: "sheet", attributePoints: 0, perkPoints: 0 }));
  await run("sheet real=" + real, [D, D, U], real);
}
// focus kept
await set(() => h.patch({ characterTab: "progress", attributePoints: 1, perkPoints: 0 }));
await run("kept", [D, D, R]); await p.evaluate(() => h.patch({ attributePoints: 0 })); await p.waitForTimeout(60); console.log("  after spent:", await at());
await set(() => h.patch({ characterTab: "map", map: h.map, mapPlayer: { x: 0, z: 0, yaw: 0 }, mapWaypoint: { x: 50, z: 50 } }));
await run("map", [D, R, R, R]); await p.evaluate(() => h.patch({ mapWaypoint: null })); await p.waitForTimeout(60); console.log("  after cleared:", await at());
await set(() => h.patch({ eddies: 500, metroMap: h.kioskVm("shinsekai", "doki") }));
await run("kiosk", [D, D, U, "Enter", "Enter"]); console.log(await p.evaluate(() => JSON.stringify(h.calls.slice(-4))));
await b.close();

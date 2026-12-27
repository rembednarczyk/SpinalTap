// node oslona-polowki.mjs <dist> <out.png>: arena auto, obraz co pół kroku wokół 0,60 s
import { createRequire } from "node:module"; import { writeFileSync } from "node:fs";
const root = "/home/user/SpinalTap/.claude/worktrees/oslona/"; const req = createRequire(root + "package.json");
const { chromium } = req("@playwright/test"); const { serve, LAUNCH_ARGS } = await import(root + "tools/zdjecia/src/game.ts");
const [dist, out] = process.argv.slice(2); const site = await serve(dist); const b = await chromium.launch({ args: LAUNCH_ARGS });
try {
  const page = await b.newPage({ viewport: { width: 888, height: 480 } });
  await page.goto(`${site.url}?arena=auto`); await page.waitForFunction(() => window.__arena?.ready === true, null, { timeout: 200000 });
  const urls = await page.evaluate(async () => {
    const real = window.requestAnimationFrame.bind(window); let q = []; window.requestAnimationFrame = (f) => (q.push(f), q.length);
    await new Promise((r) => real(() => real(r))); 
    await new Promise((r) => { const wait = () => (q.length ? r() : real(wait)); wait(); });
    const btn = [...document.querySelectorAll("button")]; const label = btn.map((x) => x.textContent + "|" + (x.getAttribute("aria-label") ?? ""));
    window.__arena.shoot; const c = document.querySelector("canvas"); const shots = []; let now = performance.now();
    const run = (ms) => { now += ms; const f = q; q = []; for (const g of f) g(now); };
    run(0); const at = (k) => document.querySelector(`[data-arena="${k}"]`); const t = at("tempo"); t.value = "0.5"; t.dispatchEvent(new Event("change")); at("play").click();
    for (let i = 1; i <= 76; i++) { run(1000 / 60); if (i >= 68 && i <= 75) shots.push(c.toDataURL("image/jpeg", 0.9)); }
    return { label, shots };
  });
  console.log(urls.label.join(" ; "));
  await page.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;width:1776px">${urls.shots.map((s) => `<img style="width:444px" src="${s}">`).join("")}</body>`); await page.setViewportSize({ width: 1776, height: 480 });
  await page.screenshot({ path: out });
} finally { await b.close(); site.stop(); }

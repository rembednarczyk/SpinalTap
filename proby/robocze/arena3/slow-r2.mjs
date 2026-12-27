import { chromium } from "/home/user/SpinalTap/.claude/worktrees/arena3/node_modules/@playwright/test/index.mjs";
import { serve, LAUNCH_ARGS } from "/home/user/SpinalTap/.claude/worktrees/arena3/tools/zdjecia/src/game.ts";
import { writeFileSync } from "node:fs";
const [dist, out] = process.argv.slice(2); const site = await serve(dist); const b = await chromium.launch({ args: LAUNCH_ARGS });
for (const [sit, from, tempo] of [["chod", 170, "0.1"], ["auto", 280, "0.1"], ["auto", 28, "0.5"]]) {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); let held = [], t = 0; window.__man = false;
    window.requestAnimationFrame = (f) => window.__man ? held.push(f) : raf((n) => window.__man ? held.push(f) : f(n));
    window.__pump = (ms) => { t = Math.max(t, performance.now()) + 0; t += ms; const h = held; held = []; for (const f of h) f(window.__t = (window.__t ?? performance.now()) + ms); }; });
  await p.goto(`${site.url}?arena=${sit}&godzina=13`); await p.waitForFunction(() => window.__arena?.ready === true, null, { timeout: 90000 });
  await p.evaluate(() => { window.__man = true; }); await p.waitForTimeout(500);
  for (let i = 0; i < from; i++) await p.evaluate(() => document.querySelector('[data-arena="step"]').click());
  await p.evaluate((t) => { const s = document.querySelector('[data-arena="tempo"]'); s.value = t; s.dispatchEvent(new Event("change")); window.__pump(1); document.querySelector('[data-arena="play"]').click(); }, tempo);
  const log = [];
  for (let i = 0; i < 24; i++) { const url = await p.evaluate(() => { window.__pump(1000 / 60); return document.getElementById("game-canvas").toDataURL("image/png"); });
    writeFileSync(`${out}/slow-${sit}${from}-${String(i).padStart(2, "0")}.png`, Buffer.from(url.split(",")[1], "base64")); log.push(await p.locator('[data-arena="time"]').textContent()); }
  console.log(sit, log.join(" | ")); await p.close();
}
await b.close(); site.stop();

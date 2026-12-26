import { chromium } from "/home/user/SpinalTap/.claude/worktrees/arena3/node_modules/@playwright/test/index.mjs";
import { serve, LAUNCH_ARGS } from "/home/user/SpinalTap/.claude/worktrees/arena3/tools/zdjecia/src/game.ts";
const out = process.argv[2]; const site = await serve(process.argv[3]);
const b = await chromium.launch({ args: LAUNCH_ARGS });
for (const [w, h, sit, loc] of [[800, 360, "oslona", "pl-PL"], [360, 800, "auto", "pl-PL"]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, locale: loc });
  const p = await c.newPage(); const t = Date.now();
  await p.goto(`${site.url}?arena=${sit}&godzina=13`);
  await p.waitForFunction(() => window.__arena?.ready === true, null, { timeout: 90000 });
  console.log(sit, "gotowa", (Date.now() - t) / 1000);
  for (let i = 0; i < 70; i++) await p.evaluate(() => document.querySelector('[data-arena="step"]').click());
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/panel-${w}x${h}.png` });
  await c.close();
}
await b.close(); site.stop();

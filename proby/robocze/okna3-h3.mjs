import { createRequire } from "node:module";
const require = createRequire("/home/user/SpinalTap/.claude/worktrees/okna3/package.json");
const { chromium } = require("@playwright/test");
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 806, height: 347 } });
for (const [q, n] of [["?touch", "touch"], ["", "keys"]]) for (const drive of [true, false]) {
  p.on("pageerror", (e) => console.log(e.stack.slice(0,300))); await p.goto("http://localhost:5199/" + q); await p.waitForFunction(() => window.h, null, { timeout: 8000 });
  await p.evaluate((d) => h.patch({ prompt: d ? "Brak miejsca, by wysiąść" : "Brak miejsca, by je odłożyć", promptRefused: true, vehicle: d ? { speed: 0, gear: "N", revs: 0, assists: {}, lights: "off" } : null }), drive);
  await p.waitForTimeout(300); await p.screenshot({ path: `/tmp/claude-0/s/999399459739/scratchpad/okna3-shots/odmowa-${n}-${drive ? "auto" : "pieszo"}.png` });
}
await b.close();

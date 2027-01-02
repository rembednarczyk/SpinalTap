const { openGame } = await import("/home/user/SpinalTap/.claude/worktrees/e14a/tools/zdjecia/src/game.ts");
const g = await openGame("/root/wzor-seki/e14a/dist-po", "crowd=off&traffic=off&quality=high", 13, [960, 720]);
const { page } = g;
const frames = async (n) => { const f = await page.evaluate(() => window.__seki.frames()); await page.waitForFunction((x) => window.__seki.frames() >= x, f + n, { timeout: 200000, polling: 300 }); };
const shot = async (n) => { await page.screenshot({ path: "/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-e14a-" + n + ".png", timeout: 200000 }); console.log(n); };
try {
  await page.evaluate(() => { window.__seki.view(null); window.__seki.setPaused(false); });
  await frames(12); await shot("stoi");
  await page.keyboard.down("w"); await frames(10); await shot("idzie"); await page.keyboard.up("w");
} catch (e) { console.log("ERR", String(e).slice(0, 600)); try { await shot("err"); } catch {} }
await g.stop(); process.exit(0);

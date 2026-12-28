const { openGame } = await import("/home/user/SpinalTap/.claude/worktrees/aplikacja3/tools/zdjecia/src/game.ts");
const g = await openGame("/home/user/SpinalTap/.claude/worktrees/aplikacja3/packages/app/dist", "crowd=off&traffic=off&models=off&quality=low", 22, [854, 480]);
const { page } = g;
const st = () => page.evaluate(() => window.__seki.state().screen);
const frames = async (n) => { const f = await page.evaluate(() => window.__seki.frames()); await page.waitForFunction((x) => window.__seki.frames() >= x, f + n, { timeout: 240000, polling: 300 }); };
const shot = async (n) => { await page.screenshot({ path: "/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/apl3-" + n + ".png", timeout: 240000 }); console.log(n, await st(), new Date().toISOString()); };
const heat = () => page.evaluate(() => window.__seki.emit("HeatChanged", { level: 3, previous: 0, searching: false, lastKnown: null, searchLeft: 30 }));
try {
  console.log("start", g.seconds, await st());
  await page.evaluate(() => { window.__seki.view(null); window.__seki.setPaused(false); });
  await heat();
  await page.evaluate(() => window.__seki.emit("AbilityActivated", { ability: "overdrive", duration: 8 }));
  await frames(12); await shot("1-gra");
  await page.keyboard.press("p");
  await page.waitForFunction(() => window.__seki.state().screen === "paused", null, { timeout: 240000 });
  await frames(2); await shot("2-pauza");
  await page.evaluate(() => { const b = [...document.querySelectorAll("button")].find((x) => /title|main menu|quit/i.test(x.textContent)); if (!b) throw new Error([...document.querySelectorAll("button")].map((x) => x.textContent).join("|")); b.click(); });
  await frames(12); await shot("3-tytul-po");
  await heat(); await frames(12); await shot("4-tytul-jak-przed");
} catch (e) { console.log("ERR", String(e).slice(0, 600)); try { await shot("err"); } catch {} }
await g.stop();
process.exit(0);

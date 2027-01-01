// Jak gra.mjs, ale telefon w poziomie: dotyk, 900 × 405 px CSS, gęstość 2. ?shot=nazwa: kadr bez HUD, dzisiejszy HUD i miejsca przycisków.
import { createServer } from "node:http"; import { writeFileSync } from "node:fs"; import { createRequire } from "node:module";
import { serve, setHour, LAUNCH_ARGS, START_MS } from "/home/user/SpinalTap/.claude/worktrees/narzedzie/tools/zdjecia/src/game.ts";
import pw from "/opt/node-tools/node_modules/playwright/index.js";
const S = "/tmp/claude-0/s/999399459739/scratchpad", OUT = "/root/wzor-hud/praca/tel/";
const site = await serve(S + "/pm/cieniowanie/dist-po"); const b = await pw.chromium.launch({ args: LAUNCH_ARGS });
const ctx = await b.newContext({ viewport: { width: 900, height: 405 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: "pl-PL" }); const page = await ctx.newPage();
await page.goto(`${site.url}?seed=3&weather=rain&look=full,elewacje&shading=sheet&quality=high`);
await page.evaluate(async (limit) => { const end = performance.now() + limit; for (const re of [/^(New Game|Nowa gra)$/i, /^(Start|Zacznij|Rozpocznij)$/i]) for (;;) { const x = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((q) => re.test(q.textContent?.trim() ?? "") && !q.disabled); if (x) { x.click(); break; } if (performance.now() > end) throw new Error("brak przycisku " + re + " : " + [...document.querySelectorAll("button")].map((q) => q.textContent).join("|").slice(0, 300)); await new Promise((r) => setTimeout(r, 50)); } }, 60000);
await page.waitForFunction(() => window.__seki?.state().screen === "playing", null, { timeout: START_MS });
await page.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1, { toggleCamera: true }); }); await setHour(page, 21.5); console.log("gotowe");
createServer((q, r) => { let t = ""; q.on("data", (d) => (t += d)); q.on("end", async () => { const shot = new URL(q.url, "http://x").searchParams.get("shot"); if (q.url === "/stop") { r.end("stop"); await b.close(); site.stop(); process.exit(0); }
  try { const v = t ? await page.evaluate(`(async()=>{const s=window.__seki;${t}})()`) : null;
    if (shot) { await page.evaluate(`(async()=>{const s=window.__seki;const f=s.frames();const t=performance.now();while(!(s.frames()>f+2&&s.citySettled()&&s.modelsLoading()===0)&&performance.now()-t<60000)await new Promise(r=>requestAnimationFrame(r));})()`);
      const p = await page.evaluate("window.__seki.capture()"); writeFileSync(OUT + shot + ".png", Buffer.from(p.slice(p.indexOf(",") + 1), "base64")); await page.screenshot({ path: OUT + shot + "-dzis.png" });
      writeFileSync(OUT + shot + ".json", JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('[data-testid="touch-controls"] button')].map((e) => { const k = e.getBoundingClientRect(); return { id: e.dataset.testid ?? e.className, x: k.x * 2, y: k.y * 2, w: k.width * 2, h: k.height * 2, t: e.textContent }; })))); }
    r.end(JSON.stringify(v)); } catch (e) { r.end("BŁĄD " + String(e).slice(0, 600)); } }); }).listen(4598, "127.0.0.1");

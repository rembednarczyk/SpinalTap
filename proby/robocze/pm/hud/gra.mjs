// Otwarta gra do kadrów: POST / z treścią skryptu (async, ma `s` = window.__seki) -> JSON; ?shot=nazwa zapisuje kadr bez HUD i z HUD.
import { createServer } from "node:http"; import { writeFileSync } from "node:fs";
import { openGame } from "/home/user/SpinalTap/.claude/worktrees/narzedzie/tools/zdjecia/src/game.ts";
const S = "/tmp/claude-0/s/999399459739/scratchpad", OUT = "/root/wzor-hud/praca/tlo/";
const g = await openGame(S + "/pm/cieniowanie/dist-po", "weather=rain&look=full,elewacje&shading=sheet&quality=high", 21.5, [1600, 900]);
console.log("gotowe", g.seconds);
createServer((q, r) => { let b = ""; q.on("data", (d) => (b += d)); q.on("end", async () => {
  const shot = new URL(q.url, "http://x").searchParams.get("shot");
  if (q.url === "/stop") { r.end("stop"); await g.stop(); process.exit(0); }
  try {
    const v = b ? await g.page.evaluate(`(async()=>{const s=window.__seki;${b}})()`) : null;
    if (shot) { await g.page.evaluate(`(async()=>{const s=window.__seki;const f=s.frames();const t=performance.now();while(!(s.frames()>f+2&&s.citySettled()&&s.modelsLoading()===0)&&performance.now()-t<60000)await new Promise(r=>requestAnimationFrame(r));})()`);
      const p = await g.page.evaluate("window.__seki.capture()"); writeFileSync(OUT + shot + ".png", Buffer.from(p.slice(p.indexOf(",") + 1), "base64"));
      await g.page.screenshot({ path: OUT + shot + "-dzis.png" }); }
    r.end(JSON.stringify(v));
  } catch (e) { r.end("BŁĄD " + String(e).slice(0, 600)); } }); }).listen(4599, "127.0.0.1");

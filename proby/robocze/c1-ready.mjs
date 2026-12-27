import { spawn } from "node:child_process";
import { createRequire } from "node:module";
const W = "/home/user/SpinalTap/.claude/worktrees/klatki";
const { chromium } = createRequire(W + "/package.json")("@playwright/test");
const [dist, port, n] = process.argv.slice(2);
const srv = spawn("pnpm", ["exec", "vite", "preview", "--outDir", dist, "--port", port], { cwd: W + "/packages/app", stdio: "ignore", detached: true });
await new Promise((d) => setTimeout(d, 4000));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });
for (let k = 0; k < Number(n); k++) {
  const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const t = Date.now();
  await page.goto(`http://localhost:${port}/?seed=11`);
  let r = "?";
  try {
    await page.waitForFunction(() => window.__seki?.ready === true, null, { timeout: 120000 });
    const ready = (Date.now() - t) / 1000;
    const ahead = await page.evaluate(async () => {
      const gl = document.getElementById("game-canvas").getContext("webgl2");
      const f = () => window.__seki.frames(), next = () => new Promise((d) => requestAnimationFrame(d)), out = [];
      for (let i = 0; i < 3; i++) { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), from = f(), t0 = performance.now();
        while (gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED) await next();
        out.push(`${f() - from} (${Math.round(performance.now() - t0)} ms)`); }
      return out;
    });
    r = `ready ${ready.toFixed(1)} s, frames ${await page.evaluate(() => window.__seki.frames())}, ahead ${ahead.join(", ")}`;
  } catch (e) { r = String(e).split("\n")[0]; }
  console.log(dist.split("/").at(-1), r);
  await page.close();
}
await b.close();
process.kill(-srv.pid);

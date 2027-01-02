// G-2215: where the time of the market-shopper-bag shot goes. ARG: runs "load,load,..." (busy processes per run)
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { readdirSync, readFileSync } from "node:fs";
// CPU seconds by process kind and thread name since the machine's start
const threads = () => {
  const sum = {};
  for (const p of readdirSync("/proc").filter((x) => /^\d+$/.test(x))) {
    try {
      const cmd = readFileSync(`/proc/${p}/cmdline`, "utf8");
      const kind = /--type=([\w-]+)/.exec(cmd)?.[1] ?? cmd.split("\0")[0].split("/").at(-1).slice(0, 14);
      for (const t of readdirSync(`/proc/${p}/task`)) {
        const s = readFileSync(`/proc/${p}/task/${t}/stat`, "utf8"), name = s.slice(s.indexOf("(") + 1, s.lastIndexOf(")")), f = s.slice(s.lastIndexOf(")") + 2).split(" ");
        const k = `${kind}/${name}`; (sum[k] ??= [0, 0, 0]); sum[k][0] += Number(f[11]) / 100; sum[k][1] += Number(f[12]) / 100; sum[k][2]++;
      }
    } catch {}
  }
  return sum;
};
const huge = () => readFileSync("/proc/meminfo", "utf8").split("\n").filter((l) => /AnonHuge|MemFree|MemAvail/.test(l)).map((l) => l.replace(/\s+/g, " ")).join(" ");
const { serve, chromium } = await import(process.env.ZDJECIA_LIB);
const cases = process.argv[2].split(",").map((c) => { const [a, b, d] = c.split(":"); return [/^przed/.test(a) ? null : a.replace("h", ""), Number(b), Number(d), a.endsWith("h")]; });
const ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"];
const out = [];
console.log("cpu", cpus().length, cpus()[0].model);
for (const [size, load, trace, hide] of cases) {
  const site = await serve(process.env.DIST_PO);
  const browser = await chromium.launch({ args: ARGS });
  const small = size?.split("x").map(Number);
  const page = await browser.newPage({ viewport: small ? { width: small[0], height: small[1] } : { width: 1280, height: 720 } });
  if (trace) await page.context().tracing.start({ screenshots: trace === 1, snapshots: true, sources: true });
  const T = Date.now();
  await page.goto(`${site.url}?seed=3&models=off`);
  await page.evaluate(async () => {
    for (const name of ["New Game", "Start"]) for (;;) {
      const b = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === name && !x.disabled);
      if (b) { b.click(); break; }
      await new Promise((r) => setTimeout(r, 50));
    }
  });
  await page.waitForFunction(() => window.__seki?.state().screen === "playing", null, { timeout: 300000 });
  await page.evaluate(() => { window.__seki.setPaused(true); });
  await page.evaluate(() => { window.__seki.step(1, { toggleCamera: true }); });
  const start = (Date.now() - T) / 1000;
  const busy = Array.from({ length: load }, () => spawn(process.execPath, ["-e", "for(;;);"], { stdio: "ignore" }));
  await page.exposeFunction("__rozmiar", () => page.setViewportSize({ width: 1280, height: 720 }));
  if (hide) await page.evaluate(() => { document.documentElement.style.visibility = "hidden"; for (const e of document.querySelectorAll("canvas")) e.style.visibility = "hidden"; });
  const anim = () => page.evaluate(() => document.getAnimations({ subtree: true }).filter((a) => a.playState === "running").map((a) => { const e = a.effect?.target, r = e?.getBoundingClientRect(); const up = []; for (let x = e; x && up.length < 4; x = x.parentElement) up.push((x.dataset?.testid ? "#" + x.dataset.testid : "") + "." + String(x.className?.baseVal ?? x.className).slice(0, 40)); return `${a.animationName ?? a.transitionProperty ?? a.constructor.name}${a.effect?.pseudoElement ?? ""} x${a.effect?.getTiming().iterations} ${r ? `${Math.round(r.width)}x${Math.round(r.height)}` : ""} ${up.join(" < ")}`; }));
  console.log("\nanimacje:\n" + (await anim()).map((x) => "   " + x).join("\n"));
  await new Promise((r) => setTimeout(r, 4000));
  const c0 = threads();
  await new Promise((r) => setTimeout(r, 5000));
  const c1 = threads();
  console.log("bez śladu 5 s:", Object.entries(c1).map(([k, [u, s]]) => [k, u + s - (c0[k]?.[0] ?? 0) - (c0[k]?.[1] ?? 0)]).filter((x) => x[1] > 0.3 && !/^node/.test(x[0])).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + " " + v.toFixed(1)).join(", "));
  await browser.startTracing(page, { categories: ["cc", "viz", "benchmark", "toplevel", "blink", "devtools.timeline", "gpu", "ui", "disabled-by-default-cc.debug.scheduler"] });
  await new Promise((r) => setTimeout(r, 5000));
  const buf = await browser.stopTracing();
  writeFileSync(`${process.env.OUT}/chrome.json`, buf);
  await browser.close(); site.stop(); process.exit(0);
}

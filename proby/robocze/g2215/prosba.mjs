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
const cases = process.argv[2].split(",").map((c) => { const [a, b, d] = c.split(":"); return [/^przed/.test(a) ? null : a.replace("l", ""), Number(b), Number(d), a.endsWith("l")]; });
const ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"];
const out = [];
console.log("cpu", cpus().length, cpus()[0].model);
for (const [size, load, trace, hide] of cases) {
  const site = await serve(process.env.DIST_PO);
  const browser = await chromium.launch({ args: ARGS });
  const small = size?.split("x").map(Number);
  const page = await browser.newPage({ viewport: small ? { width: small[0], height: small[1] } : { width: 1280, height: 720 } });
  if (trace) await page.context().tracing.start({ screenshots: trace === 1, snapshots: true, sources: true });
  await page.addInitScript((no) => { const ask = Element.prototype.requestPointerLock; window.__prosby = []; Element.prototype.requestPointerLock = function (...a) { if (no) return Promise.reject(new DOMException("no", "NotAllowedError")); const p = ask.apply(this, a); const at = performance.now(); window.__prosby.push("prośba " + Math.round(at)); p?.then?.(() => window.__prosby.push(`ok ${Math.round(at)}-${Math.round(performance.now())}`), (e) => window.__prosby.push(`${e.name}: ${e.message} ${Math.round(at)}-${Math.round(performance.now())}`)); return p; }; document.addEventListener("pointerlockchange", () => window.__prosby.push("zmiana " + document.pointerLockElement?.tagName + " " + Math.round(performance.now()))); }, hide);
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
  console.log("\nprośby:", JSON.stringify(await page.evaluate(() => window.__prosby)));
  console.log("\nmysz zajęta:", await page.evaluate(() => document.pointerLockElement?.tagName ?? null), "aktywacja", await page.evaluate(() => navigator.userActivation.hasBeenActive));
  const anim = () => page.evaluate(() => document.getAnimations({ subtree: true }).filter((a) => a.playState === "running").map((a) => { const e = a.effect?.target, r = e?.getBoundingClientRect(); const up = []; for (let x = e; x && up.length < 4; x = x.parentElement) up.push((x.dataset?.testid ? "#" + x.dataset.testid : "") + "." + String(x.className?.baseVal ?? x.className).slice(0, 40)); return `${a.animationName ?? a.transitionProperty ?? a.constructor.name}${a.effect?.pseudoElement ?? ""} x${a.effect?.getTiming().iterations} ${r ? `${Math.round(r.width)}x${Math.round(r.height)}` : ""} ${up.join(" < ")}`; }));
  console.log("\nanimacje:\n" + (await anim()).map((x) => "   " + x).join("\n"));
  const cpu0 = threads(), w0 = Date.now();
  const r = await page.evaluate(async (small) => {
    const s = window.__seki, t0 = performance.now(), log = [];
    const names = () => [...new Set(document.getAnimations({ subtree: true }).map((a) => { const e = a.effect?.target; return `${a.playState}:${a.animationName ?? a.transitionProperty}${a.effect?.pseudoElement ?? ""}x${a.effect?.getTiming().iterations}/${a.effect?.getTiming().duration}@${e?.dataset?.testid ?? ""}.${String(e?.className?.baseVal ?? e?.className).slice(0, 40)}`; }))].slice(0, 6);
    const mark = (what, extra = {}) => log.push({ t: Math.round(performance.now() - t0), what, ...extra, anim: names() });
    mark("before", { html: document.querySelectorAll("*").length });
    const gl = document.querySelector("canvas").getContext("webgl2");
    let links = 0, compiles = 0;
    const L = WebGL2RenderingContext.prototype.linkProgram, C = WebGL2RenderingContext.prototype.compileShader;
    WebGL2RenderingContext.prototype.linkProgram = function (...a) { links++; return L.apply(this, a); };
    WebGL2RenderingContext.prototype.compileShader = function (...a) { compiles++; return C.apply(this, a); };
    let cpu = 0; // main thread's time in animation frames
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => raf((t) => { const a = performance.now(); f(t); cpu += performance.now() - a; });
    const frame = () => new Promise((r) => raf(() => r()));
    let seen = s.frames(), cpu0 = 0, tick = 0;
    const see = () => { tick++; if (s.frames() !== seen) { seen = s.frames(); const p = s.perf(); mark("frame", { n: seen, ms: Math.round(cpu - cpu0), rafs: tick, settled: s.citySettled(), probe: s.probeRenders(), links, dc: p.drawCalls, tri: p.activeTriangles }); cpu0 = cpu; tick = 0; } };
    const until = async (ok) => { while (!ok()) { await frame(); see(); } };
    s.simClock(true);
    mark("start", { clock: s.state().clock });
    await s.tilesAt(128, -30); mark("tilesAt"); see();
    s.teleport(128, -30, Math.PI); s.step(5); mark("step5");
    s.jump({ clock: { seconds: 21 * 3600 } }); mark("jump");
    s.step(1); mark("step1"); s.wait(13 * 60 + 21); mark("wait");
    let shopper, i = 0;
    for (; i < 20 && !shopper; i++) { s.step(i === 0 ? 1 : 15); shopper = s.doing().find((d) => d.activity === "carry_bag" && d.speed > 0.3); }
    mark("found", { i });
    const { id, x: x0, z: z0 } = shopper;
    s.step(1);
    const { x, y, z } = s.doing().find((d) => d.id === id) ?? shopper;
    const len = Math.hypot(x - x0, z - z0) || 1, dx = (x - x0) / len, dz = (z - z0) / len;
    s.view({ x: x + dx * 4.5 - dz * 1.6, y: y + 1.6, z: z + dz * 4.5 + dx * 1.6 }, { x, y: y + 0.9, z });
    const shown = s.frames(); await until(() => s.frames() >= shown + 2); mark("two");
    s.step(30); mark("step30");
    const from = s.frames(); await until(() => s.frames() > from && s.citySettled()); mark("settled");
    if (small) { await window.__rozmiar(); await until(() => document.querySelector("canvas").width === 1280); mark("full size", { w: document.querySelector("canvas").width }); }
    const shots = [];
    for (let k = 0; k < 2; k++) { const st = s.frames(), n = k === 0 && !small ? 2 : 1; await until(() => s.frames() >= st + n); mark("full " + k); shots.push(s.capture()); mark("capture " + k); }
    const png = shots[0], b = shots[1];
    mark("end", { lock: document.pointerLockElement?.tagName ?? null, html: document.querySelectorAll("*").length, hud: document.body.innerText.replace(/\s+/g, " ").slice(0, 600) });
    return { log, png, shots, same: b === png };
  }, small);
  const cpu1 = threads(), wall = (Date.now() - w0) / 1000;
  const used = Object.entries(cpu1).map(([k, [u, s, n]]) => [k, u - (cpu0[k]?.[0] ?? 0), s - (cpu0[k]?.[1] ?? 0), n]).filter((x) => x[1] + x[2] > 0.4).sort((a, b) => b[1] + b[2] - a[1] - a[2]);
  console.log(`\n-- ${wall.toFixed(1)} s, cpu ${used.reduce((n, x) => n + x[1] + x[2], 0).toFixed(1)} s, ${huge()}\n` + used.map(([k, u, s, n]) => `   ${k} x${n} user ${u.toFixed(1)} sys ${s.toFixed(1)}`).join("\n"));
  for (const b of busy) b.kill();
  writeFileSync(`${process.env.OUT}/torba-${out.length}-o${load}.png`, Buffer.from(r.png.slice(r.png.indexOf(",") + 1), "base64"));
  r.shots.forEach((u, k) => writeFileSync(`${process.env.OUT}/${size ?? "przed"}-o${load}-s${trace}${hide ? "h" : ""}-${out.length}-k${k}.png`, Buffer.from(u.slice(u.indexOf(",") + 1), "base64")));
  out.push({ size, trace, load, start, total: r.log.at(-1).t, log: r.log });
  console.log(`\n== ${size ? "PO" : "PRZED"}${hide ? " BEZ PROŚBY" : ""} ślad ${trace} obciążenie ${load}, start ${start} s, razem ${r.log.at(-1).t} ms, rAF ${r.log.reduce((n, e) => n + (e.rafs ?? 0), 0)}, drugi kadr ten sam: ${r.same}`);
  let p = 0;
  for (const { t, what, ...e } of r.log) { console.log(String(t).padStart(7), String(t - p).padStart(6), what, JSON.stringify(e)); p = t; }
  writeFileSync(`${process.env.OUT}/pomiar.json`, JSON.stringify(out));
  await browser.close(); site.stop();
}
process.exit(0);

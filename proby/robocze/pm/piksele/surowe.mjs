// Te same klatki w kilku udziałach pikseli, bez ziarna i bez wyostrzania: wejście do prób shadera poza grą.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
const { serve, chromium, LAUNCH_ARGS, setHour } = await import(process.env.ZDJECIA_LIB);
const OUT = process.env.OUT, DIST = process.env.DIST_PO;
const [scenes = "deptak,rynek,twarz", shares = "1,0.7", quality = "high", hourArg = "22", weather = "rain"] = process.argv.slice(2);
const K = {
  deptak: { eye: { x: 318, y: 1.6, z: -82 }, at: { x: 378, y: 6, z: -96.5 }, fov: 55 },
  rynek: { eye: { x: 522, y: 1.9, z: -61 }, at: { x: 563, y: 6, z: -38 }, fov: 55 },
  twarz: { eye: { x: 327.6, y: 1.62, z: -82.6 }, at: { x: 324.7, y: 1.5, z: -82 }, fov: 32, seki: { x: 324.6, z: -82, yaw: Math.atan2(3, -0.6) } },
};
const site = await serve(DIST);
const browser = await chromium.launch({ args: LAUNCH_ARGS });
const ctx = await browser.newContext({ viewport: { width: 900, height: 405 }, deviceScaleFactor: 2400 / 900 });
const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("[błąd strony]", e.message));
page.on("console", (m) => { if (m.type() === "error" || /BJS/.test(m.text())) console.log("[konsola]", m.text().slice(0, 600)); });
const extra = process.env.DODATEK ?? "";
await page.goto(`${site.url}?seed=3&touch&quality=${quality}&weather=${weather}&look=full&traffic=off${extra}`);
await page.evaluate(async () => {
  const end = performance.now() + 300000;
  for (const name of ["New Game", "Start"]) for (;;) {
    const b = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === name && !x.disabled);
    if (b) { b.click(); break; }
    if (performance.now() > end) throw new Error("brak przycisku " + name);
    await new Promise((r) => setTimeout(r, 50));
  }
});
await page.waitForFunction(() => window.__seki?.state().screen === "playing", null, { timeout: 300000 });
await page.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1, { toggleCamera: true }); });
await setHour(page, Number(hourArg));
const raw = !process.env.BEZ_ZMIAN;
let last = null;
for (const name of scenes.split(",")) {
  const k = K[name];
  const d = Math.hypot(k.at.x - k.eye.x, k.at.z - k.eye.z);
  const stand = k.seki ?? { x: k.eye.x - ((k.at.x - k.eye.x) / d) * 14, z: k.eye.z - ((k.at.z - k.eye.z) / d) * 14, yaw: 0 };
  const far = !last || Math.hypot(last.x - stand.x, last.z - stand.z) > 100;
  last = stand;
  await page.evaluate(async ({ k, stand, far }) => {
    const s = window.__seki;
    if (far) await s.tilesAt(stand.x, stand.z);
    s.teleport(stand.x, stand.z, stand.yaw); s.step(1);
    if (far) { s.jump({}); while (s.state().screen !== "playing") await new Promise((r) => requestAnimationFrame(r)); }
    window.__kadr = { fov: (k.fov * Math.PI) / 180, przes: 0 };
    s.view(k.eye, k.at);
    const from = s.frames();
    while (!(s.frames() > from + 2 && s.citySettled() && s.modelsLoading() === 0)) await new Promise((r) => requestAnimationFrame(r));
    s.view(k.eye, k.at);
  }, { k, stand, far });
  for (const share of shares.split(",")) {
    const png = await page.evaluate(async ({ share, raw }) => {
      const s = window.__seki, cam = window.__kamera, scene = cam.getScene(), e = scene.getEngine();
      window.__L ??= e.getHardwareScalingLevel();
      if (raw) {
        const p = scene.postProcessRenderPipelineManager.supportedPipelines.find((x) => x._name === "grading");
        p.grainEnabled = false; p.sharpenEnabled = false;
        e.setHardwareScalingLevel(window.__L / Math.sqrt(share)); e.resize();
      }
      const from = s.frames();
      while (s.frames() < from + 3) await new Promise((r) => requestAnimationFrame(r));
      const c = document.querySelector("canvas");
      return { url: await s.capture(), size: [c.width, c.height, e.getRenderWidth(), e.getRenderHeight()], chain: cam._postProcesses.filter(Boolean).map((p) => `${p.name}:${p.width}x${p.height}`) };
    }, { share: Number(share), raw });
    console.log(name, share, png.size.join("x"), png.chain.join(" "));
    writeFileSync(join(OUT, `${process.env.NAZWA ?? "s"}-${name}-${share}.png`), Buffer.from(png.url.slice(png.url.indexOf(",") + 1), "base64"));
  }
}
await browser.close(); site.stop();

// Zdjęcia K2: node k2.mjs <telefon|komputer|film> <low|high> <udział,sposób> [kadry]
import { writeFileSync } from "node:fs";
import { join } from "node:path";
const { serve, chromium, LAUNCH_ARGS, setHour } = await import(process.env.ZDJECIA_LIB);
const [kind, quality, pixels, only = "jazda,deptak,twarz,rynek,poludnie", count] = process.argv.slice(2);
const v = (x, y, z) => ({ x, y, z });
const DEPTAK = { eye: v(318, 1.6, -82), at: v(378, 6, -96.5), fov: 55 };
const K = {
  jazda: null, deptak: DEPTAK,
  twarz: { eye: v(327.6, 1.3, -82.6), at: v(324.7, 1.0, -82), fov: 32, face: true, seki: { x: 324.6, z: -82, yaw: Math.atan2(3, -0.6) } },
  rynek: { eye: v(522, 1.9, -61), at: v(563, 6, -38), fov: 55 }, poludnie: { eye: v(522, 1.9, -61), at: v(563, 6, -38), fov: 55, hour: 12 },
};
const phone = kind !== "komputer";
// Telefon użytkownika z pomiarów ADR-0079: obraz 1833 x 616 (rozdzielczość 70% z ustawień).
const own = kind === "moj";
const size0 = own ? { viewport: { width: 873, height: 293 }, deviceScaleFactor: 3 } : { viewport: { width: 900, height: 405 }, deviceScaleFactor: 2400 / 900 };
const site = await serve(process.env.DIST_PO), browser = await chromium.launch({ args: LAUNCH_ARGS });
const page = await (await browser.newContext(phone ? size0 : { viewport: { width: 1600, height: 900 } })).newPage();
page.on("pageerror", (e) => console.log("[błąd strony]", e.message));
await page.goto(`${site.url}?seed=3${phone ? "&touch" : ""}&quality=${quality}&weather=rain&look=full&traffic=off&piksele=${pixels}`);
await page.evaluate(async () => {
  for (const name of ["New Game", "Start"]) for (const end = performance.now() + 300000; ; ) {
    const b = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === name && !x.disabled);
    if (b) { b.click(); break; }
    if (performance.now() > end) throw new Error("brak przycisku " + name);
    await new Promise((r) => setTimeout(r, 50));
  }
});
await page.waitForFunction(() => window.__seki?.state().screen === "playing", null, { timeout: 400000 });
await page.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1, { toggleCamera: true }); });
await setHour(page, 22);
let last = null;
const go = async (stand, k) => {
  const far = !last || Math.hypot(last.x - stand.x, last.z - stand.z) > 100;
  last = stand;
  return page.evaluate(async ({ k, stand, far }) => {
    const s = window.__seki, next = () => new Promise((r) => requestAnimationFrame(r));
    if (far) await s.tilesAt(stand.x, stand.z);
    s.teleport(stand.x, stand.z, stand.yaw); s.step(1);
    if (far) { s.jump({}); while (s.state().screen !== "playing") await next(); }
    let seated = null;
    if (k) { window.__kadr = { fov: (k.fov * Math.PI) / 180, przes: 0 }; s.view(k.eye, k.at); }
    else { s.step(3); seated = s.seatInNearestCar(); for (let i = 0; i < 60; i++) s.step(1, { moveZ: 1 }); }
    const from = s.frames();
    while (!(s.frames() > from + 2 && s.citySettled() && s.modelsLoading() === 0)) await next();
    if (k?.face) { s.step(40); const y = s.state().player.y; k.eye.y = y + 1.56; k.at.y = y + 1.5; }
    if (k) s.view(k.eye, k.at);
    return seated;
  }, { k, stand, far });
};
const shot = async (w, h, type, wait = 2) => {
  const r = await page.evaluate(async ({ w, h, type, wait }) => {
    const s = window.__seki, e = window.__kamera.getScene().getEngine();
    const from = s.frames();
    while (s.frames() < from + wait) await new Promise((r) => requestAnimationFrame(r));
    const img = new Image(); img.src = await s.capture(); await img.decode();
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d"); x.imageSmoothingQuality = "low"; x.drawImage(img, 0, 0, w, h);
    return { url: c.toDataURL(type, 0.95), size: `${img.width}x${img.height} z ${e.getRenderWidth()}x${e.getRenderHeight()}` };
  }, { w, h, type, wait });
  return { png: Buffer.from(r.url.slice(r.url.indexOf(",") + 1), "base64"), size: r.size };
};
const standOf = (k) => { const d = Math.hypot(k.at.x - k.eye.x, k.at.z - k.eye.z); return k.seki ?? { x: k.eye.x - ((k.at.x - k.eye.x) / d) * 14, z: k.eye.z - ((k.at.z - k.eye.z) / d) * 14, yaw: 0 }; };
if (kind === "film") {
  await go(standOf(DEPTAK), DEPTAK);
  const end = Date.now() + 17 * 60000;
  const first = Number(only) || 0;
  await page.evaluate((n) => { window.__seki.step(n); }, first * 4 + 1);
  for (let i = first; i < first + (Number(count) || 15) && Date.now() < end; i++) {
    const d = (i / 15) * 1.5, f = [60 / 61.7, -14.5 / 61.7], bob = 0.02 * Math.sin((i / 15) * Math.PI * 4);
    await page.evaluate(({ eye, at }) => { const s = window.__seki; s.step(4); s.view(eye, at); }, { eye: v(318 + f[0] * d, 1.6 + bob, -82 + f[1] * d), at: v(378 + f[0] * d, 6 + bob, -96.5 + f[1] * d) });
    const { png, size } = await shot(1680, 756, "image/png", 1);
    console.log(i, size);
    writeFileSync(join(process.env.OUT, `f-${pixels}-${String(i).padStart(3, "0")}.png`), png);
  }
} else for (const name of only.split(",")) {
  const k = K[name];
  if (k?.hour) { await setHour(page, k.hour); last = null; }
  const seated = await go(k ? standOf(k) : { x: 312, z: 44, yaw: 0 }, k);
  const { png, size } = await shot(...(own ? [1833, 615] : phone ? [2400, 1080] : [1600, 900]), "image/png");
  console.log(name, size, seated ?? "");
  writeFileSync(join(process.env.OUT, `${kind}-${quality}-${name}-${pixels}.png`), png);
}
await browser.close(); site.stop();

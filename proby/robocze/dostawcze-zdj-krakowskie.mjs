// Dostawa na ulicy pieszej: cztery klatki co 1 s z góry i z ulicy, przed i po.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
const DANE = {"przed": {"id": "Krakowskie Przedmie\u015bcie#krakowskie-0-0.8:d", "seed": 2, "model": "delivery", "speed": 3.321733287847601, "seconds": 33935, "d": 0.0037728519084794243, "s0": 312, "what": ["bench 125.5,-55.6", "bench 123.4,-54.5"], "poses": [{"x": 134.45811369136464, "z": -52.37121230389012, "tx": -0.8830357551650471, "tz": -0.469305716031773, "y": 0.700558839717532}, {"x": 131.52490442907325, "z": -53.93012072301002, "tx": -0.8830357551650471, "tz": -0.469305716031773, "y": 0.7799999999999999}, {"x": 128.4454418750495, "z": -54.937132798624326, "tx": -0.9995622576573837, "tz": -0.029585352235102245, "y": 0.7899999999999999}, {"x": 125.12516265051288, "z": -55.03540744797636, "tx": -0.9995622576573837, "tz": -0.029585352235102245, "y": 0.875064401020071}], "nazwa": "krakowskie"}, "po": {"id": "Krakowskie Przedmie\u015bcie#krakowskie-0-0.8:d", "seed": 2, "model": "delivery", "speed": 3.321733287847601, "seconds": 33998, "d": 0.0075577084309088605, "s0": 312.7304598275506, "what": ["bench 125.5,-55.6", "bench 123.4,-54.5"], "poses": [{"x": 134.85193146991213, "z": -53.85187254035085, "tx": -0.9664012857703606, "tz": -0.257038041662582, "y": 0.7367949263388941}, {"x": 131.5644969001653, "z": -54.23837218518412, "tx": -0.9996513769159446, "tz": 0.02640311780554635, "y": 0.7799999999999999}, {"x": 128.28822880407924, "z": -53.737630517982694, "tx": -0.9677470871562224, "tz": 0.2519237489807932, "y": 0.7899999999999999}, {"x": 125.07457059615238, "z": -52.8999941760495, "tx": -0.9809435092937075, "tz": 0.1942931588456068, "y": 0.8055225221753334}], "nazwa": "krakowskie"}};
const { serve, shoot, chromium, LAUNCH_ARGS } = await import(process.env.ZDJECIA_LIB);
const OUT = process.env.OUT;
const START = 300000;
const log = [];
for (const wersja of ["przed", "po"]) {
  const d = DANE[wersja];
  const dist = wersja === "po" ? process.env.DIST_PO : process.env.DIST_PRZED;
  const site = await serve(dist);
  const browser = await chromium.launch({ args: LAUNCH_ARGS });
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
  page.on("pageerror", (e) => console.log("[błąd strony]", e.message));
  await page.goto(`${site.url}?seed=${d.seed}&weather=clear&crowd=off&traffic=high`);
  await page.evaluate(async (limit) => {
    const end = performance.now() + limit;
    for (const name of ["New Game", "Start"]) for (;;) {
      const b = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === name && !x.disabled);
      if (b) { b.click(); break; }
      if (performance.now() > end) throw new Error("brak przycisku " + name);
      await new Promise((r) => setTimeout(r, 50));
    }
  }, START);
  const playing = () => page.waitForFunction(() => window.__seki?.state().screen === "playing", null, { timeout: START });
  await playing();
  await page.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1, { toggleCamera: true }); });
  const P = DANE.przed.poses, m = { x: (P[0].x + P[3].x) / 2, z: (P[0].z + P[3].z) / 2, y: P[1].y }, a = P[1];
  const seki = { x: P[0].x - P[0].tx * 14, z: P[0].z - P[0].tz * 14, yaw: Math.atan2(a.tx, a.tz) };
  const gora = { eye: { x: m.x + 0.01, y: m.y + 17, z: m.z - 2 }, at: { x: m.x, y: m.y, z: m.z }, fov: 50, shift: 0, seki };
  const e = P[3];
  const ulica = { eye: { x: e.x + e.tx * 9 + e.tz * 1.2, y: e.y + 1.8, z: e.z + e.tz * 9 - e.tx * 1.2 }, at: { x: a.x, y: a.y + 0.9, z: a.z }, fov: 45, shift: 0, seki };
  await page.evaluate((x) => window.__seki.jump({ clock: { seconds: x } }), d.seconds - 60);
  await playing();
  await shoot(page, gora);
  await page.evaluate((x) => window.__seki.jump({ clock: { seconds: x } }), d.seconds);
  await playing();
  for (let k = 0; k < 4; k++) {
    if (k) await page.evaluate(() => window.__seki.step(58));
    const cars = await page.evaluate(() => window.__seki.cars().filter((c) => c.lane.endsWith(":d")));
    log.push({ wersja, k, plan: d.poses[k], cars });
    console.log(wersja, k, JSON.stringify(cars), JSON.stringify(d.poses[k]));
    for (const [n, c] of [["gora", gora], ["ulica", ulica]]) writeFileSync(join(OUT, `${d.nazwa}-${wersja}-${n}-${k}.png`), await shoot(page, c));
  }
  await browser.close();
  site.stop();
}
writeFileSync(join(OUT, "auta.json"), JSON.stringify(log, null, 1));
process.exit(0);

// Dostawa na ulicy pieszej: cztery klatki co 1 s z góry i z ulicy, przed i po.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
const DANE = {"przed": {"id": "Archidiako\u0144ska#stare-miasto-1-0.7:d", "seed": 2, "model": "van", "speed": 3.271013675439171, "seconds": 33447, "d": 0.001047960527994718, "s0": 8.000000000000046, "what": ["waste-bin 648.6,36.5"], "poses": [{"x": 642.899949001578, "z": 41.54424759527981, "tx": 0.774993625197233, "tz": -0.6319690505900195, "y": -3.281769903811192}, {"x": 645.4349637479763, "z": 39.477068188345555, "tx": 0.774993625197233, "tz": -0.6319690505900195, "y": -3.1990827275338223}, {"x": 647.9699784943746, "z": 37.40988878141129, "tx": 0.774993625197233, "tz": -0.6319690505900195, "y": -3.094669568095338}, {"x": 650.5049932407729, "z": 35.342709374477025, "tx": 0.774993625197233, "tz": -0.6319690505900195, "y": -2.933708374979081}], "nazwa": "archidiakonska"}, "po": {"id": "Archidiako\u0144ska#stare-miasto-1-0.7:d", "seed": 2, "model": "van", "speed": 3.271013675439171, "seconds": 36176, "d": 0.008971469324650982, "s0": 8.025329308442037, "what": ["waste-bin 648.6,36.5"], "poses": [{"x": 643.5503770931855, "z": 42.685995074013725, "tx": 0.8688977215150723, "tz": -0.49499166613784573, "y": -3.3274398029605488}, {"x": 646.2988487361182, "z": 40.915862006284094, "tx": 0.8042923186044442, "tz": -0.5942338481051807, "y": -3.2566344802513636}, {"x": 648.7682663601851, "z": 38.77645117075587, "tx": 0.6967039358370815, "tz": -0.717358784562602, "y": -3.1462294737074488}, {"x": 650.855435477806, "z": 36.2615439145686, "tx": 0.5934104223724114, "tz": -0.8049000376567279, "y": -2.970461756582744}], "nazwa": "archidiakonska"}};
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

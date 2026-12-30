import { writeFileSync } from "node:fs";
import { cpus } from "node:os";
const { openGame } = await import(process.env.ZDJECIA_LIB);
const wynik = [];
for (const [k, [look, rozmiar]] of [["elewacje", [1280, 720]], ["full,elewacje", [960, 540]], ["elewacje", [1280, 720]], ["full,elewacje", [960, 540]]].entries()) {
  const from = Date.now();
  const g = await openGame(process.env.DIST_PO, `models=off&look=${look}&weather=clear`, 22, rozmiar);
  const start = Date.now() - from;
  const png = await g.page.evaluate(async () => {
    const s = window.__seki;
    const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    s.simClock(true);
    s.teleport(331.5, -72, 0);
    s.jump({ clock: { seconds: 22 * 3600 } });
    s.step(1);
    s.view({ x: 330, y: 0.9, z: -74 }, { x: 312, y: 17.8, z: -97 });
    const f = s.frames();
    while (!(s.frames() > f && s.citySettled())) await frame();
    return s.capture();
  });
  const shot = Date.now() - from - start;
  await g.stop();
  wynik.push({ look, rozmiar: rozmiar[0], start_s: start / 1000, kadr_s: shot / 1000 });
  writeFileSync(`${process.env.OUT}/kadr-${k}.png`, Buffer.from(png.slice(png.indexOf(",") + 1), "base64"));
  writeFileSync(`${process.env.OUT}/czas.json`, JSON.stringify({ cpu: cpus()[0].model, wynik }, null, 1));
  console.log(JSON.stringify(wynik.at(-1)));
}

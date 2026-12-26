// Pomiar pod sandbox: ile trwa start pełnej gry, kolejny kadr w żywej grze, rozmiar 640 i pamięć.
import { writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
const { openGame, shoot, cameraNamed } = await import(process.env.ZDJECIA_LIB);
const w = [];
const czas = async (nazwa, f) => { const t = Date.now(); const r = await f(); w.push([nazwa, (Date.now() - t) / 1000]); console.log(...w.at(-1)); return r; };
const mem = () => execSync("ps -eo rss,args --sort=-rss | grep -i chrom | grep -v grep | head -4 | awk '{printf \"%d MiB %s\\n\", $1/1024, $2}'").toString();
const P = "weather=rain&look=full,elewacje";
for (const [rozmiar, dod] of [[[1280, 720], ""], [[640, 360], ""], [[1280, 720], "&crowd=off&traffic=off&models=off"]]) {
  const n = rozmiar.join("x") + dod;
  const g = await czas(`start ${n}`, () => openGame(process.env.DIST_PO, P + dod, 22, rozmiar));
  for (const k of ["zdobienia", "zdobienia", "prog", "mega", "mega", "dachy"]) await czas(`${n} ${k}`, () => shoot(g.page, cameraNamed(k)));
  console.log(mem());
  // Mały ruch kamery: tyle kosztuje „popraw i popatrz” w żywej grze.
  const c = cameraNamed("mega");
  for (const d of [0.2, 0.4]) await czas(`${n} mega +${d} m`, () => shoot(g.page, { ...c, eye: { ...c.eye, x: c.eye.x + d } }));
  await g.stop();
}
writeFileSync(process.env.OUT + "/czasy.json", JSON.stringify(w, null, 1));

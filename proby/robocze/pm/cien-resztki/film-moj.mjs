// node film-moj.mjs <katalog> plik.vrm=nazwa[+nazwa]: głowa i barki w chodzie, 3 s, 15 kl./s zapisane z 30
import { mkdirSync, writeFileSync } from "node:fs";
const R = "/home/user/SpinalTap/.claude/worktrees/cien-resztki/tools/character-preview/src/";
const { runPreview } = await import(R + "run.ts"); const { builtPage } = await import(R + "site.ts");
const [out, ...files] = process.argv.slice(2);
for (const f of files) {
  const [path, name] = f.split("=");
  mkdirSync(`${out}/${name}`, { recursive: true });
  const shot = (yaw, n) => ({ name: n, width: 480, height: 480, camera: { from: [0, 1.5, 2], to: [0, 1.42, 0], fov: 0.45 }, before: 1, seconds: 1.5, doing: [{ from: -9, stance: { speed: 1.4 } }], yaw, seat: false });
  const r = await runPreview({ page: await builtPage(), figures: { badany: { path, spec: {} } }, pictures: [], reports: [], shading: "gra", quality: "high", captions: false, ktx2: null,
    film: { who: "badany", shots: [shot(0.5, "przod"), shot(2.4, "skos")], frame: (k, i, jpeg) => writeFileSync(`${out}/${name}/${k}-${String(i).padStart(3, "0")}.jpg`, jpeg) } });
  console.log(name, JSON.stringify(r.seconds), r.refused, r.warnings.slice(0, 3));
}

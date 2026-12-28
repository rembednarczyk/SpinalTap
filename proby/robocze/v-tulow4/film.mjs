// node film.mjs <worktree> <dzis|po> <seki|hebi> <nr ujęć,..>; klatki do klatki/<wersja>/<kto>/<ujęcie>/
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
const [wt, mode, who, names] = process.argv.slice(2);
const W = `${wt}/tools/character-preview/src`;
const { runPreview } = await import(`${W}/run.ts`); const { builtPage, PUBLIC } = await import(`${W}/site.ts`);
const M = join(PUBLIC, "models"); const m = JSON.parse(readFileSync(join(M, "manifest.json"), "utf8"));
const { url, ...spec } = who === "seki" ? m.heroine : m.ganger;
const actor = who === "seki" ? "seki" : "kurosawa";
const yaws = { skos: Math.PI / 3, przod: 0 }; const speeds = { chod: 1.4, bieg: 3.5 };
const shots = names.split(",").map((n) => { const [g, s] = n.split("-"); return { name: n, width: 480, height: 640, before: 2, seconds: Number(process.env.SEK ?? 2), doing: [{ from: -9, stance: { speed: speeds[g] } }], yaw: yaws[s], seat: false, camera: { from: [0, 1.2, 4.6], to: [0, 0.92, 0], fov: 0.46 } }; });
const out = (s) => join("/tmp/claude-0/s/999399459739/scratchpad/v-tulow4/k", process.env.TAG ?? "npc", mode, who, s);
for (const s of shots) mkdirSync(out(s.name), { recursive: true });
const r = await runPreview({ page: await builtPage(), figures: { [actor]: { path: join(M, url), spec } }, pictures: [], reports: [], shading: "gra", quality: "high", captions: false, ktx2: null,
  film: { who: actor, shots, frame: (k, i, b) => writeFileSync(join(out(shots[k].name), `${String(i).padStart(4, "0")}.jpg`), b) } });
for (const l of [...r.refused, ...r.warnings]) if (!/BJS/.test(l)) console.log(l);
console.log(mode, who, JSON.stringify(r.seconds));

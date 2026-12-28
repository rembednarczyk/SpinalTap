/**
 * A film of character files in the game's renderer (ADR-0132 E3f): stands, walks, runs, turns, sits and crouches, from the front and the side. Each figure is
 * taken alone, by the same camera at the same moments, and only then put beside the others: in one wide picture those at its ends were seen aslant.
 *
 *   node tools/character-preview/src/film.ts --out <film.mp4> --klatki <katalog> [--ujecia 0,1,…] [--pliki 0,2] [--siedzisko 0.55,0.37] a.vrm=podpis b.vrm=podpis …
 *
 * `--siedzisko`: how high the box is that each file's figure sits on (m), for one who is smaller than the clip's own; else 0.53 m for all.
 * `--zestaw cialo`: whole figures from 3 and 10 m (`bodyShots`), for soft tissue, instead of the clothes from the chest down.
 * The pictures of each shot go to the folder first, so the shots may be taken in several runs; the film is put together once all of them are there.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { bodyShots, clothShots } from "./film-shots.ts";
import { runPreview } from "./run.ts";
import { builtPage } from "./site.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { out: { type: "string" }, klatki: { type: "string" }, ujecia: { type: "string" }, pliki: { type: "string" }, siedzisko: { type: "string" }, jakosc: { type: "string", default: "high" }, crf: { type: "string", default: "26" }, zestaw: { type: "string", default: "ubrania" } },
});
if (!values.out || !values.klatki || positionals.length === 0) {
  console.error("Użycie: node tools/character-preview/src/film.ts --out <film.mp4> --klatki <katalog> [--ujecia 0,1,…] [--pliki 0,2] [--jakosc high|medium|low] a.vrm=podpis …");
  process.exit(2);
}
const files = positionals.map((p) => p.split("=") as [string, string?]);
const shots = values.zestaw === "cialo" ? bodyShots() : clothShots();
const heights = (values.siedzisko ?? "").split(",").map(Number);
const folder = resolve(values.klatki);
const dirOf = (n: number, f: number): string => join(folder, `${String(n).padStart(2, "0")}-${f}`);
const whole = (n: number, f: number): boolean => existsSync(dirOf(n, f)) && readdirSync(dirOf(n, f)).length === Math.round(shots[n]!.seconds * 30);
const chosen = (text: string | undefined, all: readonly unknown[]): number[] => (text ? text.split(",").map(Number) : [...all.keys()]).filter((n) => all[n] !== undefined);

for (const f of chosen(values.pliki, files)) {
  const asked = chosen(values.ujecia, shots).filter((n) => !whole(n, f));
  if (asked.length === 0) continue;
  for (const n of asked) mkdirSync(dirOf(n, f), { recursive: true });
  const out = await runPreview({
    page: await builtPage(),
    figures: { badany: { path: resolve(files[f]![0]), spec: {} } },
    pictures: [],
    reports: [],
    shading: "gra",
    quality: values.jakosc,
    captions: false,
    ktx2: null,
    film: { who: "badany", shots: asked.map((n) => (heights[f] ? { ...shots[n]!, seatHeight: heights[f] } : shots[n]!)), frame: (k, i, jpeg) => writeFileSync(join(dirOf(asked[k]!, f), `${String(i).padStart(4, "0")}.jpg`), jpeg) },
  });
  for (const line of [...out.refused, ...out.warnings]) console.error(line);
  console.log(asked.map((n) => `${files[f]![1] ?? f}, ${n} ${shots[n]!.name}: ${out.seconds[shots[n]!.name]} s`).join("\n"));
}

const missing = shots.flatMap((_, n) => files.flatMap((_, f) => (whole(n, f) ? [] : [`${n}-${f}`])));
if (missing.length > 0) {
  console.log(`brakuje ujęć (ujęcie-plik) ${missing.join(",")}: film powstanie, gdy będą wszystkie`);
  process.exit(0);
}
const written = (text: string): string => text.replace(/[\\':,%]/g, (c) => `\\${c}`);
const label = (text: string, x: string, y: string, size: number): string => `drawtext=text='${written(text)}':x=${x}:y=${y}:fontsize=${size}:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=6`;
const parts = shots.map((s, n) => {
  const beside = files.map(([path, name], f) => `[${n * files.length + f}:v]${label(name ?? path, "(w-text_w)/2", "h-42", 22)}[p${n}_${f}]`);
  const row = files.map((_, f) => `[p${n}_${f}]`).join("");
  return `${beside.join(";")};${row}${files.length > 1 ? `hstack=inputs=${files.length},` : ""}${label(s.name, "16", "14", 26)}[v${n}]`;
});
const pictures = shots.flatMap((_, n) => files.flatMap((_, f) => ["-framerate", "30", "-i", join(dirOf(n, f), "%04d.jpg")]));
const run = spawnSync(
  "ffmpeg",
  ["-y", "-loglevel", "error", ...pictures, "-filter_complex", `${parts.join(";")};${shots.map((_, n) => `[v${n}]`).join("")}concat=n=${shots.length}:v=1[out]`, "-map", "[out]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", values.crf, "-movflags", "+faststart", resolve(values.out)],
  { encoding: "utf8" },
);
if (run.status !== 0) {
  console.error(run.stderr.slice(-2000));
  process.exit(1);
}
console.log(`FILM ${values.out}: ${shots.reduce((sum, s) => sum + s.seconds, 0)} s`);

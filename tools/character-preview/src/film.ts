/**
 * A film of character files side by side in the game's renderer (ADR-0132 E3f): stands, walks, runs, turns, sits and crouches, from the front and the side.
 *
 *   node tools/character-preview/src/film.ts --out <film.mp4> --klatki <katalog> [--ujecia 0,1,…] a.vrm=podpis b.vrm=podpis …
 *
 * The pictures of each shot go to the folder first, so the shots may be taken in several runs; the film is put together once all of them are there.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { clothShots } from "./film-shots.ts";
import { type Figure, runPreview } from "./run.ts";
import { type Actor, BODIES } from "./sheets.ts";
import { builtPage } from "./site.ts";

const { values, positionals } = parseArgs({ allowPositionals: true, options: { out: { type: "string" }, klatki: { type: "string" }, ujecia: { type: "string" }, jakosc: { type: "string", default: "high" }, crf: { type: "string", default: "26" } } });
if (!values.out || !values.klatki || positionals.length === 0 || positionals.length > BODIES.length) {
  console.error("Użycie: node tools/character-preview/src/film.ts --out <film.mp4> --klatki <katalog> [--ujecia 0,1,…] [--jakosc high|medium|low] a.vrm=podpis …");
  process.exit(2);
}
const files = positionals.map((p) => p.split("=") as [string, string?]);
const who: readonly Actor[] = BODIES.slice(0, files.length);
const shots = clothShots(who);
const folder = resolve(values.klatki);
const dirOf = (n: number): string => join(folder, String(n).padStart(2, "0"));
const countOf = (n: number): number => Math.round(shots[n]!.seconds * 30);
const whole = (n: number): boolean => existsSync(dirOf(n)) && readdirSync(dirOf(n)).length === countOf(n);
const asked = (values.ujecia ? values.ujecia.split(",").map(Number) : shots.map((_, n) => n)).filter((n) => shots[n] && !whole(n));

if (asked.length > 0) {
  for (const n of asked) mkdirSync(dirOf(n), { recursive: true });
  const out = await runPreview({
    page: await builtPage(),
    figures: Object.fromEntries(files.map(([path], i) => [who[i]!, { path: resolve(path), spec: {} }])) as Partial<Record<Actor, Figure>>,
    pictures: [],
    reports: [],
    shading: "gra",
    quality: values.jakosc,
    captions: false,
    ktx2: null,
    film: { shots: asked.map((n) => shots[n]!), frame: (k, i, jpeg) => writeFileSync(join(dirOf(asked[k]!), `${String(i).padStart(4, "0")}.jpg`), jpeg) },
  });
  for (const line of [...out.refused, ...out.warnings]) console.error(line);
  console.log(asked.map((n) => `${n} ${shots[n]!.name}: ${out.seconds[shots[n]!.name]} s`).join("\n"));
}

const missing = shots.flatMap((_, n) => (whole(n) ? [] : [n]));
if (missing.length > 0) {
  console.log(`brakuje ujęć ${missing.join(",")}: film powstanie, gdy będą wszystkie`);
  process.exit(0);
}
const written = (text: string): string => text.replace(/[\\':,%]/g, (c) => `\\${c}`);
const label = (text: string, x: string, y: string, size: number): string => `drawtext=text='${written(text)}':x=${x}:y=${y}:fontsize=${size}:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=6`;
const parts = shots.map((s, n) => {
  const names = s.who.map((one, i) => {
    const [path, name] = files[who.indexOf(one)]!;
    // The camera looks at a figure's front from before it, so the first stands on the right of the picture.
    const at = 0.5 - ((i - (files.length - 1) / 2) * s.apart) / (2 * Math.tan(s.camera.fov / 2) * 3.4 * (s.width / s.height));
    return label(name ?? path, `w*${at.toFixed(4)}-text_w/2`, "h-42", 22);
  });
  return `[${n}:v]${[label(s.name, "16", "14", 26), ...names].join(",")}[v${n}]`;
});
const run = spawnSync(
  "ffmpeg",
  ["-y", "-loglevel", "error", ...shots.flatMap((_, n) => ["-framerate", "30", "-i", join(dirOf(n), "%04d.jpg")]), "-filter_complex", `${parts.join(";")};${shots.map((_, n) => `[v${n}]`).join("")}concat=n=${shots.length}:v=1[out]`, "-map", "[out]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", values.crf, "-movflags", "+faststart", resolve(values.out)],
  { encoding: "utf8" },
);
if (run.status !== 0) {
  console.error(run.stderr.slice(-2000));
  process.exit(1);
}
console.log(`FILM ${values.out}: ${shots.reduce((sum, s) => sum + s.seconds, 0)} s`);

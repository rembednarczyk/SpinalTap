/**
 * The film of the trial (G-2252): the original, the game today and the game with every bone, side by side, one camera and one moment of the clip.
 *
 *   node tools/animations/src/porownaj/film/film.ts <katalog z Mixamo> <katalog klatek> --kolumna dzis|nowe|oryginal --ujecia 0,1
 *   node tools/animations/src/porownaj/film/film.ts <katalog z Mixamo> <katalog klatek> --out film.mp4 [--ark ark.png]
 *
 * The cast's (`--obsada`) is two columns, and its camera is told from where the joints are in both: `--obrys` with each column first.
 * Crouched (`--kucanie`, two columns): both are the game as it stands, so "dzis" is taken with the engine's files of main in place.
 * The first takes the pictures, a column at a time; the original follows the marks the new one leaves (`znaki.json`), so it is the last.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "@playwright/test";
import { PUBLIC, builtPage, serve } from "../../../../character-preview/src/site.ts";
import type {} from "./page/main.ts";
import { CAST_SHOTS, CAST_SIZE, CROUCH_SHOTS, GOING, type Mark, type Round, SHOTS as HERS, framed, picturesOf } from "./shots.ts";
import { xBot } from "./xbot.ts";

const { values, positionals } = parseArgs({ allowPositionals: true, options: { kolumna: { type: "string" }, ujecia: { type: "string" }, out: { type: "string" }, ark: { type: "string" }, jakosc: { type: "string", default: "high" }, obsada: { type: "boolean", default: false }, obrys: { type: "boolean", default: false }, kucanie: { type: "boolean", default: false } } });
const [mixamo, folder] = positionals.map((p) => resolve(p)) as [string, string];
if (!mixamo || !folder) throw new Error("Użycie: film.ts <katalog z Mixamo> <katalog klatek> --kolumna dzis|nowe|oryginal [--ujecia 0,1] albo --out film.mp4 [--ark ark.png]");
/** The cast's film has no original beside it: the clips are the heroine's, looked over already. */
const SHOTS = values.obsada ? CAST_SHOTS : values.kucanie ? CROUCH_SHOTS : HERS;
const two = values.obsada || values.kucanie;
const COLUMNS = ([["oryginal", "oryginał"], ["dzis", "dziś"], ["nowe", "nowe"]] as const).slice(two ? 1 : 0);
const N = COLUMNS.length;
const dirOf = (n: number, column: string): string => join(folder, `${String(n).padStart(2, "0")}-${column}`);
const save = (dir: string, pictures: readonly string[]): void => {
  mkdirSync(dir, { recursive: true });
  pictures.forEach((url, i) => writeFileSync(join(dir, `${String(i).padStart(4, "0")}.jpg`), Buffer.from(url.slice(url.indexOf(",") + 1), "base64")));
};
/** The shot with the camera that has the whole of the figure in both columns. */
const whole = (n: number): (typeof SHOTS)[number] => {
  if (!values.obsada) return SHOTS[n]!;
  return framed(SHOTS[n]!, COLUMNS.flatMap(([c]) => JSON.parse(readFileSync(join(dirOf(n, c), "obrys.json"), "utf8")) as Round[]), CAST_SIZE);
};
const asked = values.ujecia ? values.ujecia.split(",").map(Number) : [...SHOTS.keys()].filter((n) => two || n < GOING);

const shoot = async (column: string): Promise<void> => {
  const manifest = JSON.parse(readFileSync(new URL("../../../manifest.json", import.meta.url), "utf8")) as { body: Record<string, { file: string; window?: [number, number] }> };
  const names = ["walkUpper", "runUpper", "punch", "punchCross", "dodgeRoll", "gettingUp", "standUp"];
  const files = names.map((n) => join(mixamo, manifest.body[n]!.file));
  const server = await serve(await builtPage(join(import.meta.dirname, "page")), files);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 760 } });
    page.on("pageerror", (e) => console.error(`błąd strony: ${e.message}`));
    page.on("console", (m) => m.type() === "error" && console.error(m.text().slice(0, 300)));
    await page.goto(`${server.url}/?quality=${values.jakosc}${column === "dzis" && !values.kucanie ? "&ruch=dawny" : ""}${two ? "&obsada" : ""}${values.kucanie ? "&siatka" : ""}`);
    await page.waitForFunction(() => window.ruch !== undefined, null, { timeout: 90_000 });
    const url = (i: number): string => `${server.url}/plik/${i}/x.fbx`;
    const manifestText = readFileSync(join(PUBLIC, "models/manifest.json"), "utf8").replace(/"url": ?"/g, `"url": "${server.url}/gra/models/`);
    if (column === "oryginal") await page.evaluate(([bot, clips]) => window.ruch!.loadOriginal(bot, clips), [xBot(join(mixamo, "Female Locomotion Pack/X Bot.fbx")), Object.fromEntries(names.map((n, i) => [n, { url: url(i), from: manifest.body[n]!.window?.[0] ?? 0 }]))] as const);
    else await page.evaluate((m) => window.ruch!.load(m), two ? JSON.parse(manifestText) : { heroine: JSON.parse(manifestText).heroine });
    for (const n of asked) {
      const from = performance.now();
      const shot = SHOTS[n]!;
      if (column === "oryginal") {
        const marks = JSON.parse(readFileSync(join(dirOf(n, "nowe"), "znaki.json"), "utf8")) as (Mark | null)[];
        save(dirOf(n, column), await page.evaluate(([s, m]) => window.ruch!.shootOriginal(s, m), [shot, marks] as const));
      } else if (values.obrys) {
        const { joints } = await page.evaluate((s) => window.ruch!.shoot(s, true), shot);
        mkdirSync(dirOf(n, column), { recursive: true });
        writeFileSync(join(dirOf(n, column), "obrys.json"), JSON.stringify(joints.map((j) => j.map((v) => Math.round(v * 1000) / 1000))));
      } else {
        const { pictures, marks } = await page.evaluate((s) => window.ruch!.shoot(s), whole(n));
        save(dirOf(n, column), pictures);
        writeFileSync(join(dirOf(n, column), "znaki.json"), JSON.stringify(marks));
      }
      console.log(`${column}, ${n} ${shot.name}: ${picturesOf(shot)} klatek, ${Math.round((performance.now() - from) / 1000)} s`);
    }
  } finally {
    await browser.close();
    server.close();
  }
};

const ffmpeg = (args: readonly string[]): void => {
  const run = spawnSync("ffmpeg", ["-y", "-loglevel", "error", ...args], { encoding: "utf8" });
  if (run.status !== 0) throw new Error(run.stderr.slice(-2000));
};
const written = (text: string): string => text.replace(/[\\':,%]/g, (c) => `\\${c}`);
const label = (text: string, x: string, y: string, size: number): string => `drawtext=text='${written(text)}':x=${x}:y=${y}:fontsize=${size}:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=6`;
const cut = (out: string): void => {
  for (const n of asked) for (const [c] of COLUMNS) if (!existsSync(dirOf(n, c)) || readdirSync(dirOf(n, c)).filter((f) => f.endsWith(".jpg")).length !== picturesOf(SHOTS[n]!)) throw new Error(`brakuje klatek ${dirOf(n, c)}`);
  const inputs = asked.flatMap((n) => COLUMNS.flatMap(([c]) => ["-framerate", "30", "-i", join(dirOf(n, c), "%04d.jpg")]));
  const parts = asked.map((n, k) => `${COLUMNS.map(([, name], c) => `[${k * N + c}:v]${label(name, "(w-text_w)/2", "h-42", 24)}[p${k}_${c}]`).join(";")};${COLUMNS.map((_, c) => `[p${k}_${c}]`).join("")}hstack=inputs=${N},pad=1280:720:(ow-iw)/2:0,${label(SHOTS[n]!.name, "16", "14", 26)}[v${k}]`);
  ffmpeg([...inputs, "-filter_complex", `${parts.join(";")};${asked.map((_, k) => `[v${k}]`).join("")}concat=n=${asked.length}:v=1[out]`, "-map", "[out]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "22", "-movflags", "+faststart", resolve(out)]);
};
/** A strip a shot: its pictures at even times, the three columns one under another, all shots down one sheet. */
const sheet = (out: string, chosen: readonly number[], times: number): void => {
  const inputs = chosen.flatMap((n) => COLUMNS.flatMap(([c]) => Array.from({ length: times }, (_, i) => ["-i", join(dirOf(n, c), `${String(Math.round(((i + 0.5) / times) * (picturesOf(SHOTS[n]!) - 1))).padStart(4, "0")}.jpg`)]).flat()));
  // The cast's camera has the whole figure and little more: all of the picture.
  const [w, h] = [Math.floor(1600 / times), Math.floor((1600 / times) * (two ? CAST_SIZE.height / CAST_SIZE.width : 1.05))];
  const cells = chosen.flatMap((n, k) => COLUMNS.flatMap(([, name], c) => Array.from({ length: times }, (_, i) => `[${(k * N + c) * times + i}:v]scale=${w}:-1,crop=${w}:${h}:0:(ih-${h})*0.6${i === 0 ? `,${label(`${name}${c === 0 ? `: ${SHOTS[n]!.name}` : ""}`, "4", "4", 13)}` : ""}[c${(k * N + c) * times + i}]`)));
  const all = cells.length;
  ffmpeg([...inputs, "-filter_complex", `${cells.join(";")};${Array.from({ length: all }, (_, i) => `[c${i}]`).join("")}xstack=inputs=${all}:layout=${Array.from({ length: all }, (_, i) => `${(i % times) * w}_${Math.floor(i / times) * h}`).join("|")}[out]`, "-map", "[out]", "-frames:v", "1", resolve(out)]);
};

if (values.kolumna) await shoot(values.kolumna);
if (values.out) cut(values.out);
if (values.ark) sheet(values.ark, asked, 8);

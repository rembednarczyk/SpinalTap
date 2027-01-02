/** `pnpm podglad:postac` (ADR-0132 E2b): a character file in the game's renderer, on the fixed sheets, with its numbers. */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { type Args, HELP, parseArgs } from "./args.ts";
import { decodeRgb, differentPixels } from "./image.ts";
import { type Figure, type Outcome, runPreview } from "./run.ts";
import { type Actor, BODIES, CAST, actorsOf, sheetsOf } from "./sheets.ts";
import { PUBLIC, builtPage } from "./site.ts";
import { summary } from "./summary.ts";

const MODELS = join(PUBLIC, "models");
type Entry = { readonly url: string } & Figure["spec"];
const manifest = JSON.parse(readFileSync(join(MODELS, "manifest.json"), "utf8")) as { readonly heroine: Entry; readonly cast: Readonly<Record<string, Entry>> };

const ofGame = ({ url, ...spec }: Entry): Figure => ({ path: join(MODELS, url), spec });

/** A named character as the game dresses it, or a file as it is. */
const figureOf = (name: string, scale: number | null = null): Figure => {
  const entry = name === "seki" ? manifest.heroine : manifest.cast[name];
  const figure = entry ? ofGame(entry) : { path: resolve(name), spec: {} };
  if (!existsSync(figure.path)) throw new Error(`nie ma pliku ani postaci „${name}”`);
  return scale === null ? figure : { ...figure, spec: { ...figure.spec, scale } };
};

const jobOf = (args: Args, page: string, shading: string) => {
  const named = args.sheets.map((name) => ({ name, sheets: sheetsOf(name, args.bodies.length) }));
  const prefix = args.shadings.length > 1 ? `${shading}-` : "";
  const figures: Partial<Record<Actor, Figure>> = { badany: figureOf(args.model, args.scale) };
  if (args.today !== null) figures.dzis = figureOf(args.today);
  args.bodies.forEach((b, i) => (figures[BODIES[i]!] = figureOf(b)));
  // The sheet of her collar shows her alone: the examined file in her place.
  if (args.sheets.includes("kolnierz")) figures.seki = figureOf(args.model, args.scale);
  for (const who of actorsOf(named.flatMap((n) => n.sheets))) if (!(who in figures)) figures[who] = ofGame(who === "seki" ? manifest.heroine : manifest.cast[who]!);
  const own = (Object.keys(figures) as Actor[]).filter((a) => a !== "seki" && !(CAST as readonly string[]).includes(a));
  return {
    page,
    figures,
    pictures: named.flatMap(({ name, sheets }) => sheets.map((sheet, i) => ({ file: `${prefix}${name}${sheets.length > 1 ? `-${i + 1}` : ""}.png`, sheet }))),
    reports: args.report ? own : [],
    shading,
    quality: args.quality,
    captions: args.captions,
    ktx2: args.ktx2,
  };
};

/** The same job in a second fresh browser: the pixels that came out different, picture by picture; such a picture is kept too. */
const repeat = async (job: ReturnType<typeof jobOf>, first: Outcome, out: string): Promise<number> => {
  const second = await runPreview({ ...job, reports: [] });
  let all = 0;
  for (const [file, png] of first.pictures) {
    const again = second.pictures.get(file)!;
    const n = differentPixels(decodeRgb(png), decodeRgb(again));
    if (n > 0) writeFileSync(join(out, file.replace(/\.png$/, "-powtorka.png")), again);
    console.log(`powtórka ${file}: ${n} różnych pikseli`);
    all += n;
  }
  return all;
};

const main = async (argv: readonly string[]): Promise<number> => {
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(HELP);
    return 0;
  }
  const args = parseArgs(argv);
  if (typeof args === "string") {
    console.error(`podglad:postac: ${args}\n${HELP.split("\n")[1]}`);
    return 2;
  }
  const from = performance.now();
  let jobs;
  try {
    const page = await builtPage();
    jobs = args.shadings.map((s) => jobOf(args, page, s));
  } catch (e) {
    console.error(`podglad:postac: ${(e as Error).message}`);
    return 2;
  }
  const built = (performance.now() - from) / 1000;
  mkdirSync(args.out, { recursive: true });
  // A run that breaks must not leave the report of the one before it.
  rmSync(join(args.out, "raport.json"), { force: true });
  let bad = false;
  for (const [i, job] of jobs.entries()) {
    const start = performance.now();
    const out = await runPreview(job);
    if (out.refused.length > 0) {
      console.error(`silnik odrzucił plik:\n${out.refused.join("\n")}`);
      return 3;
    }
    for (const [file, png] of out.pictures) writeFileSync(join(args.out, file), png);
    // The figures' numbers do not depend on the shading.
    if (i === 0) writeFileSync(join(args.out, "raport.json"), `${JSON.stringify({ model: args.model, reports: out.reports, warnings: out.warnings, seconds: out.seconds }, null, 1)}\n`);
    for (const who of Object.keys(out.reports) as Actor[]) {
      console.log(summary(who, out.reports[who]!).join("\n"));
      if (out.reports[who]!.faults.length > 0) bad = true;
    }
    for (const w of out.warnings) console.log(`ostrzeżenie: ${w}`);
    console.log(`${[...out.pictures.keys()].join(", ")} w ${args.out}; ${((performance.now() - start) / 1000).toFixed(1)} s (budowa strony ${built.toFixed(1)} s)`);
    if (args.twice && (await repeat(job, out, args.out)) > 0) bad = true;
  }
  return bad ? 1 : 0;
};

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (e) {
  // Not 1, which says that the figure has faults.
  console.error(`podglad:postac: przerwany: ${(e as Error).message}`);
  process.exitCode = 2;
}

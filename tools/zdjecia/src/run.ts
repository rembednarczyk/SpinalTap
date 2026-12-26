/** Takes the photos of the starts given, from the built games given, and says how each went. */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { openGame, shoot, type Game } from "./game.ts";
import type { Camera, Photo, Script, Unit } from "./spec.ts";

/** „po” is the change, „przed” what it is compared with. */
export type Version = "po" | "przed";
export type Dists = ReadonlyMap<Version, string>;

export interface Row {
  readonly name: string;
  readonly version: Version | "skrypt";
  /** The picture under the output folder; null when there is none. */
  readonly file: string | null;
  readonly seconds: number;
  /** Of the picture's bytes: the same for two versions from the same machine means the same pixels. */
  readonly hash: string | null;
  readonly error: string | null;
}

/** What draws; the tests give their own. */
export interface Camerawork {
  readonly open: (dist: string, photo: Photo, say: (line: string) => void) => Promise<Game>;
  readonly shoot: (game: Game, camera: Camera) => Promise<Buffer>;
}
const REAL: Camerawork = { open: (dist, p, say) => openGame(dist, p.params, p.hour, p.size, say), shoot: (g, c) => shoot(g.page, c) };

const moved = (c: Camera, s: { x: number; y: number; z: number }, i: number): Camera => {
  const by = (p: { x: number; y: number; z: number }): { x: number; y: number; z: number } => ({ x: p.x + s.x * i, y: p.y + s.y * i, z: p.z + s.z * i });
  return { ...c, eye: by(c.eye), at: by(c.at) };
};

/** The pictures of a photo: itself, or its series with a number after the name. */
export const picturesOf = (p: Photo): { name: string; camera: Camera }[] => (p.series ? Array.from({ length: p.series.pictures }, (_, i) => ({ name: `${p.name}-${i}`, camera: moved(p.camera, p.series!.step, i) })) : [{ name: p.name, camera: p.camera }]);

const took = (from: number): number => Math.round((Date.now() - from) / 1000);
const why = (e: unknown): string => (e as Error).message.split("\n")[0]!.slice(0, 300);

const takePhotos = async (photos: readonly Photo[], dists: Dists, out: string, say: (line: string) => void, work: Camerawork): Promise<Row[]> => {
  const rows: Row[] = [];
  const pictures = photos.flatMap(picturesOf);
  for (const [version, dist] of dists) {
    const lost = (error: string, from = 0): Row[] => pictures.slice(from).map((p) => ({ name: p.name, version, file: null, seconds: 0, hash: null, error }));
    let game: Game;
    try {
      game = await work.open(dist, photos[0]!, say);
    } catch (e) {
      rows.push(...lost(`gra nie ruszyła: ${why(e)}`));
      continue;
    }
    say(`${version}: rozruch ${game.seconds} s`);
    mkdirSync(join(out, version), { recursive: true });
    try {
      for (const p of pictures) {
        const from = Date.now();
        try {
          const png = await work.shoot(game, p.camera);
          const file = `${version}/${p.name}.png`;
          writeFileSync(join(out, file), png);
          rows.push({ name: p.name, version, file, seconds: took(from), hash: createHash("sha256").update(png).digest("hex").slice(0, 16), error: null });
        } catch (e) {
          rows.push({ name: p.name, version, file: null, seconds: took(from), hash: null, error: why(e) });
        }
        say(`${version}/${p.name}: ${rows.at(-1)!.error ?? "jest"}, ${rows.at(-1)!.seconds} s`);
      }
    } finally {
      await game.stop();
    }
  }
  return rows;
};

/** A script's longest run. */
export const SCRIPT_LIMIT_S = 1200;

/** Runs an agent's script with the built games' folders in its environment; its files land in `<out>/skrypty/<name>`. */
const runScript = (s: Script, dists: Dists, out: string): Row => {
  const dir = join(out, "skrypty", s.name);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, "skrypt.mjs");
  writeFileSync(file, s.script);
  const from = Date.now();
  const env = { ...process.env, ZDJECIA_LIB: new URL("./game.ts", import.meta.url).href, DIST_PO: dists.get("po") ?? "", DIST_PRZED: dists.get("przed") ?? "", OUT: dir };
  const r = spawnSync(process.execPath, [file, ...s.args], { cwd: dir, env, encoding: "utf8", timeout: SCRIPT_LIMIT_S * 1000, maxBuffer: 64 << 20 });
  writeFileSync(join(dir, "log.txt"), `${r.stdout}${r.stderr}`);
  const error = r.status === 0 ? null : r.error ? why(r.error) : `kod ${r.status}: ${r.stderr.trim().split("\n").at(-1)?.slice(0, 200) ?? ""}`;
  return { name: s.name, version: "skrypt", file: `skrypty/${s.name}`, seconds: took(from), hash: null, error };
};

export const runUnits = async (units: readonly Unit[], dists: Dists, out: string, say: (line: string) => void, work: Camerawork = REAL): Promise<Row[]> => {
  const rows: Row[] = [];
  for (const u of units) {
    if (u.kind === "photos") rows.push(...(await takePhotos(u.photos, dists, out, say, work)));
    else {
      rows.push(runScript(u.script, dists, out));
      say(`skrypt ${u.script.name}: ${rows.at(-1)!.error ?? "gotowy"}, ${rows.at(-1)!.seconds} s`);
    }
  }
  return rows;
};

/** The table over the photos: each version's time, and whether the two are the same picture. */
export const tableOf = (rows: readonly Row[]): string[] => {
  const names = [...new Set(rows.map((r) => r.name))];
  const cell = (r: Row | undefined): string => (!r ? "-" : r.error ? "BRAK" : `${r.seconds} s`);
  const both = rows.some((r) => r.version === "przed");
  const lines = names.map((n) => {
    const of = (v: Row["version"]): Row | undefined => rows.find((r) => r.name === n && r.version === v);
    const [po, przed, script] = [of("po"), of("przed"), of("skrypt")];
    if (script) return `| ${n} | skrypt ${cell(script)} |${both ? "  |  |" : ""}`;
    const same = po?.hash && przed?.hash ? (po.hash === przed.hash ? "co do piksela" : "różne") : "-";
    return `| ${n} | ${cell(po)} |${both ? ` ${cell(przed)} | ${same} |` : ""}`;
  });
  const bad = rows.filter((r) => r.error);
  return [
    both ? "| zdjęcie | po | przed | te same? |\n|---|---|---|---|" : "| zdjęcie | po |\n|---|---|",
    ...lines,
    ...bad.map((r) => `BRAK ${r.version}/${r.name}: ${r.error}`),
    `zdjęcia: ${rows.length - bad.length}/${rows.length}`,
  ];
};

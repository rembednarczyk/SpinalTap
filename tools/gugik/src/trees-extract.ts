/**
 * `pnpm gugik:drzewa` (decision of 18.12, backlog „Drzewa 3D GUGiK”): GUGiK's 3D trees of powiat 0663
 * (`trees.ts`) from the cached archive (`~/.cache/seki-gugik/drzewa/0663.zip`, about 1.9 GB, 31 GB of
 * GML in 153 sheets; outside the repo like the other sets) into `data/gugik/drzewa/<district>.json`:
 * the trees within `MATCH_REACH` of each district's rectangle. Offline. The sheets are streamed out
 * of the archive by `unzip -p` (one is 0.7 GB, more than a string holds) and read as text; only those
 * whose envelope meets a district are read whole. Without the archive the extracts stay as they were.
 */
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { StringDecoder } from "node:string_decoder";
import { DISTRICTS } from "../../osm-import/src/config.ts";
import { type Rect } from "../../osm-import/src/geometry.ts";
import { writeRows } from "./extracts.ts";
import { districtBox, type Box } from "./nmpt.ts";
import { CACHE_DIR, LICENSE } from "./sources.ts";
import { type GugikTree, MATCH_REACH, TREES_DIR, type VegetationObject, pairTrees, parseVegetation, treeRow, vegetationElements } from "./trees.ts";

export const TREES_URL = "https://opendata.geoportal.gov.pl/InneDane/Drzewa3D/LOD1/2023/06/0663.zip";
const ZIP = join(CACHE_DIR, "drzewa", "0663.zip");

/** Streams an entry of the archive through `onText` until it ends or `onText` says stop. */
const streamEntry = (entry: string, onText: (text: string) => boolean): Promise<void> =>
  new Promise((done, fail) => {
    const unzip = spawn("unzip", ["-p", ZIP, entry], { stdio: ["ignore", "pipe", "inherit"] });
    const dec = new StringDecoder("utf8");
    let stopped = false;
    unzip.stdout.on("data", (b: Buffer) => {
      if (stopped) return;
      if (!onText(dec.write(b))) {
        stopped = true;
        unzip.kill();
      }
    });
    unzip.on("error", fail);
    unzip.on("close", (code) => (stopped || code === 0 ? done() : fail(new Error(`unzip ${entry}: ${code}`))));
  });

/** The envelope of a sheet, from its head. */
const envelope = async (entry: string): Promise<Box | null> => {
  let head = "";
  await streamEntry(entry, (t) => (head += t).length < 4000);
  const lo = /<gml:lowerCorner>([^<]*)</.exec(head)?.[1]?.trim().split(/\s+/).map(Number);
  const hi = /<gml:upperCorner>([^<]*)</.exec(head)?.[1]?.trim().split(/\s+/).map(Number);
  return lo && hi ? { e0: lo[0]!, n0: lo[1]!, e1: hi[0]!, n1: hi[1]! } : null;
};

const meets = (a: Box, b: Box): boolean => a.e0 < b.e1 && b.e0 < a.e1 && a.n0 < b.n1 && b.n0 < a.n1;

/** Every object of a sheet. */
const objectsOf = async (entry: string): Promise<VegetationObject[]> => {
  const out: VegetationObject[] = [];
  let rest = "";
  await streamEntry(entry, (t) => {
    const cut = vegetationElements(rest + t);
    rest = cut.rest;
    for (const el of cut.elements) {
      const o = parseVegetation(el);
      if (o) out.push(o);
    }
    return true;
  });
  return out;
};

const within = (r: Rect, t: GugikTree): boolean => t.x >= r.minX - MATCH_REACH && t.x <= r.maxX + MATCH_REACH && t.z >= r.minZ - MATCH_REACH && t.z <= r.maxZ + MATCH_REACH;

if (!existsSync(ZIP)) {
  console.log(`gugik drzewa: no ${ZIP} (download ${TREES_URL}): extracts kept`);
} else {
  const boxes = DISTRICTS.map(districtBox);
  const entries = execFileSync("unzip", ["-Z1", ZIP], { encoding: "utf8" })
    .split("\n")
    .filter((f) => f.endsWith(".gml"))
    .sort();
  const trees: GugikTree[] = [];
  for (const entry of entries) {
    const env = await envelope(entry);
    if (env && !boxes.some((b) => meets(env, b))) continue;
    const found = pairTrees(await objectsOf(entry));
    trees.push(...found.filter((t) => DISTRICTS.some((d) => within(d.rect, t))));
    console.log(`gugik drzewa: ${entry} ${found.length} trees`);
  }
  mkdirSync(TREES_DIR, { recursive: true });
  for (const d of DISTRICTS) {
    const rows = trees
      .filter((t) => within(d.rect, t))
      .map(treeRow)
      .sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    const head = { district: d.slug, source: TREES_URL, license: LICENSE, of: "GUGiK Drzewa3D LoD1 2023: trunk's place (world m), height over the ground (m), crown's reach from the trunk (m)", row: "[x, z, height, crown]" };
    writeFileSync(join(TREES_DIR, `${d.slug}.json`), writeRows(head, "trees", rows));
    console.log(`gugik drzewa ${d.slug}: ${rows.length} trees`);
  }
}

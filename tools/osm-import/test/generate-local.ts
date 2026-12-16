/**
 * `node tools/osm-import/test/generate-local.ts <district>`: the measurement of the generator's
 * locality (ADR-0114 E4 cz. 3). Builds the district with the districts whose ground reaches it (its
 * rect and theirs within `FILL_MARGIN`) and prints, chunk by chunk of the district, whether its
 * output (chunk and stats) is the whole city's. Exit 1 when a chunk differs. A few seconds a
 * district, cold (`generatedOver`); the test of the property is `generate-local.test.ts`.
 */
import { isDeepStrictEqual } from "node:util";
import { ALL_CHUNKS, DISTRICTS, type DistrictSpec } from "../src/config.ts";
import { type Rect, rectsOverlap } from "../src/geometry.ts";
import { FILL_MARGIN } from "../src/kerb-fill.ts";
import { generatedCity, generatedOver } from "./city.ts";

const grow = (r: Rect, m: number): Rect => ({ minX: r.minX - m, minZ: r.minZ - m, maxX: r.maxX + m, maxZ: r.maxZ + m });

const slug = process.argv[2] ?? "nabrzeze";
const district = DISTRICTS.find((x) => x.slug === slug);
if (!district) throw new Error(`generate-local: no district ${slug}`);
const near: DistrictSpec[] = DISTRICTS.filter((x) => rectsOverlap(grow(x.rect, FILL_MARGIN), grow(district.rect, FILL_MARGIN)));
const slugs = new Set(near.map((d) => d.slug));
const ids = ALL_CHUNKS.filter((c) => slugs.has(c.district.slug)).map((c) => c.id);
const part = generatedOver(ids);
const whole = generatedCity();
const all = ALL_CHUNKS.map((c) => c.id);
let differ = 0;
for (const c of ALL_CHUNKS.filter((x) => x.district.slug === slug)) {
  const [p, w] = [ids.indexOf(c.id), all.indexOf(c.id)];
  const same = isDeepStrictEqual(part.chunks[p], whole.chunks[w]) && isDeepStrictEqual(part.stats[p], whole.stats[w]);
  if (!same) differ++;
  console.log(`${c.id}: ${same ? "jak całe miasto" : "INNY niż całe miasto"}`);
}
console.log(`generate-local: ${slug} z ${[...slugs].join(", ")}, ${differ} z ${ALL_CHUNKS.filter((x) => x.district.slug === slug).length} chunków innych`);
process.exitCode = differ > 0 ? 1 : 0;

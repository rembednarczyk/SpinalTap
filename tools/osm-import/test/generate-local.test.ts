/**
 * The generator's locality (ADR-0114 E4 cz. 3): the street graph lays each district's streets on
 * their own, so a district's ground does not depend on which other districts are built with it.
 *
 * Before cz. 3 one Clipper operation laid every district's streets (`graphBands`): its sweep clamps
 * an intersection's rounded point to its scanbeam, and the scanbeams are cut at every vertex of the
 * input, so Krakowskie's vertices 2 km away moved a corner of Nabrzeże's ground by a millimetre.
 *
 * The case: `fixtures/graph-local.json`, the inputs of `graphBands` in the build of Krakowskie and
 * Nabrzeże cut down by delta debugging (Zeller's ddmin) to the fewest bands whose output on Nabrzeże
 * still differed with Krakowskie laid in the same operation: two carriageways and a path on
 * Nabrzeże, a footway on Krakowskie. The whole district built alone against the whole city is a
 * measurement, a few seconds of generating (`generate-local.ts`).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ALL_CHUNKS } from "../src/config.ts";
import { type Line } from "../src/features.ts";
import { type Rect, rectsOverlap } from "../src/geometry.ts";
import { type Band } from "../src/ground.ts";
import { graphBands } from "../src/streets/graph-bands.ts";

const CASE = JSON.parse(readFileSync(new URL("./fixtures/graph-local.json", import.meta.url), "utf8")) as { bands: (Band & { box: Rect })[]; lines: Line[] };
const NABRZEZE = ALL_CHUNKS.filter((c) => c.district.slug === "nabrzeze").map((c) => c.rect);

/** The pieces over Nabrzeże's chunks with the districts laid from the graph: surface, way and ring, sorted. */
const nabrzezeWith = (districts: readonly string[]): string[] =>
  graphBands(CASE.bands, CASE.lines, [], () => false, () => 0, new Set(districts))
    .filter((b) => NABRZEZE.some((r) => rectsOverlap(r, b.box)))
    .map((b) => `${b.surface} ${b.source} ${b.ring.map((p) => `${p.x},${p.z}`).join(" ")}`)
    .sort();

describe("the generator's locality (ADR-0114 E4 cz. 3)", () => {
  it("lays Nabrzeże's streets alike with Krakowskie's laid too", () => {
    const alone = nabrzezeWith(["nabrzeze"]);
    expect(alone.length).toBeGreaterThan(0);
    expect(nabrzezeWith(["krakowskie", "nabrzeze"])).toEqual(alone);
  });
});

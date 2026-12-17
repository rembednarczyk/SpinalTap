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
 *
 * The first raw district off the core (ADR-0114 E5, Dolina Czechówki) borders two curated ones on
 * the graph: `fixtures/graph-seam-czechowka.json` is the input of `graphBands` in the build of the
 * unit (the district with Krakowskie, Stare Miasto and Podzamcze), cut to the bands and lines over
 * its two seams, 10 m each side of Krakowskie's edge (z 160) and Podzamcze's (x 520), with the
 * Nabrzeże case above for a far district in the same build (40 m each side took 13.7 s in CI, past
 * half its limit; 10 m keeps 138 pieces on the district: carriageways, sidewalks, crossings and
 * steps over both seams). The unit is the district with its neighbours: laid alone, its pieces on
 * a seam lack the vertices the neighbours' pieces weld onto them (`weldTJunctions` over every
 * district's pieces), the same ground with other rings.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ALL_CHUNKS } from "../src/config.ts";
import { type Line } from "../src/features.ts";
import { type Rect, rectsOverlap } from "../src/geometry.ts";
import { type Band } from "../src/ground.ts";
import { graphBands } from "../src/streets/graph-bands.ts";

const CASE = JSON.parse(readFileSync(new URL("./fixtures/graph-local.json", import.meta.url), "utf8")) as { bands: (Band & { box: Rect })[]; lines: Line[] };
const SEAM = JSON.parse(readFileSync(new URL("./fixtures/graph-seam-czechowka.json", import.meta.url), "utf8")) as { bands: (Band & { box: Rect })[]; lines: Line[] };
const CZECHOWKA = ALL_CHUNKS.filter((c) => c.district.slug === "czechowka").map((c) => c.rect);
const NABRZEZE = ALL_CHUNKS.filter((c) => c.district.slug === "nabrzeze").map((c) => c.rect);

/** The pieces over Nabrzeże's chunks with the districts laid from the graph: surface, way and ring, sorted. */
const nabrzezeWith = (districts: readonly string[]): string[] =>
  graphBands(CASE.bands, CASE.lines, [], () => false, () => 0, new Set(districts))
    .filter((b) => NABRZEZE.some((r) => rectsOverlap(r, b.box)))
    .map((b) => `${b.surface} ${b.source} ${b.ring.map((p) => `${p.x},${p.z}`).join(" ")}`)
    .sort();

/** The pieces over Dolina Czechówki's chunks from the seams' case, with the districts laid from the graph. */
const czechowkaWith = (districts: readonly string[]): string[] =>
  graphBands([...SEAM.bands, ...CASE.bands], [...SEAM.lines, ...CASE.lines], [], () => false, () => 0, new Set(districts))
    .filter((b) => CZECHOWKA.some((r) => rectsOverlap(r, b.box)))
    .map((b) => `${b.surface} ${b.source} ${b.ring.map((p) => `${p.x},${p.z}`).join(" ")}`)
    .sort();

describe("the generator's locality (ADR-0114 E4 cz. 3)", () => {
  it("lays Nabrzeże's streets alike with Krakowskie's laid too", () => {
    const alone = nabrzezeWith(["nabrzeze"]);
    expect(alone.length).toBeGreaterThan(0);
    expect(nabrzezeWith(["krakowskie", "nabrzeze"])).toEqual(alone);
  });

  it("lays Dolina Czechówki's streets with its neighbours as the whole city's graph does (E5)", () => {
    const unit = czechowkaWith(["czechowka", "krakowskie", "podzamcze"]);
    expect(unit.length).toBeGreaterThan(0);
    expect(czechowkaWith(["czechowka", "krakowskie", "podzamcze", "nabrzeze"])).toEqual(unit);
  });
});

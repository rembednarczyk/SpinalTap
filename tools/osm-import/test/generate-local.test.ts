/**
 * The generator's locality (ADR-0114 E4 cz. 3): a district built whole with the districts next to
 * it gets on its chunks the very output of the whole city's build. The scan of a tile reads the
 * city generated from the raw data (`generatedCity`); with this, a change of a district's raw data
 * changes the generated city only on it and its neighbours, not on every tile.
 *
 * Before cz. 3 Nabrzeże built alone differed from the whole city on the ground of all four of its
 * chunks: the street graph laid every district's streets in one Clipper operation, whose sweep clamps
 * an intersection to the scanbeams all its vertices cut (`graphBands`).
 */
import { describe, expect, it } from "vitest";
import { ALL_CHUNKS, DISTRICTS, type DistrictSpec } from "../src/config.ts";
import { type Rect, rectsOverlap } from "../src/geometry.ts";
import { FILL_MARGIN } from "../src/kerb-fill.ts";
import { generatedCity, generatedOver } from "./city.ts";

const grow = (r: Rect, m: number): Rect => ({ minX: r.minX - m, minZ: r.minZ - m, maxX: r.maxX + m, maxZ: r.maxZ + m });

/** The district and those whose ground reaches it: the ways the kerbs' fills read past its chunks (`FILL_MARGIN`) end on their nodes. */
const withNeighbours = (slug: string): DistrictSpec[] => {
  const d = DISTRICTS.find((x) => x.slug === slug)!;
  return DISTRICTS.filter((x) => rectsOverlap(grow(x.rect, FILL_MARGIN), grow(d.rect, FILL_MARGIN)));
};

/** The outputs of the district's chunks built with its neighbours alone, and in the whole city. */
const builtBoth = (slug: string) => {
  const near = new Set(withNeighbours(slug).map((d) => d.slug));
  const ids = ALL_CHUNKS.filter((c) => near.has(c.district.slug)).map((c) => c.id);
  const part = generatedOver(ids);
  const whole = generatedCity();
  const own = ALL_CHUNKS.filter((c) => c.district.slug === slug).map((c) => c.id);
  const of = (g: typeof whole, list: readonly string[]) => own.map((id) => ({ chunk: g.chunks[list.indexOf(id)], stats: g.stats[list.indexOf(id)] }));
  return { part: of(part, ids), whole: of(whole, ALL_CHUNKS.map((c) => c.id)), near: [...near] };
};

describe("the generator's locality (ADR-0114 E4 cz. 3)", () => {
  it("builds Nabrzeże alone as the whole city does", () => {
    const { part, whole, near } = builtBoth("nabrzeze");
    expect(near).toEqual(["nabrzeze"]);
    expect(part).toEqual(whole);
  });
  // Krakowskie with Stare Miasto (10 chunks, 14 s cold) and Podzamcze with Stare Miasto (13) are as
  // the whole city too, measured by hand (ADR-0114 E4 cz. 3): over half of the test's time limit here.
});

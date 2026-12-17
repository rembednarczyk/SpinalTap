import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DISTRICTS } from "../src/config.ts";
import { type OsmData, mergeOsm, parseExtract, serializeOsm } from "../src/osm.ts";
import { REPO } from "../src/paths.ts";

const BOX = { minLon: 22.0, minLat: 51.0, maxLon: 22.1, maxLat: 51.1 };

/** An extract of nodes at the given longitudes (latitude 51.05) and ways over them. */
const extract = (fetched: string | undefined, nodes: Record<number, number>, ways: Record<number, number[]>, bbox = BOX): OsmData =>
  parseExtract(
    serializeOsm(
      {
        nodes: new Map(Object.entries(nodes).map(([id, lon]) => [Number(id), { id: Number(id), lat: 51.05, lon }])),
        ways: new Map(Object.entries(ways).map(([id, ns]) => [Number(id), { id: Number(id), nodes: ns, tags: { v: fetched ?? "old" } }])),
        relations: new Map(),
      },
      { bbox, ...(fetched ? { fetched } : {}) },
    ),
  );

describe("merging extracts of different days (G-1326)", () => {
  const old = extract(undefined, { 1: 22.05, 2: 22.06, 3: 22.2 }, { 10: [1, 2], 11: [2, 3], 12: [1, 2] });
  const fresh = extract("2026-12-16", { 1: 22.05, 2: 22.06 }, { 12: [1, 2] });

  it("drops an older extract's way lying wholly in a newer one's box and missing from it, in either order", () => {
    for (const parts of [
      [old, fresh],
      [fresh, old],
    ]) {
      const m = mergeOsm(parts);
      expect(m.ways.has(10)).toBe(false);
      // Way 11 reaches out of the newer box: the newer fetch need not hold it.
      expect(m.ways.has(11)).toBe(true);
      // The newer copy wins whatever the order.
      expect(m.ways.get(12)?.tags?.v).toBe("2026-12-16");
    }
  });

  it("keeps everything of extracts of one day, the later given copy winning as before", () => {
    const a = extract(undefined, { 1: 22.05, 2: 22.06 }, { 10: [1, 2] });
    const b = extract(undefined, { 1: 22.05, 2: 22.06 }, { 12: [1, 2] });
    expect([...mergeOsm([a, b]).ways.keys()].sort()).toEqual([10, 12]);
  });

  it("keeps a way a still newer extract holds again", () => {
    const newest = extract("2026-12-17", { 1: 22.05, 2: 22.06 }, { 10: [1, 2] });
    expect(mergeOsm([old, fresh, newest]).ways.get(10)?.tags?.v).toBe("2026-12-17");
  });

  // Krakowskie, Podzamcze and the valley are fetched on one day (17.12), so none of theirs is stale;
  // Stare Miasto's and Nabrzeże's older ways all still stand in them.
  it("drops nothing from the committed extracts", () => {
    const parts = DISTRICTS.map((d) => parseExtract(readFileSync(join(REPO, "data/osm", `${d.slug}.json`), "utf8")));
    const merged = mergeOsm(parts);
    const dropped = [...new Set(parts.flatMap((p) => [...p.ways.keys()]))].filter((id) => !merged.ways.has(id)).sort((a, b) => a - b);
    expect(dropped).toEqual([]);
  });
});

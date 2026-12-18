import { describe, expect, it } from "vitest";
import type { StreetPropItem } from "../../../packages/core/src/world/city-geo.ts";
import { terrainHeightAt } from "../../../packages/core/src/world/city-geo.ts";
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import { addStreetDecals } from "../src/props-decals-street.ts";
import { type PropsPlan, generateProps } from "../src/props-gen.ts";
import { Site } from "../src/props-site.ts";

/**
 * The furniture the rules place with no points of the plan (manholes, cabinets, bins, baskets, name
 * plates, grates) is the chunk's own: a district added or taken away elsewhere moves none of it (G-1551:
 * Chopina's import moved 83 pieces far from it, a door of the Old Town went, a plate jumped 96 m).
 */

/** A 100 x 60 m chunk at `x0`: an east-west road 8 m wide on z = 30 named `name`, sidewalks 4 m beside it, a row of houses north of it. */
const street = (id: string, x0: number, name: string): LublinChunkData => ({
  id,
  district: "doki",
  bounds: { minX: x0, maxX: x0 + 100, minZ: 0, maxZ: 60 },
  terrain: { originX: x0, originZ: 0, cell: 50, cols: 3, rows: 2, heights: [0, 1, 2, 0, 1, 2] },
  buildings: [{ id: `${id}-w`, x: x0 + 50, z: 45, y: 0, outline: [-50, -7, 50, -7, 50, 7, -50, 7], parts: [], height: 12, plinth: 0, levels: 3, use: "residential", look: 1, source: "default" }],
  ground: [
    { surface: "sidewalk", outline: [x0, 22, x0 + 100, 22, x0 + 100, 26, x0, 26] },
    { surface: "sidewalk", outline: [x0, 34, x0 + 100, 34, x0 + 100, 38, x0, 38] },
    { surface: "road", outline: [x0, 26, x0 + 100, 26, x0 + 100, 34, x0, 34] },
  ],
  streets: [{ name, kind: "residential", line: [x0, 30, x0 + 100, 30] }],
  markings: [],
  pois: [],
});

/** Benches and pastoral lamps along the pavement of a chunk at `x0`, keyed by `id`. */
const pieces = (id: string, x0: number) => [
  { id: `${id}.bench`, kind: "bench", points: [10, 40, 70].map((x) => [x0 + x, 24] as const) },
  { id: `${id}.lamp`, kind: "lamp-pastoral", points: [5, 25, 45, 65, 85].map((x) => [x0 + x, 36.5] as const) },
];

/** The groups with no points: their counts are the plan's for the whole city. */
const RULES = [
  { id: "street.hanging-baskets", kind: "hanging-basket", count: 3 },
  { id: "street.cabinets", kind: "street-cabinet", count: 2, spacing: 60 },
  { id: "street.waste-bins", kind: "waste-bin", count: 2 },
  { id: "street.name-plates", kind: "street-plate", count: 1 },
  { id: "street.manholes", kind: "manhole", count: 4, spacing: 25 },
];

const HERE = street("tu-0-0", 0, "Tutejsza");
const FAR = street("tam-0-0", 3000, "Daleka");

/** The pieces of the furniture and the street's decals that stand in `HERE`, over the chunks given. */
const here = (chunks: readonly LublinChunkData[], plan: PropsPlan): string[] => {
  const out = generateProps(plan, chunks);
  const site = new Site(chunks);
  const decals = addStreetDecals(out.byChunk, site, { groundY: (p) => terrainHeightAt(site.chunkAt(p)!.terrain, p.x, p.z) });
  const row = (i: StreetPropItem) => `${i.prop} ${i.x} ${i.z} ${i.yaw} ${i.variant}`;
  return [...out.byChunk.get(HERE.id)!.map(row), ...decals.filter((d) => site.chunkAt(d.item)?.id === HERE.id).map((d) => row(d.item))].sort();
};

describe("the rules' furniture (G-1551)", () => {
  it("stands in a chunk the same with another district on the map, before it or after it, as alone", () => {
    const alone = here([HERE], { items: [...pieces("b", 0), ...RULES] });
    // Each rule placed something here: the check sees them.
    for (const prop of ["manhole", "street-cabinet", "waste-bin", "hanging-basket", "street-plate", "drain-grate"]) expect(alone.some((r) => r.startsWith(`${prop} `)), prop).toBe(true);
    // The far district's pieces keyed before ours, its street first in the city's order and by name.
    const far = { items: [...pieces("a", 3000), ...pieces("b", 0), ...RULES] };
    expect(here([FAR, HERE], far)).toEqual(alone);
    expect(here([HERE, FAR], far)).toEqual(alone);
  });
});

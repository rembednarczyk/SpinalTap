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

/** A 200 x 200 m chunk of asphalt with a grid of streets every 40 m, cut at every crossing into 40 m pieces, as OSM's ways are. */
const GRID: LublinChunkData = {
  ...street("siatka-0-0", 0, "Siatka"),
  bounds: { minX: 0, maxX: 200, minZ: 0, maxZ: 200 },
  terrain: { originX: 0, originZ: 0, cell: 50, cols: 5, rows: 5, heights: Array<number>(25).fill(0) },
  buildings: [],
  ground: [{ surface: "road", outline: [0, 0, 200, 0, 200, 200, 0, 200] }],
  streets: [20, 60, 100, 140, 180].flatMap((c, i) =>
    [0, 40, 80, 120, 160].flatMap((a) => [
      { name: `Wschodnia ${i}`, kind: "residential", line: [a, c, a + 40, c] },
      { name: `Północna ${i}`, kind: "residential", line: [c, a, c, a + 40] },
    ]),
  ),
};

const minGap = (ps: readonly { x: number; z: number }[]): number => {
  let best = Infinity;
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) best = Math.min(best, Math.hypot(ps[i]!.x - ps[j]!.x, ps[i]!.z - ps[j]!.z));
  return best;
};

/** The most of a row's lamps on one side of a street that hang a basket: every second one. */
const ONE_SIDE_SHARE = 0.5;

/** Do `hung` baskets on a one-sided row of `lamps` keep to about every second lamp? */
const everySecondAtMost = (hung: number, lamps: number): boolean => hung <= Math.ceil(lamps * ONE_SIDE_SHARE);

/** A 200 m street (as `street`, without the houses) for a row of lamps. */
const ROW: LublinChunkData = (() => {
  const c = street("rzad-0-0", 0, "Rzędowa");
  return {
    ...c,
    bounds: { ...c.bounds, maxX: 200 },
    terrain: { originX: 0, originZ: 0, cell: 50, cols: 5, rows: 2, heights: Array<number>(10).fill(0) },
    buildings: [],
    ground: c.ground.map((g) => ({ ...g, outline: g.outline.map((v, i) => (i % 2 === 0 && v === 100 ? 200 : v)) })),
    streets: [{ name: "Rzędowa", kind: "residential", line: [0, 30, 200, 30] }],
  };
})();

describe("the rules' furniture keeps its rhythm, each piece by its own street (G-1551)", () => {
  it("lays manholes of the streets' short pieces no closer than 15 m, each piece phased by itself", () => {
    const holes = generateProps({ items: [{ id: "street.manholes", kind: "manhole", count: 4, spacing: 80 }] }, [GRID]).byChunk.get(GRID.id)!.filter((i) => i.prop === "manhole");
    expect(holes.length).toBeGreaterThan(2);
    expect(minGap(holes)).toBeGreaterThanOrEqual(15);
  });

  it("hangs a basket on every second lamp of a row on both sides of a street", () => {
    const plan = { items: [{ id: "r.lamps", kind: "lamp-pastoral", lines: [[0, 30, 200, 30]], spacing: 25, note: "po obu stronach" }, RULES[0]!] };
    const items = generateProps(plan, [ROW]).byChunk.get(ROW.id)!;
    const lamps = items.filter((i) => i.prop === "lamp-pastoral").sort((a, b) => a.x - b.x);
    const flags = lamps.map((l) => items.some((b) => b.prop === "hanging-basket" && b.x === l.x && b.z === l.z));
    expect(lamps.length).toBeGreaterThan(8);
    // Along the row the lamps take turns on the two sides; every second one, one side's, has a basket.
    expect(flags.every((f, i) => i === 0 || f !== flags[i - 1]), flags.join(" ")).toBe(true);
  });

  it("hangs a basket on every second lamp of a row on one side of a street, not on each (T-423)", () => {
    const plan = { items: [{ id: "r.lamps", kind: "lamp-pastoral", lines: [[0, 30, 200, 30]], spacing: 25 }, RULES[0]!] };
    const items = generateProps(plan, [ROW]).byChunk.get(ROW.id)!;
    const lamps = items.filter((i) => i.prop === "lamp-pastoral").sort((a, b) => a.x - b.x);
    const flags = lamps.map((l) => items.some((b) => b.prop === "hanging-basket" && b.x === l.x && b.z === l.z));
    expect(lamps.length).toBeGreaterThan(6);
    expect(new Set(lamps.map((l) => l.z)).size, "one side").toBe(1);
    // Podwale's one-sided rows had a basket on 17 of their 19 lamps, as many as a two-sided row's near side.
    expect(everySecondAtMost(flags.filter(Boolean).length, lamps.length), flags.join(" ")).toBe(true);
    expect(flags.every((f, i) => i === 0 || f !== flags[i - 1]), flags.join(" ")).toBe(true);
  });

  it("takes every second lamp of a one-sided row and rejects a basket on (nearly) each, as Podwale had (guard of the share)", () => {
    expect(everySecondAtMost(9, 19), "Podwale on main").toBe(true);
    expect(everySecondAtMost(4, 8)).toBe(true);
    expect(everySecondAtMost(17, 19), "Podwale before T-423").toBe(false);
    expect(everySecondAtMost(8, 8)).toBe(false);
  });

  it("keeps the baskets 15 m apart where the lamps of a row stand closer", () => {
    // Twenty lamps spread over 100 m on alternating sides: those of even turns 10 m apart on one side.
    const plan = { items: [{ id: "s.lamps", kind: "lamp-pastoral", lines: [[50, 30, 150, 30]], count: 20, note: "po obu stronach" }, RULES[0]!] };
    const items = generateProps(plan, [ROW]).byChunk.get(ROW.id)!;
    const hung = items.filter((i) => i.prop === "hanging-basket");
    expect(hung.length).toBeGreaterThan(2);
    expect(minGap(hung)).toBeGreaterThanOrEqual(15);
  });

  it("gives way at a gap just under 15 m, for manholes and baskets alike", () => {
    // Stations of the road and lamps of the near side 14.2 m apart: every second one gives way, not one more.
    const plan = { items: [{ id: "r.lamps", kind: "lamp-pastoral", lines: [[0, 30, 200, 30]], spacing: 14.2, note: "po obu stronach" }, RULES[0]!, { ...RULES[4]!, spacing: 14.2 }] };
    const items = generateProps(plan, [ROW]).byChunk.get(ROW.id)!;
    for (const prop of ["manhole", "hanging-basket"]) {
      const kept = items.filter((i) => i.prop === prop);
      expect(kept.length, prop).toBeGreaterThan(4);
      expect(minGap(kept), prop).toBeGreaterThanOrEqual(15);
    }
  });
});

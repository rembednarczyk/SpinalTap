import { describe, expect, it } from "vitest";
import { TREE_CROWN, TREE_SCALE, TREE_SPREADS, plainTreeVariant, treeHeight, treeScale, treeSpecies, treeSpread } from "../../../packages/core/src/world/trees.ts";
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import { puwgToWorld } from "../../gugik/src/frame.ts";
import { CHM_STEP, type Chm, NO_DATA, encodeChm } from "../../gugik/src/nmpt.ts";
import type { Pt } from "../src/geometry.ts";
import { worldToPuwg } from "../src/project.ts";
import { Site } from "../src/props-site.ts";
import { loadFurniture } from "../src/furniture.ts";
import { LUBLIN_CHUNKS } from "../../../packages/sim/src/content/lublin";
import { GugikTrees, loadGugikTrees } from "../../gugik/src/trees.ts";
import { OFF_ROOF, TREE_RANGE, measureTree, osmTreeHeight, treeVariant, withTreeHeights } from "../src/tree-heights.ts";

/** A 100 x 60 m flat chunk with a row of houses whose south wall runs along z = 38. */
const site = new Site([
  {
    id: "test-0-0",
    district: "kanal",
    bounds: { minX: 0, maxX: 100, minZ: 0, maxZ: 60 },
    terrain: { originX: 0, originZ: 0, cell: 50, cols: 3, rows: 2, heights: [0, 0, 0, 0, 0, 0] },
    buildings: [{ id: "w1", x: 50, z: 45, y: 0, outline: [-50, -7, 50, -7, 50, 7, -50, 7], parts: [], height: 12, plinth: 0, levels: 3, use: "residential", look: 1, source: "default" }],
    ground: [],
    streets: [],
    markings: [],
    pois: [],
  } satisfies LublinChunkData,
]);

/** An extract over the chunk (its PUWG box), each cell the height `at` its centre's world point gives (NaN: no data). */
const chmOf = (at: (p: Pt) => number): Chm => {
  const corners = [
    { x: -5, z: -5 },
    { x: 105, z: -5 },
    { x: -5, z: 65 },
    { x: 105, z: 65 },
  ].map((p) => worldToPuwg(p));
  const e0 = Math.floor(Math.min(...corners.map((c) => c.e)));
  const e1 = Math.ceil(Math.max(...corners.map((c) => c.e)));
  const n0 = Math.floor(Math.min(...corners.map((c) => c.n)));
  const n1 = Math.ceil(Math.max(...corners.map((c) => c.n)));
  const [cols, rows] = [e1 - e0, n1 - n0];
  const cells = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells[r * cols + c] = encodeChm(at(puwgToWorld(e0 + c + 0.5, n1 - r - 0.5)));
  return { header: { source: "test", of: "test", crs: "EPSG:2180", e0, n0: n1, cols, rows, step: 1, scale: CHM_STEP, noData: NO_DATA }, cells };
};

const near = (p: Pt, q: Pt, r: number) => Math.hypot(p.x - q.x, p.z - q.z) <= r;
/** Crowns of 12.4 m at (50, 5), 9 m at (50, 35) under the houses' 20 m roofs, 2 m at (20, 5), 40 m at (80, 5), 32 m at (80, 20); no data west of x = 10. */
const CITY = chmOf((p) => {
  if (p.x < 10) return Number.NaN;
  if (p.z >= 37.5) return 20;
  if (near(p, { x: 50, z: 5 }, 2)) return 12.4;
  if (near(p, { x: 50, z: 35 }, 2)) return 9;
  if (near(p, { x: 20, z: 5 }, 2)) return 2;
  if (near(p, { x: 80, z: 5 }, 2)) return 40;
  if (near(p, { x: 80, z: 20 }, 2)) return 32;
  return 0.3;
});

/** A Plac Litewski oak with OSM `height=20`, and a seed of each species at the old spread's middle. */
const OAK = { height: "20" };
const seeds = [0x70, 0x71, 0x72];

describe("tree heights by rule: OSM height, else NMPT less NMT around the node (audit ADR-0077 gap 4)", () => {
  it("reads OSM height in metres, with a unit or a decimal comma, and refuses what no tree has", () => {
    expect(osmTreeHeight(OAK)).toBe(20);
    expect(osmTreeHeight({ height: "20 m" })).toBe(20);
    expect(osmTreeHeight({ height: "12,5" })).toBe(12.5);
    expect(osmTreeHeight({ height: "tall" })).toBeNull();
    expect(osmTreeHeight({ height: "80" })).toBeNull();
    expect(osmTreeHeight(undefined)).toBeNull();
  });

  it("takes OSM height first, wherever the surface model says otherwise", () => {
    expect(measureTree(site, { x: 50, z: 5 }, OAK, [CITY])).toEqual({ height: 20, from: "osm" });
  });

  it("measures the highest crown within reach of the node", () => {
    expect(measureTree(site, { x: 50, z: 5 }, undefined, [CITY])).toEqual({ height: 12.4, from: "nmpt" });
    // 2.5 m off the crown's edge: still in reach.
    expect(measureTree(site, { x: 54, z: 5 }, undefined, [CITY])?.height).toBe(12.4);
    // Out of reach: the low growth around it, as the smallest tree.
    expect(measureTree(site, { x: 56, z: 5 }, undefined, [CITY])?.height).toBe(TREE_RANGE.min);
  });

  it("leaves out the roofs of the buildings by the tree", () => {
    // 3 m off the wall: the houses' 20 m eaves are in reach, the crown is what counts.
    expect(measureTree(site, { x: 50, z: 35 }, undefined, [CITY])).toEqual({ height: 9, from: "nmpt" });
  });

  it("clamps to the range of trees, and takes no tree's height from a reading no crown has", () => {
    expect(measureTree(site, { x: 20, z: 5 }, undefined, [CITY])?.height).toBe(TREE_RANGE.min);
    expect(measureTree(site, { x: 80, z: 20 }, undefined, [CITY])?.height).toBe(TREE_RANGE.max);
    expect(measureTree(site, { x: 80, z: 5 }, undefined, [CITY])).toBeNull();
  });

  it("takes GUGiK's 3D tree within 3 m over the surface model, OSM height over both (decision of 18.12)", () => {
    const gugik = new GugikTrees([
      { x: 52, z: 5, height: 14.2, crown: 3.9 },
      { x: 5, z: 8, height: 33.6, crown: 9.2 },
    ]);
    expect(measureTree(site, { x: 50, z: 5 }, undefined, [CITY], OFF_ROOF, gugik)).toEqual({ height: 14.2, from: "gugik" });
    expect(measureTree(site, { x: 50, z: 5 }, OAK, [CITY], OFF_ROOF, gugik)).toEqual({ height: 20, from: "osm" });
    // 3.5 m off it: the surface model's crown; where the model has no data, GUGiK's tree, clamped to the range.
    expect(measureTree(site, { x: 55.5, z: 5 }, undefined, [CITY], OFF_ROOF, gugik)?.from).toBe("nmpt");
    expect(measureTree(site, { x: 5, z: 5 }, undefined, [CITY], OFF_ROOF, gugik)).toEqual({ height: TREE_RANGE.max, from: "gugik" });
  });

  it("takes GUGiK's tree only where the surface model reads at least 0.6 of it within 3 m (G-1487)", () => {
    const of = (height: number) => new GugikTrees([{ x: 52, z: 5, height, crown: height * 0.27 }]);
    // The crown of 12.4 m bears out 20.6 m (0.602) and not 20.7 m (0.599): the model's crown stays.
    expect(measureTree(site, { x: 50, z: 5 }, undefined, [CITY], OFF_ROOF, of(20.6))).toEqual({ height: 20.6, from: "gugik" });
    expect(measureTree(site, { x: 50, z: 5 }, undefined, [CITY], OFF_ROOF, of(20.7))).toEqual({ height: 12.4, from: "nmpt" });
    // A seedling of 2 m bears out no tree of 10 m: the smallest tree, as without GUGiK.
    expect(measureTree(site, { x: 20, z: 5 }, undefined, [CITY], OFF_ROOF, new GugikTrees([{ x: 21, z: 5, height: 10, crown: 2.7 }]))).toEqual({ height: TREE_RANGE.min, from: "nmpt" });
  });

  it("has no height where the surface model has no data", () => {
    expect(measureTree(site, { x: 5, z: 5 }, undefined, [CITY])).toBeNull();
    expect(measureTree(site, { x: 50, z: 5 }, undefined, [])).toBeNull();
  });

  it("takes the extract's OSM height of a tree into its tags, never over the tags' own", () => {
    const tags = withTreeHeights(new Map([["n2", { natural: "tree", height: "7" }]]), [
      { id: "n1", p: { x: 0, z: 0 }, tag: "natural=tree", detail: "25" },
      { id: "n2", p: { x: 0, z: 0 }, tag: "natural=tree", detail: "9" },
      { id: "n3", p: { x: 0, z: 0 }, tag: "amenity=bench", detail: "" },
    ]);
    expect(tags.get("n1")?.height).toBe("25");
    expect(tags.get("n2")?.height).toBe("7");
    expect(tags.has("n3")).toBe(false);
  });
});

describe("the city's trees off the roofs (review of 14.11, tree-roof-capture)", () => {
  it("reads the seedlings by the walls of Krakowskie as seedlings, not as the eaves 1-2 m past the OSM outline", () => {
    const city = new Site(LUBLIN_CHUNKS);
    const nodes = new Map(loadFurniture().map((f) => [f.id, f.p]));
    // n9254081961: a young tree in a bed 3.5 m off the wall, 12.8 m with a buffer of 1 m.
    for (const id of ["n9254081961", "n9254081963", "n7088942266", "n12994532915"]) {
      const h = measureTree(city, nodes.get(id)!, undefined);
      expect(h?.from, id).toBe("nmpt");
      expect(h!.height, id).toBeLessThanOrEqual(5);
    }
  });
});

describe("trees grown to their measured height (G-422)", () => {
  it("grows a tree in the open to its height, keeping its species", () => {
    for (const seed of seeds) {
      const v = treeVariant(site, { x: 50, z: 5 }, seed, undefined, 20);
      expect(v % 3).toBe(seed % 3);
      expect(Math.abs(treeHeight(v) - 20)).toBeLessThan(0.15);
    }
  });

  it("leaves a tree with no measurement at its seed", () => {
    expect(treeVariant(site, { x: 50, z: 5 }, 0x71, undefined, null)).toBe(0x71);
  });

  it("narrows a crown short of the wall it would grow into, at its measured height", () => {
    for (const seed of seeds) {
      // 6 m off the wall: the 20 m crowns would reach 6-8.3 m.
      const v = treeVariant(site, { x: 50, z: 32 }, seed, undefined, 20);
      const reach = TREE_CROWN[seed % 3]! * treeScale(v) * treeSpread(v);
      expect(reach).toBeLessThan(6);
      expect(reach).toBeGreaterThan(4);
      expect(Math.abs(treeHeight(v) - 20)).toBeLessThan(0.2);
      expect(treeSpecies(v)).toBe(seed % 3);
    }
  });

  it("keeps a tree by the wall at its measured height with the widest crown clear of it, not at its seed's size (G-814)", () => {
    for (const seed of seeds) {
      // 3 m off the wall: every crown of 20 m reaches into it, one of 35-45% of the width clears it.
      const v = treeVariant(site, { x: 50, z: 35 }, seed, undefined, 20);
      expect(plainTreeVariant(v)).not.toBe(v);
      expect(Math.abs(treeHeight(v) - 20)).toBeLessThan(0.2);
      const reach = TREE_CROWN[seed % 3]! * treeScale(v) * treeSpread(v);
      expect(reach).toBeLessThan(3);
      // A wider one would reach the wall.
      const wider = TREE_SPREADS.filter((w) => w > treeSpread(v));
      expect(wider.length).toBeGreaterThan(0);
      expect(wider.every((w) => TREE_CROWN[seed % 3]! * treeScale(v) * w >= 3)).toBe(true);
    }
  });

  it("gives a trunk at the wall the narrowest crown at its height, whatever reaches the wall", () => {
    const v = treeVariant(site, { x: 50, z: 37.6 }, 0x71, undefined, 12);
    expect(treeSpread(v)).toBe(TREE_SPREADS[TREE_SPREADS.length - 1]);
    expect(Math.abs(treeHeight(v) - 12)).toBeLessThan(0.2);
  });

  it("narrows a small tree by the wall too, and leaves one in the open whole", () => {
    expect(treeSpread(treeVariant(site, { x: 50, z: 36 }, 0xf0, undefined, 6))).toBeLessThan(1);
    expect(treeSpread(treeVariant(site, { x: 50, z: 5 }, 0xf0, undefined, 20))).toBe(1);
  });

  it("shrinks a tree measured lower than its seed's size, down to the smallest size", () => {
    const v = treeVariant(site, { x: 50, z: 5 }, 0xf0, undefined, TREE_RANGE.min);
    expect(treeScale(v)).toBe(TREE_SCALE.min);
  });
});

describe("GUGiK's trees the surface model does not bear out (G-1487, review of PR #1824)", () => {
  const city = new Site(LUBLIN_CHUNKS);
  const gugik = new GugikTrees(loadGugikTrees());

  it("sizes by the surface model the trees GUGiK draws far over the crown it reads", () => {
    // Stare Miasto (724.3; 49.9): 18.1 m by GUGiK over a crown of 9.4 m and grass on the orthophoto.
    for (const [x, z, h] of [
      [724.3, 49.9, 9.4],
      [2694, 190.5, 4.8],
      [810.5, 698.5, 4.2],
      [1056.5, -57.5, 5.4],
    ] as const) {
      expect(measureTree(city, { x, z }, undefined, undefined, OFF_ROOF, gugik), `${x}, ${z}`).toEqual({ height: h, from: "nmpt" });
    }
  });

  it("keeps GUGiK's height where the model reads 0.6 of it or more", () => {
    // Nabrzeże (2554.5; 387.5): 8.0 m of 13.2 m is 0.606, over the share: GUGiK's tree stays.
    expect(measureTree(city, { x: 2554.5, z: 387.5 }, undefined, undefined, OFF_ROOF, gugik)).toEqual({ height: 13.2, from: "gugik" });
    // Stare Miasto (758.7; -203.3): 18.5 m by GUGiK over a crown of 18.2 m.
    expect(measureTree(city, { x: 758.7, z: -203.3 }, undefined, undefined, OFF_ROOF, gugik)).toEqual({ height: 18.5, from: "gugik" });
    // Krakowskie (67; -129.9) by a wall: its crown of 5.4 m hangs over the eaves, off the roofs 1.6 m; the share reads the eaves too.
    expect(measureTree(city, { x: 67, z: -129.9 }, undefined, undefined, OFF_ROOF, gugik)).toEqual({ height: 4.9, from: "gugik" });
  });
});

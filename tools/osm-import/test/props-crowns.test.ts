import { describe, expect, it } from "vitest";
import type { StreetPropItem } from "../../../packages/core/src/world/city-geo.ts";
import { treeHeight } from "../../../packages/core/src/world/trees.ts";
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import { puwgToWorld } from "../../gugik/src/frame.ts";
import { CHM_STEP, type Chm, NO_DATA, encodeChm } from "../../gugik/src/nmpt.ts";
import { GugikTrees } from "../../gugik/src/trees.ts";
import { COVER } from "../../orto/src/classify.ts";
import { emptyCover } from "../../orto/src/cover.ts";
import type { Thresholds } from "../../orto/src/thresholds.ts";
import type { Pt } from "../src/geometry.ts";
import { worldToPuwg } from "../src/project.ts";
import { type CrownData, placeWithCrowns } from "../src/props-crowns.ts";
import type { PropsPlan } from "../src/props-gen.ts";
import { Site } from "../src/props-site.ts";
import { OFF_ROOF, measureTree, treeVariant } from "../src/tree-heights.ts";

/** A 100 x 60 m lawn with no building, a plan tree at (12, 12) and a crown of 12 m at (20, 12) no tree stands under. */
const RECT = { minX: 0, maxX: 100, minZ: 0, maxZ: 60 };
const site = new Site([
  {
    id: "test-0-0",
    district: "kanal",
    bounds: RECT,
    terrain: { originX: 0, originZ: 0, cell: 50, cols: 3, rows: 2, heights: [0, 0, 0, 0, 0, 0] },
    buildings: [],
    ground: [{ surface: "grass", outline: [0, 0, 100, 0, 100, 60, 0, 60] }],
    streets: [],
    markings: [],
    pois: [],
  } satisfies LublinChunkData,
]);

/**
 * The surface model over the lawn: a cone 12 m tall reaching 5 m round (20, 12), the plan tree's crown of 14 m
 * within 1.5 m of (12, 12) (it bears out GUGiK's 23 m over `GUGIK_BY_NMPT`, G-1487), 0.2 m elsewhere.
 */
const chm = ((): Chm => {
  const corners = [-5, 105].flatMap((x) => [-5, 65].map((z) => worldToPuwg({ x, z })));
  const [e0, e1] = [Math.floor(Math.min(...corners.map((c) => c.e))), Math.ceil(Math.max(...corners.map((c) => c.e)))];
  const [n0, n1] = [Math.floor(Math.min(...corners.map((c) => c.n))), Math.ceil(Math.max(...corners.map((c) => c.n)))];
  const [cols, rows] = [e1 - e0, n1 - n0];
  const cells = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const p = puwgToWorld(e0 + c + 0.5, n1 - r - 0.5);
      cells[r * cols + c] = encodeChm(Math.hypot(p.x - 12, p.z - 12) <= 1.5 ? 14 : Math.max(0.2, 12 - (12 / 5) * Math.hypot(p.x - 20, p.z - 12)));
    }
  return { header: { source: "test", of: "test", crs: "EPSG:2180", e0, n0: n1, cols, rows, step: 1, scale: CHM_STEP, noData: NO_DATA }, cells };
})();

const cover = emptyCover("test", RECT, {} as Thresholds);
cover.cls.fill(COVER.canopy);

/** The furniture's placement, trees only, each sized as `props-gen` sizes it: with the plan's GUGiK trees, or with `always` in every pass. */
const placing = (always?: GugikTrees) => (plan: PropsPlan) => {
  const items: StreetPropItem[] = plan.items.flatMap((i) =>
    (i.points ?? []).map(([x, z], k): StreetPropItem => {
      const p: Pt = { x, z };
      return { prop: "tree", x, y: 0, z, yaw: 0, variant: treeVariant(site, p, 3 * k, undefined, measureTree(site, p, undefined, [chm], OFF_ROOF, always ?? plan.sizedBy?.trees)?.height ?? null) };
    }),
  );
  const out = { byChunk: new Map([["test-0-0", items]]) };
  return { ...out, finish: () => out };
};

const PLAN: PropsPlan = { items: [{ id: "plan.trees", kind: "tree", points: [[12, 12]] }] };
const data = (gugik?: GugikTrees): CrownData => ({ rects: [RECT], covers: [cover], chms: [chm], structures: [], lod1: [], gugik });

describe("GUGiK sizes the furniture's trees and adds or takes none (decision of 18.12)", () => {
  it("sizes the trees of the last placement only: the crowns' rule reads the trees the surface model sizes", () => {
    const trees = (d: CrownData, always?: GugikTrees) => [...placeWithCrowns(PLAN, placing(always), [], [], site, d).byChunk.values()].flat();
    const without = trees(data());
    const gugik = new GugikTrees([{ x: 13, z: 12, height: 23, crown: 6.3 }]);
    const sized = trees(data(gugik));
    expect(without).toHaveLength(2);
    expect(sized.map((t) => [t.x, t.z])).toEqual(without.map((t) => [t.x, t.z]));
    expect(treeHeight(without[0]!.variant)).toBeCloseTo(14, 0);
    expect(treeHeight(sized[0]!.variant)).toBeCloseTo(23, 0);
    // The crown's tree keeps its size: no GUGiK tree within 3 m of it.
    expect(sized[1]!.variant).toBe(without[1]!.variant);
    // Were the rule to read the plan's tree at GUGiK's 23 m, its crown would reach the crown 8 m off and none would stand there.
    expect(trees(data(gugik), gugik)).toHaveLength(1);
  });
});

import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { StreetPropItem } from "../../../packages/core/src/world/city-geo.ts";
import { TREE_KIND, measuredTreeVariant, treeScale, treeSpecies, treeSpread } from "../../../packages/core/src/world/trees.ts";
import { tree } from "../../../packages/engine/src/renderer/mapcity/prop-green";
import { propModel } from "../../../packages/engine/src/renderer/mapcity/prop-models";
import { LUBLIN_CHUNKS } from "../../../packages/sim/src/content/lublin";
import { GugikTrees, loadGugikTrees } from "../../gugik/src/trees.ts";
import { Site } from "../src/props-site.ts";
import { furnitureTreeVariant, measureTree } from "../src/tree-heights.ts";
import { REPO } from "../src/paths.ts";
import { CROWN_BAND, CROWN_SILHOUETTE, LAMP_LIGHTS, Lanterns } from "../src/tree-lanterns.ts";

/**
 * The crown's reach of a model as the scan reads it (`lamp-crown.ts`: the farthest vertex within the
 * band of a height), as `CROWN_SILHOUETTE` holds it: from each height where it changes (to 1 mm), the
 * reach rounded up to 1 mm, 0 over the top.
 */
const silhouette = (p: ArrayLike<number>): number[] => {
  const pts: (readonly [number, number])[] = [];
  for (let i = 0; i < p.length; i += 3) pts.push([p[i + 1]!, Math.hypot(p[i]!, p[i + 2]!)]);
  pts.sort((a, b) => a[0] - b[0]);
  const edges = [...new Set(pts.flatMap(([y]) => [y - CROWN_BAND, y + CROWN_BAND]))].sort((a, b) => a - b);
  const out: number[] = [];
  let [lo, hi] = [0, 0];
  for (let k = 0; k < edges.length; k++) {
    // The reach between this edge and the next: the vertices within the band of their middle.
    const mid = k + 1 < edges.length ? (edges[k]! + edges[k + 1]!) / 2 : Infinity;
    while (lo < pts.length && pts[lo]![0] <= mid - CROWN_BAND) lo++;
    while (hi < pts.length && pts[hi]![0] < mid + CROWN_BAND) hi++;
    let r = 0;
    for (let i = lo; i < hi; i++) r = Math.max(r, pts[i]![1]);
    const [from, reach] = [Math.round(edges[k]! * 1000) / 1000, Math.max(0, Math.ceil(r * 1000 - 1e-9) / 1000)];
    if (out.length && out[out.length - 2] === from) out[out.length - 1] = Math.max(out[out.length - 1]!, reach);
    else if (out[out.length - 1] !== reach) out.push(from, reach);
  }
  return out;
};

describe("the lamps' lanterns against the trees' drawn crowns (G-267, PR #1824)", () => {
  it("holds the renderer's lights of every standing lamp", () => {
    for (const [kind, lights] of Object.entries(LAMP_LIGHTS)) {
      const drawn = propModel(kind as StreetPropItem["prop"], 0).lights.map((l) => [l.at.x, l.at.y, l.at.z]);
      expect(drawn.length, kind).toBe(lights.length);
      drawn.forEach((d, i) => d.forEach((v, k) => expect(lights[i]![k], `${kind} ${i}`).toBeCloseTo(v, 2)));
    }
  });

  it("holds each species' drawn crown as the scan reads it, at every height", () => {
    const drawn = CROWN_SILHOUETTE.map((_, species) => silhouette(tree(species).positions));
    if (process.env.CROWNS_WRITE) writeFileSync(join(REPO, "tools/osm-import/src/tree-crowns.json"), `{"species": [\n${drawn.map((d) => JSON.stringify(d)).join(",\n")}\n]}\n`);
    expect(CROWN_SILHOUETTE).toEqual(drawn);
  });

  /** The reach (m) of the drawn crown of the tree `variant` at `y` metres over its foot, as the scan reads it. */
  const crownAt = (variant: number, y: number): number => {
    const size = treeScale(variant);
    const p = tree(treeSpecies(variant)).positions;
    let r = 0;
    for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i + 1]! - y / size) < CROWN_BAND) r = Math.max(r, Math.hypot(p[i]!, p[i + 2]!));
    return r * size * treeSpread(variant);
  };

  it("finds a lantern in a crown by its height and reach: a road lamp's under a lime, over a seedling", () => {
    const lamp: StreetPropItem = { prop: "lamp-road", x: 0, y: 0, z: 0, yaw: 0, variant: 0 };
    const lanterns = new Lanterns([lamp]);
    const lime = (h: number) => measuredTreeVariant(0, h, TREE_KIND.lime);
    // The lantern hangs 2.38 m ahead at 8.8 m: a lime of 14 m 1 m past it holds it; one of 6 m tops out under it; 9 m off, out of its reach.
    expect(lanterns.inCrown({ x: 0, z: 3.4 }, 0, lime(14))).toBe(true);
    expect(lanterns.inCrown({ x: 0, z: 3.4 }, 0, lime(6))).toBe(false);
    expect(lanterns.inCrown({ x: 0, z: 11.4 }, 0, lime(14))).toBe(false);
    // Its trunk on ground 5.2 m higher: the lantern hangs among the bare limbs under the crown.
    expect(lanterns.inCrown({ x: 0, z: 3.4 }, 5.2, lime(14))).toBe(false);
    // Its lantern by the trunk, 0.1 m off it, is the scan's trunk, not its crown; 0.85 of the crown's reach is its edge.
    expect(lanterns.inCrown({ x: 0, z: 2.48 }, 0, lime(14))).toBe(false);
    expect(lanterns.inCrown({ x: 0, z: 2.38 + 0.84 * crownAt(lime(14), 8.8) }, 0, lime(14))).toBe(true);
    expect(lanterns.inCrown({ x: 0, z: 2.38 + 0.86 * crownAt(lime(14), 8.8) }, 0, lime(14))).toBe(false);
  });

  const city = new Site(LUBLIN_CHUNKS);
  const gugik = new GugikTrees(loadGugikTrees());
  // The three lamps the trees GUGiK sized grew over in the first run of PR #1824, with their trees as drawn then and before.
  const cases = [
    { lamp: { prop: "lamp-modern-pole", x: 89.4, y: -0.61, z: 20.2, yaw: 1.71, variant: 51549 }, tree: { x: 89, y: -0.74, z: 23.6 }, gugik: 61534, nmpt: 61525 },
    { lamp: { prop: "lamp-road", x: 1077.9, y: -19.3, z: 528.9, yaw: 1.53, variant: 55762 }, tree: { x: 1075.5, y: -19.3, z: 530.5 }, gugik: 61763, nmpt: 61727 },
    { lamp: { prop: "lamp-road", x: 693.3, y: -17.74, z: 672.1, yaw: 1.94, variant: 32335 }, tree: { x: 692.5, y: -17.78, z: 670.5 }, gugik: 63948, nmpt: 63823 },
  ] as const;

  it("finds the lanterns of Krakowskie and Podzamcze in the crowns GUGiK grew", () => {
    for (const { lamp, tree: t, gugik: v } of cases) expect(new Lanterns([lamp]).inCrown(t, t.y, v), `${t.x}`).toBe(true);
  });

  it("keeps the surface model's size of a tree GUGiK would grow over a lamp's lantern", () => {
    for (const { lamp, tree: p, nmpt, gugik: gugikV } of cases) {
      expect(measureTree(city, p, undefined, undefined, undefined, gugik)?.from, `${p.x}`).toBe("gugik");
      // A seed of the tree's species (a measured tree's variant reads only that of its seed).
      const seed = treeSpecies(nmpt);
      const lit = furnitureTreeVariant(city, p, seed, undefined, { trees: gugik, lanterns: new Lanterns([lamp]) });
      const dark = furnitureTreeVariant(city, p, seed, undefined, { trees: gugik, lanterns: new Lanterns([]) });
      expect(new Lanterns([lamp]).inCrown(p, city.heightAt(p), dark), `${p.x}`).toBe(true);
      expect(lit, `${p.x}`).toBe(nmpt);
      expect(dark, `${p.x}`).toBe(gugikV);
    }
  });

  // Two trees PR #1824's first rule gave back the surface model's size for nothing (T-405): the scan does not find the
  // pole's lantern in the crown GUGiK grew by Krakowskie, and the road lamp's by Podzamcze stays in the crown at either size.
  const unhelped = [
    { lamp: { prop: "lamp-modern-pole", x: 19.8, y: -1.07, z: 64.4, yaw: 0.08, variant: 11600 }, tree: { x: 24.8, z: 62.6 }, gugik: 61706, nmpt: 61685, buried: false },
    { lamp: { prop: "lamp-road", x: 708, y: -20.87, z: 490.7, yaw: -1.41, variant: 57663 }, tree: { x: 707.5, z: 491.5 }, gugik: 64604, nmpt: 64479, buried: true },
  ] as const;

  it("keeps GUGiK's size of a tree the surface model's would not take a lantern out of (T-405)", () => {
    for (const { lamp, tree: p, gugik: gugikV, nmpt, buried } of unhelped) {
      const lanterns = new Lanterns([lamp]);
      expect(lanterns.inCrown(p, city.heightAt(p), gugikV), `${p.x}`).toBe(buried);
      expect(lanterns.inCrown(p, city.heightAt(p), nmpt), `${p.x}`).toBe(buried);
      expect(furnitureTreeVariant(city, p, treeSpecies(nmpt), undefined, { trees: gugik, lanterns }), `${p.x}`).toBe(gugikV);
    }
  });
});

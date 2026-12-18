import { describe, expect, it } from "vitest";
import type { StreetPropItem } from "../../../packages/core/src/world/city-geo.ts";
import { TREE_KIND, measuredTreeVariant, treeSpecies } from "../../../packages/core/src/world/trees.ts";
import { tree } from "../../../packages/engine/src/renderer/mapcity/prop-green";
import { propModel } from "../../../packages/engine/src/renderer/mapcity/prop-models";
import { LUBLIN_CHUNKS } from "../../../packages/sim/src/content/lublin";
import { GugikTrees, loadGugikTrees } from "../../gugik/src/trees.ts";
import { Site } from "../src/props-site.ts";
import { furnitureTreeVariant, measureTree } from "../src/tree-heights.ts";
import { CROWN_PROFILE, CROWN_STEP, LAMP_LIGHTS, Lanterns } from "../src/tree-lanterns.ts";

/** The scan's band round a lantern's height (`lamp-crown.ts`, model units). */
const BAND = 0.35;

describe("the lamps' lanterns against the trees' drawn crowns (G-267, PR #1824)", () => {
  it("holds the renderer's lights of every standing lamp", () => {
    for (const [kind, lights] of Object.entries(LAMP_LIGHTS)) {
      const drawn = propModel(kind as StreetPropItem["prop"], 0).lights.map((l) => [l.at.x, l.at.y, l.at.z]);
      expect(drawn.length, kind).toBe(lights.length);
      drawn.forEach((d, i) => d.forEach((v, k) => expect(lights[i]![k], `${kind} ${i}`).toBeCloseTo(v, 2)));
    }
  });

  it("holds each species' drawn crown, its reach rounded up to 0.1 m at every step", () => {
    CROWN_PROFILE.forEach((steps, species) => {
      const p = tree(species).positions;
      const reach = (k: number): number => {
        let r = 0;
        for (let i = 0; i < p.length; i += 3) if (p[i + 1]! >= k * CROWN_STEP - BAND && p[i + 1]! < (k + 1) * CROWN_STEP + BAND) r = Math.max(r, Math.hypot(p[i]!, p[i + 2]!));
        return r;
      };
      for (let k = 0; k < steps.length + 2; k++) {
        const table = steps[k] ?? 0;
        expect(table, `${species} step ${k}`).toBeGreaterThanOrEqual(reach(k) - 1e-9);
        expect(table - reach(k), `${species} step ${k}`).toBeLessThan(0.1);
      }
    });
  });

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
});

import { GROWN_LEAVES, shaped } from "../src/renderer/mapcity/tree-plan";
import type { MeshSink } from "../src/renderer/mesh-sink";
import { TREE_CROWN, TREE_KIND, TREE_SPECIES, TREE_TOP } from "@seki/core";
import { describe, expect, it } from "vitest";
import { hexColor } from "../src/renderer/mesh-sink";
import { midTree } from "../src/renderer/mapcity/detail-tiles";
import { toWorld } from "../src/renderer/mapcity/prop-batch";
import { tree } from "../src/renderer/mapcity/prop-green";
import { nearModel } from "../src/renderer/mapcity/prop-models";
import { GROWN_STYLE, LEAFY_STYLE, grownOf, grownStyleAt, leafyAt, treeSpeciesOf, treeStyleAt, treeStyleOf } from "../src/renderer/mapcity/prop-shapes";
import { GROWN_TREES } from "../src/renderer/mapcity/tree-grown";
import { TREE_SHAPES } from "../src/renderer/mapcity/flora-shapes.generated";

/* Trees of our generator (`pnpm flora`, ADR-0143 P3g, the user's order of 31.12). */

const models = Array.from({ length: TREE_SPECIES * GROWN_TREES }, (_, i) => ({ species: i % TREE_SPECIES, which: Math.floor(i / TREE_SPECIES), shape: i + GROWN_STYLE * TREE_SPECIES }));
const here = { x: 0, y: 0, z: 0 };
const BARK = hexColor("#4a3a2f");

/** The same places of all the vertices; a yes or no, for the difference of two trees takes minutes to print. */
const same = (a: MeshSink, b: MeshSink): boolean => a.positions.join() === b.positions.join();

describe("the generator's trees", () => {
  it("are three a species in the table", () => {
    expect(TREE_SHAPES.map((s) => s.length)).toEqual(Array.from({ length: TREE_SPECIES }, () => GROWN_TREES));
  });

  it.each(models)("species $species, tree $which: as tall and as wide as the importer sizes and clears it", ({ species, shape }) => {
    const p = tree(shape).positions;
    let [top, reach, bole] = [0, 0, 0];
    for (let i = 0; i < p.length; i += 3) {
      const r = Math.hypot(p[i]!, p[i + 2]!);
      top = Math.max(top, p[i + 1]!);
      reach = Math.max(reach, r);
      if (p[i + 1]! < 1) bole = Math.max(bole, r);
    }
    expect(top).toBeCloseTo(TREE_TOP[species]!, 1);
    expect(reach).toBeLessThanOrEqual(TREE_CROWN[species]!);
    expect(reach).toBeGreaterThan(TREE_CROWN[species]! - 0.3);
    // The simulation's trunk (`TREE_GIRTH`): nobody walks into the drawn one.
    expect(bole).toBeLessThan(species >= TREE_KIND.oak ? 0.55 : 0.36);
  });

  it.each(models)("species $species, tree $which: costs no more than the leafy tree it stands for, near and far", ({ species, shape }) => {
    expect(nearModel("tree", shape, "high").indices.length).toBeLessThanOrEqual(tree(species).indices.length * 1.05);
    expect(midTree(shape).indices.length).toBeLessThanOrEqual(midTree(species).indices.length * 1.25);
    // What the city bakes is this tree, not the species' old one (its shape is past the kind's `PROP_SHAPES`).
    expect(same(nearModel("tree", shape, "high"), tree(shape, shaped(GROWN_LEAVES, species)))).toBe(true);
    // The phones keep their few hundred triangles.
    expect(same(nearModel("tree", shape, "low"), tree(species + TREE_SPECIES))).toBe(true);
  });

  it.each(models)("species $species, tree $which: no branch hangs in the air", ({ species, which }) => {
    const { branches } = TREE_SHAPES[species]![which]!;
    branches.slice(1).forEach((b, k) => {
      let gap = Infinity;
      for (const o of branches.slice(0, k + 1))
        for (let i = 4; i < o.length; i += 4)
          for (let t = 0; t <= 1; t += 0.05) gap = Math.min(gap, Math.hypot(...[0, 1, 2].map((a) => o[i - 4 + a]! + (o[i + a]! - o[i - 4 + a]!) * t - b[a]!)));
      expect(gap, `gałąź ${k + 1}`).toBeLessThan(15);
    });
  });

  it("are unlike each other, and the same every time", () => {
    const heads = models.map(({ shape }) => tree(shape).positions.slice(0, 600).join());
    expect(new Set(heads).size).toBe(models.length);
    expect(tree(models[4]!.shape).positions).toEqual(tree(models[4]!.shape).positions);
  });

  it("wear leaves of many shades, darker inside, on bark of the game's colour", () => {
    const { colors, vertexCount } = tree(models[0]!.shape);
    const greens = Array.from({ length: vertexCount }, (_, i) => colors[4 * i + 1]!).filter((g) => Math.abs(g - BARK[1]!) > 1e-6);
    expect(vertexCount - greens.length).toBeGreaterThan(500);
    expect(new Set(greens.map((g) => g.toFixed(2))).size).toBeGreaterThan(10);
    expect(Math.max(...greens) / Math.min(...greens)).toBeGreaterThan(1.4);
  });
});

describe("where the generator's trees stand", () => {
  const places = Array.from({ length: 900 }, (_, i) => ({ x: (i % 30) * 7.3 - 100, z: Math.floor(i / 30) * 6.1 - 90 }));
  const shapes = (full: boolean): number[] => places.map(({ x, z }) => toWorld([{ prop: "tree", x, y: 0, z, yaw: 0, variant: 1 }], here, full)[0]!.shape);

  it("in the full look for every leafy tree, the original smooth ones where they were, of the same species", () => {
    const [plain, full] = [shapes(false), shapes(true)];
    places.forEach(({ x, z }, i) => {
      expect(treeStyleOf(plain[i]!)).toBe(treeStyleAt(x, z));
      expect(treeSpeciesOf(full[i]!)).toBe(treeSpeciesOf(plain[i]!));
      if (leafyAt(x, z)) return;
      if (treeStyleAt(x, z) === 1) expect(full[i]).toBe(plain[i]);
      else expect(treeStyleOf(full[i]!)).toBe(grownStyleAt(x, z));
    });
  });

  it("each of the three about as often", () => {
    for (let k = 0; k < GROWN_TREES; k++) {
      const share = places.filter(({ x, z }) => grownStyleAt(x, z) === GROWN_STYLE + k).length / places.length;
      expect(share).toBeGreaterThan(0.26);
      expect(share).toBeLessThan(0.41);
    }
  });

  it("are the first of their species by the clinic, and none in the older styles", () => {
    expect(grownOf(TREE_KIND.oak + LEAFY_STYLE * TREE_SPECIES)).toBe(0);
    expect(grownOf(TREE_KIND.oak + (GROWN_STYLE + 2) * TREE_SPECIES)).toBe(2);
    for (const style of [0, 1]) expect(grownOf(TREE_KIND.oak + style * TREE_SPECIES)).toBeNull();
  });
});

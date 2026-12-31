import { TREE_KIND, TREE_SPECIES } from "@seki/core";
import { describe, expect, it } from "vitest";
import { MeshSink } from "../src/renderer/mesh-sink";
import { type LeafForm, SMALL_LEAF, TREE_LEAVES, formedLeaf } from "../src/renderer/mapcity/leaf-forms";
import { nearModel } from "../src/renderer/mapcity/prop-models";
import { FULL_LEAVES, GROWN_LEAVES, shaped } from "../src/renderer/mapcity/tree-plan";
import { tree } from "../src/renderer/mapcity/prop-green";

/* The outlines of the generator's leaves (ADR-0143 P3g; the user, 31.12: leaves that look like leaves, few triangles). */

const UP = { x: 0, y: 1, z: 0 };
const drawn = (form: LeafForm): MeshSink => {
  const sink = new MeshSink();
  formedLeaf(sink, form, { p: { x: 0, y: 0, z: 0 }, along: { x: 1, y: 0, z: 0 }, across: { x: 0, y: 0, z: 1 }, face: UP }, 0.5, UP, [0.2, 0.5, 0.2, 1]);
  return sink;
};
/** The leaf's area seen from above (m2). */
const area = (s: MeshSink): number => {
  let sum = 0;
  for (let i = 0; i < s.indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => [s.positions[s.indices[i + k]! * 3]!, s.positions[s.indices[i + k]! * 3 + 2]!]) as [number[], number[], number[]];
    // Every triangle the same way round: the outline does not cross itself.
    sum += ((b[0]! - a[0]!) * (c[1]! - a[1]!) - (b[1]! - a[1]!) * (c[0]! - a[0]!)) / 2;
  }
  return Math.abs(sum);
};

describe("a leaf's outline", () => {
  it.each([...TREE_LEAVES, SMALL_LEAF].map((form, i) => [i, form] as const))("%i: four triangles, from stalk to tip 1.6 half lengths, alike on both sides, its edges hanging", (_, form) => {
    const s = drawn(form);
    expect([s.indices.length / 3, s.vertexCount]).toEqual([4, 6]);
    const at = (k: number): number[] => Array.from({ length: 6 }, (_, i) => s.positions[i * 3 + k]!);
    expect(Math.max(...at(0)) - Math.min(...at(0))).toBeCloseTo(0.8, 5);
    expect(at(2).reduce((a, b) => a + b, 0)).toBeCloseTo(0, 5);
    expect(Math.max(...at(1))).toBeCloseTo(0, 5);
    expect(Math.min(...at(1))).toBeLessThan(-0.02);
    // More of the crown than the card of two triangles it stands for (0.88 of the half length squared).
    expect(area(s)).toBeGreaterThan(0.88 * 0.25);
  });

  it("is another for every species, the maple's cut in between its lobes", () => {
    expect(TREE_LEAVES).toHaveLength(TREE_SPECIES);
    expect(new Set(TREE_LEAVES.map((l) => JSON.stringify(l.half))).size).toBe(TREE_SPECIES);
    const [lobe, notch] = TREE_LEAVES[TREE_KIND.maple]!.half;
    expect(notch[1]).toBeLessThan(lobe[1] / 2);
  });

  it("is on the generator's trees close by: half as many leaves, no more triangles than the cards made", () => {
    for (let s = 0; s < TREE_SPECIES; s++) {
      const shape = s + 3 * TREE_SPECIES;
      expect(nearModel("tree", shape, "high").positions.join() === tree(shape, shaped(GROWN_LEAVES, s)).positions.join()).toBe(true);
      expect(nearModel("tree", shape, "high").indices.length).toBeLessThanOrEqual(tree(shape, { ...FULL_LEAVES, lit: true }).indices.length);
    }
  });
});

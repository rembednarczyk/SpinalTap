import { beforeEach, describe, expect, it } from "vitest";
import { type Mesh, type Scene, type Skeleton, Vector3, VertexBuffer } from "../src/babylon";
import { hideSkinUnderTucked, tuckUnderTop } from "../src/renderer/cloth-under";
import { type Tube, clothBones, clothScene, drawnOf, goneOf, pointOf, shareOf, spanOf, tube, vertexAt } from "./cloth-figure";

/* What is worn under the file's top (G-2110): it goes with the top right under it, and what never shows is not drawn. */

/** The top's hem is a little under 1 m, so that no row of points is just as high. */
const [LEGS, HEM] = [0.1, 0.998] as const;
let [scene, bones] = [null, null] as unknown as [Scene, Skeleton];
beforeEach(() => {
  scene = clothScene();
  bones = clothBones(scene);
  return () => scene.getEngine().dispose();
});
/** Trousers of a radius of 10 cm from 60 cm up to 1.1 m, on the thigh's bone. */
const trousers = (): Mesh => tube(bones, "legs", { from: 0.6, to: 1.1, radius: LEGS, on: () => ({ J_Bip_L_UpperLeg: 1 }) });
/** A top so far over them, from its hem at 1 m up, on the hips' bone. */
const top = (off: number, more: Partial<Tube> = {}): Mesh => tube(bones, "torso", { from: HEM, to: 1.3, radius: LEGS + off, ...more });
/** How much of the trousers' weight is the top's at a height, and how far from the axis they are there (m). */
const at = (legs: Mesh, y: number): { withTop: number; radius: number } => {
  const v = vertexAt(legs, [0, y, LEGS]);
  return { withTop: shareOf(legs, v, "J_Bip_C_Hips"), radius: Math.hypot(pointOf(legs, v).x, pointOf(legs, v).z) };
};
const tucked = (off: number, more?: Partial<Tube>): Mesh => {
  const legs = trousers();
  tuckUnderTop([legs, top(off, more)]);
  return legs;
};

describe("what is worn under the top", () => {
  it("goes with it whole nearer than 2 cm, half at 3 cm and not at all from 4 cm on", () => {
    expect(at(tucked(0.019), 1.04).withTop).toBeCloseTo(1, 2);
    expect(at(tucked(0.03), 1.04).withTop).toBeCloseTo(0.5, 2);
    expect(at(tucked(0.039), 1.04).withTop).toBeCloseTo(0.05, 2);
    expect(at(tucked(0.041), 1.04).withTop).toBe(0);
  });

  it("goes with it less and less under the hem, down to 5 cm", () => {
    const legs = tucked(0.015);
    expect(at(legs, 0.98).withTop).toBeCloseTo(0.6, 2);
    expect(at(legs, 0.96).withTop).toBeCloseTo(0.2, 2);
    expect(at(legs, 0.95).withTop).toBeCloseTo(0, 6);
    expect(at(legs, 0.7).withTop).toBe(0);
  });

  it("is taken in until the top is 12 mm over it, and no further", () => {
    expect(at(tucked(0.009), 1.04).radius).toBeCloseTo(LEGS - 0.003, 4);
    expect(at(tucked(0.0125), 1.04).radius).toBeCloseTo(LEGS, 5);
  });

  it("counts a top up to 12 mm under it as over it, where the two go through each other", () => {
    expect(at(tucked(-0.011), 1.04)).toMatchObject({ withTop: expect.closeTo(1, 2) as number, radius: expect.closeTo(LEGS - 0.023, 3) as number });
    expect(at(tucked(-0.013), 1.04)).toEqual({ withTop: 0, radius: expect.closeTo(LEGS, 5) as number });
  });

  it("is not drawn from 3.5 cm over the hem up, and all of it is under that", () => {
    const legs = trousers();
    const before = drawnOf(legs);
    tuckUnderTop([legs, top(0.03)]);
    const [low, high] = spanOf(goneOf(legs, before));
    expect(low).toBeCloseTo(1.04, 5);
    expect(high).toBeCloseTo(1.1, 5);
    expect(before.size - drawnOf(legs).size).toBe(6 * 36 * 2);
  });

  it("is drawn to 3.5 cm beside the edge of an open jacket", () => {
    const legs = trousers();
    const before = drawnOf(legs);
    tuckUnderTop([legs, top(0.03, { open: ([x, , z]) => z > 0 && Math.abs(x) < 0.05 })]);
    // The jacket's edge is 6 cm or so off the middle, at 13 cm of the axis: 26 degrees round.
    const beside = goneOf(legs, before).flat().filter((p) => p.z > 0).map((p) => Math.abs(Math.atan2(p.x, p.z)) * LEGS);
    expect(Math.min(...beside)).toBeGreaterThan(0.07);
    expect(Math.min(...beside)).toBeLessThan(0.09);
  });

  it("goes by its own bones when a point of it has more than four: an apron on chains", () => {
    const legs = trousers();
    legs.setVerticesData(VertexBuffer.MatricesWeightsExtraKind, new Float32Array(legs.getTotalVertices() * 4), false, 4);
    expect(tuckUnderTop([legs, top(0.005)]).size).toBe(0);
  });

  it("tells how far each vertex goes with the top, keeps the boxes, and does it once for a file's geometry", () => {
    const legs = trousers();
    const twin = legs.clone("twin", null)!;
    // As skinned (`model-bounds.ts`), wider than its points.
    for (const m of [legs, twin]) m.buildBoundingInfo(new Vector3(-1, 0, -1), new Vector3(1, 2, 1));
    const box = legs.getBoundingInfo().maximum.asArray();
    const shares = tuckUnderTop([legs, top(0.005)]).get(legs)!;
    expect(shares[vertexAt(legs, [0, 1.04, LEGS])]).toBe(1);
    expect(shares[vertexAt(legs, [0, 0.7, LEGS])]).toBe(0);
    expect(legs.getBoundingInfo().maximum.asArray()).toEqual(box);
    expect(twin.getBoundingInfo().maximum.asArray()).toEqual(box);
    const points = Array.from(legs.getVerticesData(VertexBuffer.PositionKind)!);
    twin.metadata = legs.metadata as object;
    expect(tuckUnderTop([twin, top(0.002)]).size).toBe(0);
    expect(Array.from(legs.getVerticesData(VertexBuffer.PositionKind)!)).toEqual(points);
  });
});

describe("the skin under them both", () => {
  /** What is gone of a skin of a radius of 9 cm under trousers that end at `ends`, the top's hem at 1 m. */
  const gone = (ends: number, withTop = true): [number, number] | null => {
    const skin = tube(bones, "skin", { from: 0.3, to: 1.3, radius: 0.09 });
    const legs = tube(bones, "legs", { from: ends, to: 1.1, radius: LEGS });
    const before = drawnOf(skin);
    hideSkinUnderTucked(withTop ? [skin, legs, top(0.01)] : [skin, legs]);
    const left = goneOf(skin, before);
    return left.length > 0 ? spanOf(left) : null;
  };

  it("is gone from 8.5 cm under the hem to the top of the trousers", () => {
    const [low, high] = gone(0.6)!;
    expect(low).toBeCloseTo(0.92, 5);
    expect(high).toBeCloseTo(1.1, 1);
  });

  it("stays to 3.5 cm over where the trousers end, and where there is no top", () => {
    expect(gone(0.95)![0]).toBeCloseTo(0.99, 5);
    expect(gone(0.6, false)).toBeNull();
  });
});

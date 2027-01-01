import { describe, expect, it } from "vitest";
import { uncoveredTriangles } from "../src/renderer/garment-cover";
import { type BodySurface, type GarmentGeometry, fitGarment } from "../src/renderer/garment-fit";

/* How a garment's lent weights are evened out at its back, where the cloth beside the armpit tore (ADR-0132 E8s). */

type P = readonly [number, number, number];
const flat = (points: readonly P[]): Float32Array => Float32Array.from(points.flat());
/** Two bones, the arm's and the chest's, where the garment's file and the figure both have them. */
const BIND: readonly P[] = [[0, 1, 0], [0.1, 1, 0]];
const NAMES = ["J_Bip_L_UpperArm", "J_Bip_C_Chest"];

/** The share of the arm in each point of a row 5 cm apart and `off` from the back, or from the chest (`front`), over skin which has `skin` of it there. */
const armAt = (skin: readonly number[], { off = 0.01, weights = true, joints = true, front = false } = {}): number[] => {
  const out = front ? -1 : 1;
  const columns = skin.map((_, i) => i * 0.05);
  const strip = (z: number): P[] => columns.map((x): P => [x, 1, z]);
  const of = (share: (i: number) => number): Float32Array => Float32Array.from(columns.flatMap((_, i) => [share(i), 1 - share(i), 0, 0]));
  const bones = Float32Array.from(columns.flatMap(() => [0, 1, 0, 0]));
  const points = strip(off * out);
  const jacket: GarmentGeometry = {
    positions: flat(points),
    normals: flat(points.map(() => [0, 0, out])),
    uvs: new Float32Array(points.length * 2),
    indices: Uint32Array.from(columns.slice(1).flatMap((_, i) => [i, i + 1, i + 1])),
    joints: bones,
    weights: of(() => 0),
    bones: NAMES,
    bind: BIND,
    parents: [-1, -1],
  };
  const body: BodySurface = { positions: flat(strip(0)), normals: flat(points.map(() => [0, 0, out])), ...(joints && { joints: bones }), ...(weights && { weights: of((i) => skin[i]!) }) };
  const fitted = fitGarment(jacket, { names: NAMES, bind: BIND }, body);
  // A point may keep the two bones in either place.
  return columns.map((_, i) => [0, 1, 2, 3].reduce((sum, k) => sum + (fitted.joints[i * 4 + k] === 0 ? fitted.weights[i * 4 + k]! : 0), 0));
};

describe("the weights a garment takes from the skin of the back", () => {
  it("are evened out three times where the arm's meet the chest's, and only there", () => {
    // Half of its own, half of its neighbours' mean: 3/4, 11/16, 43/64 (two rounds 0.6875, nine 0.6667).
    const at = armAt([1, 1, 0, 0]);
    expect(at[1]).toBeCloseTo(0.6719, 3);
    expect(at[2]).toBeCloseTo(1 - 0.6719, 3);
    expect([at[0], at[3]]).toEqual([1, 0]);
  });

  it("stay the skin's where neighbours have up to 0.4 of them on other bones", () => {
    const near = armAt([0.7, 0.7, 0.32, 0.32]);
    expect(near[1]).toBeCloseTo(0.7, 5);
    expect(armAt([0.7, 0.7, 0.28, 0.28])[1]).toBeLessThan(0.62);
  });

  it("stay as they come where the cloth has only a share of the skin's", () => {
    // 4 cm off it follows the skin in part: a fold that hangs is not evened out.
    const at = armAt([1, 1, 0, 0], { off: 0.04 });
    expect(at[1]).toBeCloseTo(at[0]!, 5);
  });

  it("stay the skin's in front, where evened out they let it show beside the armpit", () => {
    expect(armAt([1, 1, 0, 0], { front: true })).toEqual([1, 1, 0, 0]);
  });

  it("stay the garment's own on a body whose file tells no bones", () => {
    expect(armAt([1, 1], { joints: false })).toEqual([0, 0]);
  });
});

describe("the triangles of the clothes left drawn under a garment", () => {
  it("are those with any one corner that may not be hidden", () => {
    const but = (seen: number): number[] => uncoveredTriangles([0, 1, 2], (v) => v !== seen);
    expect([0, 1, 2].map(but)).toEqual([[0, 1, 2], [0, 1, 2], [0, 1, 2]]);
    expect(but(3)).toEqual([]);
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";
import { type Mesh, type Scene, type Skeleton, Vector3, VertexBuffer } from "../src/babylon";
import { hideSkinOfBack, hideSkinOfLegs, hideSkinUnder } from "../src/renderer/skin-under";
import { type On, clothBones, clothMesh, clothScene, drawnOf, goneOf, sheet, spanOf, tube } from "./cloth-figure";

/* The skin a top covers, at the shoulders and on the back, is not drawn (G-2110); a joint is at 1.3 m, 15 cm off the middle. */

let [scene, bones] = [null, null] as unknown as [Scene, Skeleton];
beforeEach(() => {
  scene = clothScene();
  bones = clothBones(scene);
  return () => scene.getEngine().dispose();
});
const JOINTS = [new Vector3(-0.15, 1.3, 0), new Vector3(0.15, 1.3, 0)];
const skinSheet = (): Mesh => sheet(bones, "skin", 0, [-0.5, 0.5, 0.9, 1.7]);
/** The corners of what is gone of the skin under the cloth. */
const goneUnder = (...cloth: Mesh[]): Vector3[] => {
  const skin = skinSheet();
  const before = drawnOf(skin);
  hideSkinUnder([skin, ...cloth]);
  return goneOf(skin, before).flat();
};
const farthest = (points: readonly Vector3[]): number => Math.max(...points.map((p) => Math.min(...JOINTS.map((j) => Vector3.Distance(j, p)))));

describe("the skin of the shoulders under the top", () => {
  it("is gone to 20 cm from the joints, but for 7 cm to either side of the middle", () => {
    const gone = goneUnder(sheet(bones, "torso", 0.03, [-0.6, 0.6, 0.8, 1.8]));
    expect(farthest(gone)).toBeGreaterThan(0.19);
    expect(farthest(gone)).toBeLessThan(0.2001);
    const inward = Math.min(...gone.map((p) => Math.abs(p.x)));
    expect(inward).toBeGreaterThan(0.07);
    expect(inward).toBeLessThan(0.0801);
  });

  it.each([
    ["is covered by a wide sleeve too", 0.3, true],
    ["is covered by cloth up to 12 mm under it", -0.011, true],
    ["stays over cloth deeper under it", -0.013, false],
  ])("%s", (_, off, covered) => {
    expect(goneUnder(sheet(bones, "torso", off, [-0.6, 0.6, 0.8, 1.8])).length > 0).toBe(covered);
  });

  it("stays to 5 cm inside a sleeve's mouth", () => {
    // The sleeve ends at 32 cm, 17 cm out from the joint.
    const out = Math.max(...goneUnder(sheet(bones, "torso", 0.03, [-0.6, 0.32, 0.8, 1.8])).filter((p) => Math.abs(p.y - 1.3) < 0.005).map((p) => p.x));
    expect(out).toBeGreaterThan(0.255);
    expect(out).toBeLessThan(0.275);
  });

  it("looks at the cloth 45 cm round the joints", () => {
    /** One great triangle over the right shoulder, its first corner so far over the joint. */
    const flap = (up: number): Mesh => clothMesh(bones, "torso", [[0.15, 1.3 + up, 0.03], [-0.9, 0.7, 0.03], [1.2, 0.7, 0.03]], [0, 1, 2], () => [0, 0, 1], () => ({ J_Bip_C_Hips: 1 }));
    expect(goneUnder(flap(0.44)).length).toBeGreaterThan(0);
    expect(goneUnder(flap(0.46))).toEqual([]);
  });
});

describe("the skin of the back under the top", () => {
  /** What is gone of a skin round the body under a top `off` it, from 1 m up; a `limb`'s share of the skin's weight. */
  const gone = (off: number, limb = 0): [number, number] | null => {
    const skin = tube(bones, "skin", { from: 0.6, to: 1.3, radius: 0.1, on: () => ({ J_Bip_C_Hips: 1 - limb, J_Bip_L_UpperLeg: limb }) });
    const before = drawnOf(skin);
    hideSkinOfBack([skin, tube(bones, "torso", { from: 0.995, to: 1.4, radius: 0.1 + off })]);
    const left = goneOf(skin, before);
    return left.length > 0 ? spanOf(left) : null;
  };

  it("is gone where cloth lies within 4 cm on it, on from 3.5 cm off the bare", () => {
    // Bare to 0.99 m: 1.02 is 3 cm off it, 1.03 is 4 cm.
    const [low, high] = gone(0.039)!;
    expect(low).toBeCloseTo(1.03, 5);
    expect(high).toBeCloseTo(1.3, 5);
    expect(gone(0.042)).toBeNull();
  });

  it("stays on a limb: with a fifth of its weight there", () => {
    expect(gone(0.01, 0.19)).not.toBeNull();
    expect(gone(0.01, 0.21)).toBeNull();
  });
});

describe("the skin of the legs in trousers (G-2238)", () => {
  /** The knee is at 0.5 m, 5 cm either way on both bones; under it the calf's has `calf` of the skin, and over 0.8 m, where the back's begins, `hips` has `share` of it. */
  const leg = ({ calf = 1, share = 0, hips = "J_Bip_C_Hips" as "J_Bip_C_Hips" | "J_Bip_L_UpperLeg" } = {}) => ([, y]: readonly [number, number, number]): On => {
    if (y > 0.805) return { [hips]: share, J_Bip_C_Head: 1 - share };
    if (y > 0.555) return { J_Bip_L_UpperLeg: 1 };
    return y > 0.445 ? { J_Bip_L_UpperLeg: 0.5, J_Bip_L_LowerLeg: 0.5 } : { J_Bip_L_UpperLeg: 1 - calf, J_Bip_L_LowerLeg: calf };
  };
  /** What is gone of a leg from 10 cm to 1 m under trousers `off` it, from `hem` up. */
  const gone = ({ off = 0.03, hem = 0.198, on = leg() as (p: readonly [number, number, number]) => On } = {}): [number, number] | null => {
    const skin = tube(bones, "skin", { from: 0.1, to: 1, radius: 0.1, on });
    const before = drawnOf(skin);
    hideSkinOfLegs([skin, tube(bones, "legs", { from: hem, to: 1.1, radius: 0.1 + off })]);
    const left = goneOf(skin, before);
    return left.length > 0 ? spanOf(left) : null;
  };

  it("is gone from 3.5 cm inside the leg's end up to the back", () => {
    // Bare to 0.19 m: 0.22 is 3 cm off it, 0.23 is 4 cm.
    const [low, high] = gone()!;
    expect(low).toBeCloseTo(0.23, 5);
    expect(high).toBeCloseTo(0.8, 5);
  });

  it("is gone under trousers up to 18 cm wide of it", () => {
    expect(gone({ off: 0.179 })).not.toBeNull();
    expect(gone({ off: 0.181 })).toBeNull();
  });

  it.each(["J_Bip_C_Hips", "J_Bip_L_UpperLeg"] as const)("goes from a fifth of its weight on %s on", (hips) => {
    expect(gone({ on: leg({ hips, share: 0.19 }) })![1]).toBeCloseTo(0.8, 5);
    expect(gone({ on: leg({ hips, share: 0.21 }) })![1]).toBeCloseTo(1, 5);
  });

  it("stays all of it where the knees are bare: in shorts and a skirt", () => {
    // The knee's lowest points are at 0.45 m.
    expect(gone({ hem: 0.448 })).not.toBeNull();
    expect(gone({ hem: 0.458 })).toBeNull();
    // It is a knee's down to where the thigh has a fifth of the weight.
    expect(gone({ hem: 0.448, on: leg({ calf: 0.81 }) })).not.toBeNull();
    expect(gone({ hem: 0.448, on: leg({ calf: 0.79 }) })).toBeNull();
  });

  /** Whether the skin of the leg at `y` is gone under trousers with a gap in them from 0.65 m to `to`; there `own` of the skin's weight is the thigh's, the rest the head's; `cut`: no two of its triangles share a corner. */
  const goneAt = (y: number, to: number, own = 1, cut = false): boolean => {
    const on = (p: readonly [number, number, number]): On => (p[1] > 0.655 && p[1] < 0.745 ? { J_Bip_L_UpperLeg: own, J_Bip_C_Head: 1 - own } : leg()(p));
    const joined = tube(bones, "skin", { from: 0.1, to: 1, radius: 0.1, on });
    const [at, ix] = [joined.getVerticesData(VertexBuffer.PositionKind)!, joined.getIndices()!];
    const skin = cut ? clothMesh(bones, "skin", [...ix].map((v) => [at[v * 3]!, at[v * 3 + 1]!, at[v * 3 + 2]!] as const), [...ix.keys()], ([x, , z]) => [x * 10, 0, z * 10], on) : joined;
    const before = drawnOf(skin);
    hideSkinOfLegs([skin, tube(bones, "legs", { from: 0.198, to: 0.652, radius: 0.13 }), tube(bones, "legs", { from: to, to: 1.1, radius: 0.13 })]);
    return goneOf(skin, before).flat().some((p) => Math.abs(p.y - y) < 0.006);
  };

  it("goes between the thighs too, where a line along its normal meets no trousers: what is bare there is bare nowhere else", () => {
    expect([0.62, 0.7, 0.77].map((y) => goneAt(y, 0.748))).toEqual([true, true, true]);
    // Bare from there up to the back it is seen.
    for (const cut of [false, true]) expect([0.55, 0.7, 0.77].map((y) => goneAt(y, 1.05, 1, cut)), `cut ${cut}`).toEqual([true, false, false]);
  });

  it("... and all of its weight is the thighs' and the hips'", () => {
    expect([0.995, 0.985].map((own) => goneAt(0.7, 0.748, own))).toEqual([true, false]);
  });

  it("is looked for once in a file, not again for every figure in it", () => {
    const skin = tube(bones, "skin", { from: 0.1, to: 1, radius: 0.1, on: leg() });
    const figure = [skin, tube(bones, "legs", { from: 0.198, to: 1.1, radius: 0.13 })];
    hideSkinOfLegs(figure);
    const read = vi.spyOn(skin, "getVerticesData");
    hideSkinOfLegs(figure);
    expect(read).not.toHaveBeenCalled();
  });

  it("stays where a file has no knees to tell by", () => {
    expect(gone({ on: () => ({ J_Bip_L_UpperLeg: 1 }) })).toBeNull();
  });
});

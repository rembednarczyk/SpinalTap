import { beforeEach, describe, expect, it } from "vitest";
import { type Mesh, type Scene, type Skeleton, Vector3 } from "../src/babylon";
import { hideSkinOfBack, hideSkinUnder } from "../src/renderer/skin-under";
import { clothBones, clothMesh, clothScene, drawnOf, goneOf, sheet, spanOf, tube } from "./cloth-figure";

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

  it("is covered by a wide sleeve too, and by cloth up to 12 mm under it", () => {
    expect(goneUnder(sheet(bones, "torso", 0.3, [-0.6, 0.6, 0.8, 1.8])).length).toBeGreaterThan(0);
    expect(goneUnder(sheet(bones, "torso", -0.011, [-0.6, 0.6, 0.8, 1.8])).length).toBeGreaterThan(0);
    expect(goneUnder(sheet(bones, "torso", -0.013, [-0.6, 0.6, 0.8, 1.8]))).toEqual([]);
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

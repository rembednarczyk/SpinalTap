import { beforeEach, describe, expect, it } from "vitest";
import { Bone, Matrix, type Mesh, type Scene, type Skeleton, type Vector3, VertexBuffer } from "../src/babylon";
import { plainWeights } from "../src/npr/cloth-dent";
import { DentRows, Skin, clothSkeletons, foreThick, garmentRoom, hasDents, middleOf, offCollar, readClothRoom, skinOf, topOf, wornOf } from "../src/renderer/cloth-room";
import { SkirtCloth } from "../src/renderer/skirt-cloth";
import { type On, clothBones, clothMesh, clothScene, tube, vertexAt, weightsAt } from "./cloth-figure";

/* How far clothes may give way under an arm, read from the body under them (G-2110): each metre of it counts 10 over the 2 that mark a cloth. */

let [scene, bones] = [null, null] as unknown as [Scene, Skeleton];
beforeEach(() => {
  scene = clothScene();
  bones = clothBones(scene);
  return () => scene.getEngine().dispose();
});
const skinTube = (radius = 0.1): Mesh => tube(bones, "skin", { from: 0.6, to: 1.3, radius });
const sum = (mesh: Mesh, y: number): number => weightsAt(mesh, vertexAt(mesh, [0, y, 1])).reduce((a, b) => a + b, 0);
/** The room (m) written into cloth so far off the skin. */
const roomOf = (part: "torso" | "legs", off: number, on: On = { J_Bip_C_Hips: 1 }, tucked = 0): number => {
  const cloth = tube(bones, part, { from: 0.8, to: 1.1, radius: 0.1 + off, on: () => on });
  readClothRoom([cloth], skinOf([skinTube()]), new Map([[cloth, new Float32Array(cloth.getTotalVertices()).fill(tucked)]]));
  return (sum(cloth, 0.95) - 2) / 10;
};

describe("the room of the clothes", () => {
  it("is what there is to the skin but for 5 mm, 12 mm for what the legs step out into, and no more than 7 cm", () => {
    expect(roomOf("torso", 0.03)).toBeCloseTo(0.025, 3);
    expect(roomOf("legs", 0.03)).toBeCloseTo(0.018, 3);
    expect(roomOf("torso", 0.074)).toBeCloseTo(0.069, 3);
    expect(roomOf("torso", 0.09)).toBeCloseTo(0.07, 5);
    // What is tucked under the top may go right to the skin.
    expect(roomOf("legs", 0.03, undefined, 1)).toBeCloseTo(0.03, 3);
  });

  it("is none on a sleeve, a third of it on the arm, and little on a trouser leg, more than half of it on the leg", () => {
    expect(roomOf("torso", 0.03, { J_Bip_C_Hips: 0.71, J_Bip_L_UpperArm: 0.29 })).toBeCloseTo(0.025, 3);
    expect(roomOf("torso", 0.03, { J_Bip_C_Hips: 0.69, J_Bip_L_UpperArm: 0.31 })).toBeCloseTo(0, 6);
    expect(roomOf("legs", 0.06, { J_Bip_C_Hips: 0.51, J_Bip_L_UpperLeg: 0.49 })).toBeCloseTo(0.048, 3);
    expect(roomOf("legs", 0.06, { J_Bip_C_Hips: 0.49, J_Bip_L_UpperLeg: 0.51 })).toBeCloseTo(0.025, 5);
  });

  it("leaves the bones' shares as they were, is written once for a file's geometry, and not on its skin", () => {
    const cloth = tube(bones, "torso", { from: 0.8, to: 1.1, radius: 0.13, on: () => ({ J_Bip_C_Hips: 0.75, J_Bip_C_Head: 0.25 }) });
    const [skin, before] = [skinTube(), cloth.getVerticesData(VertexBuffer.MatricesWeightsKind)!];
    const own = Array.from(skin.getVerticesData(VertexBuffer.MatricesWeightsKind)!);
    for (let i = 0; i < 2; i++) readClothRoom([cloth, skin], skinOf([skin]), new Map());
    const now = cloth.getVerticesData(VertexBuffer.MatricesWeightsKind)!;
    expect(now[0]! + now[1]!).toBeCloseTo(2.25, 2);
    plainWeights(now).forEach((w, i) => expect(w).toBeCloseTo(before[i]!, 5));
    expect(Array.from(skin.getVerticesData(VertexBuffer.MatricesWeightsKind)!)).toEqual(own);
    // A mesh without the mark is left as it is.
    expect(Array.from(plainWeights([0.6, 0.3, 0, 0, 1, 0.45, 0, 0]))).toEqual(Array.from(Float32Array.from([0.6, 0.3, 0, 0, 1, 0.45, 0, 0])));
  });

  it("is none 4 mm inside the skin; further in, only when it is told so", () => {
    const skin = skinOf([skinTube()]);
    expect(skin.roomAt(0, 0.95, 0.096, [0, 0])).toBe(0);
    expect(skin.roomAt(0, 0.95, 0.094, [0, 0])).toBeCloseTo(0.07, 5);
    expect(skin.roomAt(0, 0.95, 0.094, [0, 0], true)).toBe(0);
    // Over the skin's end there is nothing to meet: as far as the middle of the body.
    expect(skin.roomAt(0, 1.35, 0.05, [0, 0])).toBeCloseTo(0.045, 5);
  });
});

describe("a collar stands", () => {
  const neck = { x: 0, y: 1.3, z: 0.02 };

  it("is none round the neck and all there is from 15 cm of its axis or 10 cm under its joint", () => {
    for (const [x, y, z] of [[0, 1.3, 0.085], [0.11, 1.34, 0.02], [0, 1.24, -0.09]] as const) expect(offCollar(neck, x, y, z)).toBe(0);
    for (const [x, y, z] of [[0.15, 1.3, 0.02], [0, 1.2, 0.085], [0, 1, 0.1]] as const) expect(offCollar(neck, x, y, z)).toBe(1);
    expect(offCollar(neck, 0.1325, 1.3, 0.02)).toBeCloseTo(0.5, 5);
    expect(offCollar(neck, 0, 1.215, 0.02)).toBeCloseTo(0.5, 5);
    expect(offCollar(undefined, 0, 1.3, 0)).toBe(1);
  });

  it("aiming, no forearm presses it into the nape: its points have no room, the chest's under it have", () => {
    new Bone("J_Bip_C_Neck", bones, null, Matrix.Translation(0, 1.1, 0));
    const cloth = tube(bones, "torso", { from: 0.8, to: 1.14, radius: 0.1 });
    readClothRoom([cloth], skinOf([skinTube(0.06)]), new Map());
    expect(sum(cloth, 1.12)).toBeCloseTo(2, 4);
    expect(sum(cloth, 0.95)).toBeCloseTo(2.35, 3);
    // A shoulder beside it, as high, gives way.
    const wide = tube(bones, "torso", { from: 0.8, to: 1.14, radius: 0.2 });
    readClothRoom([wide], skinOf([skinTube(0.16)]), new Map());
    expect(weightsAt(wide, vertexAt(wide, [1, 1.12, 0])).reduce((a, b) => a + b, 0)).toBeCloseTo(2.35, 3);
  });
});

describe("the room of a jacket put on over the clothes (G-2098)", () => {
  const kinds = [VertexBuffer.PositionKind, VertexBuffer.MatricesIndicesKind, VertexBuffer.MatricesWeightsKind] as const;
  const roomOver = (off: number, on: On = { J_Bip_C_Hips: 1 }): number => {
    const jacket = tube(bones, "torso", { from: 0.8, to: 1.1, radius: 0.1 + off, on: () => on });
    const [at, joints, weights] = kinds.map((k) => jacket.getVerticesData(k)!) as unknown as [ArrayLike<number>, ArrayLike<number>, ArrayLike<number>];
    const giving = garmentRoom({ at, bones: joints, weights, triangles: jacket.getIndices()! }, bones, skinOf([skinTube()]), new Skin());
    const v = vertexAt(jacket, [0, 0.95, 1]);
    return (giving.slice(v * 4, v * 4 + 4).reduce((a, b) => a + b, 0) - 2) / 10;
  };
  it("is what there is to the skin but for 16 mm: the clothes under it have to go in as well", () => {
    expect(roomOver(0.03)).toBeCloseTo(0.014, 3);
    expect(roomOver(0.06)).toBeCloseTo(0.044, 3);
    expect(roomOver(0.015)).toBe(0);
  });
  it("leaves what is worn under it 6 mm, and a figure's hair is none of that, nor what is another figure's (ADR-0132 E8s)", () => {
    const jacket = tube(bones, "torso", { from: 0.8, to: 1.1, radius: 0.16 });
    const [at, joints, weights] = kinds.map((k) => jacket.getVerticesData(k)!) as unknown as [ArrayLike<number>, ArrayLike<number>, ArrayLike<number>];
    const over = (under: Skin): number => {
      const giving = garmentRoom({ at, bones: joints, weights, triangles: jacket.getIndices()! }, bones, skinOf([skinTube()]), under);
      const v = vertexAt(jacket, [0, 0.95, 1]);
      return (giving.slice(v * 4, v * 4 + 4).reduce((a, b) => a + b, 0) - 2) / 10;
    };
    const belt = tube(bones, "legs", { from: 0.8, to: 1.1, radius: 0.14 });
    expect(over(wornOf([belt], bones))).toBeCloseTo(0.014, 3);
    expect(over(wornOf([tube(clothBones(scene), "legs", { from: 0.8, to: 1.1, radius: 0.14 })], bones))).toBeCloseTo(0.044, 3);
    belt.metadata = { toonSource: { source: { part: "hair" } } };
    expect(over(wornOf([belt], bones))).toBeCloseTo(0.044, 3);
  });
  it("is as much on the hem, which goes by the legs, and none on its sleeves", () => {
    expect(roomOver(0.06, { J_Bip_C_Hips: 0.1, J_Bip_L_UpperLeg: 0.9 })).toBeCloseTo(0.044, 3);
    expect(roomOver(0.06, { J_Bip_C_Hips: 0.6, J_Bip_L_UpperArm: 0.4 })).toBeCloseTo(0, 6);
  });
  it("is asked for only on a skeleton with the arms after its bones", () => {
    expect(hasDents(bones)).toBe(false);
    new DentRows([bones], [0, 0]);
    expect(hasDents(bones)).toBe(true);
  });
});

describe("how thick a forearm is with its sleeve", () => {
  /** A forearm of rings of these radii, so much of its weight on the forearm's bone. */
  const thick = (radii: readonly number[], own = 1, worn = false, marked = 1): number => {
    const points = radii.flatMap((r, i) => Array.from({ length: 12 }, (_, k): [number, number, number] => [-0.42 - (0.2 * i) / radii.length, 1.3 + r * Math.sin((k * Math.PI) / 6), r * Math.cos((k * Math.PI) / 6)]));
    return foreThick([clothMesh(bones, "torso", points, points.map((_, i) => i), () => [0, 0, 1], () => ({ J_Bip_L_LowerArm: own * marked, J_Bip_C_Hips: (1 - own) * marked }))], worn);
  };
  it("is up to 6.5 cm in a jacket's, whose cuff stands off the hand, the room in its weights or not", () => {
    expect(thick([0.06], 1, true)).toBeCloseTo(0.06, 4);
    expect(thick([0.064], 1, true, 2)).toBeCloseTo(0.064, 4);
    expect(thick([0.068], 1, true)).toBe(0.065);
    // Half of its weight on the forearm is an elbow's.
    expect(thick([0.06], 0.5, true, 2)).toBe(0.03);
  });
  it("is most of it, 3 cm at least and 5.5 at most", () => {
    expect(thick([0.04])).toBeCloseTo(0.04, 4);
    expect(thick([0.01])).toBe(0.03);
    expect(thick([0.054])).toBeCloseTo(0.054, 4);
    expect(thick([0.057])).toBe(0.055);
    const mostly = (wide: number): number => thick(Array.from({ length: 20 }, (_, i) => (i < wide ? 0.05 : 0.035)));
    expect(mostly(3)).toBeCloseTo(0.035, 4);
    expect(mostly(5)).toBeCloseTo(0.05, 4);
    // Six tenths of a point's weight make it the forearm's.
    expect(thick([0.04], 0.59)).toBe(0.03);
    expect(thick([0.04], 0.61)).toBeCloseTo(0.04, 4);
  });
});

describe("what the clothes' skeletons carry of the arms", () => {
  it("is two rows after the bones, once a skeleton: the arms' points, how thick, the body's middle, how far, and how far into a kick and how high the hips", () => {
    const cloth = tube(bones, "torso", { from: 0.8, to: 1.1, radius: 0.13 });
    const skeletons = clothSkeletons([cloth, tube(bones, "legs", { from: 0.6, to: 0.9, radius: 0.12 }), skinTube()]);
    expect(skeletons).toEqual([bones]);
    const many = bones.bones.length;
    new DentRows(skeletons, [0.01, 0.02]);
    const rows = new DentRows(skeletons, [0.01, 0.02]);
    expect(bones.bones.slice(many).map((b) => b.name)).toEqual(["dent-left", "dent-right"]);
    const arm = (n: number) => ({ points: Float32Array.from([1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => v * n)), fore: 0.5 * n, hand: 0.25 * n });
    rows.set([arm(1), arm(2)], 0.75, 0.125);
    expect(bones.bones.slice(many).map((b) => Array.from(b.getLocalMatrix().m, (v) => Number(v.toFixed(4))))).toEqual([
      [1, 2, 3, 0.5, 4, 5, 6, 0.25, 7, 8, 9, 0.01, 0, 0, 0, 0.75],
      [2, 4, 6, 1, 8, 10, 12, 0.5, 14, 16, 18, 0.02, 0.9, 0, 0, 0.125],
    ]);
    rows.set([arm(1), arm(2)], 0.75, 0.125, 0.5);
    expect(bones.bones.slice(many).map((b) => Array.from(b.getLocalMatrix().m.slice(12), (v) => Number(v.toFixed(4))))).toEqual([[0.5, 0, 0, 0.75], [0.9, 0, 0, 0.125]]);
  });

  it("goes in to the middle of the body level with the hips", () => {
    expect(middleOf(bones).map((v) => Math.abs(v))).toEqual([0, 0]);
    bones.bones[0]!.setBindMatrix(Matrix.Translation(0.01, 0.9, 0.02));
    expect(middleOf(bones)).toEqual([expect.closeTo(0.01, 6), expect.closeTo(0.02, 6)]);
  });
});

describe("the room of a long skirt over it", () => {
  const HIPS = 0.9;
  /** The room (m) of a skirt of a radius of 20 cm at a height, ahead or behind; the top is 4 cm under it from 80 cm up. */
  const room = (y: number, ahead: boolean, { size = 1, top = 0.16, waist = 1 } = {}): number => {
    const skirt = tube(bones, "legs", { from: 0.5 / size, to: waist / size, row: 0.01 / size, columns: 4, radius: 0.2 / size });
    skirt.skeleton = null;
    const tops = tube(bones, "torso", { from: 0.8, to: 1.1, radius: top });
    new SkirtCloth(scene, skirt, { skin: skinOf([skinTube()]), top: topOf([tops], []), middle: [0, 0], size, hips: HIPS, toModel: (p, out) => out.copyFrom(p) });
    const w = weightsAt(skirt, vertexAt(skirt, [0, y / size, ahead ? 1 : -1]));
    expect(w.slice(1)).toEqual([0, 0, 0]);
    return ((w[0]! - 2) / 10) * size;
  };

  it("is all of 7 cm at the hips, less the further the thighs come out under them", () => {
    expect(room(0.9, true)).toBeCloseTo(0.07, 4);
    // 10 cm under the hips a thigh comes 5 cm out, 15 cm under them 7.5.
    expect(room(0.8, true)).toBeCloseTo(0.045, 3);
    expect(room(0.75, true)).toBeCloseTo(0.02, 3);
    expect(room(0.65, true)).toBe(0);
  });

  it("ends behind where the top hangs on under it, looked for 6 cm up and down", () => {
    // 5 cm under the top's end; the skirt is 0.13 narrower for each metre up.
    expect(room(0.75, false, { top: 0.19 })).toBeCloseTo(0, 3);
    expect(room(0.83, false)).toBeCloseTo(0.2 - 0.13 * 0.06 - 0.16 - 0.005, 3);
    // 7 cm under it the top is not met, only the thighs; in front the two go in together.
    expect(room(0.73, false, { top: 0.19 })).toBeCloseTo(0.01, 3);
    expect(room(0.83, true)).toBeCloseTo(0.06, 3);
    // Over the skirt's waist the top is free.
    expect(room(0.75, false, { top: 0.19, waist: 0.79 })).toBeCloseTo(0.02, 3);
  });

  it("is in the skirt's own metres", () => {
    expect(room(0.8, true, { size: 0.5 })).toBeCloseTo(0.045, 3);
  });

  it("has a skeleton of its own, gone with the skirt", () => {
    const skirt = tube(bones, "legs", { from: 0.5, to: 1, columns: 4, radius: 0.2 });
    const cloth = new SkirtCloth(scene, skirt, { skin: new Skin(), top: new Skin(), middle: [0, 0], size: 1, hips: HIPS, toModel: (p: Vector3, out: Vector3) => out.copyFrom(p) });
    const own = skirt.skeleton!;
    expect(own.bones.map((b) => b.name)).toEqual(["skirt", "dent-left", "dent-right"]);
    expect(skirt.numBoneInfluencers).toBe(4);
    const arm = { points: new Float32Array(9), fore: 0.05, hand: 0.04 };
    cloth.set([arm, arm], 0.5, 1);
    expect([own.bones[1]!.getLocalMatrix().m[15], own.bones[2]!.getLocalMatrix().m[15]]).toEqual([0.5, 1]);
    expect(scene.skeletons).toContain(own);
    skirt.dispose();
    expect(scene.skeletons).not.toContain(own);
  });
});

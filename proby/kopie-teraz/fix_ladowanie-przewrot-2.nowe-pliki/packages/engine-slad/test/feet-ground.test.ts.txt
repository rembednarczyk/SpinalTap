import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { describe, expect, it } from "vitest";
import { Bone, Matrix, Scene, Skeleton, Vector3, VertexData } from "../src/babylon";
import { footUnder, levelToes } from "../src/renderer/clips/ground";
import { legLengths, readSoles } from "../src/renderer/soles";
import { startSwing } from "../src/renderer/characters";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { sampleBody } from "../src/renderer/clips/body-sample";
import { layFight } from "../src/renderer/clips/fist-clips";
import { layPose } from "../src/renderer/clips/pose-lay";
import { onToes, putOnToes, toesUp } from "../src/renderer/toes-up";
import { DT, ankles, at, figure, shoes, toes } from "./stance-rig";

/* The feet over the ground (G-2061), limit by limit: how far a boot turns at the ankle, what stands on the ground of it. */

/** How far the shoe of the rig reaches ahead of the ankle and behind it (m). */
const [TOE, HEEL] = [0.2, 0.07];
/** A figure with both legs in one plane, their shins turned `lean` (radians, the toes up negative) and to a side `aside`, `over` the ground with the foot flat. */
const onShins = (lean: number, over: number, aside = 0) => {
  const { rig } = figure("man", 0, "nothing", 0.1);
  rig.body.rotationQuaternion = null;
  rig.body.rotation.setAll(0);
  rig.body.position.setAll(0);
  for (const n of [rig.legL, rig.legR, rig.kneeL, rig.kneeR]) {
    n.rotationQuaternion = null;
    n.rotation.setAll(0);
  }
  for (const leg of [rig.legL, rig.legR]) leg.rotation.set(lean, 0, aside);
  rig.body.position.y += footUnder(rig) + over;
  return rig;
};
/** The shoe's toe and heel over the ground, turned at the ankle as `levelToes` has it. */
const shoe = (rig: ReturnType<typeof onShins>): [number, number] => {
  const { shin, ankle } = legLengths(rig);
  const point = (z: number): number => at(rig, rig.kneeL, Vector3.TransformCoordinates(new Vector3(0, -ankle, z), Matrix.RotationX(toesUp(rig)[0])).add(new Vector3(0, -shin, 0))).y;
  return [point(TOE), point(-HEEL)];
};

describe("a boot over the ground", () => {
  it.each([[-0.5, 0], [0.5, 0], [-0.2, 0], [0.2, 0]])("on it lies flat whichever way the shin leans (%s rad)", (lean, over) => {
    const rig = onShins(lean, over);
    levelToes(rig, 1);
    for (const y of shoe(rig)) expect(Math.abs(y)).toBeLessThan(0.002);
  });

  it.each([0.02, 0.03])("%s m up the heel or the toes hang down to it, no further", (over) => {
    // Lifted ahead the toes are up, the heel down; behind the other way.
    const ahead = onShins(-0.8, over);
    levelToes(ahead, 1);
    expect(shoe(ahead)[1]).toBeLessThan(0.008);
    expect(shoe(ahead)[1]).toBeGreaterThan(-0.004);
    expect(shoe(ahead)[0]).toBeGreaterThan(over);
    const behind = onShins(0.8, over);
    levelToes(behind, 1);
    expect(shoe(behind)[0]).toBeLessThan(0.008);
    expect(shoe(behind)[0]).toBeGreaterThan(-0.004);
    expect(shoe(behind)[1]).toBeGreaterThan(over);
  });

  it("high up it stays as stiff on the shin as it is", () => {
    const rig = onShins(-0.3, 0.3);
    levelToes(rig, 1);
    expect(Math.abs(toesUp(rig)[0])).toBeLessThan(1e-6);
  });

  it("on a shin leant 30° aside the rig's own ankle is as high over the ground as upright, within 2.5 mm", () => {
    const rig = onShins(0, 0, Math.PI / 6);
    expect(Math.abs(ankles(rig)[0].y - legLengths(rig).ankle)).toBeLessThan(0.0025);
  });

  it.each([["man", "pistol"], ["man", "nothing"], ["man", "fists"], ["seki", "rifle"]] as const)("kneeling, %s with %s stands on the front foot and on the toes behind, straight on the shin", (who, held) => {
    const { rig } = figure(who, 0, held, 2, 1);
    expect(Math.abs(ankles(rig)[0].y - legLengths(rig).ankle)).toBeLessThan(0.01);
    for (const y of shoes(rig)) expect(Math.abs(y)).toBeLessThan(0.005);
    // The toes behind point down, the heel over them.
    const [tip, ankle] = [toes(rig)[1], ankles(rig)[1]];
    expect(ankle.y - tip.y).toBeGreaterThan(0.1);
    expect((Math.abs(toesUp(rig)[1]) * 180) / Math.PI).toBeLessThan(3);
  });

  it("another pose laid over the kneel takes the boot off its toes, as far as it has the legs", () => {
    const kneeler = () => figure("man", 0, "fists", 2, 1).rig;
    const frame = sampleBody(BODY_CLIPS.idleM, 0, true);
    const whole = kneeler();
    expect(onToes(whole)).toBeCloseTo(1, 2);
    layPose(whole, frame, 0.6, [0, 0], false);
    expect(onToes(whole)).toBeCloseTo(0.4, 2);
    const arms = kneeler();
    layPose(arms, frame, 0.6, [1, 1], false, { legs: false });
    expect(onToes(arms)).toBeCloseTo(1, 2);
    const fight = kneeler();
    layFight(fight, BODY_CLIPS.fightIdle, 0, 0.6, 1, 1, true);
    expect(onToes(fight)).toBeCloseTo(0.4, 2);
  });

  it("a kick from the kneel stands on the flat of the other foot", () => {
    const f = figure("man", 0, "fists", 2, 1);
    startSwing(f.rig, 1, 0.3, 0.3, { move: "kick" });
    for (let t = 0; t < 0.3; t += DT) f.frame();
    expect(onToes(f.rig)).toBeLessThan(0.1);
  });

  it("the kneel of one frame is not the next one's", () => {
    const f = figure("man", 0, "nothing", 1);
    putOnToes(f.rig, 1);
    f.frame(1.4);
    expect(onToes(f.rig)).toBe(0);
  });

  /** How much of the turn of its feet a figure keeps 0.2 s after it takes to `doing`. */
  const kept = (doing: string): number => {
    const f = figure("man", 0, "rifle", 2);
    const before = Math.max(...toesUp(f.rig).map(Math.abs));
    expect(before).toBeGreaterThan(0.1);
    f.rig.doing = [doing] as never;
    for (let t = 0; t < 0.2; t += DT) f.frame();
    return Math.max(...toesUp(f.rig).map(Math.abs)) / before;
  };

  it("waking on the chair the feet are let go over some 0.3 s", () => {
    expect(kept("wake")).toBeGreaterThan(0.2);
    expect(kept("wake")).toBeLessThan(0.42);
  });

  // Let go here, the boots of one seated were up to 10 cm in the ground: `CharacterActivities` lays them on it (ADR-0132 E7).
  it("sitting down on something they are not: they stay level with the ground", () => {
    expect(kept("sit")).toBeGreaterThan(0.5);
  });
});

describe("the boots of a file (`readSoles`)", () => {
  it("are the vertices the foot's bones move most: a trouser leg that hangs lower is not one", () => {
    const scene = new Scene(new NullEngine());
    const skeleton = new Skeleton("s", "s", scene);
    const shin = new Bone("shin", skeleton, null, Matrix.Translation(0, 0.5, 0));
    new Bone("L_Foot", skeleton, shin, Matrix.Translation(0, -0.4, 0));
    const mesh = new Mesh("m", scene);
    const data = new VertexData();
    // A sole's three corners 10 cm under the ankle; a hem 13 cm under it, 30% the foot's.
    data.positions = [0, 0, 0.1, 0.05, 0, 0, 0, 0, -0.05, 0, -0.03, 0.05, 0.05, -0.03, 0, 0, -0.03, -0.05];
    data.indices = [0, 1, 2, 3, 4, 5];
    const rows = [0.8, 0.8, 0.8, 0.3, 0.3, 0.3];
    data.matricesIndices = rows.flatMap(() => [1, 0, 0, 0]);
    data.matricesWeights = rows.flatMap((w) => [w, 1 - w, 0, 0]);
    data.applyToMesh(mesh);
    mesh.skeleton = skeleton;
    const isFoot = (name: string): boolean => name === "L_Foot";
    const lowest = (): number => Math.min(...readSoles([mesh], isFoot)![0].filter((_, i) => i % 3 === 1));
    expect(lowest()).toBeCloseTo(-0.1, 5);
    // With the hem the foot's own it is the lowest.
    mesh.setVerticesData("matricesWeights", rows.flatMap(() => [0.8, 0.2, 0, 0]));
    expect(lowest()).toBeCloseTo(-0.13, 5);
  });

  /** Two shins with a foot each; what is skinned to a foot is a sole 10 cm under it, to a shin a blade 12 cm under the foot. */
  const legs = (skinned: readonly string[]) => {
    const scene = new Scene(new NullEngine());
    const skeleton = new Skeleton("s", "s", scene);
    for (const [side, x] of [["L", 0.1], ["R", -0.1]] as const) {
      const shin = new Bone(`${side}_Shin`, skeleton, null, Matrix.Translation(x, 0.5, 0));
      new Bone(`${side}_Foot`, skeleton, shin, Matrix.Translation(0, -0.4, 0));
    }
    const mesh = new Mesh("m", scene);
    const data = new VertexData();
    data.positions = skinned.flatMap((name) => [0, 0.05, -0.05].flatMap((z) => [name.startsWith("L") ? 0.1 : -0.1, name.endsWith("Foot") ? 0 : -0.02, z]));
    data.indices = skinned.flatMap((_, i) => [3 * i, 3 * i + 1, 3 * i + 2]);
    data.matricesIndices = skinned.flatMap((name) => Array<number[]>(3).fill([skeleton.bones.findIndex((b) => b.name === name), 0, 0, 0]).flat());
    data.matricesWeights = skinned.flatMap(() => Array<number[]>(3).fill([1, 0, 0, 0]).flat());
    data.applyToMesh(mesh);
    mesh.skeleton = skeleton;
    return readSoles([mesh], (name, side) => name === `${side === 0 ? "L" : "R"}_Foot`);
  };
  const low = (points: Float32Array): number => Math.min(...points.filter((_, i) => i % 3 === 1));

  it.each([[["L_Shin", "R_Foot"], 0, [-0.12, -0.1]], [["L_Foot", "R_Shin"], 1, [-0.1, -0.12]], [["L_Foot", "R_Foot"], undefined, [-0.1, -0.1]]] as const)("%s: a shin without a foot stands on the blade of its own mesh (side %s)", (skinned, side, lows) => {
    const soles = legs(skinned)!;
    expect(soles.blade).toBe(side);
    expect(low(soles[0])).toBeCloseTo(lows[0], 5);
    expect(low(soles[1])).toBeCloseTo(lows[1], 5);
  });

  it.each([[["L_Shin", "R_Shin"]], [["L_Foot"]], [["R_Foot"]]])("%s: without a boot, or with nothing on the other leg, there is nothing to stand on", (skinned) => {
    expect(legs(skinned)).toBeNull();
  });
});

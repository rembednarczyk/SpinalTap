import type { ActivityId, EntityId, Transform } from "@seki/core";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { type AbstractMesh, type Bone, Matrix, Vector3, VertexBuffer } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { activityJoints } from "../src/renderer/activity-poses";
import { applyActivityPose } from "../src/renderer/activity-rig";
import { armLean, readArmsOut } from "../src/renderer/arm-room";
import type { CharacterDescriptor } from "../src/renderer/character-views";
import { type CharacterRig, animateRig, buildCivilian, buildGanger, buildHeroine } from "../src/renderer/characters";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { layActivityClip } from "../src/renderer/clips/activity-clips";
import type { BodyFrame } from "../src/renderer/clips/body-sample";
import { layPose, rotationOf } from "../src/renderer/clips/pose-lay";
import { armBoneOf, isHeadBone } from "../src/renderer/model-rig";
import { LONG_GUN } from "../src/renderer/weapon-mount";
import { STAND, fingerStage } from "./finger-measure";
import { modelScene, serveModels } from "./game-models";

/* G-2011: how far the arms lean out, by the file and through the poses; `arm-room.test.ts` measures what it clears on the meshes. */

const DT = 1 / 30;
const DEGREE = 180 / Math.PI;
afterEach(() => vi.unstubAllGlobals());

/** Which way each hand is from its shoulder in the figure's frame, the left mirrored: x out from the body. */
const armsOf = (rig: CharacterRig): [Vector3, Vector3] =>
  ([[rig.armL, rig.elbowL, rig.wristL, -1], [rig.armR, rig.elbowR, rig.wristR, 1]] as const).map(([arm, elbow, wrist, side]) => {
    for (const n of [rig.root, rig.body, arm, elbow, wrist]) n.computeWorldMatrix(true);
    const to = Vector3.TransformNormal(wrist.getAbsolutePosition().subtract(arm.getAbsolutePosition()), rig.root.getWorldMatrix().clone().invert()).normalize();
    return new Vector3(to.x * side, to.y, to.z);
  }) as [Vector3, Vector3];
const leans = (d: Vector3): number => Math.asin(d.x) * DEGREE;

/** The lean of each file's arms (degrees) walking and at a full run, by a figure on it: what its hips and clothes ask for. */
const LEANS: readonly (readonly [string, string, number, number])[] = [
  ["seki", "seki.vrm", 17.2, 22.3],
  ["mei", "civilian.vrm", 17.5, 22.3],
  ["hana", "mori.vrm", 20.6, 22.3],
  ["ume", "base-female.vrm", 17.2, 22.3],
  ["tetsu", "ganger.vrm", 9.5, 14.9],
  ["kaito", "kaito.vrm", 9.5, 14.9],
  ["kurosawa", "kurosawa.vrm", 16.6, 18.9],
];

describe("the lean of the arms (G-2011)", () => {
  let stage: ReturnType<typeof fingerStage>;
  beforeAll(() => {
    stage = fingerStage(() => 999 as EntityId);
  });
  afterAll(() => stage.scene.getEngine().dispose());

  // More over a skirt or a hoodie than over trousers, and at a run.
  it.each(LEANS)("worked out from the file: %s on %s, %s° walking, %s° running", async (cast, _, walk, run) => {
    serveModels();
    const id = (1 + LEANS.findIndex(([c]) => c === cast)) as EntityId;
    stage.views.spawn(id, (cast === "seki" ? { kind: "heroine" } : { kind: "npc", preset: "civilian", cast }) as CharacterDescriptor, STAND as Transform);
    await stage.ready();
    const out = stage.views.rigOf(id)!.armsOut;
    expect(Math.abs(out.walk * DEGREE - walk), `walking: ${(out.walk * DEGREE).toFixed(2)}`).toBeLessThan(0.3);
    expect(Math.abs(out.run * DEGREE - run), `running: ${(out.run * DEGREE).toFixed(2)}`).toBeLessThan(0.3);
  });

  it("the walk's, the run's and between them; without a model the figure's own", () => {
    const scene = modelScene();
    const rig = buildCivilian(scene, new ToonMaterials(scene), "between");
    expect(armLean(rig, 1)).toBe(0.1);
    rig.armsOut = { walk: 0.2, run: 0.4 };
    expect([0, 0.5, 1].map((run) => armLean(rig, run))).toEqual([0.2, 0.30000000000000004, 0.4]);
  });
});

describe("the procedural figure's arms hang away from it", () => {
  it("both hands further out than the shoulders, standing, walking and running", () => {
    const scene = modelScene();
    const materials = new ToonMaterials(scene);
    for (const build of [buildHeroine, buildGanger, buildCivilian]) {
      const rig = build(scene, materials, `own-${build.name}`);
      rig.drawTarget = false;
      rig.snapDraw = true;
      for (const speed of [0, 1.4, 7]) {
        for (let i = 0; i < 20; i++) animateRig(rig, speed, DT);
        const [left, right] = armsOf(rig);
        if (!rig.leftHold) expect(leans(left), `${build.name}, left, ${speed} m/s`).toBeGreaterThan(2);
        // At a run it is the arm coming forward, whose hand turns in over the chest (G-2095).
        expect(leans(right), `${build.name}, right, ${speed} m/s`).toBeGreaterThan(speed > 5 ? 1 : 2);
      }
    }
  });
});

describe("a clip's hanging arms lean out as far as the model needs (`layPose`)", () => {
  const scene = modelScene();
  const rig = buildCivilian(scene, new ToonMaterials(scene), "lay");
  const [none, still] = [new Vector3(), rig.head.rotation.toQuaternion()];
  /** Both arms straight along (out, y, ahead), their hands along `hand`, laid with `armsOut`; the wrists' directions from the shoulders. */
  const laid = (out: number, y: number, ahead: number, armsOut: number, hand = new Vector3(out, y, ahead)): [Vector3, Vector3] => {
    const along = new Vector3(out, y, ahead).normalize();
    const arms = [-1, 1].flatMap((side) => [along, along, hand.normalizeToNew()].flatMap((v) => [v.x * side, v.y, v.z]));
    layPose(rig, { hips: none, chest: still, head: still, arms, legs: [], gun: 0 } as BodyFrame, 1, [1, 1], false, { legs: false, armsOut });
    return armsOf(rig);
  };

  it("straight down or inwards: to the lean; further out already: as the clip has it", () => {
    for (const from of [-0.1, 0, 0.2]) for (const d of laid(from, -1, 0.1, 0.3)) expect(leans(d)).toBeCloseTo(0.3 * DEGREE, 0);
    for (const d of laid(0.6, -1, 0, 0.3)) expect(leans(d)).toBeCloseTo(Math.atan(0.6) * DEGREE, 1);
    for (const d of laid(0, -1, 0, 0)) expect(leans(d)).toBeCloseTo(0, 3);
  });

  it("a hand bent in at the wrist is leant out to the fingertips", () => {
    // Bent in by 45° and 0.8 of the forearm long, its fingers are 12.4° in from the shoulder: so much more than 0.3 radians.
    for (const d of laid(0, -1, 0, 0.3, new Vector3(-1, -1, 0))) expect(leans(d)).toBeCloseTo(0.3 * DEGREE + 12.4, 0);
  });

  it("an arm held up ahead stays, one half way hangs in part", () => {
    for (const d of laid(0, -0.5, 1, 0.3)) expect(leans(d)).toBeCloseTo(0, 3);
    // 45° down: 0.707 of its way, some 0.43 of the way from 0.6 to 0.85.
    for (const d of laid(0, -1, 1, 0.3)) {
      expect(leans(d)).toBeGreaterThan(0.2 * 0.3 * DEGREE);
      expect(leans(d)).toBeLessThan(0.5 * 0.3 * DEGREE);
    }
    // 30° off hanging: 0.866, the whole lean.
    for (const d of laid(0, -Math.sqrt(3), 1, 0.3)) expect(leans(d)).toBeGreaterThan(0.8 * 0.3 * DEGREE);
  });
});

describe("an activity's arms lean out as far as they hang (`applyActivityPose`)", () => {
  const scene = modelScene();
  const materials = new ToonMaterials(scene);
  /** How much further out (degrees) the arms are held doing `activity` for a model that needs 0.3 radians than for one that needs none. */
  const gained = (activity: ActivityId): [number, number] => {
    const [on, off] = [0.3, 0].map((lean) => {
      const rig = buildCivilian(scene, materials, `does-${activity}-${lean}`);
      rig.armsOut = { walk: lean, run: lean };
      // No umbrella: the left arm is the activity's too.
      rig.leftHold = null;
      applyActivityPose(rig, activityJoints(activity, 1), 1);
      return armsOf(rig).map(leans) as [number, number];
    });
    return [on![0] - off![0], on![1] - off![1]];
  };

  it("hanging, all the way: from the pose's own 0.1 radians to the model's 0.3", () => {
    for (const g of gained("idle")) expect(g).toBeCloseTo(0.2 * DEGREE, 0);
  });

  it("half way up to the counter, in part; folded up or over the lap, as posed", () => {
    // The guard's hands are 0.74 of the way down from the shoulders: a little over half as far as they lack.
    for (const g of gained("guard")) {
      expect(g).toBeGreaterThan(2);
      expect(g).toBeLessThan(6);
    }
    for (const g of gained("perform_circus")) expect(g).toBeCloseTo(0, 3);
    for (const seated of ["sit", "sleep"] as const) for (const g of gained(seated)) expect(Math.abs(g)).toBeLessThan(2);
  });
});

describe("what of a file the arms have to clear (`readArmsOut`)", () => {
  /** The lean of a file with the hands `inL` and `inR` further in than the shoulders, and 4 cm of cloth 16 cm out on the bones `on`. */
  const read = ({ inL = 0, inR = 0, on = [] }: { inL?: number; inR?: number; on?: readonly number[] }) => {
    const bone = (name: string, parent: Bone | null, x: number, y: number): Bone =>
      ({ name, getParent: () => parent, getAbsoluteInverseBindMatrix: () => Matrix.Translation(-x, -y, 0) }) as unknown as Bone;
    const hips = bone("J_Bip_C_Hips", null, 0, 1);
    const arms = (["L", "R"] as const).flatMap((s) => {
      const side = s === "L" ? 1 : -1;
      const upper = bone(`J_Bip_${s}_UpperArm`, hips, 0.11 * side, 1.4);
      const lower = bone(`J_Bip_${s}_LowerArm`, upper, 0.11 * side, 1.15);
      return [upper, lower, bone(`J_Bip_${s}_Hand`, lower, 0.11 * side, 0.9)];
    });
    const bones = [hips, bone("J_Bip_C_Head", hips, 0, 1.5), ...arms, bone("J_Sec_L_Sleeve", arms[1]!, 0.11, 1.1)];
    // A triangle of each `[bone, x, y]`, 4 cm high: the arms' 4 cm deep, the body's and the loose cloth's 40 cm.
    const of: (readonly [number, number, number])[] = [[3, 0.11, 1.05], [4, 0.11 - inL, 0.85], [6, -0.11, 1.05], [7, inR - 0.11, 0.85], [0, 0.1, 0.9], [0, -0.1, 0.9], ...on.map((b) => [b, 0.16, 0.9] as const)];
    const at = of.flatMap(([b, x, y]) => [x, y, b > 1 && b < 8 ? -0.02 : -0.2, x, y - 0.04, 0, x, y, b > 1 && b < 8 ? 0.02 : 0.2]);
    const by: Record<string, number[]> = { [VertexBuffer.PositionKind]: at, [VertexBuffer.MatricesIndicesKind]: of.flatMap(([b]) => [0, 1, 2].flatMap(() => [b, 0, 0, 0])), [VertexBuffer.MatricesWeightsKind]: of.flatMap(() => [0, 1, 2].flatMap(() => [1, 0, 0, 0])) };
    const mesh = { skeleton: { bones }, getVerticesData: (k: string) => by[k], getIndices: () => of.flatMap((_, i) => [3 * i, 3 * i + 1, 3 * i + 2]), getTotalVertices: () => of.length * 3 } as unknown as AbstractMesh;
    return readArmsOut([mesh], { armBoneOf, isHeadBone })!;
  };
  const [HIPS, HEAD, SLEEVE] = [0, 1, 8];
  const bare = read({});

  it("cloth as wide as the hands on the hips: the lean grows; the head's hair or a loose sleeve there: it stays", () => {
    expect(bare.walk).toBeGreaterThan(0.05);
    expect(read({ on: [HIPS] }).walk).toBeGreaterThan(bare.walk + 0.05);
    expect(read({ on: [HEAD] })).toEqual(bare);
    expect(read({ on: [SLEEVE] })).toEqual(bare);
  });

  it("both arms lean as the one that needs more, the left or the right", () => {
    const left = read({ inL: 0.03 });
    expect(left.walk).toBeGreaterThan(bare.walk + 0.03);
    expect(read({ inR: 0.03 })).toEqual(left);
  });
});

describe("the poses the lean goes through", () => {
  /** The least and the mean the right arm leans out over 4 s of standing, leaning `lean` (radians). */
  const stands = (name: string, lean: number, set: (r: CharacterRig, i: number) => void, doing: ActivityId | null = null): { least: number; mean: number } => {
    const scene = modelScene();
    const rig = buildCivilian(scene, new ToonMaterials(scene), name);
    // Standing takes the walk's lean, not the run's.
    rig.armsOut = { walk: lean, run: 2 * lean };
    const all: number[] = [];
    for (let i = 0; i < 150; i++) {
      set(rig, i);
      animateRig(rig, 0, DT);
      poseBodyFromClips(rig, 0, DT, 0);
      layActivityClip(rig, doing, i * DT, 1);
      if (i >= 30) all.push(leans(armsOf(rig)[1]));
    }
    return { least: Math.min(...all), mean: all.reduce((a, b) => a + b, 0) / all.length };
  };
  /** How much further out the right arm is on the mean for a model that needs 0.3 radians (17°) than for one that needs none: at least `least`, at most `most`. */
  it.each([
    // The idle clips' arm is 4 to 8° out of its own accord, the turn's 6°, the hurt ones' is now and then up at the wound.
    ["standing", 10, 14, null, () => undefined],
    ["hurt", 6, 12, null, (r) => void (r.hurt = 1)],
    ["turning on the spot", 8, 13, null, (r, i) => void (r.root.rotation.y = i * 0.05)],
    ["leaning on a wall", 9, 14, "lean", () => undefined],
    ["talking", 9, 14, "talk", () => undefined],
    ["selling", 9, 14, "sell", () => undefined],
  ] as [string, number, number, ActivityId | null, (r: CharacterRig, i: number) => void][])("%s, the clip's hanging arm leans out with the model, by %s to %s° more", (name, least, most, doing, set) => {
    const gained = stands(name, 0.3, set, doing).mean - stands(name, 0, set, doing).mean;
    expect(gained).toBeGreaterThan(least);
    expect(gained).toBeLessThan(most);
  });

  it.each([0, 1.4, 3.5, 5.95])("at %s m/s the pistol is carried low before the figure, nearer than an arm that hangs, and changes places level with the holster or ahead of it", (speed) => {
    const scene = modelScene();
    const materials = new ToonMaterials(scene);
    for (const build of [buildHeroine, buildGanger]) {
      const rig = build(scene, materials, `carries-${build.name}-${speed}`);
      rig.armsOut = { walk: 0.3, run: 0.39 };
      rig.drawTarget = true;
      rig.snapDraw = true;
      for (let i = 0; i < 40; i++) {
        animateRig(rig, speed, DT);
        const out = leans(armsOf(rig)[1]);
        // Hanging it would be 17° out, 22° at a run; at a sprint it comes in to the chest.
        expect(out, build.name).toBeGreaterThan(5);
        expect(out, build.name).toBeLessThan(speed > 5 ? 10 : 13);
      }
      rig.snapDraw = false;
      let changes = 0;
      for (const drawn of [false, true]) {
        rig.drawTarget = drawn;
        for (let i = 0; i < 20; i++) {
          animateRig(rig, speed, DT);
          if (Math.abs(rig.drawn - 0.5) > 0.1) continue;
          for (const n of [rig.root, rig.body, rig.armR, rig.elbowR, rig.gunHand!, rig.gunHip!]) n.computeWorldMatrix(true);
          const { z } = rig.gunHand!.getAbsolutePosition().subtract(rig.gunHip!.getAbsolutePosition());
          expect(z, `${build.name}, ${rig.drawn.toFixed(2)} drawn`).toBeGreaterThan(0.065);
          expect(z, `${build.name}, ${rig.drawn.toFixed(2)} drawn`).toBeLessThan(speed > 5 ? 0.21 : 0.12);
          changes++;
        }
      }
      expect(changes).toBeGreaterThanOrEqual(4);
    }
  });

  it("in the air a pistol carried low comes up over the knees, an aimed one stays on its aim, a rifle and a blade in the hold", () => {
    const scene = modelScene();
    const materials = new ToonMaterials(scene);
    const raised = (aim: number, held: "pistol" | "rifle" | "blade" = "pistol"): number => {
      const [air, ground] = [{ air: 0 }, {}].map((motion) => {
        const rig = buildHeroine(scene, materials, `air-${held}-${aim}-${"air" in motion}`);
        if (held === "rifle") rig.grip = LONG_GUN.rifle!;
        rig.melee = held === "blade";
        rig.snapDraw = true;
        for (let i = 0; i < 40; i++) animateRig(rig, 0, DT, 0, { aim }, motion);
        return rotationOf(rig.armR).toEulerAngles().x;
      });
      return ground! - air!;
    };
    expect(raised(0)).toBeCloseTo(0.45, 2);
    expect(raised(1)).toBeCloseTo(0, 3);
    for (const held of ["rifle", "blade"] as const) expect(raised(0, held), held).toBeCloseTo(0, 3);
  });

  it("walking with the pistol low, with a sheathed blade or with nothing, each arm leans out by it", () => {
    const scene = modelScene();
    const materials = new ToonMaterials(scene);
    /** The right arm's turn about z at a walk on the whole lean, and on none. */
    const walks = (name: string, set: (r: CharacterRig) => void): number => {
      const [on, off] = [0.3, 0].map((lean) => {
        const rig = buildGanger(scene, materials, `${name}-${lean}`);
        rig.armsOut = { walk: lean, run: lean };
        rig.snapDraw = true;
        set(rig);
        for (let i = 0; i < 40; i++) animateRig(rig, 1.4, DT);
        return rig.armR.rotation.z;
      });
      return on! - off!;
    };
    expect(walks("drawn", (r) => void (r.drawTarget = true))).toBeCloseTo(0.3, 3);
    expect(walks("holstered", (r) => void (r.drawTarget = false))).toBeCloseTo(0.3, 3);
    expect(walks("sheathed", (r) => void ([r.melee, r.drawTarget] = [true, false]))).toBeCloseTo(0.3, 3);
  });
});

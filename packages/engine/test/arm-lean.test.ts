import type { EntityId, Transform } from "@seki/core";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { armLean } from "../src/renderer/arm-room";
import type { CharacterDescriptor } from "../src/renderer/character-views";
import { type CharacterRig, animateRig, buildCivilian, buildGanger, buildHeroine } from "../src/renderer/characters";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import type { BodyFrame } from "../src/renderer/clips/body-sample";
import { layPose } from "../src/renderer/clips/pose-lay";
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
        expect(leans(right), `${build.name}, right, ${speed} m/s`).toBeGreaterThan(2);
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

describe("the poses the lean goes through", () => {
  /** The least and the mean the right arm leans out over 4 s of standing, leaning `lean` (radians). */
  const stands = (name: string, lean: number, set: (r: CharacterRig, i: number) => void): { least: number; mean: number } => {
    const scene = modelScene();
    const rig = buildCivilian(scene, new ToonMaterials(scene), name);
    rig.armsOut = { walk: lean, run: lean };
    const all: number[] = [];
    for (let i = 0; i < 150; i++) {
      set(rig, i);
      animateRig(rig, 0, DT);
      poseBodyFromClips(rig, 0, DT, 0);
      if (i >= 30) all.push(leans(armsOf(rig)[1]));
    }
    return { least: Math.min(...all), mean: all.reduce((a, b) => a + b, 0) / all.length };
  };
  /** How much further out the right arm is on the mean for a model that needs 0.3 radians (17°) than for one that needs none. */
  const gained = (name: string, set: (r: CharacterRig, i: number) => void): number => stands(name, 0.3, set).mean - stands(name, 0, set).mean;

  it("standing, hurt and turning on the spot, the clip's hanging arm leans out with the model", () => {
    // The idle clips' arm is 6.5° out of its own accord, the turn's 3.5°, the hurt ones' about 5°, now and then up at the wound.
    expect(gained("still", () => undefined)).toBeGreaterThan(10);
    expect(gained("hurt", (r) => void (r.hurt = 1))).toBeGreaterThan(6);
    expect(gained("turn", (r, i) => void (r.root.rotation.y = i * 0.05))).toBeGreaterThan(8);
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

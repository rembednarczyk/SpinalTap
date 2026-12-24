import type { EntityId, Transform } from "@seki/core";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { armLean } from "../src/renderer/arm-room";
import type { CharacterDescriptor } from "../src/renderer/character-views";
import { type CharacterRig, animateRig, buildCivilian, buildGanger, buildHeroine, setWeaponDrawn } from "../src/renderer/characters";
import type { BodyFrame } from "../src/renderer/clips/body-sample";
import { layPose } from "../src/renderer/clips/pose-lay";
import { ArmClearance, type Reading } from "./arm-clearance";
import { STAND, fingerStage } from "./finger-measure";
import { modelScene, serveModels } from "./game-models";

/*
 * G-2011: the hands went through the skirts and the trousers up to 12 cm deep at a walk and a run, the forearms
 * through the shirts 9 cm. Measured on the meshes, with the skirts' springs, over the whole stride, for every file
 * of the manifest and at the game's paces: 1.4 m/s a walk, 3.5 her run (a crowd's flight 3.4), 5.95 her sprint.
 */

const DT = 1 / 30;
const DEGREE = 180 / Math.PI;
const viewOf = (cast: string): CharacterDescriptor => (cast === "seki" ? { kind: "heroine" } : { kind: "npc", preset: "civilian", cast }) as CharacterDescriptor;

/** The deepest a hand may be in the body or the clothes, and a forearm, which a loose sleeve pads (m). */
const IN = { hand: 0.0005, fore: 0.005 } as const;
/**
 * How far off the clothes a hand passes at most where it comes nearest in a stride (m): under a palm's breadth
 * (8 cm). With 9 cm (Kurosawa's hoodie at 20°, the sheets of G-2011) the arms stood off as a wrestler's.
 */
const NEAR = 0.075;

let stage: ReturnType<typeof fingerStage>;
beforeAll(() => {
  stage = fingerStage(() => 999 as EntityId);
});
afterAll(() => stage.scene.getEngine().dispose());
afterEach(() => vi.unstubAllGlobals());

let last = 0;
const dressed = async (cast: string) => {
  serveModels();
  const id = ++last as EntityId;
  stage.views.spawn(id, viewOf(cast), STAND);
  await stage.ready();
  const rig = stage.views.rigOf(id)!;
  const own = new Set<unknown>(rig.meshes);
  const under = (n: unknown): boolean => n === rig.root || (!!(n as { parent?: unknown })?.parent && under((n as { parent: unknown }).parent));
  const held = (n: { name: string; parent: unknown } | null): boolean => !!n && n !== (rig.root as unknown) && (/_Hand$/.test(n.name) || held(n.parent as never));
  const meshes = stage.scene.meshes.filter((m) => under(m) && !own.has(m) && m.isEnabled() && !held(m.parent as never));
  // A model back from the pool keeps the names it was made with.
  const hips = stage.scene.transformNodes.find((n) => under(n) && n.name.endsWith("J_Bip_C_Hips"))!;
  return { id, rig, arms: ArmClearance.of(meshes, hips.name.replace("J_Bip_C_Hips", "")) };
};

interface Worst {
  hand: number;
  fore: number;
  into: string;
  /** The nearest each hand comes. */
  near: [number, number];
}
/** The worst of the readings over a stride and more at `speed`, or of a while standing. */
const stride = ({ id, arms }: Awaited<ReturnType<typeof dressed>>, speed: number, readings = 11): Worst => {
  const out: Worst = { hand: 0, fore: 0, into: "", near: [Infinity, Infinity] };
  // Every reading at another place of the stride (`gaitOf`: 4 + 1.9 v radians a second).
  const every = speed === 0 ? 11 : 1 + Math.floor((2 * Math.PI) / ((4 + 1.9 * speed) * DT) / readings);
  let z = 0;
  for (let i = 0; i < 45 + readings * every; i++) {
    z += speed * DT;
    stage.cam.set(0, 1.6, z - 4);
    stage.views.move(id, { ...STAND, position: { x: 0, y: 0, z }, speed } as Transform);
    stage.views.update(DT);
    if (i < 45 || (i - 45) % every > 0) continue;
    const r = arms.read();
    const worse = (part: "hand" | "fore", x: Reading): void => {
      if (x.depth > out[part]) [out[part], out.into] = [x.depth, `${x.of} into ${x.into}`];
    };
    for (const side of [0, 1] as const) {
      worse("hand", r.hand[side]);
      worse("fore", r.fore[side]);
      out.near[side] = Math.min(out.near[side], r.hand[side].gap);
    }
  }
  return out;
};

/** A figure of each file, a child and an old one in a long skirt, and how far its arms lean out: the walk's and the run's (degrees). */
const CAST: readonly (readonly [string, string, readonly [number, number]])[] = [
  ["seki", "seki.vrm, the pistol drawn", [17.2, 22.3]],
  ["mei", "civilian.vrm", [17.5, 22.3]],
  ["hina", "civilian.vrm, a child", [17.5, 22.3]],
  ["hana", "mori.vrm", [20.6, 22.3]],
  ["ume", "base-female.vrm, a long skirt", [17.2, 22.3]],
  ["tetsu", "ganger.vrm", [9.5, 14.9]],
  ["kaito", "kaito.vrm", [9.5, 14.9]],
  ["kurosawa", "kurosawa.vrm, a hoodie", [16.6, 18.9]],
];

describe("the free arms clear the body and the clothes (G-2011)", () => {
  for (const [cast, file, [walk, run]] of CAST) {
    it.each(cast === "seki" ? [0, 1.4, 3.5, 5.95] : [0, 1.4, 3.5])(`${cast} (${file}) at %s m/s: the hands in nothing over a stride, the forearms in no more than the cloth gives, and not far off`, async (speed) => {
      const d = await dressed(cast);
      expect(Math.abs(d.rig.armsOut!.walk * DEGREE - walk), "the walk's lean").toBeLessThan(0.6);
      expect(Math.abs(d.rig.armsOut!.run * DEGREE - run), "the run's lean").toBeLessThan(0.6);
      const w = stride(d, speed);
      expect(w.hand, `a hand: ${w.into}`).toBeLessThan(IN.hand);
      expect(w.fore, `a forearm: ${w.into}`).toBeLessThan(IN.fore);
      // The left: her right carries the pistol before her.
      if (speed > 0) expect(w.near[0], "off the clothes").toBeLessThan(NEAR);
      stage.views.despawn(d.id, false);
    });
  }

  it("Seki's right arm too with the weapon holstered; a rig without its model has its own lean again", async () => {
    const d = await dressed("seki");
    setWeaponDrawn(d.rig, false);
    for (const speed of [1.4, 5.95]) {
      const w = stride(d, speed);
      expect(w.hand, `${speed} m/s: ${w.into}`).toBeLessThan(IN.hand);
      expect(w.fore, `${speed} m/s: ${w.into}`).toBeLessThan(IN.fore);
      expect(w.near[1]).toBeLessThan(NEAR);
    }
    stage.views.despawn(d.id, false);
    expect(armLean(d.rig, 0)).toBe(d.rig.armSpread);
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
        for (const [arm, elbow, wrist, side] of [[rig.armL, rig.elbowL, rig.wristL, -1], [rig.armR, rig.elbowR, rig.wristR, 1]] as const) {
          if (side < 0 && rig.leftHold) continue;
          for (const n of [rig.root, rig.body, arm, elbow, wrist]) n.computeWorldMatrix(true);
          expect((wrist.getAbsolutePosition().x - arm.getAbsolutePosition().x) * side, `${rig.root.name} at ${speed} m/s`).toBeGreaterThan(0.01);
        }
      }
    }
  });
});

describe("a clip's hanging arms lean out as far as the model needs (`layPose`)", () => {
  const scene = modelScene();
  const rig = buildCivilian(scene, new ToonMaterials(scene), "lay");
  const [none, still] = [new Vector3(), rig.head.rotation.toQuaternion()];
  /** Both arms straight along (out, y, ahead), laid with `armsOut`; the right hand's direction from its shoulder, and the left's mirrored. */
  const laid = (out: number, y: number, ahead: number, armsOut: number): [Vector3, Vector3] => {
    const along = new Vector3(out, y, ahead).normalize();
    const arms = [-1, 1].flatMap((side) => [0, 1, 2].flatMap(() => [along.x * side, along.y, along.z]));
    layPose(rig, { hips: none, chest: still, head: still, arms, legs: [], gun: 0 } as BodyFrame, 1, [1, 1], false, { legs: false, armsOut });
    return ([[rig.armL, rig.wristL, -1], [rig.armR, rig.wristR, 1]] as const).map(([arm, wrist, side]) => {
      for (const n of [rig.root, rig.body, arm, wrist.parent as CharacterRig["armL"], wrist]) n.computeWorldMatrix(true);
      const to = wrist.getAbsolutePosition().subtract(arm.getAbsolutePosition()).normalize();
      return new Vector3(to.x * side, to.y, to.z);
    }) as [Vector3, Vector3];
  };
  const leans = (d: Vector3): number => Math.asin(d.x) * DEGREE;

  it("straight down or inwards: to the lean; further out already: as the clip has it", () => {
    for (const from of [-0.1, 0, 0.2]) for (const d of laid(from, -1, 0.1, 0.3)) expect(leans(d)).toBeCloseTo(0.3 * DEGREE, 0);
    for (const d of laid(0.6, -1, 0, 0.3)) expect(leans(d)).toBeCloseTo(Math.atan(0.6) * DEGREE, 1);
    for (const d of laid(0, -1, 0, 0)) expect(leans(d)).toBeCloseTo(0, 3);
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

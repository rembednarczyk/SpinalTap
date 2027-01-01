import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterRig, animateRig, buildHeroine } from "../src/renderer/characters";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { PARRY_AT, parryOf } from "../src/renderer/clips/fist-clips";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";
import { nullRenderer } from "./fixtures/null-renderer";

/*
 * Bare fists parry with “Outward Block” (ADR-0125 etap 3): a blow parried on the guard (`AttackBlocked`
 * with `parried`, the render port's `block` effect) knocks the lead arm out to the side, then the
 * figure is back in its stance; a parried figure with a weapon, and a blow only blocked, flinch as before.
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const DT = 1 / 30;

const frame = (r: CharacterRig, guard = 1): void => {
  animateRig(r, 0, DT, 0, { guard });
  poseLegsFromClips(r, { x: 0, z: 0 }, 0, DT, 0);
  poseBodyFromClips(r, 0, DT, 0);
};

/** The left wrist in the figure's frame (it stands at the origin). */
const leftWrist = (r: CharacterRig): Vector3 => {
  r.root.computeWorldMatrix(true);
  return r.wristL.computeWorldMatrix(true).getTranslation().clone();
};

describe("bare fists parry with “Outward Block” (ADR-0125 etap 3)", () => {
  it("the lead arm sweeps out to the side and comes back to the guard", () => {
    const fighter = (name: string): CharacterRig => {
      const f = buildHeroine(scene, materials, name);
      f.melee = true;
      f.fists = true;
      for (let i = 0; i < 40; i++) frame(f);
      return f;
    };
    const r = fighter("parry");
    // The same figure that parries nothing, for the stance at the same moment.
    const twin = fighter("parry-twin");
    const guard = leftWrist(r).x;
    r.parriedAt = r.time;
    // Out to its side, further from the figure's middle.
    let out = Math.abs(guard);
    for (let t = 0; t < 0.4; t += DT) {
      frame(r);
      frame(twin);
      out = Math.max(out, Math.abs(leftWrist(r).x));
    }
    expect(out).toBeGreaterThan(Math.abs(guard) + 0.1);
    for (let t = 0; t < BODY_CLIPS.parryOut.cycle; t += DT) {
      frame(r);
      frame(twin);
    }
    expect(parryOf(r)).toBeNull();
    expect(Vector3.Distance(leftWrist(r), leftWrist(twin))).toBeLessThan(0.02);
  });

  it("starts just before the clip's arm is furthest out and fades into the stance at its end", () => {
    expect(PARRY_AT).toBeGreaterThan(0.1);
    expect(PARRY_AT).toBeLessThan(BODY_CLIPS.parryOut.cycle / 2);
    const r = { time: 5, parriedAt: 5 } as CharacterRig;
    expect(parryOf(r)!.w).toBe(0);
    r.time = 5.2;
    expect(parryOf(r)!.w).toBe(1);
    expect(parryOf({ time: 5 } as CharacterRig)).toBeNull();
  });

  it("the render port's parried block starts it on bare fists; with a baton, or only blocked, the figure flinches", () => {
    const at = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };
    const renderer = nullRenderer();
    const rigOf = (id: number) => (renderer as unknown as { characters: { rigOf(id: number): CharacterRig } }).characters.rigOf(id);
    const melee = (id: number, weapon: "baton" | null) => {
      renderer.spawn(id, { kind: "heroine" }, at);
      renderer.setAppearance(id, { weapons: { primary: null, secondary: null, melee: weapon, active: "melee" }, garments: {}, implants: [] });
    };
    melee(1, null);
    melee(2, "baton");
    melee(3, null);
    renderer.frame(1 / 60);
    const hit = { x: 0, y: 1.4, z: 0.3 };
    renderer.playEffect({ kind: "block", entityId: 1, parried: true, at: hit });
    renderer.playEffect({ kind: "block", entityId: 2, parried: true, at: hit });
    renderer.playEffect({ kind: "block", entityId: 3, parried: false, at: hit });
    expect(rigOf(1).parriedAt).toBe(rigOf(1).time);
    expect(rigOf(1).flinch).toBe(0);
    for (const id of [2, 3]) {
      expect(rigOf(id).parriedAt).toBeUndefined();
      expect(rigOf(id).flinch).toBeGreaterThan(0.3);
    }
  });
});

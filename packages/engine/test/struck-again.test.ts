import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene, type TransformNode, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import type { CharacterRig } from "../src/renderer/character-rig";
import { CharacterViews } from "../src/renderer/character-views";
import { buildCivilian } from "../src/renderer/characters";
import { poseAtCar } from "../src/renderer/clips/car-clips";
import { advance, ragdollOf } from "../src/renderer/ragdoll/drive";
import { particlesOfRig } from "../src/renderer/ragdoll/from-rig";
import { poseRig } from "../src/renderer/ragdoll/pose-rig";
import { Ragdolls } from "../src/renderer/ragdoll/ragdolls";
import { J, PARTICLES } from "../src/renderer/ragdoll/skeleton";
import { type Plan, centreAt, planThrow, struckAt, struckTransform } from "./struck-plan";

/*
 * Struck again while getting up (ADR-0118 stage 2, PR #1437 round 2): the simulation lets a car hit
 * one rising and sends a new plan from its start. The rig follows the new track from its first
 * frame, killed lies where the new throw ends, starts from the pose it was shown in, and a body
 * frozen over the budget is struck anew the same way.
 */

const BUMPS = (x: number, z: number): number => 0.06 * Math.sin(x * 3) * Math.cos(z * 2);
const viewsOn = (s: Scene) =>
  new CharacterViews({
    scene: s,
    materials: new ToonMaterials(s),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(0, 4, -6) } } as unknown as CameraRig,
    cameraTarget: () => 1,
    lift: () => 0,
    ragdolls: { ground: BUMPS },
  });
const worldAt = (rig: CharacterRig, n: TransformNode, local = Vector3.Zero()): Vector3 => {
  rig.root.computeWorldMatrix(true);
  rig.body.computeWorldMatrix(true);
  return Vector3.TransformCoordinates(local, n.computeWorldMatrix(true));
};
const hipsOf = (rig: CharacterRig): Vector3 => worldAt(rig, rig.body, new Vector3(0, rig.hips ?? rig.legL.position.y, 0));
const jointsOf = (rig: CharacterRig): TransformNode[] => [rig.head, rig.kneeL, rig.kneeR, rig.elbowL, rig.elbowR, rig.wristL, rig.wristR];
const centre = (p: Plan, t: number): Vector3 => {
  const c = centreAt(p, t);
  return new Vector3(c.x, c.y, c.z);
};
/** `p` moved whole by (dx, dz): a throw that starts where another one stopped. */
const shifted = (p: Plan, dx: number, dz: number): Plan => ({
  ...p,
  track: p.track.map((q) => ({ t: q.t, at: { x: q.at.x + dx, y: q.at.y, z: q.at.z + dz } })),
  hits: p.hits.map((h) => ({ ...h, at: { x: h.at.x + dx, y: h.at.y, z: h.at.z + dz } })),
  rest: { ...p.rest, at: { x: p.rest.at.x + dx, y: p.rest.at.y, z: p.rest.at.z + dz } },
});

/** A figure struck at 12 m/s, shown till 0.4 s into its getting up; then the new throw at 14 m/s from where it lay. */
const struckThenRising = (): { views: CharacterViews; rig: CharacterRig; again: Plan } => {
  const first = planThrow({ speed: 12 });
  const up = first.rest.t + 0.5;
  const views = viewsOn(new Scene(new NullEngine()));
  views.spawn(5, { kind: "npc", preset: "civilian", look: 2 }, struckTransform(first, 0, up));
  for (let t = 1 / 60; t < up + 0.4; t += 1 / 60) {
    views.move(5, struckTransform(first, t, up));
    views.update(1 / 60);
  }
  return { views, rig: views.rigOf(5)!, again: shifted(planThrow({ speed: 14 }), first.rest.at.x, first.rest.at.z) };
};

describe("struck again while getting up", () => {
  it("the hips follow the new track from its first frame", () => {
    const { views, rig, again } = struckThenRising();
    let worst = 0;
    for (let t = 1 / 60; t < again.rest.t; t += 1 / 60) {
      views.move(5, struckTransform(again, t, again.rest.t + 1));
      views.update(1 / 60);
      worst = Math.max(worst, Vector3.Distance(hipsOf(rig), centre(again, t)));
    }
    // Without a new ragdoll the rig lay where the first throw left it: 15 m off.
    expect(worst).toBeLessThan(0.05);
  });

  it("killed by it, lies where the new throw ends", () => {
    const { views, rig, again } = struckThenRising();
    for (let t = 1 / 60; t < again.rest.t + 0.1; t += 1 / 60) {
      views.move(5, struckTransform(again, t));
      views.update(1 / 60);
    }
    views.despawn(5, true);
    for (let i = 0; i < 60; i++) views.update(1 / 60);
    const h = hipsOf(rig);
    expect(Math.hypot(h.x - again.rest.at.x, h.z - again.rest.at.z)).toBeLessThan(0.3);
  });

  it("starts from the pose it was shown in: the limbs do not jump against the hips", () => {
    const { views, rig, again } = struckThenRising();
    const shape = (): Vector3[] => {
      const h = hipsOf(rig);
      return jointsOf(rig).map((n) => worldAt(rig, n).subtract(h));
    };
    const before = shape();
    views.move(5, struckTransform(again, 1 / 60, again.rest.t + 1));
    views.update(1 / 60);
    const after = shape();
    // Laid anew standing (or as it lay before getting up), a hand moves 0.8 m or more against the hips.
    expect(Math.max(...after.map((p, i) => Vector3.Distance(p, before[i]!)))).toBeLessThan(0.25);
  });
});

/** The particles the rig is laid on exactly: the torso's, the knees and the elbows. */
const EXACT = [J.neck, J.hipL, J.hipR, J.shL, J.shR, J.elL, J.elR, J.knL, J.knR];

describe("the particles from the rig (`particlesOfRig`)", () => {
  it("give back the ragdoll's torso, knees and elbows the rig was posed on", () => {
    const plan = planThrow({ speed: 14, spin: 6 });
    const scene = new Scene(new NullEngine());
    const rig = buildCivilian(scene, new ToonMaterials(scene), "r", false);
    const world = { iterations: 8, ground: BUMPS };
    const rd = ragdollOf(rig, struckAt(plan, 0), 0, world);
    const out = new Float64Array(PARTICLES * 3);
    let worst = 0;
    for (let t = 1 / 60; t < plan.rest.t + 1; t += 1 / 60) {
      advance(rd, world, 1 / 60, struckAt(plan, t));
      poseRig(rig, rd.p.pos, rd.build, 0, { x: 0, y: 0, z: 0 });
      particlesOfRig(rig, rd.build, out);
      for (const j of EXACT) {
        const i = j * 3;
        worst = Math.max(worst, Math.hypot(out[i]! - rd.p.pos[i]!, out[i + 1]! - rd.p.pos[i + 1]!, out[i + 2]! - rd.p.pos[i + 2]!));
      }
    }
    // The rig's feet, hands and head bend only as a body's joints can (`poseRig`): there it is the rig's own.
    expect(worst).toBeLessThan(0.04);
  });
});

describe("struck again after freezing over the budget", () => {
  it("the frozen one struck anew follows its new track", () => {
    const ragdolls = new Ragdolls({ budget: { bodies: 1, iterations: 4 }, ground: BUMPS });
    const first = planThrow({ speed: 12 });
    const up = first.rest.t + 0.5;
    const scene = new Scene(new NullEngine());
    const [a, b] = [0, 1].map((i) => buildCivilian(scene, new ToonMaterials(scene), `f${i}`, false)) as [CharacterRig, CharacterRig];
    const show = (rig: CharacterRig, p: Plan, t: number, u?: number): void => {
      const tr = struckTransform(p, t, u);
      if (tr.car) poseAtCar(rig, tr.car);
      ragdolls.follow(rig, tr, 1 / 60);
    };
    // `b` struck just after `a`: `a` freezes (one body at most), and gets up frozen.
    for (let t = 1 / 60; t < up + 0.4; t += 1 / 60) {
      show(a, first, t, up);
      show(b, first, Math.max(1 / 60, t - 0.05));
    }
    const again = shifted(planThrow({ speed: 14 }), first.rest.at.x, first.rest.at.z);
    let worst = 0;
    for (let t = 1 / 60; t < again.rest.t; t += 1 / 60) {
      show(a, again, t, again.rest.t + 1);
      worst = Math.max(worst, Vector3.Distance(hipsOf(a), centre(again, t)));
    }
    expect(ragdolls.modeOf(a)).not.toBeNull();
    expect(worst).toBeLessThan(0.05);
  });
});

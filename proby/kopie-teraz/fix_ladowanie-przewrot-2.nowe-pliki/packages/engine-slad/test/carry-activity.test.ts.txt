import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { ActivityId, Transform } from "@seki/core";
import { describe, expect, it, vi } from "vitest";
import { Scene, type TransformNode, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { ActivityProps } from "../src/renderer/activity-props";
import { CharacterActivities } from "../src/renderer/character-activities";
import type { CharacterRig } from "../src/renderer/character-rig";
import { CharacterViews } from "../src/renderer/character-views";
import { rigReach } from "../src/renderer/two-hand-hold";

/*
 * ADR-0128 stage 1: a passer-by carrying (`carry_bag`, `carry_box`) holds the load in its hands
 * standing and walking, through the views as the renderer wires them (the activities over the
 * walk), not a frame built by hand. Into the carry, from standing to walking and back, and out
 * of it the hips and the head never jump more than 0.1 m in a frame. A figure with no activity
 * is drawn as before: the same joints whether the activities are wired or not.
 */

const DT = 1 / 30;
const JUMP = 0.1;
/** The farthest a wrist is from the load it holds (m). */
const HOLD = 0.03;

const setup = (wired: boolean) => {
  const scene = new Scene(new NullEngine());
  const materials = new ToonMaterials(scene);
  const camera = new Vector3(0, 2, -4);
  const activities = new CharacterActivities(scene, materials, () => camera);
  const views = new CharacterViews({
    scene,
    materials,
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: camera } } as unknown as CameraRig,
    cameraTarget: () => null,
    lift: () => 0,
    ...(wired ? { pose: (id: number, rig: CharacterRig, speed: number, dt: number, retarget: unknown, clock: number) => activities.apply(id, rig, speed, dt, retarget as null, clock) } : {}),
  });
  return { scene, views, activities, camera };
};

const worldOf = (n: TransformNode): Vector3 => n.computeWorldMatrix(true).getTranslation();
const hipsOf = (rig: CharacterRig): Vector3 => Vector3.TransformCoordinates(new Vector3(0, rig.hips ?? rig.legL.position.y, 0), rig.body.computeWorldMatrix(true));

/** How far each wrist is from the crate; of the bag, whose handle is in the right fist, how far that fist is, the left hand free. */
const gap = (scene: Scene, rig: CharacterRig, kind: string): [number, number] => {
  const meshes = scene.meshes.filter((m) => m.name.includes(`-${kind}-`));
  expect(meshes.length).toBeGreaterThan(0);
  const near = (p: Vector3): number =>
    Math.min(
      ...meshes.map((m) => {
        m.computeWorldMatrix(true);
        const b = m.getBoundingInfo().boundingBox;
        const c = Vector3.Clamp(p, b.minimumWorld, b.maximumWorld);
        return Vector3.Distance(c, p);
      }),
    );
  if (kind === "bag") return [0, near(Vector3.TransformCoordinates(rigReach(rig).palm, rig.wristR.computeWorldMatrix(true)))];
  return [near(worldOf(rig.wristL)), near(worldOf(rig.wristR))];
};

/** A figure of the views: steps `seconds` at `speed` ahead, noting the most the hips and the head (from the root) moved in a frame. */
const walker = (wired: boolean, id = 5, umbrella = false) => {
  const { scene, views, activities, camera } = setup(wired);
  let t: Transform = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };
  views.spawn(id, { kind: "npc", preset: "civilian", look: 0 }, t);
  const rig = views.rigOf(id)!;
  // As under an imported model, which shows no umbrella: the procedural figure's hold of it lets go.
  if (!umbrella) rig.leftHold = null;
  const local = (): [Vector3, Vector3] => [hipsOf(rig).subtract(worldOf(rig.root)), worldOf(rig.head).subtract(worldOf(rig.root))];
  let [hips, head] = local();
  const state = { worst: 0 };
  const run = (seconds: number, speed: number, each?: () => void, dt = DT): void => {
    for (let i = 0; i < seconds / DT; i++) {
      t = { ...t, position: { x: 0, y: 0, z: t.position.z + speed * dt }, speed };
      views.move(id, t);
      views.update(dt);
      const [h, n] = local();
      state.worst = Math.max(state.worst, Vector3.Distance(h, hips), Vector3.Distance(n, head));
      [hips, head] = [h, n];
      each?.();
    }
  };
  return { scene, rig, activities, camera, run, state };
};

/** The rig's joint turns, rounded, for a figure drawn the same way twice. */
const jointsOf = (rig: CharacterRig): number[] =>
  [rig.body, rig.head, rig.armL, rig.elbowL, rig.armR, rig.elbowR, rig.legL, rig.kneeL, rig.legR, rig.kneeR].flatMap((n) => [n.rotation.x, n.rotation.y, n.rotation.z, n.position.y].map((v) => Math.round(v * 1e5)));

describe("carrying a load (ADR-0128 stage 1)", () => {
  it.each(["carry_bag", "carry_box"] as const)("%s: the hands hold the load standing and walking, the hips and the head without a jump", (activity: ActivityId) => {
    const w = walker(true);
    const gaps: number[] = [];
    const held = (): void => void gaps.push(...gap(w.scene, w.rig, activity === "carry_bag" ? "bag" : "crate"));
    w.run(0.5, 0);
    w.state.worst = 0;
    w.activities.set(5, activity);
    w.run(0.4, 0);
    w.run(2, 0, held);
    // Walking on with the load (the other activities blend out above 0.6 m/s), then standing again.
    w.run(0.4, 1.3);
    w.run(2, 1.3, held);
    expect(w.activities.activityOf(5)).toBe(activity);
    w.run(0.4, 0);
    w.run(1, 0, held);
    expect(gaps.length).toBeGreaterThan(100);
    expect(Math.max(...gaps)).toBeLessThan(HOLD);
    w.activities.set(5, null);
    w.run(1, 0);
    expect(w.state.worst).toBeLessThan(JUMP);
    expect(w.scene.meshes.filter((m) => m.name.includes("-crate-") || m.name.includes("-bag-"))).toHaveLength(0);
  });

  it("a figure with no activity is drawn as it was, standing and walking", () => {
    const [a, b] = [walker(true), walker(false)];
    for (const [s, v] of [[1, 0], [2, 1.3], [1, 0]] as const) {
      a.run(s, v);
      b.run(s, v);
      expect(jointsOf(a.rig)).toEqual(jointsOf(b.rig));
    }
  });

  it("a load past the props' draw distance is not placed each frame, and is held again on coming near (G-1401)", () => {
    const place = vi.spyOn(ActivityProps.prototype, "holdLoad");
    const w = walker(true);
    w.activities.set(5, "carry_box");
    w.run(1, 0);
    const near = place.mock.calls.length;
    expect(near).toBeGreaterThan(20);
    // Past the props (16 m), within the characters' draw distance (60 m): the figure is still posed.
    w.camera.set(0, 2, -35);
    w.run(1, 1.3);
    expect(place.mock.calls.length).toBe(near);
    w.camera.set(0, 2, w.rig.root.position.z - 4);
    w.run(DT, 1.3);
    expect(place.mock.calls.length).toBe(near + 1);
    expect(Math.max(...gap(w.scene, w.rig, "crate"))).toBeLessThan(HOLD);
    place.mockRestore();
  });

  it.each(["carry_bag", "carry_box"] as const)("%s under an umbrella: the left hand keeps it up, the right holds the load (ADR-0041)", (activity) => {
    const w = walker(true, 5, true);
    const hold = w.rig.leftHold!;
    expect(hold).not.toBeNull();
    w.activities.set(5, activity);
    const checks: number[] = [];
    const check = (): void => {
      checks.push(Math.abs(w.rig.armL.rotation.x - hold[0]), Math.abs(w.rig.elbowL.rotation.x - hold[1]));
      const [, right] = gap(w.scene, w.rig, activity === "carry_bag" ? "bag" : "crate");
      expect(right).toBeLessThan(HOLD);
    };
    w.run(0.5, 0);
    w.run(1, 0, check);
    w.run(0.4, 1.3);
    w.run(1, 1.3, check);
    expect(Math.max(...checks)).toBeLessThan(1e-6);
  });

  it("a load set before a frame that moves no time is still held once time moves (a frozen game on the simulation's clock)", () => {
    const w = walker(true, 5, true);
    w.activities.set(5, "carry_bag");
    w.run(0.2, 0, undefined, 0);
    expect(w.activities.activityOf(5)).toBe("carry_bag");
    w.run(1, 1.3);
    expect(gap(w.scene, w.rig, "bag")[1]).toBeLessThan(HOLD);
  });
});

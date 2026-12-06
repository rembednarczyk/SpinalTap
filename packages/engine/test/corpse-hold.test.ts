import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { Transform } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene, type TransformNode, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import type { CharacterRig } from "../src/renderer/character-rig";
import { CharacterViews } from "../src/renderer/character-views";
import { noteHit } from "../src/renderer/clips/death-clips";
import { planThrow, struckTransform } from "./struck-plan";

/*
 * ADR-0119 E0: a body the simulation keeps after its death (`Transform.dead`, the same view, no
 * despawn) falls with the death clip of the way it was hit (ADR-0090), or on a car's throw lies on
 * its ragdoll (ADR-0118), and then holds that pose for as long as the view is there: past the
 * 7.35 s after which the renderer used to sink and dispose a removed one. The hips lie within
 * 0.6 m of the entity, as picking it up (1.6 m from the entity) and finding it need. Made dead it
 * lies at once; despawned it goes at once; picked up it is a body on the shoulder.
 */

const DT = 1 / 30;
/** Seconds watched: past the old fall, linger and sinking (0.65 + 5.5 + 1.2 = 7.35 s). */
const WATCH = 8;
const NEAR_HIPS = 0.6;

const viewsOn = (scene: Scene) =>
  new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(0, 4, -6) } } as unknown as CameraRig,
    cameraTarget: () => 1,
    lift: () => 0,
  });

const worldAt = (rig: CharacterRig, n: TransformNode, local = Vector3.Zero()): Vector3 => {
  rig.root.computeWorldMatrix(true);
  return Vector3.TransformCoordinates(local, n.computeWorldMatrix(true));
};
const hipsOf = (rig: CharacterRig): Vector3 => worldAt(rig, rig.body, new Vector3(0, rig.hips ?? rig.legL.position.y, 0));
const apart = (a: Vector3, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
const deadOf = (t: Transform): Transform => ({ position: t.position, yaw: t.yaw, pitch: 0, speed: 0, unconscious: true, dead: true });

/** Sends `t` every frame for `seconds`, as the simulation does for a body (it keeps a still velocity). */
const watch = (views: CharacterViews, id: number, t: Transform, seconds: number, each?: () => void): void => {
  for (let i = 0; i < seconds / DT; i++) {
    views.move(id, t);
    views.update(DT);
    each?.();
  }
};

describe("a shot body kept in the simulation (ADR-0119 E0)", () => {
  it("falls with the clip of its hit and still lies there past 7.35 s, the hips near the entity", () => {
    const at = { x: 4, y: 2, z: -3 };
    const yaw = 0.7;
    const ahead = { x: Math.sin(yaw), z: Math.cos(yaw) };
    // No hit and from the front: on its back, the head behind; from behind: on its face, the head
    // ahead; in the head: on its back and to the side (the knockout's way would lie on the chest).
    const hits = [null, { x: at.x + ahead.x * 0.3, y: 3.2, z: at.z + ahead.z * 0.3, head: false }, { x: at.x - ahead.x * 0.3, y: 3.2, z: at.z - ahead.z * 0.3, head: false }, { x: at.x, y: 3.6, z: at.z + 0.2, head: true }];
    const headWay = [-1, -1, 1, -1];
    for (const [i, hit] of hits.entries()) {
      const views = viewsOn(new Scene(new NullEngine()));
      const alive: Transform = { position: at, yaw, pitch: 0, speed: 0 };
      views.spawn(7, { kind: "enemy", preset: "ganger" }, alive);
      watch(views, 7, alive, 0.5);
      const rig = views.rigOf(7)!;
      if (hit) noteHit(rig, hit, hit.head);
      const standing = rig.root.position.y;
      watch(views, 7, deadOf(alive), WATCH - 1);
      const hips = hipsOf(rig);
      const head = worldAt(rig, rig.head);
      let moved = 0;
      watch(views, 7, deadOf(alive), 1, () => (moved = Math.max(moved, Vector3.Distance(hipsOf(rig), hips), Vector3.Distance(worldAt(rig, rig.head), head))));
      expect(views.has(7), `hit ${i}`).toBe(true);
      expect(rig.root.isDisposed()).toBe(false);
      expect(rig.root.position.y, `hit ${i}: not sunk`).toBeCloseTo(standing, 5);
      expect(head.y - at.y, `hit ${i}: lying`).toBeLessThan(0.5);
      expect(((head.x - at.x) * ahead.x + (head.z - at.z) * ahead.z) * headWay[i]!, `hit ${i}: the clip's way`).toBeGreaterThan(0.5);
      expect(apart(hips, at), `hit ${i}: hips`).toBeLessThanOrEqual(NEAR_HIPS);
      expect(moved, `hit ${i}: held`).toBeLessThan(1e-6);
    }
  });

  it("made dead lies at once without a fall; despawned it goes at once; picked up it is on the shoulder", () => {
    const views = viewsOn(new Scene(new NullEngine()));
    const at = { x: 0, y: 0, z: 2 };
    views.spawn(7, { kind: "enemy", preset: "ganger" }, deadOf({ position: at, yaw: 0, pitch: 0, speed: 0 }));
    const rig = views.rigOf(7)!;
    expect(worldAt(rig, rig.head).y).toBeLessThan(0.5);
    watch(views, 7, deadOf({ position: at, yaw: 0, pitch: 0, speed: 0 }), 0.2);
    expect(worldAt(rig, rig.head).y).toBeLessThan(0.5);
    expect(apart(hipsOf(rig), at)).toBeLessThanOrEqual(NEAR_HIPS);
    // On the followed one's spot (the simulation's carried body): a body on her shoulder, no longer held.
    views.spawn(1, { kind: "heroine" }, { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 });
    watch(views, 7, deadOf({ position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 }), 1);
    expect(rig.carried).toBeGreaterThan(0.99);
    expect(rig.dying).toBeNull();
    views.despawn(7, true);
    expect(rig.root.isDisposed()).toBe(true);
    views.spawn(8, { kind: "enemy", preset: "ganger" }, deadOf({ position: at, yaw: 0, pitch: 0, speed: 0 }));
    const other = views.rigOf(8)!;
    views.despawn(8, true);
    expect(other.root.isDisposed()).toBe(true);
  });
});

describe("killed on a car's throw and kept (ADR-0119 E0, ADR-0118)", () => {
  it("lies at rest on its ragdoll without a despawn, still there and unsunk past 7.35 s", () => {
    const plan = planThrow({ speed: 16 });
    const views = viewsOn(new Scene(new NullEngine()));
    views.spawn(9, { kind: "npc", preset: "civilian", look: 3 }, struckTransform(plan, 0));
    const rig = views.rigOf(9)!;
    let t = 0;
    for (; t < plan.rest.t + 0.1; t += DT) {
      views.move(9, struckTransform(plan, t));
      views.update(DT);
    }
    // The simulation's body where the throw left it: no `struck` any more, dead.
    const body = deadOf(struckTransform(plan, t));
    const head = worldAt(rig, rig.head);
    let highest = -Infinity;
    watch(views, 9, body, WATCH - 1, () => (highest = Math.max(highest, worldAt(rig, rig.head).y)));
    const hips = hipsOf(rig);
    let moved = 0;
    watch(views, 9, body, 1, () => (moved = Math.max(moved, Vector3.Distance(hipsOf(rig), hips))));
    expect(rig.root.isDisposed()).toBe(false);
    expect(highest - head.y).toBeLessThan(0.05);
    expect(apart(hips, body.position)).toBeLessThanOrEqual(NEAR_HIPS);
    expect(hips.y - body.position.y).toBeLessThan(0.4);
    expect(moved).toBeLessThan(1e-6);
  });
});

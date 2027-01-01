import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { Transform } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene, type TransformNode, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import type { WallProbe } from "../src/renderer/body-lay";
import type { CharacterRig } from "../src/renderer/character-rig";
import { CharacterViews } from "../src/renderer/character-views";
import { noteHit } from "../src/renderer/clips/death-clips";
import { planThrow, struckTransform } from "./struck-plan";

/*
 * ADR-0119 E0: a body the simulation keeps after its death (`Transform.dead`, the same view, no
 * despawn) falls with the death clip of the way it was hit (ADR-0090), or on a car's throw lies on
 * its ragdoll (ADR-0118), and then holds that pose for as long as the view is there: past the
 * 7.35 s after which the renderer used to sink and dispose a removed one. The hips lie within
 * 0.6 m of the entity, as picking it up (1.6 m from the entity) and finding it need. Picked up it
 * is a body on the shoulder, and despawned off it (into a hiding place) it goes at once. Cleared
 * away by the simulation (E2) it sinks into the ground for 1.2 s and goes. Made dead (a load, a
 * chunk back) it lies as it lay when its view went, else in the death clip's last pose off the
 * walls (G-1169).
 */

const DT = 1 / 30;
/** Seconds watched: past the old fall, linger and sinking (0.65 + 5.5 + 1.2 = 7.35 s). */
const WATCH = 8;
const NEAR_HIPS = 0.6;

const viewsOn = (scene: Scene, wall?: WallProbe) =>
  new CharacterViews({
    ...(wall ? { wall } : {}),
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

  it("shot with its back to a wall 0.6 m behind it, it lies off the wall (G-1152)", () => {
    const lies = (wall?: WallProbe): number => {
      const views = viewsOn(new Scene(new NullEngine()), wall);
      const alive: Transform = { position: { x: 0, y: 0, z: 0 }, yaw: Math.PI, pitch: 0, speed: 0 };
      views.spawn(7, { kind: "enemy", preset: "ganger" }, alive);
      watch(views, 7, alive, 0.2);
      watch(views, 7, deadOf(alive), 4);
      const rig = views.rigOf(7)!;
      return Math.max(...[rig.head, rig.kneeL, rig.kneeR, rig.wristL, rig.wristR].map((n) => worldAt(rig, n).z));
    };
    expect(lies()).toBeGreaterThan(0.9);
    expect(lies(wallTo({ x: 0, z: 1 }, 0.6))).toBeLessThan(0.5);
  });

  it("twelve shot at once by a wall all lie off it, no more than two of them looking for it in a frame (G-1152)", () => {
    let rays = 0;
    const wall = wallTo({ x: 0, z: 1 }, 0.6);
    const views = viewsOn(new Scene(new NullEngine()), (o, d, max) => {
      rays++;
      return wall(o, d, max);
    });
    const at = (i: number): Transform => ({ position: { x: i * 3, y: 0, z: 0 }, yaw: Math.PI, pitch: 0, speed: 0 });
    const all = Array.from({ length: 12 }, (_, i) => i);
    for (const i of all) views.spawn(20 + i, { kind: "enemy", preset: "ganger" }, at(i));
    views.update(DT);
    const frames = Array.from({ length: 4 / DT }, () => {
      rays = 0;
      for (const i of all) views.move(20 + i, deadOf(at(i)));
      // One ray down to the ground each as they die.
      const down = rays;
      views.update(DT);
      return rays - down;
    });
    expect(frames.filter((n) => n > 0)).toHaveLength(6);
    expect(Math.max(...frames)).toBeLessThan(2 * 500);
    for (const i of all) {
      const rig = views.rigOf(20 + i)!;
      expect(Math.max(...[rig.head, rig.kneeL, rig.kneeR, rig.wristL, rig.wristR].map((n) => worldAt(rig, n).z)), `${i}`).toBeLessThan(0.6);
    }
  });

  it("falling, picked up it is a body on the shoulder; despawned off it (into a hiding place) it goes at once", () => {
    const views = viewsOn(new Scene(new NullEngine()));
    const at = { x: 0, y: 0, z: 2 };
    const alive: Transform = { position: at, yaw: 0, pitch: 0, speed: 0 };
    views.spawn(1, { kind: "heroine" }, { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 });
    views.spawn(7, { kind: "enemy", preset: "ganger" }, alive);
    watch(views, 7, alive, 0.2);
    const rig = views.rigOf(7)!;
    watch(views, 7, deadOf(alive), 1);
    expect(rig.dying).not.toBeNull();
    // On the followed one's spot (the simulation's carried body): a body on her shoulder, no longer held.
    watch(views, 7, deadOf({ position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 }), 1);
    expect(rig.carried).toBeGreaterThan(0.99);
    expect(rig.dying).toBeNull();
    views.despawn(7, true);
    expect(rig.root.isDisposed()).toBe(true);
  });

  it("made dead on her shoulder (a load while she carries it), it hangs there from the start", () => {
    const views = viewsOn(new Scene(new NullEngine()));
    const at: Transform = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };
    views.spawn(1, { kind: "heroine" }, at);
    views.spawn(7, { kind: "enemy", preset: "ganger" }, deadOf(at));
    const rig = views.rigOf(7)!;
    expect(rig.dying).toBeNull();
    expect(rig.carried).toBe(1);
    // One made dead beside her lies.
    views.spawn(8, { kind: "enemy", preset: "ganger" }, deadOf({ ...at, position: { x: 3, y: 0, z: 0 } }));
    expect(views.rigOf(8)!.dying).not.toBeNull();
  });
});

describe("a corpse the simulation cleared away (ADR-0119 E2)", () => {
  it("sinks into the ground for 1.2 s in the pose it lies in and then goes; streamed out it goes at once", () => {
    const views = viewsOn(new Scene(new NullEngine()));
    const at = { x: 0, y: 0, z: 2 };
    const alive: Transform = { position: at, yaw: 0, pitch: 0, speed: 0 };
    views.spawn(1, { kind: "heroine" }, { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 });
    views.spawn(7, { kind: "enemy", preset: "ganger" }, alive);
    watch(views, 7, alive, 0.2);
    const rig = views.rigOf(7)!;
    watch(views, 7, deadOf(alive), 4);
    const lying = rig.root.position.y;
    const head = worldAt(rig, rig.head);
    views.despawn(7, true);
    expect(views.has(7)).toBe(false);
    expect(rig.root.isDisposed()).toBe(false);
    for (let i = 0; i < 1 / DT; i++) views.update(DT);
    // A second in: half a metre down, the pose kept (the head as far from the hips as it lay).
    expect(rig.root.isDisposed()).toBe(false);
    expect(lying - rig.root.position.y).toBeCloseTo(0.5, 2);
    expect(head.y - worldAt(rig, rig.head).y).toBeCloseTo(lying - rig.root.position.y, 2);
    for (let i = 0; i < 0.3 / DT; i++) views.update(DT);
    expect(rig.root.isDisposed()).toBe(true);
    // Made dead (a load) and cleared away: it sinks too.
    views.spawn(8, { kind: "enemy", preset: "ganger" }, deadOf(alive));
    const made = views.rigOf(8)!;
    views.despawn(8, true);
    expect(made.root.isDisposed()).toBe(false);
    views.clear();
    expect(made.root.isDisposed()).toBe(true);
    // Its chunk asleep (no exit): at once.
    views.spawn(9, { kind: "enemy", preset: "ganger" }, deadOf(alive));
    const slept = views.rigOf(9)!;
    views.despawn(9, false);
    expect(slept.root.isDisposed()).toBe(true);
  });
});

/** A flat wall `d` m from the origin across the way `n` (unit, horizontal), for `layBody`'s rays (G-458). */
const wallTo =
  (n: { x: number; z: number }, d: number): WallProbe =>
  (o, dir, max) => {
    const along = dir.x * n.x + dir.z * n.z;
    if (along <= 1e-6) return null;
    const t = (d - (o.x * n.x + o.z * n.z)) / along;
    return t >= 0 && t <= max ? t : null;
  };

describe("corpses made dead (a load, a chunk back; G-1169)", () => {
  it("lie in the death clip's last pose, turned off a wall 0.6 m away on any side (G-458)", () => {
    for (const n of [{ x: 1, z: 0 }, { x: -1, z: 0 }, { x: 0, z: 1 }, { x: 0, z: -1 }]) {
      const views = viewsOn(new Scene(new NullEngine()), wallTo(n, 0.6));
      const body = deadOf({ position: { x: 0, y: 0, z: 0 }, yaw: 0.3, pitch: 0, speed: 0 });
      views.spawn(7, { kind: "enemy", preset: "ganger" }, body);
      const rig = views.rigOf(7)!;
      const side = `wall ${n.x},${n.z}`;
      expect(rig.knockout, side).toBe(0);
      const head = worldAt(rig, rig.head);
      watch(views, 7, body, 2);
      expect(Vector3.Distance(worldAt(rig, rig.head), head), `${side}: still`).toBeLessThan(1e-6);
      expect(head.y, `${side}: on the ground`).toBeLessThan(0.3);
      expect(rig.root.position.y, side).toBeCloseTo(0, 5);
      const joints = [rig.head, rig.kneeL, rig.kneeR, rig.elbowL, rig.elbowR, rig.wristL, rig.wristR];
      const deepest = Math.max(...joints.map((j) => worldAt(rig, j)).map((p) => p.x * n.x + p.z * n.z - 0.6));
      expect(deepest, `${side}: into the wall`).toBeLessThan(0);
    }
  });

  it("five made in one frame all lie off the wall: a load does not wait its turn as those shot do", () => {
    const views = viewsOn(new Scene(new NullEngine()), wallTo({ x: 0, z: 1 }, 0.6));
    const ids = [30, 31, 32, 33, 34];
    for (const id of ids) views.spawn(id, { kind: "enemy", preset: "ganger" }, deadOf({ position: { x: id * 3, y: 0, z: 0 }, yaw: Math.PI, pitch: 0, speed: 0 }));
    for (const id of ids) {
      const rig = views.rigOf(id)!;
      expect(Math.max(...[rig.head, rig.kneeL, rig.kneeR, rig.wristL, rig.wristR].map((n) => worldAt(rig, n).z)), `${id}`).toBeLessThan(0.6);
    }
  });

  const AT = { x: 0.3, y: 0, z: -1.2 };
  const ALIVE: Transform = { position: AT, yaw: 0.4, pitch: 0, speed: 0 };
  const jointsOf = (rig: CharacterRig): Vector3[] => [rig.body, rig.head, rig.kneeL, rig.kneeR, rig.elbowL, rig.elbowR, rig.wristL, rig.wristR].map((n) => worldAt(rig, n, new Vector3(0, -0.1, 0)));
  const apartMost = (a: readonly Vector3[], b: readonly Vector3[]): number => Math.max(...a.map((p, i) => Vector3.Distance(p, b[i]!)));
  /** Shot from behind with a wall ahead, watched for `seconds`. */
  const shot = (seconds: number) => {
    const views = viewsOn(new Scene(new NullEngine()), wallTo({ x: 0, z: 1 }, -0.6));
    views.spawn(7, { kind: "enemy", preset: "ganger" }, ALIVE);
    watch(views, 7, ALIVE, 0.2);
    noteHit(views.rigOf(7)!, { x: AT.x - Math.sin(0.4) * 0.3, y: 1.2, z: AT.z - Math.cos(0.4) * 0.3 }, false);
    watch(views, 7, deadOf(ALIVE), seconds);
    return views;
  };

  it("lie as they lay when the view went, under another id too, and are picked up from there", () => {
    const views = shot(4);
    const lay = jointsOf(views.rigOf(7)!);
    views.despawn(7, false);
    views.spawn(7, { kind: "enemy", preset: "ganger" }, deadOf(ALIVE));
    expect(apartMost(jointsOf(views.rigOf(7)!), lay)).toBeLessThan(1e-3);
    views.clear();
    views.spawn(12, { kind: "enemy", preset: "ganger" }, deadOf(ALIVE));
    watch(views, 12, deadOf(ALIVE), 1);
    const rig = views.rigOf(12)!;
    expect(apartMost(jointsOf(rig), lay)).toBeLessThan(1e-3);
    // Picked up it comes round to the carrier from the way it lay: no turn in a frame.
    const turned = rig.root.rotation.y;
    expect(Math.abs(turned - ALIVE.yaw)).toBeGreaterThan(0.2);
    views.spawn(1, { kind: "heroine" }, { ...ALIVE });
    watch(views, 12, deadOf(ALIVE), DT);
    expect(rig.carried).toBeGreaterThan(0);
    expect(Math.abs(rig.root.rotation.y - turned)).toBeLessThan(0.4);
  });

  it.each([3, 5.9, -3.4, 9, 0.4 + 6 * Math.PI])("facing %f, up to half a turn and past it, they come round to the carrier the way they would have gone at once", (yaw) => {
    const alive: Transform = { ...ALIVE, yaw };
    /** How far it turns round to the carrier, back from its chunk or never away. */
    const turns = (back: boolean, wall?: WallProbe): number => {
      const views = viewsOn(new Scene(new NullEngine()), wall);
      views.spawn(7, { kind: "enemy", preset: "ganger" }, alive);
      watch(views, 7, alive, 0.2);
      watch(views, 7, deadOf(alive), 4);
      if (back) {
        views.despawn(7, false);
        views.spawn(7, { kind: "enemy", preset: "ganger" }, deadOf(alive));
      }
      const rig = views.rigOf(7)!;
      views.spawn(1, { kind: "heroine" }, { ...alive });
      let [was, sum] = [rig.root.rotation.y, 0];
      watch(views, 7, deadOf(alive), 1.5, () => {
        const by = rig.root.rotation.y - was;
        sum += Math.abs(Math.atan2(Math.sin(by), Math.cos(by)));
        was = rig.root.rotation.y;
      });
      expect(rig.carried).toBeGreaterThan(0.99);
      return sum;
    };
    expect(turns(true)).toBeLessThan(0.01);
    // A wall behind it, for the clip that falls on its back.
    const wall = wallTo({ x: -Math.sin(yaw), z: -Math.cos(yaw) }, 0.6 - ALIVE.position.x * Math.sin(yaw) - ALIVE.position.z * Math.cos(yaw));
    const [back, stayed] = [turns(true, wall), turns(false, wall)];
    expect(stayed).toBeGreaterThan(1);
    expect(back).toBeCloseTo(stayed, 2);
  });

  it("gone in the middle of the fall, they are back at its end", () => {
    const whole = shot(4);
    const views = shot(1);
    views.despawn(7, false);
    views.spawn(7, { kind: "enemy", preset: "ganger" }, deadOf(ALIVE));
    expect(views.rigOf(7)!.root.position.y).toBeCloseTo(0, 5);
    // The feet of a fall stepped through in one frame stand a little elsewhere.
    expect(apartMost(jointsOf(views.rigOf(7)!), jointsOf(whole.rigOf(7)!))).toBeLessThan(0.15);
  });

  it("killed in a grab or knocked out, they are back in the knockout's pose they lay in", () => {
    const views = viewsOn(new Scene(new NullEngine()));
    const out: Transform = { ...ALIVE, unconscious: true };
    views.spawn(7, { kind: "enemy", preset: "ganger" }, ALIVE);
    watch(views, 7, out, 3);
    watch(views, 7, deadOf(ALIVE), 1);
    const lay = jointsOf(views.rigOf(7)!);
    views.despawn(7, false);
    views.spawn(7, { kind: "enemy", preset: "ganger" }, deadOf(ALIVE));
    watch(views, 7, deadOf(ALIVE), 1);
    expect(apartMost(jointsOf(views.rigOf(7)!), lay)).toBeLessThan(1e-3);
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

import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { Transform } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterDeaths } from "../src/renderer/character-deaths";
import { CharacterViews } from "../src/renderer/character-views";
import { type Box, GROUND, box, boxProbe } from "./box-world";
import { figure } from "./stance-rig";

/*
 * G-481: the picture left the body of one killed in a jump or on a ladder lying in the air. It falls to the first ground
 * under it, the street, a roof or a footbridge, as it goes down. The simulation's body falls too, quicker (`GRAVITY` of its
 * movement): the picture comes down after it, to where it lies (G-2195).
 */

const DT = 1 / 60;
const LIFT = 0.12;
/** The sidewalk's lift, on the street alone (`groundLift`). */
const lift = (_x: number, y: number): number => (Math.abs(y) < 0.3 ? LIFT : 0);

/** The simulation's gravity (m/s²). */
const SIM_GRAVITY = 20;

/** Killed `high` over the street, `more` saying how it hung there: the height of the body's root over time, and where the head ends. The simulation's body comes down to `floor`. */
const killed = (high: number, more: Partial<Transform>, boxes: readonly Box[] = [GROUND], floor = 0) => {
  const scene = new Scene(new NullEngine());
  const views = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(0, 4, -6) } } as unknown as CameraRig,
    cameraTarget: () => 1,
    lift,
    wall: boxProbe(boxes),
  });
  const alive: Transform = { position: { x: 0, y: high, z: 0 }, yaw: 0, pitch: 0, speed: 0, ...more };
  const dead: Transform = { position: alive.position, yaw: 0, pitch: 0, speed: 0, unconscious: true, dead: true };
  /** The simulation's body `s` seconds after the death. */
  const fallen = (t: Transform, s: number): Transform => ({ ...t, position: { ...t.position, y: Math.max(Math.min(floor, high), high - (SIM_GRAVITY * s * s) / 2) } });
  const spawned = (t: Transform) => {
    views.spawn(7, { kind: "enemy", preset: "ganger" }, t);
    return views.rigOf(7)!;
  };
  const rig = spawned(alive);
  const run = (t: Transform, seconds: number): number[] =>
    Array.from({ length: Math.round(seconds / DT) }, (_, i) => {
      expect(views.move(7, t.dead ? fallen(t, i * DT) : t), "it has a view, dead or alive").toBe(true);
      views.update(DT);
      return rig.root.position.y;
    });
  run(alive, 0.3);
  const down = run(dead, 5);
  rig.root.computeWorldMatrix(true);
  rig.body.computeWorldMatrix(true);
  rig.head.computeWorldMatrix(true);
  const head = rig.head.getAbsolutePosition().y;
  views.despawn(7, false);
  views.clear();
  // A page loaded anew: nothing known of it but where it is.
  const loaded = new CharacterViews({ scene, materials: new ToonMaterials(scene), shadow: { addCaster: () => undefined } as unknown as MoonShadow, camera: { camera: { position: new Vector3(0, 4, -6) } } as unknown as CameraRig, cameraTarget: () => 1, lift, wall: boxProbe(boxes) });
  loaded.spawn(8, { kind: "enemy", preset: "ganger" }, fallen(dead, 60));
  return { down, rests: down.at(-1)!, head, loaded: loaded.rigOf(8)!.root.position.y };
};

describe("killed off the ground (G-481)", () => {
  it("in a jump it comes down to the street as a thing falls, and lies there; loaded, it lies there at once", () => {
    const { down, rests, head, loaded } = killed(2, { air: 1 });
    expect(rests).toBeCloseTo(LIFT, 4);
    expect(loaded).toBeCloseTo(LIFT, 4);
    expect(head).toBeLessThan(0.45);
    // 1.88 m take 0.62 s: no jump at the start or the end, and faster as it goes.
    expect(down[Math.round(0.3 / DT) - 1]).toBeCloseTo(2 - (9.81 * 0.3 * 0.3) / 2, 1);
    expect(down[Math.round(0.55 / DT)]).toBeGreaterThan(0.3);
    expect(down[Math.round(0.66 / DT)]).toBeCloseTo(LIFT, 4);
  });

  it("on a ladder it comes down on the roof or the footbridge under it, not on the street", () => {
    const ladder = { climb: 0.5 } as const;
    expect(killed(7, ladder, [GROUND, box(-5, 5, 0, 4, -5, 5)], 4).rests).toBeCloseTo(4, 4);
    const bridge = killed(7, ladder, [GROUND, box(-1, 1, 4.8, 5, -9, 9)], 5);
    expect(bridge.rests).toBeCloseTo(5, 4);
    expect(bridge.loaded).toBeCloseTo(5, 4);
  });

  it("a hand over the ground in a jump it comes down that hand; on a step of 0.17 m it lies on the step", () => {
    const step = (y: number): Box[] => [box(-9, 9, -1, y, -9, 9)];
    expect(killed(1.1, { air: 0.2 }, step(1), 1).rests).toBeCloseTo(1, 4);
    expect(killed(1.17, {}, step(1), 1.17).rests).toBeCloseTo(1.17, 4);
    expect(killed(1.24, {}, step(1), 1).rests).toBeCloseTo(1, 4);
  });

  it("over no ground known within 60 m it lies where it died", () => {
    expect(killed(70, { air: 1 }, [GROUND], 70).rests).toBeCloseTo(70, 4);
    expect(killed(50, { air: 1 }).rests).toBeCloseTo(LIFT, 4);
  }, 10_000);

  it.each([
    ["on a bench the rays for walls pass, it lies on the bench", 0.5, {}, 0.5],
    ["in a jump over that bench it comes down on it", 1.6, { air: 1 }, 0.5],
  ] as const)("%s, loaded too (G-2195)", (_, high, more, floor) => {
    const { rests, loaded } = killed(high, more, [GROUND], floor);
    expect(rests).toBeCloseTo(floor, 4);
    expect(loaded).toBeCloseTo(floor, 4);
  });
});

describe("a body and its picture (G-2195)", () => {
  const at = (x: number, y: number, z = 0): Transform => ({ position: { x, y, z }, yaw: 0, pitch: 0, speed: 0, unconscious: true, dead: true });
  /** A man at (3, 1, 2) on a floor at 0.83 m, his ragdoll holding him or not; the sidewalk lifts feet on the street where `x` is over 2 and `z` over 1. */
  const dead = (ragdoll: boolean) => {
    const { rig } = figure("man", 0, "nothing", 0.1);
    rig.root.position.set(3, 1, 2);
    const deaths = new CharacterDeaths(() => undefined, () => ragdoll, () => true, boxProbe([GROUND, box(-9, 9, 0, 0.83, -9, 9)]), (x, y, z) => (x > 2 && z > 1 && y < 0.3 ? LIFT : 0));
    return { rig, deaths };
  };
  const run = (deaths: CharacterDeaths, seconds: number): void => {
    for (let t = 0; t < seconds; t += DT) deaths.update(DT);
  };

  it("lying still it goes where the body goes, as the sidewalk lifts it there", () => {
    const { rig, deaths } = dead(false);
    deaths.keep(rig, false);
    deaths.follow(rig, at(3, 1, 2));
    run(deaths, 5);
    expect(rig.root.position.y).toBeCloseTo(1, 4);
    deaths.follow(rig, at(3, 0.1, 2));
    expect(rig.root.position.y).toBeCloseTo(0.1 + LIFT, 4);
  });

  it("on its ragdoll it stays where that has it", () => {
    const { rig, deaths } = dead(true);
    deaths.keep(rig, true);
    deaths.follow(rig, at(3, 1, 2));
    run(deaths, 1);
    deaths.follow(rig, at(3, 0, 2));
    expect(rig.root.position.y).toBeCloseTo(1, 4);
  });

  it("off a wall it comes by its height where it lies: up on that step, not from the ground under it", () => {
    // Before and behind him a ledge as thick as a hand, 0.3 m over the step: a ray from the ground 0.17 m lower goes under it.
    for (const yaw of [0, 3.1]) {
      const { rig } = figure("man", 0, "nothing", 0.1);
      rig.root.position.y = 1;
      rig.root.rotation.y = yaw;
      const deaths = new CharacterDeaths(() => undefined, undefined, undefined, boxProbe([box(-9, 9, 0, 0.83, -9, 9), box(-9, 9, 1.25, 1.35, 0.5, 2), box(-9, 9, 1.25, 1.35, -2, -0.5)]));
      deaths.keep(rig, false);
      run(deaths, 5);
      expect(Math.abs(rig.root.rotation.y - yaw) + Math.hypot(rig.root.position.x, rig.root.position.z), `facing ${yaw}`).toBeGreaterThan(0.05);
    }
  });

  it("one the simulation removed lies on the step of 0.17 m its feet were on", () => {
    const { rig, deaths } = dead(false);
    deaths.fall(rig);
    run(deaths, 1.5);
    expect(rig.root.position.y).toBeCloseTo(1, 4);
  });
});

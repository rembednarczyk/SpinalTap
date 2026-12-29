import { describe, expect, it } from "vitest";
import type { ActivityId, CameraMode, EffectDescriptor, EntityId, RenderPort, Transform, ViewDescriptor } from "@seki/core";
import { FixedStepLoop, RenderSync, Simulation } from "../src";
import { input, streetSim } from "./helpers";

class FakeRenderPort implements RenderPort {
  readonly views = new Map<EntityId, ViewDescriptor>();
  readonly transforms = new Map<EntityId, Transform>();
  camera: EntityId | null = null;
  mode: CameraMode = "FPP";
  effects: EffectDescriptor[] = [];
  spawn(id: EntityId, view: ViewDescriptor, t: Transform) { this.views.set(id, view); this.transforms.set(id, t); }
  updateTransform(id: EntityId, t: Transform) { this.transforms.set(id, t); }
  despawn(id: EntityId) { this.views.delete(id); this.transforms.delete(id); }
  clear() { this.views.clear(); this.transforms.clear(); }
  setCameraMode(mode: CameraMode) { this.mode = mode; }
  attachCamera(id: EntityId) { this.camera = id; }
  playEffect(e: EffectDescriptor) { this.effects.push(e); }
  setAppearance() {}
  readonly activities: [EntityId, ActivityId | null][] = [];
  setActivity(id: EntityId, a: ActivityId | null) { this.activities.push([id, a]); }
}

describe("FixedStepLoop", () => {
  it("runs a fixed number of steps for the elapsed time and reports alpha", () => {
    let now = 0;
    const alphas: number[] = [];
    let steps = 0;
    const loop = new FixedStepLoop({ now: () => now }, { update: () => steps++, render: (a) => alphas.push(a) }, 10, 5);
    loop.frame();
    now = 25;
    expect(loop.frame()).toBe(2);
    expect(alphas.at(-1)).toBeCloseTo(0.5);
    now = 1000;
    expect(loop.frame()).toBe(5);
    expect(alphas.at(-1)).toBe(0);
    loop.paused = true;
    now = 2000;
    expect(loop.frame()).toBe(0);
    expect(steps).toBe(7);
  });

  /** A loop of 10 ms steps whose world stands when told; `at` runs a frame at that time and gives the picture's place. */
  const standing = () => {
    const world = { now: 0, steps: 0, stands: false, onUpdate: () => {} };
    let alpha = -1;
    const update = () => {
      world.onUpdate();
      if (!world.stands) world.steps++;
    };
    const loop = new FixedStepLoop({ now: () => world.now }, { update, render: (a) => (alpha = a), stands: () => world.stands }, 10, 5);
    loop.frame();
    const at = (now: number): number => {
      world.now = now;
      loop.frame();
      return alpha;
    };
    return { world, at };
  };

  it("holds the picture where it was while the world stands, and goes on from there with nothing made up (G-1941)", () => {
    const { world, at } = standing();
    expect(at(27)).toBeCloseTo(0.7);
    world.stands = true;
    for (const t of [31, 38, 45, 200, 203]) expect(at(t)).toBeCloseTo(0.7);
    expect(world.steps).toBe(2);
    world.stands = false;
    // The frame that finds it going again: the time since the last one, long as it was, was the pause's.
    expect(at(280)).toBeCloseTo(0.7);
    expect(world.steps).toBe(2);
    expect(at(282)).toBeCloseTo(0.9);
    expect(at(284)).toBeCloseTo(0.1);
    expect(world.steps).toBe(3);
  });

  it("ends the step it was in when the world stops within an update, and starts the next when it goes on within one", () => {
    const { world, at } = standing();
    expect(at(19)).toBeCloseTo(0.9);
    // The pad's Start, read by the update: that update steps nothing, so the picture must not fall back to 0.3.
    world.onUpdate = () => (world.stands = true);
    expect(at(23)).toBe(1);
    for (const t of [27, 34, 90]) expect(at(t)).toBe(1);
    expect(world.steps).toBe(1);
    world.onUpdate = () => (world.stands = false);
    expect(at(101)).toBe(0);
    expect(world.steps).toBe(2);
    expect(at(105)).toBeCloseTo(0.4);
  });
});

describe("RenderSync", () => {
  it("spawns, interpolates, despawns and attaches the camera through the port", () => {
    const port = new FakeRenderPort();
    const sync = new RenderSync(port);
    const sim = streetSim({ seed: 3 });
    sync.sync(sim.world, 0);
    const player = sim.player()!;
    expect(port.camera).toBe(player.id);
    expect(port.views.get(player.id)).toEqual({ kind: "heroine" });

    sim.step(input({ moveZ: 1 }));
    sync.sync(sim.world, 0.5);
    // The first step brings the background passers-by in (ADR-0040), those far off one a picture (G-2249).
    const viewCount = [...sim.world.with("view")].length;
    for (let i = 0; i < viewCount; i++) sync.sync(sim.world, 0.5);
    expect(port.views.size).toBe(viewCount);
    const t = port.transforms.get(player.id)!;
    expect(t.position.z).toBeCloseTo((player.prevPosition.z + player.position.z) / 2);
    expect(t.speed).toBeGreaterThan(3);

    // Any drawn thing but the player: on Plac Litewski, the wreck or a prop of the square.
    const guard = [...sim.world].find((e) => e.view && !e.player && e.view.kind !== "crowd")!;
    sim.world.remove(guard);
    sync.sync(sim.world, 0);
    expect(port.views.has(guard.id)).toBe(false);
    expect(port.views.size).toBe(viewCount - 1);

    sync.reset();
    expect(port.views.size).toBe(0);
  });
});

describe("RenderSync and activities (ADR-0040)", () => {
  it("sends an activity once when it starts, null when it stops, nothing in between", () => {
    const port = new FakeRenderPort();
    const sync = new RenderSync(port);
    const sim = Simulation.create({ seed: 3 });
    sim.step();
    sync.sync(sim.world, 0);
    sim.step();
    sync.sync(sim.world, 0);
    const doing = [...sim.world].filter((e) => e.activity);
    expect(doing.length).toBeGreaterThan(0);
    const first = doing[0]!;
    expect(port.activities.filter(([id]) => id === first.id)).toEqual([[first.id, first.activity]]);
    sync.sync(sim.world, 0);
    expect(port.activities.filter(([id]) => id === first.id)).toHaveLength(1);
    delete first.activity;
    sync.sync(sim.world, 0);
    expect(port.activities.at(-1)).toEqual([first.id, null]);
  });
});

describe("RenderSync and the grab (ADR-0075 stage 2)", () => {
  it("gives the player and the target the grab's phase, a still target too, and takes it back at the end", () => {
    const port = new FakeRenderPort();
    const sync = new RenderSync(port);
    const sim = streetSim({ seed: 3 });
    sim.step();
    const player = sim.player()!;
    const at = { x: player.position.x, y: player.position.y, z: player.position.z + 1 };
    // A still target (no velocity): it gets transforms only when its grab changes.
    const still = sim.world.add({ id: 77_777, position: at, prevPosition: at, yaw: 0, prevYaw: 0, pitch: 0, view: { kind: "enemy", preset: "corpo" } });
    sync.sync(sim.world, 0);
    expect(port.transforms.get(still.id)?.grab).toBeUndefined();
    sync.sync(sim.world, 0, undefined, undefined, { target: still.id, phase: "grab", lethal: null });
    expect(port.transforms.get(player.id)?.grab).toBe("hold");
    expect(port.transforms.get(still.id)?.grab).toBe("hold");
    sync.sync(sim.world, 0, undefined, undefined, { target: still.id, phase: "finish", lethal: false });
    expect(port.transforms.get(still.id)?.grab).toBe("choke");
    sync.sync(sim.world, 0, undefined, undefined, { target: still.id, phase: "finish", lethal: true });
    expect(port.transforms.get(player.id)?.grab).toBe("kill");
    expect(port.transforms.get(still.id)?.grab).toBe("kill");
    // Nobody else is in it.
    expect([...port.transforms].filter(([, t]) => t.grab).map(([id]) => id).sort()).toEqual([player.id, still.id].sort());
    sync.sync(sim.world, 0, undefined, undefined, null);
    expect(port.transforms.get(player.id)?.grab).toBeUndefined();
    expect(port.transforms.get(still.id)?.grab).toBeUndefined();
  });
});

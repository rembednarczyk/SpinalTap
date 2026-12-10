import type { ActivityId, ActivityOptions, CameraMode, EntityId, RenderPort } from "@seki/core";
import { World } from "miniplex";
import { describe, expect, it } from "vitest";
import { ACTIVITY_SPOTS } from "../src/content/activity-spots";
import { RenderSync } from "../src/presentation/render-sync";
import { activityOf } from "../src/world/activity";
import type { Entity } from "../src/world/components";
import { passerbyEntity } from "../src/world/passersby";

/**
 * G-1162: a passer-by on a bench of the map sat on a stool-crate the renderer brought, because nothing told
 * it the seat was the bench's. The spot on the bench owns the seat (smart objects, The Sims: the object
 * offers the seat, the character only uses it), and the activity goes to the port with it.
 */

class ActivityPort implements RenderPort {
  readonly sent: [EntityId, ActivityId | null, ActivityOptions | undefined][] = [];
  mode: CameraMode = "TPP";
  spawn() {}
  updateTransform() {}
  despawn() {}
  clear() {}
  setCameraMode(mode: CameraMode) {
    this.mode = mode;
  }
  attachCamera() {}
  playEffect() {}
  setAppearance() {}
  setActivity(id: EntityId, activity: ActivityId | null, options?: ActivityOptions) {
    this.sent.push([id, activity, options]);
  }
}

const CLOCK = { seconds: 12 * 3600 };

describe("a seated character's seat (G-1162)", () => {
  it("a passer-by on a bench of Plac Litewski sits on the bench's seat, not a stool of its own", () => {
    const spot = ACTIVITY_SPOTS.find((s) => s.id === "pl-bench-4")!;
    const world = new World<Entity>();
    const e = world.add(passerbyEntity(9001, spot.chunk, 0, { spot, activity: "sit" }));
    e.activity = activityOf(e, CLOCK) ?? undefined;
    const port = new ActivityPort();
    new RenderSync(port).sync(world, 1);
    expect(port.sent).toEqual([[9001, "sit", { seat: "scene" }]]);
  });

  it("a named character sitting in its doorway, with no seat of the scene, keeps its stool", () => {
    const world = new World<Entity>();
    world.add({ id: 9002, position: { x: 0, y: 0, z: 0 }, prevPosition: { x: 0, y: 0, z: 0 }, yaw: 0, prevYaw: 0, pitch: 0, view: { kind: "npc", preset: "civilian" }, activity: "sit" });
    const port = new ActivityPort();
    new RenderSync(port).sync(world, 1);
    expect(port.sent).toEqual([[9002, "sit", undefined]]);
  });
});

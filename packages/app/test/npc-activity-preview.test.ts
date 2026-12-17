import { describe, expect, it } from "vitest";
import type { ActivityId, EntityId } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { FixedStepLoop } from "@seki/sim";
import { createUiStore } from "@seki/ui";
import { createDebugApi } from "../src/debug-api";
import { GameSession } from "../src/game-session";
import { FakeRender } from "./story-helpers";

/*
 * ADR-0128 stage 1: no routine carries yet, so the NPC preview of the debug API shows a carry on
 * a character the page picks (`__seki.activity(id, "carry_box")`), through the render port's
 * activity like the simulation's, and takes it off again.
 */

class ActivityRender extends FakeRender {
  readonly activities = new Map<EntityId, ActivityId | null>();
  setActivity(id: EntityId, activity: ActivityId | null) {
    this.activities.set(id, activity);
  }
}

describe("the NPC preview of a carry (ADR-0128 stage 1)", () => {
  it("puts the activity on the character through the render port and takes it off", () => {
    const render = new ActivityRender();
    const ui = createUiStore();
    const session = new GameSession({ render, audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(new MemorySaveStore()), ui, story: STORY_SOURCE, seed: () => 7, now: () => new Date(2026, 11, 17) });
    const seki = createDebugApi(session, ui, new FixedStepLoop({ now: () => 0 }, { update() {}, render() {} }), () => ({ fps: 0, frameTimeMs: 0, drawCalls: 0, activeMeshes: 0, activeTriangles: 0, totalMeshes: 0, materials: 0, textures: 0, skeletons: 0, nodes: 0, particles: 0, byName: {} }), () => {});
    seki.activity(41, "carry_box");
    expect(render.activities.get(41)).toBe("carry_box");
    seki.activity(41, "carry_bag");
    expect(render.activities.get(41)).toBe("carry_bag");
    seki.activity(41, null);
    expect(render.activities.get(41)).toBeNull();
  });
});

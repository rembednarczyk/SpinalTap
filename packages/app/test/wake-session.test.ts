import { beforeAll, describe, expect, it } from "vitest";
import { type ActivityId, type EntityId, EMPTY_INPUT, WAKE_SCENE } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { CLINIC_WAKE_SPOT, SIM_HZ } from "@seki/sim";
import { createUiStore } from "@seki/ui";
import { GameSession } from "../src/game-session";
import { CITY_BUILD_MS, FakeRender, allText, buildCity, steps } from "./story-helpers";

/*
 * The new game's first waking (decision of 17.12): she lies on the clinic's mattress and gets up (the
 * renderer's "wake" activity on the player), the player's keys wait meanwhile, and once she stands Mori
 * speaks first (`mori.wake_up`), with no key pressed.
 */

class ActivityRender extends FakeRender {
  readonly activities = new Map<EntityId, ActivityId | null>();
  setActivity(id: EntityId, activity: ActivityId | null) {
    this.activities.set(id, activity);
  }
}

const setup = (wake: boolean) => {
  const render = new ActivityRender();
  const ui = createUiStore();
  const persistence = new SavePersistence(new MemorySaveStore());
  const session = new GameSession({ render, audio: { play() {}, stopAll() {} }, persistence, ui, story: STORY_SOURCE, seed: () => 77, now: () => new Date(2026, 11, 17), wake });
  return { session, ui, render };
};

const forward = { ...EMPTY_INPUT, moveZ: 1 };

describe("the first waking (17.12)", () => {
  beforeAll(buildCity, CITY_BUILD_MS);

  it("holds her on the mattress while she gets up, then Mori speaks unasked", () => {
    const { session, ui, render } = setup(true);
    session.newGame();
    steps(session, 1);
    const player = session.sim.player()!;
    expect(render.activities.get(player.id)).toBe("wake");
    // The keys wait: walking forward the whole scene, she has not moved from where she stands up.
    steps(session, Math.round((WAKE_SCENE.total - 0.5) * SIM_HZ), forward);
    expect(Math.hypot(player.position.x - CLINIC_WAKE_SPOT.x, player.position.z - CLINIC_WAKE_SPOT.z)).toBeLessThan(0.01);
    expect(ui.getState().dialogue).toBeNull();
    steps(session, SIM_HZ);
    expect(render.activities.get(player.id)).toBeNull();
    expect(ui.getState().dialogue).not.toBeNull();
    expect(allText(ui)).toContain("Powoli, szwy na karku");
  });

  it("starts in control without it (specs, a fixed seed)", () => {
    const { session, ui, render } = setup(false);
    session.newGame();
    steps(session, 1);
    expect(render.activities.has(session.sim.player()!.id)).toBe(false);
    steps(session, Math.round((WAKE_SCENE.total + 1) * SIM_HZ));
    expect(ui.getState().dialogue).toBeNull();
  });
});

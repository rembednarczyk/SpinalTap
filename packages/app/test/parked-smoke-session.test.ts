import { beforeAll, describe, expect, it } from "vitest";
import { type AudioPort, EMPTY_INPUT, type EntityId, type Transform, type ViewDescriptor } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore } from "@seki/ui";
import { GameSession } from "../src/game-session";
import { CITY_BUILD_MS, FakeRender, buildCity, teleport } from "./story-helpers";

/*
 * A crashed parked car's damage reaches the picture (ADR-0130 stage 7): the game hands the session's damage of the
 * parked cars (`street.parkedDamage`, kept by their place, §4) to the scenery each frame, so the renderer gets the
 * car's transform again with it (its smoke); a load starts a session of its own, with no damage (the user's
 * decision 4 of 18.12, "Tylko w sesji").
 */

const audio: AudioPort = { play() {}, stopAll() {} };
const placeOf = (c: { readonly x: number; readonly z: number }) => `${c.x.toFixed(1)},${c.z.toFixed(1)}`;
/** A bay of the car park on Plac Zamkowy (`parked-taken-load-session`). */
const HIT = "733.0,217.0";

/** The parked cars' views by their place, with the damage last given to each. */
class ParkedRender extends FakeRender {
  readonly parked = new Map<string, EntityId>();
  override spawn(id: EntityId, view: unknown, t: Transform) {
    super.spawn(id, view, t);
    const v = view as ViewDescriptor;
    if (v.kind === "vehicle" && v.parked) this.parked.set(placeOf(t.position), id);
  }
  override clear() {
    this.parked.clear();
  }
  damageOf(place: string): number | undefined {
    const id = this.parked.get(place);
    return id === undefined ? undefined : this.transforms.get(id)?.damage;
  }
}

const frames = (session: GameSession, n: number) => {
  for (let i = 0; i < n; i++) {
    session.step(EMPTY_INPUT);
    session.render(1);
  }
};

describe("a crashed parked car's damage on screen (ADR-0130 stage 7)", () => {
  beforeAll(buildCity, CITY_BUILD_MS);

  it("goes to the renderer with the car's transform, and is gone after a load", async () => {
    const render = new ParkedRender();
    const session = new GameSession({ render, audio, persistence: new SavePersistence(new MemorySaveStore()), ui: createUiStore(), story: STORY_SOURCE, seed: () => 3, now: () => new Date(2026, 10, 24), traffic: "off" });
    session.newGame();
    teleport(session, 742, 230);
    frames(session, 2);
    expect(render.parked.has(HIT)).toBe(true);
    expect(render.damageOf(HIT)).toBeUndefined();
    await session.saves.saveAsync("whole");

    // A crash into it: the session's count of its place (`crashIntoParked`).
    session.sim.session.street.parkedDamage.set(HIT, 0.9);
    frames(session, 1);
    expect(render.damageOf(HIT)).toBe(0.9);

    expect(await session.saves.loadAsync("whole")).toBe(true);
    frames(session, 3);
    expect(session.sim.session.street.parkedDamage.size).toBe(0);
    expect(render.parked.has(HIT)).toBe(true);
    expect(render.damageOf(HIT)).toBeUndefined();
  });
});

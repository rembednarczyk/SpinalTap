import { describe, expect, it } from "vitest";
import { type AudioPort, type Weather, typicalWeather, weatherAt } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore } from "@seki/ui";
import { GameSession } from "../src/game-session";
import { FakeRender, setup, steps } from "./story-helpers";

/**
 * The sky of the running game (ADR-0112): the session reads it off its seed and the game clock and
 * hands it to the renderer and the sound when it moves, not every frame. Before, it always rained.
 */
describe("the weather in the running game (ADR-0112)", () => {
  /** A sound port that keeps the skies it was given. */
  const listening = () => {
    const skies: Weather[] = [];
    const sound: AudioPort = { play() {}, stopAll() {}, setWeather: (w) => skies.push(w) };
    return { sound, skies };
  };

  it("hands the renderer and the sound the run's sky at its clock", () => {
    const { sound, skies } = listening();
    const { session, render } = setup(undefined, sound, 77);
    session.newGame();
    steps(session, 1);
    const now = weatherAt(77, session.sim.clock);
    expect(render.weathers).toHaveLength(1);
    expect(render.weathers[0]!.id).toBe(now.id);
    expect(render.weathers[0]!.rain).toBeCloseTo(now.rain, 1);
    expect(skies).toEqual(render.weathers);
  });

  it("hands it on when it moves, not every frame", () => {
    const { session, render } = setup(undefined, undefined, 77);
    session.newGame();
    steps(session, 1);
    render.weathers.length = 0;
    for (let i = 0; i < 30; i++) steps(session, 1);
    // Half a game minute: the sky has not moved.
    expect(render.weathers.length).toBe(0);
    session.sim.enqueue({ type: "wait", minutes: 300 });
    steps(session, 1);
    expect(render.weathers.length).toBe(1);
    expect(render.weathers[0]).toEqual(weatherAt(77, session.sim.clock));
  });

  it("stops the rain on a dry hour and lets it fall on a wet one", () => {
    const { session, render } = setup(undefined, undefined, 77);
    session.newGame();
    steps(session, 1);
    const at = session.sim.clock.seconds;
    // The next dry and wet minutes of this run's sky, at most two days on.
    const next = (wet: boolean) => {
      for (let m = 1; m < 2 * 24 * 60; m++) if ((weatherAt(77, { seconds: at + m * 60 }).rain > 0.2) === wet) return m;
      throw new Error(`no ${wet ? "wet" : "dry"} minute`);
    };
    const dry = next(false);
    session.sim.enqueue({ type: "wait", minutes: dry });
    steps(session, 1);
    expect(render.weathers.at(-1)!.rain).toBe(0);
    const wet = next(true) - dry;
    session.sim.enqueue({ type: "wait", minutes: Math.max(1, wet) });
    steps(session, 1);
    expect(render.weathers.at(-1)!.rain).toBeGreaterThan(0);
  });

  it("holds the sky the debug page asks for (?weather=), whatever the clock says (G-1042)", () => {
    const render = new FakeRender();
    const silent: AudioPort = { play() {}, stopAll() {} };
    const session = new GameSession({ render, audio: silent, persistence: new SavePersistence(new MemorySaveStore()), ui: createUiStore(), story: STORY_SOURCE, seed: () => 77, now: () => new Date(2026, 9, 27), weather: "storm" });
    session.newGame();
    steps(session, 1);
    for (const minutes of [180, 600, 1_440]) {
      session.sim.enqueue({ type: "wait", minutes });
      steps(session, 1);
    }
    expect(render.weathers).toEqual([typicalWeather("storm")]);
  });
});

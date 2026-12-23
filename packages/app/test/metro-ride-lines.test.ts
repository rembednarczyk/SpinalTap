import { describe, expect, it } from "vitest";
import { type AudioPort, type DomainEvents, type DomainState, EventBus, METRO_READ_CPS, createDomainState } from "@seki/core";
import type { Simulation } from "@seki/sim";
import { createUiStore } from "@seki/ui";
import { MetroController } from "../src/controllers/metro-controller";
import type { RideScript } from "../src/controllers/metro-scenes";
import { type TimedLine, planRideLines } from "../src/presenters/metro-ride-lines";

/** The ride's lines in time and on screen (ADR-0117 §4), without a renderer. */

/** A line `id` that takes `seconds` to read. */
const say = (id: string, seconds: number) => ({ speaker: "S", text: id.padEnd(seconds * METRO_READ_CPS, ".") });
const ids = (lines: readonly TimedLine[]): string[] => lines.map((l) => l.text.replace(/\.+$/, ""));

/** Three stops: A and B on the way, D the destination, 2 s each; a scene of two lines, 2 s each. */
const CALLS = [[say("A", 2)], [say("B", 2)], [say("D", 2)]];
const SCENE = [say("s1", 2), say("s2", 2)];

describe("planRideLines", () => {
  it("calls the first stop, plays the scene, calls the rest and the destination last, spread over the ride", () => {
    const lines = planRideLines(CALLS, SCENE, 20);
    expect(ids(lines)).toEqual(["A", "s1", "s2", "B", "D"]);
    // 10 s of reading over 20 s of ride: every line twice its reading time.
    expect(lines.map((l) => l.at)).toEqual([0, 4, 8, 12, 16]);
  });

  it("drops the calls on the way, the last first, before a line of the scene: the scene plays whole", () => {
    expect(ids(planRideLines(CALLS, SCENE, 9))).toEqual(["A", "s1", "s2", "D"]);
    expect(ids(planRideLines(CALLS, SCENE, 7))).toEqual(["s1", "s2", "D"]);
  });

  it("calls the one stop of a ride first, then plays the scene", () => {
    expect(ids(planRideLines([[say("D", 2)]], SCENE, 7))).toEqual(["D", "s1", "s2"]);
  });
});

describe("the ride on screen", () => {
  const car = (script: RideScript) => {
    const bus = new EventBus<DomainEvents>();
    const ui = createUiStore({ screen: "playing" });
    const sim = { domain: createDomainState(), tick: 0, seed: 1 } as { domain: DomainState; tick: number; seed: number };
    const audio = { play() {}, stopAll() {} } as unknown as AudioPort;
    const calls: string[] = [];
    const scenes = {
      script: () => {
        calls.push("script");
        return script;
      },
      forget: () => void calls.push("forget"),
    };
    const focus = { panel() {}, settle() {} };
    const metro = new MetroController({ bus, sim: () => sim as unknown as Simulation, thisGame: () => () => true, ui, audio, focus, canOpen: () => true, guarded: () => false, scenes });
    return { bus, metro, sim, calls, caption: () => ui.getState().metroRide?.caption?.text ?? null };
  };

  it("shows each line from its own time in the script, not an even share of the ride", () => {
    const at = (text: string, t: number): TimedLine => ({ speaker: "S", text, at: t });
    const { bus, metro, caption } = car({ knot: null, lines: [at("first", 0), at("second", 0.5), at("third", 6)], cast: [] });
    bus.emit("MetroDeparted", { from: "kanal", to: "targ", seconds: 7 });
    expect(caption()).toBe("first");
    const seen: [number, string | null][] = [];
    for (const [dt, t] of [[0.4, 0.4], [0.2, 0.6], [5.3, 5.9], [0.2, 6.1]] as const) {
      metro.tick(dt);
      seen.push([t, caption()]);
    }
    expect(seen).toEqual([[0.4, "first"], [0.6, "second"], [5.9, "second"], [6.1, "third"]]);
  });

  // ADR-0117 §5: the same game, the same moment and the same memory give the same scene, so a new game
  // or a load starts with an empty memory, as after a reload of the page, and a ride loaded in the car too.
  it("forgets the last scenes on a new game or a load, before the script of a ride loaded in the car", () => {
    const { bus, metro, sim, calls } = car({ knot: null, lines: [], cast: [] });
    bus.emit("MetroDeparted", { from: "kanal", to: "targ", seconds: 7 });
    bus.emit("MetroArrived", { station: "targ" });
    metro.reset();
    expect(calls).toEqual(["script", "forget"]);
    sim.domain = { ...sim.domain, metro: { ride: { from: "targ", to: "doki", arriveTick: 300 } } };
    metro.reset();
    expect(calls).toEqual(["script", "forget", "forget", "script"]);
  });
});

import { describe, expect, it } from "vitest";
import { weatherAt } from "@seki/core";
import { Simulation } from "../src";
import { LEAST_SIGHT_SHARE, sightShareIn } from "../src/systems/ai/weather-sight";
import { emptySquare, enemyAt, secondsToAlarm } from "./stealth-scenes";

/*
 * ADR-0112 stage 3, the user's choice of 2.12: fog and smog cut how far a guard sees. Seed 7's
 * weather has full fog at 04:00 of day 2 and clear air at midnight before it (`weatherAt`).
 */
const FOG = { seconds: 100_800 };
const CLEAR = { seconds: 86_400 };

/** The empty square of the stealth tests at `clock`. */
const squareAt = (clock: { seconds: number }): Simulation => {
  const base = emptySquare(false);
  const snap = base.snapshot(null, "test", "");
  const sim = Simulation.fromSnapshot({ ...snap, domain: { ...snap.domain, clock } });
  for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
  return sim;
};

describe("sight in the weather (ADR-0112 stage 3)", () => {
  it("takes the scene's clocks from seed 7's weather: full fog at 04:00, clear air at midnight", () => {
    expect(weatherAt(7, FOG).fog).toBe(1);
    expect(weatherAt(7, CLEAR)).toMatchObject({ fog: 0, smog: 0 });
  });

  it("halves the range in full fog, cuts a third less in smog, never below the floor", () => {
    expect(sightShareIn(0, 0)).toBe(1);
    expect(sightShareIn(1, 0)).toBeCloseTo(0.5);
    expect(sightShareIn(0, 1)).toBeCloseTo(0.7);
    expect(sightShareIn(1, 1)).toBe(LEAST_SIGHT_SHARE);
  });

  it("a Tessen guard facing her sees her at 13 m in clear air, not in the fog", () => {
    const clear = squareAt(CLEAR);
    expect(secondsToAlarm(clear, enemyAt(clear, "tessen_guard", 13, true))).not.toBeNull();
    const fog = squareAt(FOG);
    expect(secondsToAlarm(fog, enemyAt(fog, "tessen_guard", 13, true))).toBeNull();
  });

  it("still sees her at 6 m in the fog: the fog hides her across the square, not close by", () => {
    const fog = squareAt(FOG);
    expect(secondsToAlarm(fog, enemyAt(fog, "tessen_guard", 6, true))).not.toBeNull();
  });
});

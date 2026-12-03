import { describe, expect, it } from "vitest";
import { weatherAt } from "@seki/core";
import type { Simulation } from "../src";
import { NOISE_LANDING, NOISE_SPRINT, NOISE_WALK } from "../src/systems/ai/ganger-hearing";
import { hearingShareIn } from "../src/systems/ai/weather-hearing";
import { collect, input, run } from "./helpers";
import { DRY_DUSK, emptySquare, enemyAt } from "./stealth-scenes";

/*
 * ADR-0112 stage 3, the user's choice of 3.12: the rain drowns the player's steps. Seed 7's
 * weather: dry at 17:00 of day 1, a drizzle at 21:00 (0.12), a storm's downpour at 17:40 of day 3
 * (0.86). The enemy stands north of her with its back to her, she moves east across its back.
 */
type Clock = { readonly seconds: number };
const DRY = { seconds: DRY_DUSK };
const DRIZZLE = { seconds: 75_600 };
const STORM = { seconds: 236_400 };

const WALK = input({ moveZ: 1 });
const SPRINT = input({ moveZ: 1, sprint: true });

/** The empty square at `clock`, nobody on it, the player facing east. */
const squareAt = (clock: Clock): Simulation => {
  const sim = emptySquare(false, 1, 7, clock.seconds);
  const p = sim.player()!;
  p.yaw = Math.PI / 2;
  p.prevYaw = p.yaw;
  return sim;
};

/** Whether a Hebi ganger `distance` m off hears her take one step of `frame` at `clock`. */
const hears = (clock: Clock, distance: number, frame = WALK): boolean => {
  const sim = squareAt(clock);
  const g = enemyAt(sim, "hebi_ganger", distance);
  sim.step(frame);
  return Boolean(g.ai!.lastKnown);
};

/** Whether a Hebi ganger `distance` m off hears her land from a jump at `clock`. */
const hearsLanding = (clock: Clock, distance: number): boolean => {
  const sim = squareAt(clock);
  const g = enemyAt(sim, "hebi_ganger", distance);
  sim.step(input({ jump: true }));
  const p = sim.player()!;
  for (let i = 0; i < 120 && p.fall !== undefined; i++) sim.step();
  expect(p.fall).toBeUndefined();
  return Boolean(g.ai!.lastKnown);
};

describe("hearing in the rain (ADR-0112 stage 3)", () => {
  it("takes the scene's clocks from seed 7's weather: dry and clear, a drizzle, a storm's downpour", () => {
    expect(weatherAt(7, DRY)).toMatchObject({ rain: 0, fog: 0, smog: 0 });
    expect(weatherAt(7, DRIZZLE)).toMatchObject({ id: "drizzle" });
    expect(weatherAt(7, STORM)).toMatchObject({ id: "storm" });
    expect(weatherAt(7, STORM).rain).toBeGreaterThan(0.8);
  });

  it("leaves the radius whole when dry, takes some 15% in a drizzle and half in the hardest downpour", () => {
    expect(hearingShareIn(0)).toBe(1);
    expect(hearingShareIn(0.1)).toBeCloseTo(0.85, 1);
    expect(hearingShareIn(0.45)).toBeGreaterThan(0.6);
    expect(hearingShareIn(0.45)).toBeLessThan(0.7);
    expect(hearingShareIn(1)).toBeCloseTo(0.5);
    for (let r = 0; r < 1; r += 0.05) expect(hearingShareIn(r + 0.05)).toBeLessThan(hearingShareIn(r));
  });

  it("a walk 0.7 of its radius off is heard dry, not in the downpour; close by it is", () => {
    expect(hears(DRY, 0.7 * NOISE_WALK)).toBe(true);
    expect(hears(STORM, 0.7 * NOISE_WALK)).toBe(false);
    expect(hears(STORM, 0.4 * NOISE_WALK)).toBe(true);
  });

  it("a drizzle falls between: a sprint 0.7 of its radius off is heard in it, 0.9 off only dry", () => {
    expect(hears(DRY, 0.9 * NOISE_SPRINT, SPRINT)).toBe(true);
    expect(hears(DRIZZLE, 0.9 * NOISE_SPRINT, SPRINT)).toBe(false);
    expect(hears(DRIZZLE, 0.7 * NOISE_SPRINT, SPRINT)).toBe(true);
    expect(hears(STORM, 0.7 * NOISE_SPRINT, SPRINT)).toBe(false);
  });

  it("a landing 0.7 of its radius off is heard dry, not in the downpour", () => {
    expect(hearsLanding(DRY, 0.7 * NOISE_LANDING)).toBe(true);
    expect(hearsLanding(STORM, 0.7 * NOISE_LANDING)).toBe(false);
  });

  it("a gunshot in the downpour alerts a ganger 15 m off as it does in the dry", () => {
    for (const clock of [DRY, STORM]) {
      const sim = squareAt(clock);
      const shots = collect(sim, "ShotFired");
      const g = enemyAt(sim, "hebi_ganger", 15);
      run(sim, 2, input({ fire: true }));
      expect(shots.length).toBeGreaterThan(0);
      expect(g.ai!.alerted).toBe(true);
    }
  });
});

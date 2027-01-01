import { BASE_STATS, type WornGarment } from "@seki/core";
import { footstepProfile } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { FULL_BAND, footstepVoice } from "../src/audio/footstep-voice";
import { MIN_STEP_GAP, stepInterval } from "../src/audio/footsteps";

const HEAVY: WornGarment[] = [
  { def: "tessen_helmet", rarity: "common", condition: 100 },
  { def: "tessen_vest", rarity: "common", condition: 100 },
  { def: "kevlar_pants", rarity: "common", condition: 100 },
];
const bare = (gait: "sneak" | "walk" | "sprint") => footstepProfile(BASE_STATS, [], gait);
const heavy = (gait: "sneak" | "walk" | "sprint") => footstepProfile(BASE_STATS, HEAVY, gait);
/** Her step at her gait's own speed. */
const at = (p: ReturnType<typeof bare>) => footstepVoice(p, p.speed);

describe("footstepVoice (ADR-0013, dopisek 13.12)", () => {
  it("without a profile follows the speed alone, as before", () => {
    expect(footstepVoice(undefined, 3.5)).toEqual({ gain: 3.5 / 6.5, rate: 1, cutoff: FULL_BAND, interval: stepInterval(3.5) });
    expect(footstepVoice(undefined, 1).gain).toBe(0.4);
  });

  it("a sneak is much quieter and muffled, a sprint loud and open", () => {
    const sneak = at(bare("sneak"));
    const walk = at(bare("walk"));
    const sprint = at(bare("sprint"));
    // At least 6 dB under the walk, which is under the sprint.
    expect(sneak.gain).toBeLessThanOrEqual(walk.gain / 2 + 1e-9);
    expect(walk.gain).toBeLessThan(sprint.gain);
    expect(sprint.gain).toBeCloseTo(1, 9);
    expect(sneak.cutoff).toBeLessThan(2000);
    expect(walk.cutoff).toBeGreaterThan(sneak.cutoff);
    expect(sprint.cutoff).toBe(FULL_BAND);
  });

  it("the gait, not the speed alone: a sneak at a walk's speed stays softer than the walk", () => {
    const walk = bare("walk");
    const sneak = footstepVoice(bare("sneak"), walk.speed);
    expect(sneak.gain).toBeLessThan(at(walk).gain);
    expect(sneak.cutoff).toBeLessThan(at(walk).cutoff);
  });

  it("armour makes the step heavier: lower, louder, the same timbre", () => {
    const light = at(bare("walk"));
    const armoured = at(heavy("walk"));
    expect(armoured.rate).toBeLessThan(light.rate);
    expect(light.rate).toBe(1);
    expect(armoured.gain).toBeGreaterThan(light.gain);
    expect(armoured.cutoff).toBe(light.cutoff);
    expect(at(heavy("sprint")).gain).toBeLessThanOrEqual(1);
  });

  it("spaces the steps by her stride over her speed, a half-pushed stick treading lighter", () => {
    const walk = bare("walk");
    expect(at(walk).interval).toBeCloseTo(walk.stride / walk.speed, 9);
    expect(footstepVoice(walk, walk.speed / 2).interval).toBeCloseTo((2 * walk.stride) / walk.speed, 9);
    expect(footstepVoice(walk, walk.speed / 2).gain).toBeCloseTo(at(walk).gain / 2, 9);
    expect(footstepVoice(walk, walk.speed / 4).gain).toBeCloseTo(at(walk).gain / 2, 9);
    expect(at(bare("sprint")).interval).toBeGreaterThanOrEqual(MIN_STEP_GAP);
    // Steps a minute on the clock's own: slower crouched, quicker sprinting.
    expect(at(bare("sneak")).interval).toBeGreaterThan(at(walk).interval);
    expect(at(bare("sprint")).interval).toBeLessThan(at(walk).interval);
  });
});

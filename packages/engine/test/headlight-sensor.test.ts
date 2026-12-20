import { describe, expect, it } from "vitest";
import {
  HEADLIGHTS_OFF,
  HEADLIGHTS_ON,
  MIN_ON,
  SWITCH_OFF,
  SWITCH_ON,
  THRESHOLD_SPREAD,
  darknessAt,
  headlightsOff,
  stepHeadlights,
  thresholdShift,
} from "../src/renderer/headlight-sensor";

/** The cars' twilight sensor (ADR-0134 stage 1, after PodRcr's headlights): hysteresis, spread by id, start and fade. */
describe("headlight sensor", () => {
  it("takes the night's dark or a roof's, the darker", () => {
    expect(darknessAt(1, false)).toBe(0);
    expect(darknessAt(0.3, false)).toBeCloseTo(0.7);
    expect(darknessAt(1, true)).toBe(1);
  });

  it("comes on past 0.4 of the dark and stays on down to 0.25 (hysteresis)", () => {
    const s = headlightsOff();
    stepHeadlights(s, 0.39, 0, 0.1);
    expect(s.on).toBe(false);
    stepHeadlights(s, 0.41, 0, 0.1);
    expect(s.on).toBe(true);
    // Between the two thresholds it holds what it was (past its least time on).
    stepHeadlights(s, 0.3, 0, MIN_ON);
    expect(s.on).toBe(true);
    stepHeadlights(s, 0.24, 0, 0.1);
    expect(s.on).toBe(false);
    stepHeadlights(s, 0.3, 0, 0.1);
    expect(s.on).toBe(false);
    expect(HEADLIGHTS_ON - HEADLIGHTS_OFF).toBeCloseTo(0.15);
  });

  it("spreads the thresholds by id, within ±0.05, the same every time", () => {
    const shifts = Array.from({ length: 200 }, (_, i) => thresholdShift(i + 1));
    for (const s of shifts) expect(Math.abs(s)).toBeLessThanOrEqual(THRESHOLD_SPREAD);
    expect(thresholdShift(17)).toBe(thresholdShift(17));
    // Neighbouring ids land apart: a street at dusk does not light up at one instant.
    expect(Math.max(...shifts) - Math.min(...shifts)).toBeGreaterThan(1.6 * THRESHOLD_SPREAD);
    const early = shifts.filter((s) => s < -THRESHOLD_SPREAD / 2).length;
    const late = shifts.filter((s) => s > THRESHOLD_SPREAD / 2).length;
    expect(early).toBeGreaterThan(30);
    expect(late).toBeGreaterThan(30);
    // So at one dusk some are on and some not yet.
    const dark = HEADLIGHTS_ON;
    const on = shifts.filter((sh) => stepHeadlights(headlightsOff(), dark, sh, 0.1).on).length;
    expect(on).toBeGreaterThan(40);
    expect(on).toBeLessThan(160);
  });

  it("starts with a flash and a dip, whole after 0.32 s, and fades out over 0.25 s", () => {
    const s = headlightsOff();
    const levels: number[] = [];
    for (let t = 0; t < 0.5; t += 0.02) levels.push(stepHeadlights(s, 1, 0, 0.02).level);
    expect(levels[0]).toBeCloseTo(0.8);
    // The dip after the flash.
    expect(Math.min(...levels.slice(0, 8))).toBeCloseTo(0.15);
    const whole = levels.findIndex((l) => l === 1);
    expect((whole + 1) * 0.02).toBeCloseTo(SWITCH_ON, 1);
    expect(levels.at(-1)).toBe(1);
    stepHeadlights(s, 1, 0, MIN_ON);
    // Off: down by dt / SWITCH_OFF each step, out after SWITCH_OFF.
    stepHeadlights(s, 0, 0, 0.1);
    expect(s.on).toBe(false);
    expect(s.level).toBeCloseTo(1 - 0.1 / SWITCH_OFF);
    stepHeadlights(s, 0, 0, SWITCH_OFF);
    expect(s.level).toBe(0);
  });

  it("stays on at least 3 s: a car through a short gate's passage by day does not blink (G-1684)", () => {
    const s = headlightsOff();
    // Under the roof for 1 s, out in the sun again.
    for (let t = 0; t < 1; t += 0.1) stepHeadlights(s, 1, 0, 0.1);
    for (let t = 0; t < 1.5; t += 0.1) stepHeadlights(s, 0, 0, 0.1);
    expect(s).toMatchObject({ on: true, level: 1 });
    for (let t = 0; t < 1; t += 0.1) stepHeadlights(s, 0, 0, 0.1);
    expect(s.on).toBe(false);
  });

  it("settles at once in the reference frame (no dt)", () => {
    const s = stepHeadlights(headlightsOff(), 0.9, 0, null);
    expect(s).toMatchObject({ on: true, level: 1 });
    stepHeadlights(s, 0, 0, null);
    expect(s).toMatchObject({ on: false, level: 0 });
  });
});

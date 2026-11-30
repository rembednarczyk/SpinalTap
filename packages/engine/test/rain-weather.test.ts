import { describe, expect, it } from "vitest";
import { rainShare } from "@seki/core";
import type { ParticleSystem } from "../src/babylon";
import { RainWeather } from "../src/renderer/rain-weather";

/** A particle system's rate and whether it runs, as `RainWeather` sees it. */
const system = (emitRate: number) => {
  let started = true;
  const s = { emitRate, start: () => void (started = true), stop: () => void (started = false), isStarted: () => started };
  return s as typeof s & ParticleSystem;
};

describe("the rain in front of the camera by the weather (ADR-0112)", () => {
  it("falls at its full rate until a weather is set: the look of the city before it", () => {
    const drops = system(3200);
    new RainWeather([drops]);
    expect(drops.emitRate).toBe(3200);
    expect(drops.isStarted()).toBe(true);
  });

  it("thins with the rain's share, stops when it is dry, starts again when it rains", () => {
    const drops = system(3200);
    const splashes = system(400);
    const rain = new RainWeather([drops, splashes]);
    rain.setLevel(rainShare(0.5));
    expect(drops.emitRate).toBeCloseTo(3200 * 0.575, 0);
    expect(splashes.emitRate).toBeCloseTo(400 * 0.575, 0);
    rain.setLevel(rainShare(0));
    expect(drops.isStarted()).toBe(false);
    expect(splashes.isStarted()).toBe(false);
    rain.setLevel(rainShare(1));
    expect(drops.isStarted()).toBe(true);
    expect(drops.emitRate).toBe(3200);
  });

  it("stays off under a roof whatever the weather, and comes back as it is outside", () => {
    const drops = system(3200);
    const rain = new RainWeather([drops]);
    rain.setIndoor(true);
    rain.setLevel(rainShare(0.8));
    expect(drops.isStarted()).toBe(false);
    rain.setIndoor(false);
    expect(drops.isStarted()).toBe(true);
    expect(drops.emitRate).toBeCloseTo(3200 * rainShare(0.8), 0);
  });

  it("reads a drizzle as fine drops and a storm as the full rain", () => {
    expect(rainShare(0)).toBe(0);
    expect(rainShare(0.01)).toBeGreaterThan(0.15);
    expect(rainShare(1)).toBe(1);
  });
});

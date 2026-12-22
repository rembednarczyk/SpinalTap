import { describe, expect, it } from "vitest";
import { GAME_SECONDS_PER_REAL_SECOND, STRIKE_SLOT, stormIntensity, strikesBetween, typicalWeather, weatherAt } from "../src";

/**
 * Lightning in a storm (ADR-0112 §4): a pure schedule of the seed and the clock, a strike every 10-30
 * real seconds, the nearer the brighter, its thunder after the sound's flight.
 */
const HOUR = 3600;

describe("lightning (ADR-0112)", () => {
  it("strikes only in a storm, harder the heavier it is", () => {
    for (const id of ["clear", "overcast", "drizzle", "rain", "fog", "smog"] as const) expect(stormIntensity(typicalWeather(id))).toBe(0);
    const storm = typicalWeather("storm");
    expect(stormIntensity(storm)).toBeGreaterThan(0.5);
    expect(stormIntensity({ ...storm, rain: 0.66 })).toBeGreaterThan(0);
    expect(stormIntensity({ ...storm, rain: 0.66 })).toBeLessThan(stormIntensity(storm));
    expect(strikesBetween(7, 0, 10 * HOUR, 0)).toEqual([]);
  });

  it("strikes every 10 to 30 real seconds", () => {
    for (const intensity of [0.15, 1]) {
      const strikes = strikesBetween(7, 0, 10 * HOUR, intensity);
      const realSeconds = (10 * HOUR) / GAME_SECONDS_PER_REAL_SECOND;
      const every = realSeconds / strikes.length;
      expect(every, `intensity ${intensity}`).toBeGreaterThan(9);
      expect(every, `intensity ${intensity}`).toBeLessThan(33);
    }
    expect(strikesBetween(7, 0, 10 * HOUR, 1).length).toBeGreaterThan(strikesBetween(7, 0, 10 * HOUR, 0.15).length);
  });

  it("is the same storm however the time is cut, and another for another seed", () => {
    const whole = strikesBetween(3, 1000, 1000 + 40 * STRIKE_SLOT, 0.6);
    const cut: ReturnType<typeof strikesBetween> = [];
    for (let t = 1000; t < 1000 + 40 * STRIKE_SLOT; t += 37) cut.push(...strikesBetween(3, t, Math.min(t + 37, 1000 + 40 * STRIKE_SLOT), 0.6));
    expect(cut).toEqual(whole);
    expect(strikesBetween(4, 1000, 1000 + 40 * STRIKE_SLOT, 0.6)).not.toEqual(whole);
  });

  it("brightens and quickens the thunder of the near strikes", () => {
    const strikes = strikesBetween(11, 0, 20 * HOUR, 1);
    for (const s of strikes) {
      expect(s.distance).toBeGreaterThanOrEqual(0.5);
      expect(s.distance).toBeLessThanOrEqual(6);
      expect(s.thunderDelay).toBeCloseTo(s.distance / 0.343, 6);
      expect(s.strength).toBeGreaterThan(0);
      expect(s.strength).toBeLessThanOrEqual(1);
    }
    const near = strikes.filter((s) => s.distance < 1.5);
    const far = strikes.filter((s) => s.distance > 4.5);
    expect(near.length).toBeGreaterThan(0);
    expect(far.length).toBeGreaterThan(near.length);
    expect(Math.min(...near.map((s) => s.strength))).toBeGreaterThan(Math.max(...far.map((s) => s.strength)));
  });

  it("has storms in a run's sky to strike in", () => {
    let stormy = 0;
    for (let s = 0; s < 60 * 86_400; s += 600) if (stormIntensity(weatherAt(7, { seconds: s })) > 0) stormy++;
    expect(stormy).toBeGreaterThan(0);
  });
});

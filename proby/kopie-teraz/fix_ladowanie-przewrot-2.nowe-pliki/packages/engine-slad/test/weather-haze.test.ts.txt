import { describe, expect, it } from "vitest";
import { DAY_RIG, NIGHT_RIG, type LightingRig } from "../src/npr/lighting";
import { CLEAR_AIR, rigWithHaze } from "../src/npr/weather-haze";
import { SkyHaze } from "../src/renderer/sky-haze";

/**
 * Fog and smog of the weather in the light rig (ADR-0112 stage 2b): the toon fog thickens and
 * takes their colour, and clear air leaves the rig as it was, so a dry sky's snapshots keep their look.
 */

/** The share of the scene the toon fog hides at `d` metres (the shaders' `1 - exp(-(d * density)^2)`). */
const hidden = (rig: LightingRig, d: number): number => 1 - Math.exp(-((d * rig.fogDensity) ** 2));
const rgb = (hex: string) => [0, 1, 2].map((i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16));
const luma = (hex: string) => {
  const [r, g, b] = rgb(hex);
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

describe("the weather's haze in the light rig (ADR-0112)", () => {
  it("leaves the rig as it was in clear air", () => {
    expect(rigWithHaze(DAY_RIG, CLEAR_AIR, 1)).toBe(DAY_RIG);
    expect(rigWithHaze(NIGHT_RIG, CLEAR_AIR, 0)).toBe(NIGHT_RIG);
  });

  it("hides a street at 40 m in the typical fog and three quarters at 60 m in the typical smog, a few metres stay clear", () => {
    expect(hidden(DAY_RIG, 100)).toBeLessThan(0.45);
    const fog = rigWithHaze(DAY_RIG, { fog: 0.8, smog: 0 }, 1);
    expect(hidden(fog, 40)).toBeGreaterThan(0.85);
    expect(hidden(rigWithHaze(DAY_RIG, { fog: 1, smog: 0 }, 1), 5)).toBeLessThan(0.1);
    const smog = rigWithHaze(DAY_RIG, { fog: 0, smog: 0.75 }, 1);
    expect(hidden(smog, 60)).toBeGreaterThan(0.7);
    expect(hidden(smog, 20)).toBeLessThan(0.2);
    expect(hidden(smog, 60)).toBeLessThan(hidden(fog, 60));
  });

  it("greys the haze in a fog and yellows it in a smog; the night's stays dark", () => {
    const [r0, , b0] = rgb(DAY_RIG.fogColor);
    const [rs, , bs] = rgb(rigWithHaze(DAY_RIG, { fog: 0, smog: 1 }, 1).fogColor);
    expect(rs! - bs!).toBeGreaterThan(r0! - b0! + 20);
    expect(luma(rigWithHaze(DAY_RIG, { fog: 1, smog: 0 }, 1).fogColor)).toBeGreaterThan(luma(DAY_RIG.fogColor));
    // At night the haze is the lamps' glow: lighter than the night's own, under half the day's.
    const night = luma(rigWithHaze(NIGHT_RIG, { fog: 1, smog: 1 }, 0).fogColor);
    expect(night).toBeGreaterThan(luma(NIGHT_RIG.fogColor));
    expect(night).toBeLessThan(luma(rigWithHaze(DAY_RIG, { fog: 1, smog: 1 }, 1).fogColor) / 2);
  });

  it("moves with the channels without a jump", () => {
    let was = rigWithHaze(DAY_RIG, CLEAR_AIR, 0.6);
    for (let k = 1; k <= 100; k++) {
      const now = rigWithHaze(DAY_RIG, { fog: k / 100, smog: k / 200 }, 0.6);
      expect(Math.abs(now.fogDensity - was.fogDensity)).toBeLessThan(0.0005);
      expect(Math.abs(luma(now.fogColor) - luma(was.fogColor))).toBeLessThan(3);
      was = now;
    }
  });

  it("relights the scene only when the fog or the smog has moved", () => {
    let relit = 0;
    const haze = new SkyHaze(() => relit++);
    haze.set({ fog: 0, smog: 0.002 });
    expect(relit).toBe(0);
    haze.set({ fog: 0.4, smog: 0 });
    haze.set({ fog: 0.402, smog: 0.001 });
    expect(relit).toBe(1);
    expect(haze.value).toEqual({ fog: 0.4, smog: 0 });
  });

  it("keeps the street's haze out of the metro car, and brings it back on the platform (G-1045)", () => {
    let relit = 0;
    const haze = new SkyHaze(() => relit++);
    haze.set({ fog: 0.8, smog: 0 });
    haze.setIndoor(true);
    expect(haze.value).toEqual(CLEAR_AIR);
    expect(relit).toBe(2);
    haze.set({ fog: 0.7, smog: 0 });
    expect(haze.value).toEqual(CLEAR_AIR);
    haze.setIndoor(false);
    expect(haze.value).toEqual({ fog: 0.7, smog: 0 });
    // In clear air a ride relights nothing.
    const dry = new SkyHaze(() => relit++);
    const before = relit;
    dry.setIndoor(true);
    dry.setIndoor(false);
    expect(relit).toBe(before);
  });
});

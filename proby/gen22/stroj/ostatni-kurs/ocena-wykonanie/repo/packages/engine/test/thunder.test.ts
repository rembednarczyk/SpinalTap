import { describe, expect, it } from "vitest";
import { type LightningStrike, typicalWeather } from "@seki/core";
import { SynthAudio } from "../src";
import { lightningFlash } from "../src/renderer/atmosphere";
import { FakeAudioContext, ManualTimer } from "./fixtures/fake-audio-context";

/** A storm's flash and thunder (ADR-0112 §4). */
const strike = (distance: number): LightningStrike => ({ at: 0, distance, strength: Math.max(0.15, Math.min(1, 1.15 - distance / 6)), thunderDelay: distance / 0.343 });

describe("lightning's flash in the sky (ADR-0112)", () => {
  it("flashes in two strokes and is dark again within a second", () => {
    expect(lightningFlash(0, 1, false)).toBeCloseTo(1, 3);
    expect(lightningFlash(0.15, 1, false)).toBeLessThan(0.2);
    expect(lightningFlash(0.18, 1, false)).toBeGreaterThan(0.6);
    expect(lightningFlash(1, 1, false)).toBe(0);
    expect(lightningFlash(0.05, 0.3, false)).toBeLessThan(lightningFlash(0.05, 1, false));
  });

  it("swells once, softly, with reduced flashes (ADR-0028)", () => {
    const samples = Array.from({ length: 60 }, (_, k) => lightningFlash(k / 50, 1, true));
    expect(Math.max(...samples)).toBeLessThanOrEqual(0.25);
    // One rise and one fall: no strobe.
    const peak = samples.indexOf(Math.max(...samples));
    for (let k = 1; k <= peak; k++) expect(samples[k]!).toBeGreaterThanOrEqual(samples[k - 1]!);
    for (let k = peak + 1; k < samples.length; k++) expect(samples[k]!).toBeLessThanOrEqual(samples[k - 1]!);
  });
});

describe("thunder after a strike (ADR-0112)", () => {
  const audio = () => {
    const ctx = new FakeAudioContext();
    const timer = new ManualTimer();
    const a = new SynthAudio({ createContext: () => ctx.asContext(), setInterval: timer.setInterval, clearInterval: timer.clearInterval, fetchBytes: () => Promise.reject(new Error("none")), voiceUrl: (k) => k });
    a.unlock();
    return { a, ctx };
  };

  it("rolls in after the sound's flight, with a crack only when it struck near", () => {
    const storm = typicalWeather("storm");
    for (const [distance, layers] of [
      [0.8, 2],
      [4.5, 1],
    ] as const) {
      const { a, ctx } = audio();
      const before = ctx.sources().length;
      a.setWeather(storm, strike(distance));
      const fresh = ctx.sources().slice(before);
      expect(fresh, `${distance} km`).toHaveLength(layers);
      for (const s of fresh) expect(s.started).toBeCloseTo(distance / 0.343, 3);
    }
  });

  it("leaves the rain as it was: a strike is not a change of the sky", () => {
    const { a } = audio();
    a.setWeather({ ...typicalWeather("storm"), rain: 0.5 });
    const share = a.ambient.rainShare;
    a.setWeather({ ...typicalWeather("storm"), rain: 1 }, strike(2));
    expect(a.ambient.rainShare).toBe(share);
  });
});

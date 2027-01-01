import { describe, expect, it } from "vitest";
import { type Weather, weatherAt } from "@seki/core";
import { SynthAudio } from "../src";
import { FakeAudioContext, ManualTimer } from "./fixtures/fake-audio-context";

const sky = (rain: number): Weather => ({ ...weatherAt(1, { seconds: 0 }), rain });

describe("the street's rain by the weather (ADR-0112)", () => {
  it("plays the full rain until a weather is set, none when it is dry, and as hard as it falls", () => {
    const ctx = new FakeAudioContext();
    const timer = new ManualTimer();
    const audio = new SynthAudio({ createContext: () => ctx.asContext(), setInterval: timer.setInterval, clearInterval: timer.clearInterval, fetchBytes: () => Promise.reject(new Error("none")), voiceUrl: (k) => k });
    audio.unlock();
    expect(audio.ambient.rainShare).toBe(1);
    audio.setWeather(sky(0));
    expect(audio.ambient.rainShare).toBe(0);
    audio.setWeather(sky(0.5));
    expect(audio.ambient.rainShare).toBeCloseTo(0.575, 3);
    audio.setWeather(sky(1));
    expect(audio.ambient.rainShare).toBe(1);
  });
});

import type { AudioListenerPose } from "@seki/core";
import { describe, expect, it, vi } from "vitest";
import { SynthAudio } from "../src/audio/synth-audio";
import type { Voice } from "../src/audio/cues";
import { W3_ARMS } from "../src/audio/w3-sound-map";
import { FakeAudioContext, ManualTimer } from "./fixtures/fake-audio-context";

/*
 * G-1941: while the world stands (`SynthAudio.hold`), what its things sound one by one waits, and is not made up for once
 * it goes on: a car passing beyond the block, the wreck's leak on Plac Litewski, W-3's arms and steam. The rain falls on.
 */

const TICK = 0.05;
const pose = (x: number, z: number, y = 0): AudioListenerPose => ({ position: { x, y, z }, yaw: 0, speed: 0 });
const BY_LEAK = pose(152.6, -49);
/** Under one of the line's arms. */
const HALL = pose(W3_ARMS[0]!.x, W3_ARMS[0]!.z, W3_ARMS[0]!.y - 2);

const isCar = (v: Voice) => v.type === "noise" && v.dur === 4.5;
const isLeak = (v: Voice) => v.type === "sine" && v.dur === 0.06;
const isArm = (v: Voice) => v.type === "sawtooth" && v.q === 2.5;
const isSteam = (v: Voice) => v.type === "noise" && v.filter === 2600 && v.filterTo === 1800;
const isDrop = (v: Voice) => v.type === "triangle" && v.dur < 0.07;

/** The street's or the hall's sounds under way at `at`; `during` gives when each voice asked for in `seconds` is to sound. */
const listen = (at: AudioListenerPose) => {
  const ctx = new FakeAudioContext();
  const timer = new ManualTimer();
  const audio = new SynthAudio({ createContext: () => ctx.asContext(), setInterval: timer.setInterval, clearInterval: timer.clearInterval, maxVoices: 5000 });
  audio.unlock();
  audio.setListener(at);
  const asked = vi.spyOn((audio as unknown as { voices: { voice(...a: unknown[]): void } }).voices, "voice").mockImplementation(() => {});
  const during = (seconds: number, is: (v: Voice) => boolean, tick = TICK): number[] => {
    asked.mockClear();
    for (let i = 0; i < Math.round(seconds / tick); i++) {
      ctx.currentTime += tick;
      audio.tick();
    }
    return asked.mock.calls.filter((c) => is(c[1] as Voice)).map((c) => c[2] as number);
  };
  return { audio, ctx, during };
};

describe("the world's sounds while it stands (G-1941)", () => {
  // Each thing's longest wait between two of its sounds (s), a little over.
  it.each([
    ["the street's cars", BY_LEAK, isCar, 14.5],
    ["the wreck's leak", BY_LEAK, isLeak, 2.5],
    ["W-3's arms", HALL, isArm, 12],
    ["W-3's steam", HALL, isSteam, 60],
  ] as const)("puts off %s", (_, at, is, wait) => {
    const { audio, ctx, during } = listen(at);
    expect(during(2 * wait, is).length).toBeGreaterThan(0);
    audio.hold(true);
    expect(during(3 * wait, is)).toEqual([]);
    audio.hold(false);
    const from = ctx.currentTime;
    const after = during(2 * wait, is);
    expect(after.length).toBeGreaterThan(0);
    expect(Math.min(...after)).toBeGreaterThanOrEqual(from);
    // One at a time, as before: no burst of those put off.
    expect(after.filter((t) => t < from + 0.4).length).toBeLessThanOrEqual(1);
  });

  it("takes up the wait where it was: a hold moves a car by its own length", () => {
    const first = (hold: number): number => {
      const { audio, during } = listen(BY_LEAK);
      during(1, isCar);
      audio.hold(true);
      during(hold, isCar);
      audio.hold(false);
      return during(15, isCar)[0]! - hold;
    };
    expect(first(20)).toBeCloseTo(first(0), 5);
  });

  it("is put off by the whole hold also where a tab in the background steps the clock once a second", () => {
    const first = (tick: number): number => {
      const { audio, during } = listen(BY_LEAK);
      during(1, isCar);
      audio.hold(true);
      expect(during(20, isCar, tick)).toEqual([]);
      audio.hold(false);
      return during(15, isCar)[0]!;
    };
    // The car is planned on a step of the clock, so to within one of them.
    expect(Math.abs(first(1) - first(TICK))).toBeLessThan(TICK * 1.01);
  });

  it("lets the rain fall on", () => {
    const { audio, during } = listen(BY_LEAK);
    audio.hold(true);
    expect(during(5, isDrop).length).toBeGreaterThan(5);
  });
});

describe("the clock of a tab in the background, a step a second or rarer (G-1941)", () => {
  it("makes up no footsteps for the time between two steps, and gives lost files all of it", () => {
    const { audio, during } = listen({ ...BY_LEAK, speed: 5 });
    const { voices, clock } = audio as unknown as { voices: { footstep(...a: unknown[]): void }; clock: { parts: { files: { update(dt: number): void } } } };
    const steps = vi.spyOn(voices, "footstep").mockImplementation(() => {});
    during(2, isCar);
    // Her run at the usual clock: about three steps a second.
    expect(steps.mock.calls.length).toBeGreaterThan(3);
    const files = vi.spyOn(clock.parts.files, "update");
    for (const gap of [1, 3, 60]) {
      steps.mockClear();
      during(gap, isCar, gap);
      expect(steps.mock.calls.length, `${gap} s`).toBeLessThanOrEqual(1);
      expect(files.mock.lastCall![0], `${gap} s`).toBeCloseTo(gap, 5);
    }
  });
});

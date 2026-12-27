import { describe, expect, it } from "vitest";
import { bakeSlice, frameSlice } from "../src/renderer/mapcity/frame-slice";

describe("the slice of a frame for baking detail (G-2132)", () => {
  it("is a tenth of the frame in play, from 8 to 200 ms", () => {
    expect([16, 80, 90, 1990, 2010, 9000].map(frameSlice)).toEqual([8, 8, 9, 199, 200, 200]);
    for (const needed of [true, false]) expect(bakeSlice("play", needed, 500)).toBe(50);
  });

  it("is 100 ms behind the loading screen for what the first picture needs, more in a slower frame", () => {
    expect([16, 990, 1010, 9000].map((ms) => bakeSlice("start", true, ms))).toEqual([100, 100, 101, 200]);
    expect([16, 990].map((ms) => bakeSlice("start", false, ms))).toEqual([8, 99]);
  });

  it("is none while the props files are on their way", () => {
    for (const needed of [true, false]) expect(bakeSlice("hold", needed, 5000)).toBe(0);
  });

  it("has no end in a game stepped by hand", () => {
    for (const needed of [true, false]) expect(bakeSlice("whole", needed, 16)).toBe(Infinity);
  });
});

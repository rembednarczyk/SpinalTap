import { describe, expect, it } from "vitest";
import { POSITION_LEVEL, type TailState, reversing, stepTails, stopLit, tailLevel, tailsAt } from "../src/renderer/tail-lights";

/** A car on a heading off the axes, as the renderer sees it frame by frame (ADR-0134 stage 2). */
const YAW = 0.7;
const FRAME = 1 / 60;

/** A car at `at` m along its heading with `speed` m/s, driven `seconds` on with `accel` m/s² (its speed kept ≥ `floor`). */
class Drive {
  readonly s: TailState = tailsAt(0, 0);
  at = 0;
  constructor(public speed: number) {}

  /** `seconds` on at `accel`, a frame of `frame` s each, the transform written only every `every`-th frame (a slower sim). */
  run(seconds: number, accel: number, { floor = -Infinity, every = 1, frame = FRAME } = {}): this {
    const frames = Math.round(seconds / frame);
    let x = Math.sin(YAW) * this.at;
    let z = Math.cos(YAW) * this.at;
    for (let i = 1; i <= frames; i++) {
      this.speed = Math.max(floor, this.speed + accel * frame);
      this.at += this.speed * frame;
      if (i % every === 0) [x, z] = [Math.sin(YAW) * this.at, Math.cos(YAW) * this.at];
      stepTails(this.s, x, z, YAW, frame);
    }
    return this;
  }
}

describe("tail lights read off the motion", () => {
  it("keeps the stops out at a steady speed and while easing off gently, also with a sim slower than the frames", () => {
    const cruise = new Drive(12).run(3, 0);
    expect(stopLit(cruise.s)).toBe(false);
    expect(reversing(cruise.s)).toBe(false);
    // Rolling down 0.4 m/s² (under 1 m/s²): no stop.
    expect(stopLit(cruise.run(3, -0.4).s)).toBe(false);
    // The transform new only every third frame (a 20 Hz sim under 60 frames a second): still no stop at a steady speed.
    const stepped = new Drive(12).run(3, 0, { every: 3 });
    expect(stopLit(stepped.s)).toBe(false);
  });

  it("lights the stops while braking harder than 1 m/s², at once and on every frame of it", () => {
    const d = new Drive(14).run(2, 0);
    d.run(0.25, -3);
    expect(stopLit(d.s)).toBe(true);
    for (let i = 0; i < 60; i++) {
      d.run(FRAME, -3);
      expect(stopLit(d.s)).toBe(true);
    }
  });

  it("holds them while it stands after braking (a queue) and puts them out as it pulls away", () => {
    const d = new Drive(10).run(1, 0).run(4, -3, { floor: 0 });
    expect(d.speed).toBe(0);
    // Standing still 10 s: the transform no longer changes.
    d.run(10, 0, { floor: 0 });
    expect(stopLit(d.s)).toBe(true);
    // Pulling away at 2 m/s²: out within half a second, and out while it speeds up.
    d.run(0.5, 2);
    expect(stopLit(d.s)).toBe(false);
    d.run(2, 2);
    expect(stopLit(d.s)).toBe(false);
  });

  it("holds them for a car first seen standing (it came in a queue), and knows nothing before its first motion", () => {
    const d = new Drive(0);
    stepTails(d.s, 0, 0, YAW, FRAME);
    expect(stopLit(d.s)).toBe(false);
    d.run(1, 0);
    expect(stopLit(d.s)).toBe(true);
  });

  it("lights the reversing lamp backwards, not forwards nor standing", () => {
    const d = new Drive(0).run(1, 0);
    expect(reversing(d.s)).toBe(false);
    d.run(1, -1.5, { floor: -1.5 });
    expect(reversing(d.s)).toBe(true);
    d.run(2, 0);
    expect(reversing(d.s)).toBe(true);
    // Stopped and off forwards.
    d.speed = 0;
    d.run(1, 0);
    expect(reversing(d.s)).toBe(false);
    d.run(2, 1.5);
    expect(reversing(d.s)).toBe(false);
  });

  it("dims the position lamps at night, puts them out by day; the stops full either way", () => {
    const cruise = new Drive(12).run(3, 0).s;
    const braking = new Drive(12).run(1, 0).run(0.5, -3).s;
    // By day the dipped beam is out (level 0), at night on (1); while it comes on, the share of its level.
    expect(tailLevel(cruise, 0)).toBe(0);
    expect(tailLevel(cruise, 1)).toBeCloseTo(POSITION_LEVEL);
    expect(tailLevel(cruise, 0.5)).toBeCloseTo(POSITION_LEVEL / 2);
    expect(tailLevel(braking, 0)).toBe(1);
    expect(tailLevel(braking, 1)).toBe(1);
  });

  it("forgets the speed in the reference frame: a still shows no stop nor reversing lamp however long its frames took", () => {
    const d = new Drive(10).run(1, 0).run(0.5, -3);
    expect(stopLit(d.s)).toBe(true);
    stepTails(d.s, 1, 1, YAW, null);
    expect(stopLit(d.s)).toBe(false);
    expect(reversing(d.s)).toBe(false);
    expect(tailLevel(d.s, 1)).toBeCloseTo(POSITION_LEVEL);
  });
});

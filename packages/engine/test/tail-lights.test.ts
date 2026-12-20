import { describe, expect, it } from "vitest";
import { POSITION_LEVEL, type TailState, reversing, stepTails, stopLit, tailLevel, tailsAt } from "../src/renderer/tail-lights";

/** A car on a heading off the axes, as the renderer sees it frame by frame (ADR-0134 stage 2). */
const YAW = 0.7;
const FRAME = 1 / 60;

interface Run {
  /** Its speed kept ≥ this. */
  readonly floor?: number;
  /** The transform (place and speed) written only every `every`-th frame: a sim slower than the frames. */
  readonly every?: number;
  /** Seconds a frame. */
  readonly frame?: number;
  /** The world's time scale (the scanner's 0.6): game seconds a frame's second. */
  readonly scale?: number;
  /**
   * Its `Transform.speed` the apparent one, as the street's traffic gives it (`traffic-system.ts`: velocity = its move a step
   * over the step's fixed dt, the move made at the world's scale): its speed times `scale`.
   */
  readonly apparent?: boolean;
  /** Called after each frame (the state checked on every one). */
  readonly each?: (s: TailState) => void;
}

/** A car at `at` m along its heading with `speed` m/s (game time), driven on frame by frame. */
class Drive {
  readonly s: TailState = tailsAt(0, 0);
  at = 0;
  constructor(public speed: number) {}

  /** `seconds` of frames on at `accel` m/s² of game time. */
  run(seconds: number, accel: number, { floor = -Infinity, every = 1, frame = FRAME, scale = 1, apparent = false, each }: Run = {}): this {
    const frames = Math.round(seconds / frame);
    let [x, z, v] = [Math.sin(YAW) * this.at, Math.cos(YAW) * this.at, this.speed];
    for (let i = 1; i <= frames; i++) {
      const game = frame * scale;
      this.speed = Math.max(floor, this.speed + accel * game);
      this.at += this.speed * game;
      if (i % every === 0) [x, z, v] = [Math.sin(YAW) * this.at, Math.cos(YAW) * this.at, this.speed * (apparent ? scale : 1)];
      stepTails(this.s, x, z, YAW, Math.abs(v), frame);
      each?.(this.s);
    }
    return this;
  }
}

const neverLit = (s: TailState): void => expect(stopLit(s)).toBe(false);

describe("tail lights read off the motion", () => {
  it("keeps the stops out on every frame at a steady speed, also slow (1 m/s) and with a sim slower than the frames", () => {
    const cruise = new Drive(12).run(0.1, 0).run(3, 0, { each: neverLit });
    expect(reversing(cruise.s)).toBe(false);
    new Drive(12).run(0.1, 0).run(3, 0, { every: 3, each: neverLit });
    // A car creeping on at 1 m/s (in a queue moving up) is not standing.
    new Drive(1).run(0.1, 0).run(3, 0, { each: neverLit });
    new Drive(1).run(0.1, 0).run(3, 0, { every: 3, each: neverLit });
  });

  it("keeps them out on every frame easing off under 1 m/s² (0.8), also with a sim slower than the frames", () => {
    new Drive(14).run(1, 0).run(4, -0.8, { each: neverLit });
    new Drive(14).run(1, 0).run(4, -0.8, { every: 3, each: neverLit });
    new Drive(14).run(1, 0).run(4, -0.8, { frame: 1 / 12, each: neverLit });
  });

  it("lights the stops while braking harder than 1 m/s² (1.5), within 0.4 s and on every frame after", () => {
    const lit = (s: TailState): void => expect(stopLit(s)).toBe(true);
    new Drive(14).run(1, 0).run(0.4, -1.5).run(3, -1.5, { each: lit });
    new Drive(14).run(1, 0).run(0.4, -1.5).run(3, -1.5, { every: 3, each: lit });
  });

  it("reads no braking when the world slows with its speed the game's own, nor when the loop cuts a long frame's steps short", () => {
    // 12 m/s of game time; the world at 0.6 of real time: the car covers less a frame, its `Transform.speed` the same.
    const d = new Drive(12).run(1, 0);
    d.run(1, 0, { scale: 0.6, each: neverLit }).run(1, 0, { each: neverLit });
    // A frame of 0.25 s whose steps the loop cut to 5 (1/12 s of game time), then frames at 12 a second.
    new Drive(12).run(1, 0).run(0.25, 0, { frame: 0.25, scale: 1 / 3, each: neverLit }).run(2, 0, { frame: 1 / 12, each: neverLit });
  });

  it("G-1773 (as it is now): the traffic's apparent speed lights the stops briefly as the scanner slows the world, and again once it has caught up", () => {
    /** Seconds the stops are lit over a run, and whether they are at its end. */
    const litFor = (d: Drive, seconds: number, scale: number): { readonly lit: number; readonly end: boolean } => {
      let lit = 0;
      d.run(seconds, 0, { scale, apparent: true, each: (s) => (lit += stopLit(s) ? FRAME : 0) });
      return { lit, end: stopLit(d.s) };
    };
    const d = new Drive(12).run(1, 0, { apparent: true });
    // Into the scan (SCAN_TIME_SCALE 0.6): 12 m/s shown as 7.2 at once, read as braking, out within the run.
    const into = litFor(d, 2, 0.6);
    expect(into.lit).toBeGreaterThan(0.3);
    expect(into.lit).toBeLessThan(1.2);
    expect(into.end).toBe(false);
    // Catching up (HURRY 1.3, shown as 15.6): speeding up, no stop; back to 1 (shown 12): braking again, briefly.
    expect(litFor(d, 2, 1.3).lit).toBe(0);
    const back = litFor(d, 2, 1);
    expect(back.lit).toBeGreaterThan(0.2);
    expect(back.lit).toBeLessThan(1.2);
    expect(back.end).toBe(false);
  });

  it("holds them while it stands after braking (a queue) and puts them out within 0.2 s of pulling away at 1 m/s²", () => {
    const d = new Drive(10).run(1, 0).run(4, -3, { floor: 0 });
    expect(d.speed).toBe(0);
    d.run(10, 0, { floor: 0 });
    expect(stopLit(d.s)).toBe(true);
    d.run(0.2, 1);
    expect(stopLit(d.s)).toBe(false);
    d.run(3, 1, { each: neverLit });
  });

  it("holds them for a car first seen standing (it came in a queue)", () => {
    const d = new Drive(0);
    expect(stopLit(d.s)).toBe(false);
    d.run(0.5, 0);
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
    stepTails(d.s, 1, 1, YAW, 0, null);
    expect(stopLit(d.s)).toBe(false);
    expect(reversing(d.s)).toBe(false);
    expect(tailLevel(d.s, 1)).toBeCloseTo(POSITION_LEVEL);
  });
});

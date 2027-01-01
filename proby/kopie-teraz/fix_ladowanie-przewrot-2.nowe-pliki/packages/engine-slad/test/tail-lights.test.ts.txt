import { describe, expect, it } from "vitest";
import type { Transform } from "@seki/core";
import { POSITION_LEVEL, TailLights, type TailState, reversing, stepTails, stopLit, tailLevel, tailsAt } from "../src/renderer/tail-lights";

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

/**
 * A street car as `TailLights` gets it from the simulation (G-1773): its place frame by frame, `Transform.speed` its move
 * over the real seconds (its own speed times the traffic's clock's pace `scale`: the scanner's 0.6, the hurry's 1.3) and,
 * unless `own` is off, `Transform.ownSpeed` its speed in its own time.
 */
class StreetCar {
  readonly lights = new TailLights();
  at = 0;
  constructor(
    public speed: number,
    private readonly own = true,
  ) {}

  /** Whether its stops are lit (by day: the `taillight` glass full only with them). */
  get lit(): boolean {
    return this.lights.rear(1, 0).tail === 1;
  }

  /** `seconds` of frames on at `accel` m/s² of its own time (its speed kept ≥ `floor`), its clock at `scale`; `each` after every frame. */
  run(seconds: number, accel: number, scale = 1, each?: (lit: boolean) => void, floor = 0): this {
    for (let i = 0; i < Math.round(seconds / FRAME); i++) {
      this.speed = Math.max(floor, this.speed + accel * FRAME * scale);
      this.at += this.speed * FRAME * scale;
      const position = { x: Math.sin(YAW) * this.at, y: 0, z: Math.cos(YAW) * this.at };
      const t: Transform = { position, yaw: YAW, pitch: 0, speed: this.speed * scale, ...(this.own ? { ownSpeed: this.speed } : {}) };
      this.lights.see(1, t);
      this.lights.step(FRAME);
      each?.(this.lit);
    }
    return this;
  }
}

const out = (lit: boolean): void => expect(lit).toBe(false);
const on = (lit: boolean): void => expect(lit).toBe(true);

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

  it("G-1773: a street car on its own speed keeps them out as the scanner slows the world, while it catches up and once it has", () => {
    // 12 m/s of its own time all through: SCAN_TIME_SCALE 0.6, the traffic's clock catching up (HURRY 1.3), back to 1.
    const car = new StreetCar(12).run(1, 0, 1, out);
    car.run(2, 0, 0.6, out).run(2, 0, 1.3, out).run(2, 0, 1, out).run(1, 0, 0.6, out).run(1, 0, 1, out);
    // The overdrive's 0.3 and straight from the scan into the hurry.
    new StreetCar(12).run(1, 0).run(2, 0, 0.3, out).run(2, 0, 1.3, out).run(2, 0, 1, out);
  });

  it("G-1773: a street car braking in its own time lights them, slowed or not, and one without an own speed reads its speed", () => {
    new StreetCar(14).run(1, 0).run(0.4, -1.5).run(3, -1.5, 1, on);
    // Slowed to 0.6 its braking reads over its own time (G-1790): 1.5 m/s² of it lights them as unslowed (0.9 a real second).
    new StreetCar(14).run(1, 0).run(0.5, 0, 0.6).run(1.5, -1.8, 0.6).run(1, -1.8, 0.6, on);
    new StreetCar(14).run(1, 0).run(0.5, 0, 0.6).run(0.7, -1.5, 0.6).run(3, -1.5, 0.6, on);
    // The traffic's hard braking (BRAKE 6) to a stand, slowed: lit, and held standing.
    new StreetCar(10).run(1, 0).run(0.5, 0, 0.6).run(0.4, -6, 0.6).run(5, -6, 0.6, on);
    // No `ownSpeed` (not the street's traffic): its `speed`, cruising and braking.
    new StreetCar(12, false).run(1, 0).run(3, 0, 1, out).run(0.4, -1.5).run(3, -1.5, 1, on);
  });

  it("G-1773: STANDING (0.3 m/s) on its own speed: creeping at 0.4 under the scanner (seen at 0.24) is not standing, 0.2 after braking is", () => {
    // Creeping on at 0.4 m/s of its own time from the first frame, slowed to 0.6: its stops stay out.
    new StreetCar(0.4).run(0.5, 0, 0.6).run(4, 0, 0.6, out);
    // Braked down to 0.4 (lit), then creeping on at it: out once the braking eases (BRAKE_RELEASE), and out after.
    const slow = new StreetCar(6).run(1, 0, 0.6).run(4, -3, 0.6, undefined, 0.4);
    expect(slow.speed).toBe(0.4);
    slow.run(1, 0, 0.6, undefined, 0.4).run(4, 0, 0.6, out, 0.4);
    // Braked down to 0.2 m/s and creeping on at it: standing, so lit on every frame, slowed (seen at 0.12) or not.
    new StreetCar(6).run(1, 0, 0.6).run(4, -3, 0.6, undefined, 0.2).run(4, 0, 0.6, on, 0.2);
    new StreetCar(6).run(1, 0).run(3, -3, 1, undefined, 0.2).run(4, 0, 1, on, 0.2);
  });

  /*
   * G-1790: a street car's braking reads over its own time, its clock's pace the scanner's 0.6, the overdrive's 0.3, the
   * hurry's 1.3 or 1. Each of the thresholds on its speed's change and SMOOTH from both sides, in its own seconds (`own`).
   */
  const PACES = [0.6, 0.3, 1.3, 1] as const;
  /** `seconds` of its own time at `accel` m/s² of it, its clock at `pace`. */
  const own = (car: StreetCar, seconds: number, accel: number, pace: number, each?: (lit: boolean) => void, floor = 0): StreetCar =>
    car.run(seconds / pace, accel, pace, each, floor);

  it("G-1790: BRAKE_DECEL (1 m/s²) in its own time at every pace: braking at 1.2 lights the stops, at 0.8 it does not", () => {
    for (const pace of PACES) {
      own(own(own(new StreetCar(14), 1, 0, pace), 1, -1.2, pace), 2, -1.2, pace, on);
      own(own(new StreetCar(14), 1, 0, pace), 4, -0.8, pace, out);
    }
  });

  it("G-1790: BRAKE_RELEASE (0.5 m/s²) in its own time at every pace: lit, easing off to 0.6 keeps them, to 0.4 puts them out", () => {
    for (const pace of PACES) {
      const braked = (): StreetCar => own(own(new StreetCar(14), 1, 0, pace), 1, -3, pace, undefined);
      expect(braked().lit).toBe(true);
      own(braked(), 3, -0.6, pace, on);
      own(own(braked(), 1, -0.4, pace), 2, -0.4, pace, out);
    }
  });

  it("G-1790: PULL_AWAY (0.2 m/s²) in its own time at every pace: standing lit, pulling away at 0.3 puts them out before 0.3 m/s, at 0.15 not", () => {
    for (const pace of PACES) {
      // Braked to a stand and standing (its own speed 0: the pace it was seen at kept), then 0.7 s on: 0.21 m/s, not past STANDING.
      const stood = (): StreetCar => own(own(own(new StreetCar(6), 1, 0, pace), 3, -3, pace), 1, 0, pace, on);
      expect(own(stood(), 0.7, 0.3, pace).lit).toBe(false);
      own(stood(), 1.5, 0.15, pace, on);
    }
  });

  it("G-1790: SMOOTH (0.12 s) in its own time at every pace: braking at 3 m/s² lights the stops after 0.1 s of it and by 0.3 s", () => {
    for (const pace of PACES) {
      const car = own(new StreetCar(14), 1, 0, pace);
      let frames = 0;
      while (!car.lit && frames < 600) {
        own(car, FRAME * pace, -3, pace);
        frames++;
      }
      expect(frames * FRAME * pace).toBeGreaterThan(0.1);
      expect(frames * FRAME * pace).toBeLessThan(0.3);
    }
  });

  it("G-1790: reads the pace off the street's driving cars, not off one moving by more than its own speed, nor for a car of no street's clock", () => {
    // Slowed to 0.6: two cars cruising at 12 m/s of their own time, a third braking at 1.5 of it, 40 m on in one step at 2 s;
    // and a car of no street's clock (no `ownSpeed`: hers) easing off at 0.8 m/s² of real time, its own.
    const lights = new TailLights();
    const cars = [
      { id: 1, v: 12, at: 0, accel: 0, pace: 0.6 },
      { id: 2, v: 12, at: 50, accel: 0, pace: 0.6 },
      { id: 3, v: 14, at: 100, accel: -1.5, pace: 0.6 },
      { id: 4, v: 14, at: 150, accel: -0.8, pace: 1 },
    ];
    for (let i = 0; i < Math.round(3 / FRAME); i++) {
      for (const c of cars) {
        c.v += c.accel * FRAME * c.pace;
        const was = c.at;
        c.at += c.v * FRAME * c.pace + (c.id === 3 && i === Math.round(2 / FRAME) ? 40 : 0);
        const position = { x: Math.sin(YAW) * c.at, y: 0, z: Math.cos(YAW) * c.at };
        lights.see(c.id, { position, yaw: YAW, pitch: 0, speed: (c.at - was) / FRAME, ...(c.id === 4 ? {} : { ownSpeed: c.v }) });
      }
      lights.step(FRAME);
      if (i > Math.round(1 / FRAME)) on(lights.rear(3, 0).tail === 1);
      out(lights.rear(1, 0).tail === 1);
      out(lights.rear(4, 0).tail === 1);
    }
  });

  it("G-1773: a speed seen at the world's time scale lights the stops briefly as the scanner slows the world, and again once it has caught up", () => {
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

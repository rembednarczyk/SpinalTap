import type { CarWheelPose, Transform } from "@seki/core";
import { describe, expect, it } from "vitest";
import { DEFAULT_KEYMAP, signalPressed } from "../src/input/keymap";
import { SignalStalk } from "../src/input/signal-stalk";
import { HandSignal, OwnCarLamps, frontSteer, ownRear } from "../src/renderer/own-car-lamps";
import { POSITION_LEVEL } from "../src/renderer/tail-lights";
import type { CarLamps } from "../src/renderer/vehicle-headlights";

/**
 * The lamps of the car she drives (ADR-0134 stage 4): the indicator stalk on [ and ], put out by a second press or by
 * a turn of her front wheels toward its side and back, never by a lane change's small steer; her stops and reversing
 * lamp off her pedal and gear.
 */

const wheel = (steer: number): CarWheelPose => ({ rolled: 0, steer, lift: 0 });
const steered = (steer: number): Transform =>
  ({ position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 5, wheels: [wheel(steer), wheel(steer), wheel(0), wheel(0)] }) as Transform;
const carAt = (id: number, steer: number): CarLamps => ({ id, transform: steered(steer), lamps: [], width: 1.8 });
const keys = (...codes: string[]) => signalPressed(new Set(codes), DEFAULT_KEYMAP);

/** The stalk on side `side` (-1 left, 1 right), then her front wheels through `steers` (rad, positive left). */
const after = (side: -1 | 1, steers: readonly number[]): number => {
  const h = new HandSignal();
  h.press(side);
  for (const s of steers) h.step(s);
  return h.side;
};

describe("her car's indicator stalk (ADR-0134 stage 4)", () => {
  it("reads [ as the left indicator and ] as the right, nothing else, both at once as none", () => {
    expect(keys("BracketLeft")).toBe(-1);
    expect(keys("BracketRight")).toBe(1);
    expect(keys("KeyA", "KeyD", "KeyB")).toBe(0);
    expect(keys("BracketLeft", "BracketRight")).toBe(0);
  });

  it("keeps a press till the app takes it, once", () => {
    const stalk = new SignalStalk();
    stalk.feed(-1);
    // A poll without a press keeps the one before.
    stalk.feed(0);
    expect(stalk.take()).toBe(-1);
    expect(stalk.take()).toBe(0);
  });

  it("goes on with a press, out with a second of the same side, over with the other side", () => {
    const h = new HandSignal();
    h.press(-1);
    expect(h.side).toBe(-1);
    h.press(-1);
    expect(h.side).toBe(0);
    h.press(1);
    h.press(-1);
    expect(h.side).toBe(-1);
    h.press(0);
    expect(h.side).toBe(-1);
  });

  it("goes out by itself after a turn toward its side and the wheels' way back, on either side", () => {
    expect(after(-1, [0.05, 0.3, 0.1, 0])).toBe(0);
    expect(after(1, [-0.05, -0.3, -0.1, 0])).toBe(0);
  });

  // The thresholds' values (CANCEL_ARM 0.12, CANCEL_RELEASE 0.04 rad) written out, so a moved constant moves no side of the test.
  it("is armed only by a turn past CANCEL_ARM (0.12 rad): just under it the wheels' way back leaves it on", () => {
    expect(after(-1, [0.11, 0])).toBe(-1);
    expect(after(-1, [0.13, 0])).toBe(0);
    expect(after(1, [-0.11, 0])).toBe(1);
    expect(after(1, [-0.13, 0])).toBe(0);
  });

  it("armed, goes out only once the wheels come back under CANCEL_RELEASE (0.04 rad)", () => {
    expect(after(-1, [0.3, 0.05])).toBe(-1);
    expect(after(-1, [0.3, 0.03])).toBe(0);
    expect(after(1, [-0.3, -0.05])).toBe(1);
    expect(after(1, [-0.3, -0.03])).toBe(0);
  });

  it("stays on through a turn the other way (a lane change's swerve back) and a press re-arms nothing", () => {
    expect(after(-1, [-0.3, 0, -0.2, 0])).toBe(-1);
    const h = new HandSignal();
    h.press(1);
    h.step(-0.3);
    // Switched to the left after a right turn: the right turn's cam does not put the left out.
    h.press(-1);
    h.step(0);
    expect(h.side).toBe(-1);
  });

  it("flashes her car's indicators off the stalk, the street's from their own signal; a new car starts with it off", () => {
    const own = new OwnCarLamps();
    own.set({ id: 1, braking: false, reversing: false }, 1);
    const [mine, theirs] = [...own.signalled([carAt(1, 0), carAt(2, 0)])];
    expect(mine?.transform.signal).toBe(1);
    expect(theirs?.transform.signal).toBeUndefined();
    // Her wheels turned right and back on her car's own transform: out.
    expect([...own.signalled([carAt(1, -0.3)])][0]?.transform.signal).toBe(1);
    expect([...own.signalled([carAt(1, 0)])][0]?.transform.signal).toBe(0);
    own.set({ id: 1, braking: false, reversing: false }, -1);
    own.set({ id: 3, braking: false, reversing: false }, 0);
    expect(own.hand.side).toBe(0);
    own.set({ id: 3, braking: false, reversing: false }, 1);
    own.set(null, -1);
    expect(own.hand.side).toBe(0);
  });

  it("steps the cancel on the front wheels' mean steer; a car without wheels never cancels", () => {
    expect(frontSteer({ ...steered(0), wheels: [wheel(0.2), wheel(0.1), wheel(0), wheel(0)] })).toBeCloseTo(0.15);
    expect(frontSteer({ ...steered(0), wheels: undefined } as Transform)).toBeNull();
  });
});

describe("her car's stops and reversing lamp (ADR-0134 stage 4)", () => {
  it("lights the stops on her brake, the position lamps by the dipped beam otherwise, the reversing lamp in reverse", () => {
    expect(ownRear({ id: 1, braking: true, reversing: false }, 0)).toEqual({ tail: 1, backwards: false });
    // The position lamps' share (POSITION_LEVEL) written out: 0.35 of full at night, half of it at half the beam.
    expect(ownRear({ id: 1, braking: false, reversing: false }, 1)).toEqual({ tail: 0.35, backwards: false });
    expect(ownRear({ id: 1, braking: false, reversing: false }, 0.5).tail).toBeCloseTo(0.175);
    expect(ownRear({ id: 1, braking: false, reversing: false }, 0)).toEqual({ tail: 0, backwards: false });
    expect(ownRear({ id: 1, braking: false, reversing: true }, 2).tail).toBe(POSITION_LEVEL);
    expect(ownRear({ id: 1, braking: false, reversing: true }, 0).backwards).toBe(true);
  });

  it("answers for her car only", () => {
    const own = new OwnCarLamps();
    expect(own.rear(1, 1)).toBeNull();
    own.set({ id: 1, braking: true, reversing: true }, 0);
    expect(own.rear(1, 0)).toEqual({ tail: 1, backwards: true });
    expect(own.rear(2, 0)).toBeNull();
  });
});

import type { CarWheelPose, Transform } from "@seki/core";
import { describe, expect, it } from "vitest";
import { DEFAULT_KEYMAP, signalPressed } from "../src/input/keymap";
import { SignalStalk } from "../src/input/signal-stalk";
import { HandSignal, OwnCarLamps, frontSteer, ownRear } from "../src/renderer/own-car-lamps";
import { POSITION_LEVEL } from "../src/renderer/tail-lights";
import type { CarLamps } from "../src/renderer/vehicle-headlights";

/**
 * The lamps of the car she drives (ADR-0134 stage 4): the indicator stalk on [ and ], put out by a second press or by
 * her car's turn toward its side and her front wheels' way back, never by a lane change, however far a tap of the
 * keyboard turns the wheels; her stops and reversing lamp off her pedal and gear.
 */

const wheel = (steer: number): CarWheelPose => ({ rolled: 0, steer, lift: 0 });
const steered = (steer: number, yaw = 0): Transform =>
  ({ position: { x: 0, y: 0, z: 0 }, yaw, pitch: 0, speed: 5, wheels: [wheel(steer), wheel(steer), wheel(0), wheel(0)] }) as Transform;
const carAt = (id: number, steer: number, yaw = 0): CarLamps => ({ id, transform: steered(steer, yaw), lamps: [], width: 1.8 });
const keys = (...codes: string[]) => signalPressed(new Set(codes), DEFAULT_KEYMAP);

/** A frame of her car: her front wheels' steer (rad, positive left) and its heading (rad, falling as she turns left). */
type Frame = readonly [steer: number, yaw: number];

/** The stalk on side `side` (-1 left, 1 right), then her car through `frames`. */
const after = (side: -1 | 1, frames: readonly Frame[]): number => {
  const h = new HandSignal();
  h.press(side);
  for (const [steer, yaw] of frames) h.step(steer, yaw);
  return h.side;
};
/** The same frames mirrored: a turn to the right for one to the left. */
const mirror = (frames: readonly Frame[]): Frame[] => frames.map(([s, y]) => [-s, -y]);

/*
 * Her sedan off the keyboard in the car's own model (`driveCar`, assist full, flat ground), every 0.1 s: its front
 * wheels' mean steer and its heading since the signal went on. A lane change to the left: the steer key held `tap` s,
 * 0.3 s straight, the other key `tap` s (3.5..4.5 m across); a turn left at a crossing at 20 km/h, the key held till 83°.
 */
const LANE_40_TAP_04: Frame[] = [[0.05, 0], [0.11, -0.02], [0.16, -0.06], [0.21, -0.12], [0.14, -0.2], [0.04, -0.25], [0, -0.27], [-0.06, -0.27], [-0.11, -0.25], [-0.17, -0.21], [-0.22, -0.15], [-0.12, -0.09], [-0.02, -0.04], [0, -0.03]];
const LANE_40_TAP_06: Frame[] = [[0.05, 0], [0.11, -0.02], [0.16, -0.06], [0.21, -0.12], [0.22, -0.2], [0.22, -0.27], [0.12, -0.35], [0.02, -0.4], [0, -0.41], [-0.06, -0.4], [-0.11, -0.38], [-0.17, -0.35], [-0.22, -0.29], [-0.22, -0.23], [-0.22, -0.15], [-0.14, -0.08], [-0.04, -0.03], [0, -0.01]];
const LANE_80_TAP_04: Frame[] = [[0.02, 0], [0.04, -0.01], [0.06, -0.04], [0.08, -0.07], [0.05, -0.12], [0.01, -0.16], [0, -0.17], [-0.02, -0.18], [-0.04, -0.17], [-0.06, -0.14], [-0.08, -0.11], [-0.04, -0.07], [-0.01, -0.04], [0, -0.03]];
const LANE_80_TAP_06: Frame[] = [[0.02, 0], [0.04, -0.01], [0.06, -0.04], [0.08, -0.07], [0.08, -0.12], [0.08, -0.16], [0.04, -0.2], [0.01, -0.23], [0, -0.25], [-0.02, -0.25], [-0.04, -0.24], [-0.06, -0.22], [-0.08, -0.19], [-0.08, -0.15], [-0.08, -0.1], [-0.05, -0.06], [-0.01, -0.03], [0, -0.01]];
const TURN_90: Frame[] = [[0.15, -0.01], [0.3, -0.03], [0.46, -0.09], [0.59, -0.17], [0.59, -0.27], [0.59, -0.38], [0.59, -0.48], [0.59, -0.6], [0.59, -0.73], [0.59, -0.85], [0.59, -0.98], [0.59, -1.1], [0.59, -1.23], [0.59, -1.36], [0.54, -1.48], [0.28, -1.59], [0.01, -1.65], [0, -1.67]];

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

  it("stays on through a lane change off the keyboard at 40 and 80 km/h, on either side", () => {
    for (const lane of [LANE_40_TAP_04, LANE_40_TAP_06, LANE_80_TAP_04, LANE_80_TAP_06]) {
      expect(after(-1, lane)).toBe(-1);
      expect(after(1, mirror(lane))).toBe(1);
    }
  });

  it("goes out by itself after a turn at a crossing, once the wheels are back, on either side", () => {
    expect(after(-1, TURN_90.slice(0, -2))).toBe(-1);
    expect(after(-1, TURN_90)).toBe(0);
    expect(after(1, mirror(TURN_90))).toBe(0);
  });

  // The thresholds' values (CANCEL_TURN 0.6, CANCEL_RELEASE 0.04 rad) written out, so a moved constant moves no side of the test.
  it("is armed only by her heading turned past CANCEL_TURN (0.6 rad): just under it the wheels' way back leaves it on", () => {
    expect(after(-1, [[0, 0], [0.3, -0.58], [0, -0.58]])).toBe(-1);
    expect(after(-1, [[0, 0], [0.3, -0.62], [0, -0.62]])).toBe(0);
    expect(after(1, [[0, 0], [-0.3, 0.58], [0, 0.58]])).toBe(1);
    expect(after(1, [[0, 0], [-0.3, 0.62], [0, 0.62]])).toBe(0);
  });

  it("armed, goes out only once the wheels come back under CANCEL_RELEASE (0.04 rad)", () => {
    expect(after(-1, [[0, 0], [0.3, -0.8], [0.05, -0.9]])).toBe(-1);
    expect(after(-1, [[0, 0], [0.3, -0.8], [0.03, -0.9]])).toBe(0);
    expect(after(1, [[0, 0], [-0.3, 0.8], [-0.05, 0.9]])).toBe(1);
    expect(after(1, [[0, 0], [-0.3, 0.8], [-0.03, 0.9]])).toBe(0);
  });

  it("counts the turn from the heading the signal went on at, across the heading's wrap at π", () => {
    // A left turn from -3.0 rad over -π to 2.6: 0.68 rad to the left.
    expect(after(-1, [[0, -3], [0.3, 2.6], [0, 2.6]])).toBe(0);
    expect(after(1, [[0, 3], [-0.3, -2.6], [0, -2.6]])).toBe(0);
    // Signalled after a part of the turn: only the turn since counts (0.2 rad here).
    const h = new HandSignal();
    h.press(-1);
    h.step(0.3, 0);
    h.step(0.3, -0.5);
    h.press(-1);
    h.press(-1);
    h.step(0.3, -0.5);
    h.step(0, -0.7);
    expect(h.side).toBe(-1);
  });

  it("stays on through a turn the other way, and a switch of side counts its turn afresh", () => {
    expect(after(-1, [[0, 0], [-0.3, 0.8], [0, 1]])).toBe(-1);
    const h = new HandSignal();
    h.press(1);
    h.step(0, 0);
    h.step(-0.3, 0.8);
    // Switched to the left after a right turn: the right turn's heading does not count for the left.
    h.press(-1);
    h.step(0.3, 0.8);
    h.step(0, 0.5);
    expect(h.side).toBe(-1);
  });

  it("flashes her car's indicators off the stalk, the street's from their own signal; a new car starts with it off", () => {
    const own = new OwnCarLamps();
    own.set({ id: 1, braking: false, reversing: false }, 1);
    const [mine, theirs] = [...own.signalled([carAt(1, 0), carAt(2, 0)])];
    expect(mine?.transform.signal).toBe(1);
    expect(theirs?.transform.signal).toBeUndefined();
    // Her car turned right (heading up 0.8 rad) and her wheels back, on her car's own transform: out.
    expect([...own.signalled([carAt(1, -0.3, 0.8)])][0]?.transform.signal).toBe(1);
    expect([...own.signalled([carAt(1, 0, 0.8)])][0]?.transform.signal).toBe(0);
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

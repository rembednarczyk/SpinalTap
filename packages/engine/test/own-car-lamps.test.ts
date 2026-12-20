import type { CarWheelPose, Transform } from "@seki/core";
import { describe, expect, it } from "vitest";
import { DEFAULT_KEYMAP, signalPressed } from "../src/input/keymap";
import { SignalStalk } from "../src/input/signal-stalk";
import { HandSignal, OwnCarLamps, frontSteer, ownRear } from "../src/renderer/own-car-lamps";
import { POSITION_LEVEL } from "../src/renderer/tail-lights";
import type { CarLamps } from "../src/renderer/vehicle-headlights";

/**
 * The lamps of the car she drives (ADR-0134 stage 4): the indicator stalk on [ and ], put out by a second press or by
 * her car's turn toward its side held over a run on straight front wheels, never by a lane change, however far a tap of
 * the keyboard turns the wheels or, at a crawl, the car (G-1842); her stops and reversing lamp off her pedal and gear.
 */

const wheel = (steer: number): CarWheelPose => ({ rolled: 0, steer, lift: 0 });
const steered = (steer: number, yaw = 0): Transform =>
  ({ position: { x: 0, y: 0, z: 0 }, yaw, pitch: 0, speed: 5, wheels: [wheel(steer), wheel(steer), wheel(0), wheel(0)] }) as Transform;
const carAt = (id: number, steer: number, yaw = 0, z = 0): CarLamps => {
  const transform = steered(steer, yaw);
  return { id, transform: { ...transform, position: { ...transform.position, z } }, lamps: [], width: 1.8 };
};
const keys = (...codes: string[]) => signalPressed(new Set(codes), DEFAULT_KEYMAP);
/** A heading (rad) as `Transform.yaw` gives it, in -π..π. */
const wrapped = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * A frame of her car: her front wheels' steer (rad, positive left), its heading (rad, falling as she turns left) and the
 * metres it drove since the frame before (`metres` of `after` when not given).
 */
type Frame = readonly [steer: number, yaw: number, moved?: number];

/** The stalk on side `side` (-1 left, 1 right), then her car through `frames`, `metres` a frame unless the frame says. */
const after = (side: -1 | 1, frames: readonly Frame[], metres = 0): number => {
  const h = new HandSignal();
  h.press(side);
  for (const [steer, yaw, moved] of frames) h.step(steer, yaw, moved ?? metres);
  return h.side;
};
/** The same frames mirrored: a turn to the right for one to the left. */
const mirror = (frames: readonly Frame[]): Frame[] => frames.map(([s, y, m]) => [-s, -y, m]);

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

/*
 * The same, every 0.1 s with the metres driven (G-1842, G-1843): lane changes to the left at a crawl (the brief's 15 km/h
 * with a tap of 0.8 s: 2.9 m across, the heading 39°; 10 km/h, 1.6 s: 5 m, 58°; 20 km/h, 0.8 s with 0.7 s between the
 * taps: 5 m, 44°) and at 50 km/h (0.6 s: 3.8 m, 19°); the turn left at 20 km/h with 1 s straight after it; a mini-roundabout
 * at 20 km/h, round to the left 342° on the pad's stick (steer 0.59), then out with the right key held till the heading
 * turned 52° right, and 1.5 s straight.
 */
const LANE_15_TAP_08: Frame[] = [[0.15, -0.01, 0.42], [0.3, -0.04, 0.42], [0.46, -0.09, 0.42], [0.59, -0.15, 0.42], [0.59, -0.24, 0.43], [0.59, -0.33, 0.44], [0.59, -0.44, 0.43], [0.59, -0.53, 0.43], [0.32, -0.62, 0.43], [0.06, -0.67, 0.44], [0, -0.68, 0.43], [-0.15, -0.67, 0.43], [-0.3, -0.64, 0.42], [-0.46, -0.58, 0.42], [-0.59, -0.51, 0.42], [-0.59, -0.42, 0.43], [-0.59, -0.33, 0.43], [-0.59, -0.23, 0.44], [-0.59, -0.13, 0.43], [-0.37, -0.03, 0.43], [-0.1, 0.02, 0.44], [0, 0.03, 0.43], [0, 0.03, 0.43], [0, 0.03, 0.43], [0, 0.03, 0.42], [0, 0.03, 0.42], [0, 0.03, 0.42], [0, 0.03, 0.42], [0, 0.03, 0.42]];
const LANE_10_TAP_16: Frame[] = [[0.15, 0, 0.28], [0.3, -0.03, 0.28], [0.46, -0.07, 0.28], [0.59, -0.12, 0.28], [0.59, -0.19, 0.29], [0.59, -0.26, 0.29], [0.59, -0.32, 0.29], [0.59, -0.39, 0.29], [0.59, -0.46, 0.29], [0.59, -0.52, 0.29], [0.59, -0.59, 0.29], [0.59, -0.66, 0.29], [0.59, -0.72, 0.29], [0.59, -0.79, 0.29], [0.59, -0.86, 0.29], [0.59, -0.92, 0.29], [0.37, -0.99, 0.29], [0.1, -1.02, 0.29], [0, -1.02, 0.29], [-0.13, -1.01, 0.29], [-0.28, -0.99, 0.28], [-0.43, -0.95, 0.28], [-0.59, -0.9, 0.28], [-0.59, -0.84, 0.29], [-0.59, -0.77, 0.29], [-0.59, -0.7, 0.29], [-0.59, -0.63, 0.29], [-0.59, -0.57, 0.29], [-0.59, -0.5, 0.29], [-0.59, -0.43, 0.29], [-0.59, -0.37, 0.29], [-0.59, -0.3, 0.29], [-0.59, -0.23, 0.29], [-0.59, -0.17, 0.29], [-0.59, -0.1, 0.29], [-0.37, -0.04, 0.29], [-0.1, -0.01, 0.29], [0, -0.01, 0.29], [0, -0.01, 0.29], [0, -0.01, 0.29], [0, -0.01, 0.28], [0, -0.01, 0.28], [0, -0.01, 0.28], [0, -0.01, 0.28], [0, -0.01, 0.28]];
const LANE_20_TAP_08_PAUSE_07: Frame[] = [[0.15, -0.01, 0.56], [0.3, -0.04, 0.56], [0.46, -0.09, 0.56], [0.59, -0.16, 0.55], [0.59, -0.25, 0.56], [0.59, -0.34, 0.57], [0.59, -0.45, 0.56], [0.59, -0.56, 0.57], [0.32, -0.68, 0.57], [0.06, -0.75, 0.58], [0, -0.77, 0.57], [0, -0.76, 0.57], [0, -0.76, 0.56], [0, -0.76, 0.56], [0, -0.76, 0.56], [-0.13, -0.76, 0.56], [-0.28, -0.73, 0.56], [-0.43, -0.68, 0.56], [-0.59, -0.61, 0.56], [-0.59, -0.53, 0.56], [-0.59, -0.44, 0.56], [-0.59, -0.34, 0.56], [-0.59, -0.23, 0.57], [-0.37, -0.11, 0.57], [-0.1, -0.03, 0.58], [0, -0.01, 0.57], [0, -0.01, 0.57], [0, -0.01, 0.56], [0, -0.01, 0.56], [0, -0.01, 0.56], [0, -0.01, 0.56], [0, -0.01, 0.56], [0, -0.01, 0.56]];
const LANE_50_TAP_06: Frame[] = [[0.04, 0, 1.39], [0.08, -0.02, 1.39], [0.12, -0.05, 1.39], [0.15, -0.1, 1.39], [0.15, -0.15, 1.39], [0.15, -0.21, 1.39], [0.08, -0.27, 1.39], [0.02, -0.32, 1.39], [0, -0.33, 1.39], [-0.04, -0.33, 1.39], [-0.08, -0.31, 1.39], [-0.12, -0.28, 1.39], [-0.15, -0.23, 1.39], [-0.15, -0.18, 1.39], [-0.15, -0.12, 1.39], [-0.09, -0.06, 1.39], [-0.03, -0.01, 1.39], [0, 0.01, 1.39], [0, 0.01, 1.39], [0, 0.01, 1.39], [0, 0.01, 1.39], [0, 0.01, 1.39], [0, 0.01, 1.39], [0, 0.01, 1.39], [0, 0.01, 1.39]];
const TURN_90_RUN: Frame[] = [[0.15, -0.01, 0.56], [0.3, -0.04, 0.56], [0.46, -0.09, 0.56], [0.59, -0.16, 0.55], [0.59, -0.25, 0.56], [0.59, -0.34, 0.57], [0.59, -0.45, 0.56], [0.59, -0.56, 0.57], [0.59, -0.68, 0.57], [0.59, -0.8, 0.57], [0.59, -0.93, 0.57], [0.59, -1.05, 0.57], [0.59, -1.18, 0.57], [0.59, -1.31, 0.57], [0.59, -1.43, 0.57], [0.37, -1.55, 0.57], [0.1, -1.63, 0.58], [0, -1.66, 0.58], [0, -1.66, 0.57], [0, -1.65, 0.57], [0, -1.66, 0.56], [0, -1.66, 0.56], [0, -1.66, 0.56], [0, -1.66, 0.56], [0, -1.66, 0.56], [0, -1.66, 0.56], [0, -1.66, 0.56]];
const ROUNDABOUT: Frame[] = [[0.59, -0.02, 0.55], [0.59, -0.05, 0.55], [0.59, -0.11, 0.56], [0.59, -0.18, 0.56], [0.59, -0.26, 0.56], [0.59, -0.35, 0.56], [0.59, -0.45, 0.57], [0.59, -0.56, 0.57], [0.59, -0.68, 0.57], [0.59, -0.8, 0.57], [0.59, -0.92, 0.57], [0.59, -1.05, 0.57], [0.59, -1.17, 0.57], [0.59, -1.3, 0.57], [0.59, -1.42, 0.57], [0.59, -1.55, 0.57], [0.59, -1.68, 0.57], [0.59, -1.8, 0.57], [0.59, -1.93, 0.57], [0.59, -2.06, 0.57], [0.59, -2.18, 0.57], [0.59, -2.31, 0.57], [0.59, -2.43, 0.57], [0.59, -2.56, 0.57], [0.59, -2.69, 0.57], [0.59, -2.81, 0.57], [0.59, -2.94, 0.57], [0.59, -3.07, 0.57], [0.59, 3.09, 0.57], [0.59, 2.97, 0.57], [0.59, 2.84, 0.57], [0.59, 2.71, 0.57], [0.59, 2.59, 0.57], [0.59, 2.46, 0.57], [0.59, 2.33, 0.57], [0.59, 2.21, 0.57], [0.59, 2.08, 0.57], [0.59, 1.96, 0.57], [0.59, 1.83, 0.57], [0.59, 1.7, 0.57], [0.59, 1.58, 0.57], [0.59, 1.45, 0.57], [0.59, 1.32, 0.57], [0.59, 1.2, 0.57], [0.59, 1.07, 0.57], [0.59, 0.95, 0.57], [0.59, 0.82, 0.57], [0.59, 0.69, 0.57], [0.59, 0.57, 0.57], [0.59, 0.44, 0.57], [0.59, 0.31, 0.57], [0.32, 0.2, 0.58], [0.06, 0.13, 0.58], [-0.13, 0.11, 0.58], [-0.28, 0.12, 0.57], [-0.44, 0.16, 0.55], [-0.59, 0.22, 0.56], [-0.59, 0.3, 0.56], [-0.59, 0.39, 0.56], [-0.59, 0.5, 0.57], [-0.59, 0.6, 0.57], [-0.59, 0.72, 0.57], [-0.59, 0.84, 0.57], [-0.59, 0.97, 0.57], [-0.41, 1.09, 0.57], [-0.15, 1.18, 0.58], [0, 1.21, 0.58], [0, 1.21, 0.57], [0, 1.21, 0.57], [0, 1.21, 0.56], [0, 1.21, 0.56], [0, 1.21, 0.56], [0, 1.21, 0.56], [0, 1.21, 0.56], [0, 1.21, 0.56], [0, 1.21, 0.56], [0, 1.21, 0.56], [0, 1.21, 0.56], [0, 1.21, 0.56]];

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
    for (const [lane, metres] of [[LANE_40_TAP_04, 1.1], [LANE_40_TAP_06, 1.1], [LANE_80_TAP_04, 2.2], [LANE_80_TAP_06, 2.2]] as const) {
      expect(after(-1, lane, metres)).toBe(-1);
      expect(after(1, mirror(lane), metres)).toBe(1);
    }
  });

  it("goes out by itself after a turn at a crossing, once the wheels are back, on either side", () => {
    expect(after(-1, TURN_90.slice(0, -2), 0.56)).toBe(-1);
    // The wheels' way back alone leaves it on: a lane change at a crawl turns the car as far (G-1842).
    expect(after(-1, TURN_90, 0.56)).toBe(-1);
    expect(after(-1, TURN_90_RUN)).toBe(0);
    expect(after(1, mirror(TURN_90_RUN))).toBe(0);
  });

  // CANCEL_RUN (3 m) written out: the wheels straight from frame 17 of the turn, 0.56..0.58 m a frame.
  it("goes out after a turn only past CANCEL_RUN (3 m) on straight wheels: 2.84 m leaves it on, 3.40 m puts it out", () => {
    expect(after(-1, TURN_90_RUN.slice(0, 22))).toBe(-1);
    expect(after(-1, TURN_90_RUN.slice(0, 23))).toBe(0);
    expect(after(1, mirror(TURN_90_RUN.slice(0, 22)))).toBe(1);
    expect(after(1, mirror(TURN_90_RUN.slice(0, 23)))).toBe(0);
    expect(after(-1, [[0, 0], [0.3, -0.8], [0, -0.8, 2.9]])).toBe(-1);
    expect(after(-1, [[0, 0], [0.3, -0.8], [0, -0.8, 3.1]])).toBe(0);
  });

  it("stays on through a lane change at a crawl, however far it turns the car (G-1842)", () => {
    for (const lane of [LANE_15_TAP_08, LANE_10_TAP_16, LANE_20_TAP_08_PAUSE_07, LANE_50_TAP_06]) {
      expect(after(-1, lane)).toBe(-1);
      expect(after(1, mirror(lane))).toBe(1);
    }
    // Its heading past CANCEL_TURN when the wheels come back: 0.68 rad at 15 km/h, 1.02 at 10, 0.77 at 20.
    expect(Math.max(...LANE_15_TAP_08.map(([, y]) => -y))).toBeGreaterThan(0.6);
    expect(Math.max(...LANE_10_TAP_16.map(([, y]) => -y))).toBeGreaterThan(1);
    expect(Math.max(...LANE_20_TAP_08_PAUSE_07.map(([, y]) => -y))).toBeGreaterThan(0.75);
  });

  it("holds the run while the wheels turn the other way, and starts it afresh once they turn toward its side", () => {
    // Against its side past CANCEL_RELEASE (0.04 rad): the metres there count for nothing; just inside it they count.
    expect(after(-1, [[0, 0], [0.3, -0.8], [-0.05, -0.8, 3.1]])).toBe(-1);
    expect(after(-1, [[0, 0], [0.3, -0.8], [-0.03, -0.8, 3.1]])).toBe(0);
    expect(after(-1, [[0, 0], [0.3, -0.8], [0, -0.8, 2], [-0.3, -0.8, 5], [0, -0.8, 1.1]])).toBe(0);
    // Toward its side again: 2 m and 2 m with a turn between them are no 3 m.
    expect(after(-1, [[0, 0], [0.3, -0.8], [0, -0.8, 2], [0.3, -0.9, 1], [0, -0.9, 2]])).toBe(-1);
  });

  it("goes out after a roundabout's exit with the right signalled while circling to the left, not before (G-1843)", () => {
    const exit = ROUNDABOUT.findIndex(([steer]) => steer < -0.04);
    // Round 342° to the left with the right on: past 326° the heading's wrap does not arm it.
    expect(Math.min(...ROUNDABOUT.slice(0, exit).map(([, y]) => y))).toBeLessThan(-3);
    expect(after(1, ROUNDABOUT.slice(0, exit))).toBe(1);
    // Out to the right, the wheels back: still on till it has run straight, then out.
    const straight = ROUNDABOUT.findIndex(([steer], i) => i > exit && steer === 0);
    expect(after(1, ROUNDABOUT.slice(0, straight + 1))).toBe(1);
    expect(after(1, ROUNDABOUT)).toBe(0);
    expect(after(-1, mirror(ROUNDABOUT))).toBe(0);
    expect(after(-1, mirror(ROUNDABOUT.slice(0, exit)))).toBe(-1);
  });

  it("counts a turn from the far end of one the other way, frame by frame across the wrap", () => {
    // The right on while circling left 2π - 0.5 rad: the wrap reads it as 0.5 rad right, which is no turn to the right.
    const ring: Frame[] = Array.from({ length: 58 }, (_, i): Frame => [0.3, wrapped(-(i + 1) * 0.1), 0.5]);
    expect(after(1, [...ring, [0, wrapped(-5.8), 3.1]])).toBe(1);
    // Out right 0.62 rad from the ring's far end, then straight: out; 0.58 rad: on.
    expect(after(1, [...ring, [-0.3, wrapped(-5.8 + 0.62), 1], [0, wrapped(-5.8 + 0.62), 3.1]])).toBe(0);
    expect(after(1, [...ring, [-0.3, wrapped(-5.8 + 0.58), 1], [0, wrapped(-5.8 + 0.58), 3.1]])).toBe(1);
  });

  // The thresholds' values (CANCEL_TURN 0.6, CANCEL_RELEASE 0.04 rad) written out, so a moved constant moves no side of the test.
  it("is armed only by her heading turned past CANCEL_TURN (0.6 rad): just under it the wheels' way back leaves it on", () => {
    expect(after(-1, [[0, 0], [0.3, -0.58], [0, -0.58, 3.1]])).toBe(-1);
    expect(after(-1, [[0, 0], [0.3, -0.62], [0, -0.62, 3.1]])).toBe(0);
    expect(after(1, [[0, 0], [-0.3, 0.58], [0, 0.58, 3.1]])).toBe(1);
    expect(after(1, [[0, 0], [-0.3, 0.62], [0, 0.62, 3.1]])).toBe(0);
  });

  it("armed, goes out only once the wheels come back under CANCEL_RELEASE (0.04 rad)", () => {
    expect(after(-1, [[0, 0], [0.3, -0.8], [0.05, -0.9, 3.1]])).toBe(-1);
    expect(after(-1, [[0, 0], [0.3, -0.8], [0.03, -0.9, 3.1]])).toBe(0);
    expect(after(1, [[0, 0], [-0.3, 0.8], [-0.05, 0.9, 3.1]])).toBe(1);
    expect(after(1, [[0, 0], [-0.3, 0.8], [-0.03, 0.9, 3.1]])).toBe(0);
  });

  it("counts the turn from the heading the signal went on at, across the heading's wrap at π", () => {
    // A left turn from -3.0 rad over -π to 2.6: 0.68 rad to the left.
    expect(after(-1, [[0, -3], [0.3, 2.6], [0, 2.6, 3.1]])).toBe(0);
    expect(after(1, [[0, 3], [-0.3, -2.6], [0, -2.6, 3.1]])).toBe(0);
    // Signalled after a part of the turn: only the turn since counts (0.2 rad here).
    const h = new HandSignal();
    h.press(-1);
    h.step(0.3, 0, 1);
    h.step(0.3, -0.5, 1);
    h.press(-1);
    h.press(-1);
    h.step(0.3, -0.5, 1);
    h.step(0, -0.7, 3.1);
    expect(h.side).toBe(-1);
  });

  it("stays on through a turn the other way, and a switch of side counts its turn afresh", () => {
    expect(after(-1, [[0, 0], [-0.3, 0.8], [0, 1, 3.1]])).toBe(-1);
    const h = new HandSignal();
    h.press(1);
    h.step(0, 0, 1);
    h.step(-0.3, 0.8, 1);
    // Switched to the left after a right turn: the right turn's heading does not count for the left.
    h.press(-1);
    h.step(0.3, 0.8, 1);
    h.step(0, 0.5, 3.1);
    expect(h.side).toBe(-1);
  });

  it("flashes her car's indicators off the stalk, the street's from their own signal; a new car starts with it off", () => {
    const own = new OwnCarLamps();
    own.set({ id: 1, braking: false, reversing: false }, 1);
    const [mine, theirs] = [...own.signalled([carAt(1, 0), carAt(2, 0)])];
    expect(mine?.transform.signal).toBe(1);
    expect(theirs?.transform.signal).toBeUndefined();
    // Her car turned right (heading up 0.8 rad) and her wheels back over 3.1 m, on her car's own transform: out; the
    // metres off its position between two frames.
    expect([...own.signalled([carAt(1, -0.3, 0.8)])][0]?.transform.signal).toBe(1);
    expect([...own.signalled([carAt(1, 0, 0.8, 2.9)])][0]?.transform.signal).toBe(1);
    expect([...own.signalled([carAt(1, 0, 0.8, 3.1)])][0]?.transform.signal).toBe(0);
    own.set({ id: 1, braking: false, reversing: false }, -1);
    own.set({ id: 3, braking: false, reversing: false }, 0);
    expect(own.hand.side).toBe(0);
    own.set({ id: 3, braking: false, reversing: false }, 1);
    own.set(null, -1);
    expect(own.hand.side).toBe(0);
  });

  it("counts the metres of the car she drives now, not from where the car before stood or the game before left her", () => {
    const own = new OwnCarLamps();
    const frame = (car: CarLamps): number | undefined => [...own.signalled([car])][0]?.transform.signal;
    const turnedStraight = (id: number, z: number, start: () => void): number | undefined => {
      start();
      // Its first frame 100 m from the last car's, then a turn left of 0.8 rad on straight wheels without a metre more.
      frame(carAt(id, 0, 0, z));
      return frame(carAt(id, 0, -0.8, z));
    };
    own.set({ id: 1, braking: false, reversing: false }, 0);
    frame(carAt(1, 0, 0, 0));
    expect(turnedStraight(3, 100, () => own.set({ id: 3, braking: false, reversing: false }, -1))).toBe(-1);
    own.clear();
    expect(turnedStraight(3, 200, () => own.set({ id: 3, braking: false, reversing: false }, -1))).toBe(-1);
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

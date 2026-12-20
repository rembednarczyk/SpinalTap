import { describe, expect, it } from "vitest";
import type { TrafficRoute } from "../src/content/traffic";
import { polylineLength } from "../src/content/lublin/roads";
import { bendSide, routeSignal, signalReach, trafficSignal } from "../src/systems/traffic-signal";
import type { VehiclePlan } from "../src/world/traffic";

/**
 * The street cars' turn signals off their way (ADR-0134 stage 3): lanes drawn by hand, a bend at a junction 100 m on
 * (its arc 95-105 m). Headings: front `(sin yaw, cos yaw)`, the right `(cos yaw, −sin yaw)`; north +z, east +x.
 */

const lane = (points: readonly (readonly [number, number])[], bends: Partial<Pick<TrafficRoute, "arcs" | "turns" | "stops">> = {}): TrafficRoute => ({
  id: "test",
  street: "test",
  use: "cars",
  points,
  length: polylineLength(points),
  speed: 10,
  vehicles: 1,
  stops: [],
  ...bends,
});

const ARC = [[95, 105]] as const;
// North, then east at the junction: to the right; north, then west: to the left; straight over it.
const RIGHT = lane([[0, 0], [0, 100], [60, 100]], { arcs: ARC });
const LEFT = lane([[0, 0], [0, 100], [-60, 100]], { arcs: ARC });
const STRAIGHT = lane([[0, 0], [0, 200]], { arcs: ARC });
const PLAN: VehiclePlan = { route: 0, index: 0, model: "sedan", tint: 0, speed: 10, phase: 0 };

describe("which way a bend turns the car (ADR-0134 stage 3)", () => {
  it("north into east is right, north into west left, straight over the junction none", () => {
    expect(bendSide(RIGHT, 95, 105)).toBe(1);
    expect(bendSide(LEFT, 95, 105)).toBe(-1);
    expect(bendSide(STRAIGHT, 95, 105)).toBe(0);
  });

  it("a bend of 0.6 rad turns (the threshold 0.5), one of 0.95 as Lublin's shallowest junction arcs, one of 0.4 goes straight on", () => {
    // North, then turned right by `a` at the junction (heading `(sin a, cos a)`), or left by it.
    const bent = (a: number) => lane([[0, 0], [0, 100], [60 * Math.sin(a), 100 + 60 * Math.cos(a)]], { arcs: ARC });
    for (const [a, side] of [
      [0.6, 1],
      [0.95, 1],
      [0.4, 0],
      [-0.6, -1],
      [-0.4, 0],
    ] as const)
      expect(bendSide(bent(a), 95, 105), `${a} rad`).toBe(side);
  });

  it("a turn round at a dead end keeps its way: left, as the traffic on the right turns round", () => {
    const back = lane([[0, 0], [0, 100], [-4, 100], [-4, 0]], { turns: [[98, 106]] });
    expect(bendSide(back, 98, 106)).toBe(-1);
  });
});

describe("the indicators before a bend and after it (ADR-0134 stage 3, art. 22 ust. 5 PoRD)", () => {
  it("on before a turn either way, through its arc, out once the car has left it", () => {
    for (const [l, side] of [
      [RIGHT, 1],
      [LEFT, -1],
    ] as const) {
      expect(routeSignal(l, 50, 5)).toBe(0);
      expect(routeSignal(l, 80, 5)).toBe(side);
      expect(routeSignal(l, 100, 4)).toBe(side);
      expect(routeSignal(l, 104.9, 4)).toBe(side);
      expect(routeSignal(l, 105, 4)).toBe(0);
      expect(routeSignal(l, 106, 4)).toBe(0);
    }
    expect(routeSignal(STRAIGHT, 80, 5)).toBe(0);
    expect(routeSignal(STRAIGHT, 100, 5)).toBe(0);
  });

  it("slow, 30 m before the bend: on within them, out past them, whatever its 3 s are", () => {
    // 5 m/s: 3 s are 15 m, the 30 m reach farther.
    expect(signalReach(5)).toBe(30);
    expect(routeSignal(RIGHT, 95 - 30 + 0.05, 5)).toBe(1);
    expect(routeSignal(RIGHT, 95 - 30 - 0.05, 5)).toBe(0);
    expect(routeSignal(RIGHT, 95 - 16, 5)).toBe(1);
  });

  it("fast, 3 s before the bend: on within them, out past them, past its 30 m too", () => {
    // 14 m/s: 3 s are 42 m.
    expect(signalReach(14)).toBeCloseTo(42, 9);
    expect(routeSignal(LEFT, 95 - 42 + 0.05, 14)).toBe(-1);
    expect(routeSignal(LEFT, 95 - 42 - 0.05, 14)).toBe(0);
    expect(routeSignal(LEFT, 95 - 35, 14)).toBe(-1);
    // The same place slow: past its 30 m, out.
    expect(routeSignal(LEFT, 95 - 35, 5)).toBe(0);
  });

  it("the next bend only: past the last one none, a straight one hides the turn after it", () => {
    const two = lane([[0, 0], [0, 100], [0, 120], [60, 120]], { arcs: [[95, 105], [115, 125]] });
    expect(routeSignal(two, 90, 5)).toBe(0);
    expect(routeSignal(two, 106, 5)).toBe(1);
    expect(routeSignal(two, 126, 5)).toBe(0);
  });
});

describe("the signal of a car this step (ADR-0134 stage 3)", () => {
  const at = { lane: RIGHT, plan: PLAN, s: 80, v: 5, pullOver: null, clock: { seconds: 0 }, wreck: false, timetabled: true };
  it("its way's bend, a siren's pull over to the right before it, a wreck none", () => {
    expect(trafficSignal(at)).toBe(1);
    expect(trafficSignal({ ...at, lane: LEFT })).toBe(-1);
    expect(trafficSignal({ ...at, lane: LEFT, pullOver: 1.5 })).toBe(1);
    // Kept in its lane for the siren (nowhere to pull over): its way's.
    expect(trafficSignal({ ...at, lane: LEFT, pullOver: 0 })).toBe(-1);
    // The threshold 0.2 m from either side: 0.1 m over its way's signal, 0.3 m the right.
    expect(trafficSignal({ ...at, lane: LEFT, pullOver: 0.1 })).toBe(-1);
    expect(trafficSignal({ ...at, lane: LEFT, pullOver: 0.3 })).toBe(1);
    expect(trafficSignal({ ...at, wreck: true })).toBe(0);
  });
});

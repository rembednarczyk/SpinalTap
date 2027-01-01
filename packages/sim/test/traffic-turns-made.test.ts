import { afterAll, describe, expect, it, vi } from "vitest";
import type * as LaneRoom from "../src/content/lane-room";
import type * as Junctions from "../src/content/traffic-junctions";
import { tightest } from "../src/content/traffic-junctions";
import { type TrafficRoute, ownEnd, pointAt, routeLoops, slice } from "../src/content/traffic-lane";

/**
 * What makes a lane's end a turn into another's lane (G-2288), on lanes of a plain with no street under them: its numbers from both sides.
 * A shared worker may hold the lanes' modules from an earlier file: they are imported anew over the plain, and again after it (G-881).
 */

/** The carriageway and the room by it: everywhere but where a test closes them. */
const plain = { road: (_x: number, _z: number): boolean => true, room: (_x: number, _z: number, _room: number): boolean => true };
vi.resetModules();
vi.doMock("../src/content/traffic-junctions", async (original) => ({
  ...(await original<typeof Junctions>()),
  deepInMap: () => true,
  onCarriageway: (pts: readonly (readonly [number, number])[]) => pts.every(([x, z]) => plain.road(x, z)),
}));
vi.doMock("../src/content/lane-room", async (original) => ({
  ...(await original<typeof LaneRoom>()),
  lineClear: (at: (d: number) => { x: number; z: number }, length: number, room: number) =>
    Array.from({ length: Math.ceil(length * 4) + 1 }, (_, k) => at(Math.min(length, k / 4))).every((p) => plain.room(p.x, p.z, room)),
}));
const { ontoLanes } = await import("../src/content/traffic-merges");
afterAll(() => {
  vi.doUnmock("../src/content/traffic-junctions");
  vi.doUnmock("../src/content/lane-room");
  vi.resetModules();
});

type Pt = readonly [number, number];
const lane = (id: string, points: readonly Pt[], more: Partial<TrafficRoute> = {}): TrafficRoute => ({
  id,
  street: id,
  use: "cars",
  points,
  length: points.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - points[i]![0], p[1] - points[i]![1]), 0),
  speed: 10,
  vehicles: 1,
  stops: [],
  ...more,
});
/** A side street coming north up to (0, 0). */
const side = (more: Partial<TrafficRoute> = {}, x = 0) => lane("side", [[x, -60], [x, 0]], more);
/** A street `off` m past its end, eastbound, its end `on` m past the side street. */
const east = (off: number, on = 100, more: Partial<TrafficRoute> = {}) => lane("east", [[-100, off], [on, off]], more);
const turned = (...routes: TrafficRoute[]): TrafficRoute => ontoLanes(routes)[0]!;

describe("a lane's end turned into the lane it meets (G-2288)", () => {
  it("turns right into it where it comes in, its own lane as it was", () => {
    const from = side();
    const r = turned(from, east(5));
    expect(r.then!.route).toBe(1);
    expect(r.turns).toEqual([[60, r.length]]);
    expect(r.arcs).toEqual(r.turns);
    expect(r.points.slice(0, 2)).toEqual(from.points);
    expect(ownEnd(r)).toBe(60);
    const e = pointAt(r.points, r.length);
    expect([e.x + 100, e.z]).toEqual([expect.closeTo(r.then!.s, 6), expect.closeTo(5, 6)]);
    expect(e.tx).toBeGreaterThan(0.98);
  });

  it.each([
    [10.4, true],
    [10.6, false],
  ])("a lane %f m off: turned into %s", (off, yes) => expect(turned(side(), east(off)).then !== undefined).toBe(yes));

  it("a lane 3 m off is too near for a turn of 4 m from the end itself: it starts that much before it", () => {
    const r = turned(side(), east(3));
    expect(60 - ownEnd(r)).toBe(2);
    expect(r.turns!.at(-1)![0]).toBe(58);
    expect(r.points[1]).toEqual([0, -2]);
  });

  it.each([
    [-0.5, true],
    [-3.5, false],
  ])("a lane %f m before the end, at most 6 m given up: turned into %s", (off, yes) => expect(turned(side(), east(off)).then !== undefined).toBe(yes));

  it.each([
    [26, true],
    [23, false],
  ])("a lane going on %f m past the side street, 20 m of them after the turn: turned into %s", (on, yes) => expect(turned(side(), east(5, on)).then !== undefined).toBe(yes));

  it.each([
    [14.5, false],
    [15.5, true],
  ])("a side street of %f m gives up a third of itself at most: turned into %s", (long, yes) => {
    expect(turned(lane("side", [[0, 0.5 - long], [0, 0.5]]), east(0)).then !== undefined).toBe(yes);
  });

  // Before its turn right it would swing left, over the oncoming lane: 0.1 rad of that at most.
  it.each([
    [35, true],
    [30, false],
  ])("a side street at %i degrees to north, the lane 3 m before its end: turned into %s", (degrees, yes) => {
    const a = (degrees * Math.PI) / 180;
    expect(turned(lane("side", [[-60 * Math.sin(a), -60 * Math.cos(a)], [0, 0]]), east(-3)).then !== undefined).toBe(yes);
  });

  it("not where the turn leaves the carriageway", () => {
    plain.road = (x, z) => !(x > 0.5 && x < 3 && z > 0 && z < 4.9);
    try {
      expect(turned(side(), east(5)).then).toBeUndefined();
    } finally {
      plain.road = () => true;
    }
  });

  it("round a bollard on the corner, a car's half width and a hand off it, by another arc where one goes by", () => {
    // The shortest turn into a lane 5 m off goes by (1.3; 3.7).
    const post = { x: 1.3, z: 3.7 };
    plain.room = (x, z, room) => Math.hypot(x - post.x, z - post.z) >= room;
    try {
      const r = turned(side(), east(5));
      expect(r.then).toBeDefined();
      const near = Math.min(...Array.from({ length: 200 }, (_, k) => pointAt(r.points, 54 + k / 10)).map((p) => Math.hypot(p.x - post.x, p.z - post.z)));
      expect(near).toBeGreaterThan(1.1);
      expect(near).toBeLessThan(4);
      plain.room = (_x, z) => z < 1;
      expect(turned(side(), east(5)).then).toBeUndefined();
    } finally {
      plain.room = () => true;
    }
  });

  it("into the nearest lane it can, two side by side into one where there is no other", () => {
    expect(turned(side(), lane("west", [[100, 8], [-100, 8]]), east(5)).then!.route).toBe(2);
    const both = ontoLanes([side(), side({ id: "left" }, -0.5), east(5)]);
    expect(both.slice(0, 2).map((r) => r.then!.route)).toEqual([2, 2]);
  });

  it("no turn back the way it came, none for a ring, a delivery van or a lane already going on", () => {
    expect(turned(side(), lane("south", [[3, 60], [3, -60]])).then).toBeUndefined();
    expect(turned(side({ use: "deliveries" }), east(5, 100, { use: "deliveries" })).then).toBeUndefined();
    expect(turned(side({ ring: true }), east(5)).then).toBeUndefined();
    expect(turned(side(), east(5, 100, { ring: true })).then).toBeUndefined();
    expect(turned(side({ then: { route: 1, s: 0 } }), east(5)).then).toEqual({ route: 1, s: 0 });
  });

  it("a trolleybus into another trolleybus line alone, no tighter than 8 m (G-2326)", () => {
    const bus = { use: "trolley" } as const;
    const r = turned(side(bus), east(5, 100, bus));
    expect(tightest(slice(r.points, ...r.arcs!.at(-1)!))).toBeGreaterThan(7.9);
    expect(turned(side(bus), east(5)).then).toBeUndefined();
    expect(turned(side(), east(5, 100, bus)).then).toBeUndefined();
    // Nearer there is room for a car's turn, not for a bus's.
    expect(turned(side(), east(1)).then).toBeDefined();
    expect(turned(side(bus), east(1, 100, bus)).then).toBeUndefined();
  });

  it("a lane whose way on starts at its end runs straight on into it, no turn of it", () => {
    const r = turned(side(), lane("on", [[0, 0], [0, 80]]));
    expect(r.then).toEqual({ route: 1, s: expect.closeTo(6, 6) });
    expect("turns" in r).toBe(false);
    expect(r.arcs).toHaveLength(1);
  });

  it.each([
    [7.5, true],
    [8.5, false],
  ])("a lane %f m off the end of one coming at it by 30 degrees, 8 m at most: merged into %s", (off, yes) => {
    expect(turned(lane("side", [[-30, -52], [0, 0]]), lane("beside", [[off, -60], [off, 80]])).then !== undefined).toBe(yes);
  });

  it("a turn round at a dead end still comes back to its start by its own end", () => {
    const loop = lane("loop", [[-4, 0], [-4, -40], [0, -40], [0, 0]]);
    const r = turned(loop, east(8));
    expect(r.then).toBeDefined();
    expect(ownEnd(r)).toBe(loop.length);
    expect(routeLoops(r)).toBe(true);
    expect(routeLoops({ ...r, points: [[-20, 0], ...loop.points.slice(1)] })).toBe(false);
    // Into a ring's start, or with no link on, its end is its own.
    expect(ownEnd({ length: 50, arcs: [[40, 50]], then: { route: 1, s: 0 } })).toBe(50);
    expect(ownEnd({ length: 50, arcs: [[40, 50]] })).toBe(50);
  });
});

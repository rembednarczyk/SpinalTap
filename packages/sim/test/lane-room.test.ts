import { VEHICLE_SIZE } from "@seki/core";
import { describe, expect, it } from "vitest";
import { pointAt, trafficLanes } from "../src/content/traffic";
import type { FurniturePiece } from "../src/content/furniture-index";
import { HALF_CAR, LINE_ROOM, PASS_ROOM, clearOfPieces, clearOfSolids, offsetClear } from "../src/content/lane-room";
import { nearestWall } from "../src/content/lublin/places";
import { byLane, cornersOffLanes } from "../src/content/parked-fit";
import { PARKED_CARS } from "../src/content/parked-cars";
import { footprint } from "../src/content/parked-geometry";

/** A lane's axis due north along x 0, a piece's square foot and its height over the road. */
const north = (s: number) => ({ x: 0, z: s, tx: 0, tz: 1 });
const piece = (bottom: number, top: number): FurniturePiece => ({
  x: 2,
  z: 0,
  r: 0.3,
  item: { prop: "tree", x: 2, y: 0, z: 0, yaw: 0, variant: 0 },
  prisms: [{ points: [{ x: -0.2, z: -0.2 }, { x: 0.2, z: -0.2 }, { x: 0.2, z: 0.2 }, { x: -0.2, z: 0.2 }], bottom, top }],
});

describe("the room a lane's line keeps from the map's solids (G-2163)", () => {
  it("is half a patrol car and a hand's breadth", () => {
    expect(HALF_CAR).toBeCloseTo(1.12, 6);
    expect(LINE_ROOM).toBeCloseTo(1.2, 6);
  });

  it("reads a piece to its side, at the height of a car", () => {
    // Its near side at x 1.8.
    expect(clearOfPieces([piece(0, 3)], 0.61, 0, 0, LINE_ROOM)).toBe(false);
    expect(clearOfPieces([piece(0, 3)], 0.59, 0, 0, LINE_ROOM)).toBe(true);
    // Under a car and over it.
    expect(clearOfPieces([piece(-1, 0.24)], 1.5, 0, 0, LINE_ROOM)).toBe(true);
    expect(clearOfPieces([piece(-1, 0.26)], 1.5, 0, 0, LINE_ROOM)).toBe(false);
    expect(clearOfPieces([piece(1.49, 3)], 1.5, 0, 0, LINE_ROOM)).toBe(false);
    expect(clearOfPieces([piece(1.51, 3)], 1.5, 0, 0, LINE_ROOM)).toBe(true);
  });

  /** A wall `x0` m to the right of the axis between two arc lengths: `room` m off it is clear. */
  const wall = (x0: number, z0: number, z1: number) => (x: number, z: number, room: number) => x0 - x >= room - 1e-9 || z < z0 || z > z1;

  it("gives way only to a solid nearer than a hand's breadth by a car, and then goes by it with the room of a car at speed", () => {
    expect(PASS_ROOM).toBeCloseTo(1.35, 6);
    expect(offsetClear(north, 0, 10, 1.5, false, wall(9, 0, 10))).toBe(1.5);
    expect(offsetClear(north, 0, 10, 1.5, false, wall(2.71, 4, 4))).toBe(1.5);
    expect(offsetClear(north, 0, 10, 1.5, false, wall(2.69, 4, 4))).toBeCloseTo(1.3, 6);
    // Where cars turn, as little as clears it.
    expect(offsetClear(north, 0, 10, 1.5, true, wall(2.69, 4, 4))).toBeCloseTo(1.45, 6);
  });

  it("looks at every half metre of the stretch and no further than its ends", () => {
    expect(offsetClear(north, 0, 10, 1.5, true, wall(2.51, 4.4, 4.6))).toBeCloseTo(1.3, 6);
    expect(offsetClear(north, 0, 10, 1.5, true, wall(2.51, 10, 12))).toBeCloseTo(1.3, 6);
    expect(offsetClear(north, 0, 10, 1.5, true, wall(2.51, 10.1, 12))).toBe(1.5);
  });

  it("goes as far as the street's axis: by it with less room, and keeps its place where nothing up to it clears", () => {
    expect(offsetClear(north, 0, 10, 1.5, false, wall(1.36, 4, 6))).toBeCloseTo(0, 6);
    // Too near for the room of a car at speed: a hand's breadth then.
    expect(offsetClear(north, 0, 10, 1.5, false, wall(1.3, 4, 6))).toBeCloseTo(0.1, 6);
    expect(offsetClear(north, 0, 10, 1.5, false, wall(1.19, 4, 6))).toBe(1.5);
  });
});

/** The places of G-2163 with what stands there, each on the lane that ran nearer than half a car to it (0.97, 0.66, 0.86 and 0.69 m). */
const PLACES = [
  { street: "Niecała", x: 63.6, z: 314.8, by: "the tree at (63.5; 313.5)" },
  { street: "Dolna Panny Marii", x: 332.9, z: -197.0, by: "the bollards of OSM n12997741709 and n12997741710" },
  { street: "Szkolna", x: 861.0, z: 602.3, by: "the tree at (859.5; 602.5)" },
  { street: "Cicha", x: -182.2, z: 204.2, by: "the house's wall" },
] as const;

describe("the lanes by them, made here from the whole city", () => {
  it.each(PLACES)("$street goes by $by, on the carriageway's own side", ({ street, x, z }) => {
    const lanes = trafficLanes().filter((r) => r.use === "cars" && r.street === street);
    const by = lanes.flatMap((r) =>
      Array.from({ length: Math.floor(r.length) }, (_, s) => pointAt(r.points, s)).filter((p) => Math.hypot(p.x - x, p.z - z) < 12),
    );
    expect(by.length).toBeGreaterThan(10);
    expect(by.filter((p) => !clearOfSolids(p.x, p.z, HALF_CAR))).toEqual([]);
    // It gave way by less than a metre.
    expect(Math.min(...by.map((p) => Math.hypot(p.x - x, p.z - z)))).toBeLessThan(0.9);
  });

  it("a piece of furniture counts, far from any wall", () => {
    // The lane's line on Niecała before G-2163, 0.97 m off the trunk at (63.5; 313.5), and half a metre further off it.
    expect(nearestWall(63.6, 314.8).d).toBeGreaterThan(PASS_ROOM);
    expect(clearOfSolids(63.6, 314.8)).toBe(false);
    expect(clearOfSolids(63.6, 315.3)).toBe(true);
  });

  it("a wall counts by its nearest point, with no furniture there", () => {
    // 1.2 m off the house's wall on Cicha and a step either way, by the wall's own index of the map.
    const from = nearestWall(-182.2, 204.2);
    const off = (d: number): [number, number] => [from.p.x + from.nx * d, from.p.z + from.nz * d];
    for (const [d, clear] of [[LINE_ROOM + 0.05, true], [LINE_ROOM - 0.05, false]] as const) {
      expect(nearestWall(...off(d)).d).toBeCloseTo(d, 3);
      expect(clearOfSolids(...off(d))).toBe(clear);
    }
  });

  it("goes by Cicha's wall with the room of a car at speed, and at its dead end no nearer than the turn round needs", () => {
    const r = trafficLanes().find((o) => o.use === "cars" && o.street === "Cicha")!;
    const [from, to] = r.turns![0]!;
    const along = Array.from({ length: Math.floor(r.length - to) }, (_, k) => pointAt(r.points, to + k)).filter((p) => p.z > 205 && p.z < 214);
    expect(along.length).toBeGreaterThan(5);
    expect(along.filter((p) => !clearOfSolids(p.x, p.z, 1.3))).toEqual([]);
    const [a, b] = [pointAt(r.points, from), pointAt(r.points, to)];
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(2.3);
  });

  it("a car across the lane keeps the corners of its nose and of its tail off it", () => {
    const r = trafficLanes().find((o) => o.use === "cars" && o.street === "Niecała")!;
    const { length } = VEHICLE_SIZE.hatchback;
    // Off the lane's right, where the street's other lane is not: 30 m on, a straight of it.
    const [p, q] = [pointAt(r.points, 30), pointAt(r.points, 30.5)];
    const [tx, tz] = [(q.x - p.x) / 0.5, (q.z - p.z) / 0.5];
    const at = (gap: number): [number, number] => [p.x + tz * (length / 2 + gap), p.z - tx * (length / 2 + gap)];
    const nose = Math.atan2(-tz, tx);
    for (const yaw of [nose, nose + Math.PI]) {
      expect(cornersOffLanes(...at(LINE_ROOM + 0.04), yaw, "hatchback")).toBe(true);
      expect(cornersOffLanes(...at(LINE_ROOM - 0.04), yaw, "hatchback")).toBe(false);
    }
  });

  it("no parked car's corner is nearer than that to a lane, one turned towards it too", () => {
    const near = PARKED_CARS.filter((c) => footprint(c.x, c.z, c.yaw, c.model, 0).some(([x, z]) => byLane(x, z, LINE_ROOM)));
    expect(near.map((c) => `${c.model} ${c.x}, ${c.z}`)).toEqual([]);
  });
});

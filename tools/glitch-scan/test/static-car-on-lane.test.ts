import { describe, expect, it } from "vitest";
import { type Area, type Line } from "../../osm-import/src/features.ts";
import { type BdotWay } from "../../osm-import/src/streets/bdot-ways.ts";
import { readSourceOsm } from "./scan-makers";
import { CONTENT_CARS, type LaneWorld, type StaticCar, TOUCH, boxInBand, cityLaneWorld, laneBand, staticCarsOnLane } from "./static-car-on-lane";

/** A way along x from -50 to 50 at z 0. */
const way = (tags: Line["tags"], id = "w1"): Line => ({ id, osmId: 0, tags, line: [{ x: -50, z: 0 }, { x: 50, z: 0 }] });
const park = (x0: number, x1: number, z0: number, z1: number, tags: Area["tags"] = { amenity: "parking" }): Area => ({
  id: "w9",
  osmId: 0,
  tags,
  ring: [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }],
  holes: 0,
});
const world = (lines: readonly Line[], areas: readonly Area[] = [], bdot: Record<string, BdotWay> = {}, carFree: readonly string[] = []): LaneWorld => ({
  lines,
  areas,
  bdot: (ways) => new Map(ways.flatMap((l) => (bdot[l.id] ? [[l.id, bdot[l.id]!] as const] : []))),
  carFree: (id) => carFree.includes(id),
});
/** The patrol car (2.24 x 4.6 m) along the way, its middle at (x, z). */
const car = (x: number, z: number, yaw = Math.PI / 2): StaticCar => ({ id: "radiowoz", model: "tessen-hover", x, z, yaw });
const found = (c: StaticCar, w: LaneWorld) => staticCarsOnLane([c], w).map((f) => f.what);

/** One lane one way: ±1.625 m about the axis. */
const LINK = { highway: "residential", lanes: "1", oneway: "yes" };

describe("static-car-on-lane (G-1143)", () => {
  it("finds a car on a lane, nameless too, and keeps one beside the carriageway", () => {
    expect(found(car(0, 0.5), world([way(LINK)]))).toEqual(["radiowoz on w1 (highway=residential, ±1.63 m by lanes)"]);
    // Across the lane too, and on a service road with no lanes: 4 m by type.
    expect(found(car(0, 3, 0), world([way(LINK)]))).toHaveLength(1);
    expect(found(car(0, 2.5), world([way({ highway: "service" })]))).toHaveLength(1);
    // Its side 1.12 m from its middle: at z 4 it keeps 1.26 m off the lane's edge.
    expect(found(car(0, 4), world([way(LINK)]))).toEqual([]);
    expect(found(car(0, 0.5), world([way({ highway: "footway" }), way({ highway: "cycleway" })]))).toEqual([]);
  });

  it("leaves a side touching the lane's edge out, and takes one reaching into it", () => {
    const edge = 1.625 + 1.12;
    expect(found(car(0, edge - TOUCH / 2), world([way(LINK)]))).toEqual([]);
    expect(found(car(0, edge - 3 * TOUCH), world([way(LINK)]))).toHaveLength(1);
  });

  it("leaves out a car with its whole footprint in a car park of the map, an aisle, and takes one half in", () => {
    expect(found(car(0, 0.5), world([way(LINK)], [park(-10, 10, -5, 15)]))).toEqual([]);
    expect(found(car(9, 0.5), world([way(LINK)], [park(-10, 10, -5, 15)]))).toHaveLength(1);
    // An underground car park is not one on the street.
    expect(found(car(0, 0.5), world([way(LINK)], [park(-10, 10, -5, 15, { amenity: "parking", parking: "underground" })]))).toHaveLength(1);
    expect(found(car(0, 0.5), world([way({ highway: "service", service: "parking_aisle" })]))).toEqual([]);
  });

  it("leaves out the ways closed to cars: the game's deptaki, tunnels, roofs and access=no", () => {
    expect(found(car(0, 0.5), world([way(LINK)], [], {}, ["w1"]))).toEqual([]);
    expect(found(car(0, 0.5), world([way({ ...LINK, tunnel: "yes" })]))).toEqual([]);
    expect(found(car(0, 0.5), world([way({ ...LINK, covered: "yes" })]))).toEqual([]);
    expect(found(car(0, 0.5), world([way({ ...LINK, access: "no" })]))).toEqual([]);
    expect(found(car(0, 0.5), world([way({ ...LINK, access: "no", motor_vehicle: "destination" })]))).toHaveLength(1);
  });

  it("takes BDOT10k's carriageway about its offset, and only the travel lanes of a street with parking mapped", () => {
    const street = way({ highway: "residential" });
    // BDOT10k 4 m moved 2 m to the left (+z for a way along +x): the carriageway is z 0..4.
    expect(found(car(0, -2.5), world([street], [], { w1: { width: 4, offset: 2 } }))).toEqual([]);
    expect(found(car(0, -2.5), world([street], [], { w1: { width: 4, offset: 0 } }))).toHaveLength(1);
    expect(found(car(0, 2.5), world([street], [], { w1: { width: 4, offset: 2 } }))).toEqual(["radiowoz on w1 (highway=residential, ±2.00 m by bdot)"]);
    // A 12 m street parked along both kerbs: its two lanes are ±3.25 m, a car at the kerb (z 3.38..5.62) is off them.
    const parked = way({ highway: "residential", "parking:both": "lane" });
    expect(found(car(0, 4.5), world([parked], [], { w1: { width: 12, offset: 0 } }))).toEqual([]);
    expect(found(car(0, 4.5), world([street], [], { w1: { width: 12, offset: 0 } }))).toHaveLength(1);
    expect(found(car(0, 4.5), world([way({ highway: "residential", "parking:both": "no" })], [], { w1: { width: 12, offset: 0 } }))).toHaveLength(1);
    expect(laneBand({ highway: "residential", oneway: "yes", "parking:lane:right": "parallel" })).toEqual({ half: 1.625, offset: 0, from: "travel" });
  });

  it("lays the band with flat ends and round joins", () => {
    // Past the way's end: off its flat cap (2.3 m half length), and over it.
    expect(found(car(52.5, 0), world([way(LINK)]))).toEqual([]);
    expect(found(car(51, 0), world([way(LINK)]))).toHaveLength(1);
    // A small box outside the corner of an L: in the round join's disc only.
    const ell = [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 10 }];
    const box = { c: { x: 11, z: -1 }, u: { x: 1, z: 0 }, hl: 0.1, hw: 0.1 };
    expect(boxInBand(box, ell, { half: 1.625, offset: 0 })).toBe(true);
    expect(boxInBand({ ...box, c: { x: 11.5, z: -1.5 } }, ell, { half: 1.625, offset: 0 })).toBe(false);
  });

  it("on the map: finds #1440's first place on the link w40052407 and leaves today's cars, in the car park, out", () => {
    const city = cityLaneWorld(readSourceOsm());
    const first = staticCarsOnLane([{ id: "police-car", model: "tessen-hover", x: 2584.9, z: 308.2, yaw: 1.47 }], city);
    expect(first.map((f) => f.what.split(" (")[0])).toEqual(["police-car on w231036853"]);
    expect(first[0]!.what).toContain("w40052407");
    expect(staticCarsOnLane(CONTENT_CARS, city)).toEqual([]);
  });
});

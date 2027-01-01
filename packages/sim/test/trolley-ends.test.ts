import { describe, expect, it } from "vitest";
import { VEHICLE_SIZE } from "@seki/core";
import { ROAD_CHAINS } from "../src/content/lublin/roads";
import { TRAFFIC_ROUTES, type TrafficRoute, chainIdsOf, pointAt, projectOn, trafficRoutes } from "../src/content/traffic";
import { tightest } from "../src/content/traffic-junctions";
import { slice } from "../src/content/traffic-lane";
import { driving } from "./traffic-drive";

/**
 * The ends of the trolleybuses' lanes (G-1631). A trolleybus not in her sight drives to its lane's end
 * and is gone there; its front runs half its length past the end. Krakowskie Przedmieście's eastbound
 * line (Chopina, ADR-0114) ended 8 m short of 3 Maja, its front in 3 Maja's lanes, and a car on them
 * met it (seed 3, t = 12 s, at (-108; -59)): the game's network breaks off there (plan §6: on batteries, no wires).
 * Its westbound line started at 3 Maja's axis, the back of a trolleybus brought in at its start in 3 Maja's lanes.
 */
const HALF = VEHICLE_SIZE.trolleybus.length / 2;
/** Half a car's width and a hand of room (m): the front's corners keep that far from the axis of a car lane of another street. */
const CLEAR = VEHICLE_SIZE.sedan.width / 2 + 0.25;
/** A line of another street within this of a lane's end goes on there along the network: the junctions join them (G-1614). */
const GOES_ON = 16;
/**
 * The roundabouts the lines go round (plan §6, OSM `trolley_wire=yes`): a line ending at one goes on round it. Aleja
 * Tysiąclecia's westbound one starts at Rondo Dmowskiego, whose northern side has no wires: the lines run there on batteries.
 */
const WIRED_RINGS = new Set(["Rondo Porucznika Henryka Cybulskiego", "Rondo Romana Dmowskiego"]);
const goesOn = (r: TrafficRoute, x: number, z: number) =>
  TRAFFIC_ROUTES.some((q) => q.use === "trolley" && q.street !== r.street && projectOn(q.points, x, z).d < GOES_ON) ||
  ROAD_CHAINS.some((c) => WIRED_RINGS.has(c.name) && projectOn(c.points, x, z).d < GOES_ON);

/**
 * A trolleybus at arc length `s` of its lane, straight along the lane's heading there: points across its width every
 * metre of its front half (`ahead` 1) or its back half (-1), the half that runs past the lane's end or start.
 */
const half = (r: TrafficRoute, s: number, ahead: 1 | -1) => {
  const p = pointAt(r.points, s);
  const w = VEHICLE_SIZE.trolleybus.width / 2;
  const out: (readonly [number, number])[] = [];
  for (let l = 0; l <= HALF; l++) for (const a of [-w, 0, w]) out.push([p.x + ahead * p.tx * l + p.tz * a, p.z + ahead * p.tz * l - p.tx * a] as const);
  return out;
};

/** Where those points come within `CLEAR` of a car lane of another street (not one running along the line's own carriageway). */
const intoCarLanes = (r: TrafficRoute, pts: readonly (readonly [number, number])[], what: string): string[] =>
  TRAFFIC_ROUTES.flatMap((o) => {
    const own = chainIdsOf(r.id);
    if (o.use !== "cars" || o.street === r.street || chainIdsOf(o.id).some((c) => own.includes(c))) return [];
    const near = pts.find(([x, z]) => projectOn(o.points, x, z).d < CLEAR);
    return near ? [`${r.id} ${what} into ${o.id} at (${near[0].toFixed(1)}; ${near[1].toFixed(1)})`] : [];
  });

const LINES = TRAFFIC_ROUTES.filter((r) => r.use === "trolley" && !r.ring);

describe("the trolleybuses' lane ends (G-1631)", () => {
  it("keep a trolleybus driving to its end out of the car lanes of the streets it ends at, where no line goes on", () => {
    const into = LINES.filter((r) => !r.then).flatMap((r) => {
      const e = pointAt(r.points, r.length);
      return goesOn(r, e.x, e.z) ? [] : intoCarLanes(r, half(r, r.length, 1), "front");
    });
    expect(into).toEqual([]);
  });

  it("keep the back of a trolleybus brought in at its lane's start out of the car lanes there, where no line comes in", () => {
    const into = LINES.flatMap((r) => {
      const b = pointAt(r.points, 0);
      return goesOn(r, b.x, b.z) ? [] : intoCarLanes(r, half(r, 0, -1), "back");
    });
    expect(into).toEqual([]);
  });
});

/**
 * Two lines ended on the lanes of a street the network goes on along, and the first trolleybus of each stood there in the cars'
 * way for as long as she watched: 20 meetings in 123 minutes at the lanes' ends of G-2288, every one with such a trolleybus.
 */
describe("the trolleybuses' lines that ended in the cars' lanes", () => {
  // As the code makes them, not as the map's tiles hold them (`traffic-tiles.test.ts` checks the two are the same).
  const MADE = trafficRoutes();
  const LINES = MADE.filter((r) => r.use === "trolley" && !r.ring);
  const line = (street: string, chain: string) => LINES.find((r) => r.street === street && chainIdsOf(r.id).includes(chain))!;
  const TYSIACLECIA = line("Aleja Tysiąclecia", "podzamcze-0-0.11");
  const UNII = line("Aleja Unii Lubelskiej", "podzamcze-2-0.8");

  it("none of the lines ends with a trolleybus's front in another street's car lane, the network going on there or not", () => {
    const held = LINES.filter((r) => !r.then);
    expect(held.length).toBeGreaterThan(5);
    expect(held.flatMap((r) => intoCarLanes(r, half(r, r.length, 1), "front"))).toEqual([]);
  });

  it("Aleja Tysiąclecia's turns right into Lubartowska's northbound one, no tighter than a 12 m bus turns (G-2326)", () => {
    const onto = MADE[TYSIACLECIA.then!.route]!;
    expect([onto.use, onto.street]).toEqual(["trolley", "Lubartowska"]);
    const [from, to] = TYSIACLECIA.turns!.at(-1)!;
    expect(to).toBeCloseTo(TYSIACLECIA.length, 6);
    expect(tightest(slice(TYSIACLECIA.points, from, to))).toBeGreaterThan(8);
    const [end, start] = [pointAt(TYSIACLECIA.points, TYSIACLECIA.length), pointAt(onto.points, TYSIACLECIA.then!.s)];
    expect(Math.hypot(end.x - start.x, end.z - start.z)).toBeLessThan(0.01);
    expect(end.tx * start.tx + end.tz * start.tz).toBeGreaterThan(0.99);
  });

  it("Aleja Unii Lubelskiej's goes on round Rondo Dmowskiego's eastern side into Lwowska and off the map, as OSM's wires do (G-1638)", () => {
    expect(UNII.id.split(">").map((p) => p.split("#")[0])).toEqual(["Aleja Unii Lubelskiej", "Aleja Unii Lubelskiej", "Rondo Romana Dmowskiego", "Lwowska"]);
    const end = pointAt(UNII.points, UNII.length);
    const ring = ROAD_CHAINS.find((c) => c.name === "Rondo Romana Dmowskiego")!;
    expect(end.x).toBeGreaterThan(1119.5);
    expect(projectOn(ring.points, end.x, end.z).d).toBeGreaterThan(HALF * 2);
    // Not on round the northern side, which has no wires.
    expect(Math.min(...UNII.points.filter((p) => p[1] > 300).map((p) => p[0]))).toBeGreaterThan(1111);
  });

  it("carry as many trolleybuses as before, the stretches they go on along none of their own", () => {
    expect([TYSIACLECIA.vehicles, UNII.vehicles]).toEqual([1, 2]);
    expect(LINES.reduce((n, r) => n + r.vehicles, 0)).toBe(16);
  });

  // One run in two parts (G-1816): with the line ending there a car ran into its trolleybus 21 s in.
  let rush: ReturnType<typeof driving> | undefined;
  it.each([11, 23])("none stands for a car to run into by Lubartowska in the morning rush (seed 7): its first %i s", (seconds) => {
    rush ??= driving(7, 598, 380);
    expect(rush.to(seconds).collisions).toBe(0);
  });
});

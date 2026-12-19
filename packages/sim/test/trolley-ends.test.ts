import { describe, expect, it } from "vitest";
import { VEHICLE_SIZE } from "@seki/core";
import { ROAD_CHAINS } from "../src/content/lublin/roads";
import { TRAFFIC_ROUTES, type TrafficRoute, pointAt, projectOn } from "../src/content/traffic";

/**
 * The ends of the trolleybuses' lanes (G-1631). A trolleybus not in her sight drives to its lane's end
 * and is gone there; its front runs half its length past the end. Krakowskie Przedmieście's eastbound
 * line (Chopina, ADR-0114) ended 8 m short of 3 Maja, its front in 3 Maja's lanes, and a car on them
 * met it (seed 3, t = 12 s, at (-108; -59)): OSM has no wire past there (`trolley_wire=no`).
 */
const HALF = VEHICLE_SIZE.trolleybus.length / 2;
/** Half a car's width and a hand of room (m): the front's corners keep that far from the axis of a car lane of another street. */
const CLEAR = VEHICLE_SIZE.sedan.width / 2 + 0.25;
/** A line of another street within this of a lane's end goes on there along the wires: the junctions join them (G-1614). */
const GOES_ON = 16;
/**
 * The roundabouts the wires go round (plan §6, OSM `trolley_wire=yes`): a line ending at one goes on round it. Aleja Unii
 * Lubelskiej's ends at Rondo Dmowskiego, where the network has no lane round it yet: G-1614's case, not this one.
 */
const WIRED_RINGS = new Set(["Rondo Porucznika Henryka Cybulskiego", "Rondo Romana Dmowskiego"]);
const goesOn = (r: TrafficRoute, x: number, z: number) =>
  TRAFFIC_ROUTES.some((q) => q.use === "trolley" && q.street !== r.street && projectOn(q.points, x, z).d < GOES_ON) ||
  ROAD_CHAINS.some((c) => WIRED_RINGS.has(c.name) && projectOn(c.points, x, z).d < GOES_ON);

describe("the trolleybuses' lane ends (G-1631)", () => {
  it("keep a trolleybus driving to its end out of the car lanes of the streets it ends at, where no line goes on", () => {
    const into: string[] = [];
    for (const r of TRAFFIC_ROUTES) {
      if (r.use !== "trolley" || r.then || r.ring) continue;
      const e = pointAt(r.points, r.length);
      if (goesOn(r, e.x, e.z)) continue;
      const w = VEHICLE_SIZE.trolleybus.width / 2;
      const front = [-w, 0, w].map((a) => [e.x + e.tx * HALF + e.tz * a, e.z + e.tz * HALF - e.tx * a] as const);
      for (const o of TRAFFIC_ROUTES) {
        if (o.use !== "cars" || o.street === r.street) continue;
        const near = front.find(([x, z]) => projectOn(o.points, x, z).d < CLEAR);
        if (near) into.push(`${r.id} into ${o.id} at (${near[0].toFixed(1)}; ${near[1].toFixed(1)})`);
      }
    }
    expect(into).toEqual([]);
  });
});
